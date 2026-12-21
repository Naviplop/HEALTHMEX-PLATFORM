import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { requireTenant, requireSameOrganization, type TenantRequest } from "../tenant/context.js";
import { requirePermission } from "../middleware/authorization.js";
import { NotFoundError, ConflictError, ValidationError } from "../lib/error.js";
import { encryptCurp, computeCurpHmac, validateCurpKeys } from "../lib/crypto.js";

// ============================================================
// PatientIdentifier schemas (TypeBox) — PHASE 06 + PHASE 06.1
// ============================================================

const CreatePatientIdentifierInputSchema = Type.Object({
  patientId: Type.String({ format: "uuid" }),
  type: Type.Enum({ CURP: "CURP", RFC: "RFC", PASAPORTE: "PASAPORTE", OTRO: "OTRO" }),
  value: Type.String({ minLength: 1, maxLength: 255 }),
  isPrimary: Type.Optional(Type.Boolean()),
});

const UpdatePatientIdentifierInputSchema = Type.Object({
  type: Type.Optional(Type.Enum({ CURP: "CURP", RFC: "RFC", PASAPORTE: "PASAPORTE", OTRO: "OTRO" })),
  value: Type.Optional(Type.String({ minLength: 1, maxLength: 255 })),
  isPrimary: Type.Optional(Type.Boolean()),
});

// Response never exposes ciphertext, iv, authTag, or plaintext value.
// Only valueHmac (HMAC for duplicate detection, not reversible) is exposed.
const PatientIdentifierResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  patientId: Type.String({ format: "uuid" }),
  type: Type.String(),
  valueHmac: Type.String(),
  isPrimary: Type.Boolean(),
  createdAt: Type.String({ format: "date-time" }),
});

const PatientIdentifierListResponseSchema = Type.Object({
  identifiers: Type.Array(PatientIdentifierResponseSchema),
  meta: Type.Object({
    page: Type.Number(),
    limit: Type.Number(),
    total: Type.Number(),
    totalPages: Type.Number(),
  }),
});

const PatientIdentifierParamsSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
});

// CURP validation regex: 18 alphanumeric characters
const CURP_REGEX = /^[A-Z]{4}[0-9]{6}[HM][A-Z]{5}[0-9A-Z][0-9]$/;

function validateCURP(value: string): void {
  if (!CURP_REGEX.test(value)) {
    throw new ValidationError("Invalid CURP format");
  }
}

// ============================================================
// PatientIdentifier routes — PHASE 06 + PHASE 06.1
//
// Security rules:
// - CURP value is encrypted with AES-256-GCM before storage
// - HMAC-SHA256 (with organization context) is used for duplicate detection
// - CURP plaintext never exposed in responses, logs, or error messages
// - ciphertext/iv/authTag never exposed to clients
// - organizationId from tenant context, never from client
// - Uniqueness scoped by organization + type + valueHmac
// ============================================================

const patientIdentifierRoutes: FastifyPluginAsync = async (app) => {
  // Validate CURP keys at startup
  app.addHook("onReady", async () => {
    await validateCurpKeys();
  });

  // POST /api/v1/patient-identifiers — Create identifier
  app.post(
    "/api/v1/patient-identifiers",
    {
      schema: {
        body: CreatePatientIdentifierInputSchema,
        response: {
          201: PatientIdentifierResponseSchema,
          400: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
          401: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
          403: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
          404: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
          409: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        if (!req.user) {
          throw new Error("Authentication required") as never;
        }
        await requirePermission(req, { permission: "patient-identifier:create" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { patientId, type, value, isPrimary } = request.body as {
        patientId: string;
        type: "CURP" | "RFC" | "PASAPORTE" | "OTRO";
        value: string;
        isPrimary?: boolean;
      };

      // Validate CURP format when type is CURP
      if (type === "CURP") {
        validateCURP(value);
      }

      // Verify patient exists and belongs to tenant's organization
      const patient = await prisma.patient.findUnique({
        where: { id: patientId },
        select: { id: true, organizationId: true },
      });
      if (!patient) {
        throw new NotFoundError("Patient", patientId);
      }
      requireSameOrganization(tenant, patient.organizationId);

      // Compute HMAC for duplicate detection (organization-scoped)
      const valueHmac = await computeCurpHmac(value, tenant.organizationId);

      // Check for duplicate identifier (same org + type + HMAC)
      const existing = await prisma.patientIdentifier.findFirst({
        where: {
          organizationId: tenant.organizationId,
          type,
          valueHmac,
        },
      });
      if (existing) {
        throw new ConflictError("Identifier already exists for this organization");
      }

      // Encrypt the value before storage
      const encrypted = await encryptCurp(value);

      // If setting as primary, unset other primary identifiers of same type
      if (isPrimary) {
        await prisma.patientIdentifier.updateMany({
          where: { patientId, type },
          data: { isPrimary: false },
        });
      }

      const [identifier, auditLogEntry] = await prisma.$transaction([
        prisma.patientIdentifier.create({
          data: {
            patientId,
            organizationId: tenant.organizationId,
            type,
            ciphertext: encrypted.ciphertext,
            iv: encrypted.iv,
            authTag: encrypted.authTag,
            valueHmac,
            isPrimary: isPrimary ?? false,
          },
          select: {
            id: true,
            patientId: true,
            type: true,
            valueHmac: true,
            isPrimary: true,
            createdAt: true,
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: tenant.organizationId,
            action: "patient-identifier.create",
            entityType: "PatientIdentifier",
            entityId: "",
            metadata: { patientId, type, isPrimary: isPrimary ?? false },
            // NOTE: CURP value intentionally excluded from metadata
          },
        }),
      ]);

      await prisma.auditLog.update({
        where: { id: auditLogEntry.id },
        data: { entityId: identifier.id },
      });

      return reply.status(201).send(identifier);
    }
  );

  // GET /api/v1/patient-identifiers — List identifiers for a patient
  app.get(
    "/api/v1/patient-identifiers",
    {
      schema: {
        querystring: Type.Object({
          patientId: Type.String({ format: "uuid" }),
          page: Type.Optional(Type.String()),
          limit: Type.Optional(Type.String()),
        }),
        response: {
          200: PatientIdentifierListResponseSchema,
          401: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
          403: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
          404: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        if (!req.user) {
          throw new Error("Authentication required") as never;
        }
        await requirePermission(req, { permission: "patient-identifier:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { patientId, page: pageStr, limit: limitStr } = request.query as {
        patientId: string;
        page?: string;
        limit?: string;
      };
      const page = Math.max(1, parseInt(pageStr ?? "1", 10));
      const limit = Math.min(100, Math.max(1, parseInt(limitStr ?? "20", 10)));

      // Verify patient exists and belongs to tenant's organization
      const patient = await prisma.patient.findUnique({
        where: { id: patientId },
        select: { id: true, organizationId: true },
      });
      if (!patient) {
        throw new NotFoundError("Patient", patientId);
      }
      requireSameOrganization(tenant, patient.organizationId);

      const [identifiers, total] = await prisma.$transaction([
        prisma.patientIdentifier.findMany({
          where: { patientId },
          skip: (page - 1) * limit,
          take: limit,
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
          select: {
            id: true,
            patientId: true,
            type: true,
            valueHmac: true,
            isPrimary: true,
            createdAt: true,
          },
        }),
        prisma.patientIdentifier.count({ where: { patientId } }),
      ]);

      return reply.send({
        identifiers,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    }
  );

  // GET /api/v1/patient-identifiers/:id — Get identifier by ID
  app.get(
    "/api/v1/patient-identifiers/:id",
    {
      schema: {
        params: PatientIdentifierParamsSchema,
        response: {
          200: PatientIdentifierResponseSchema,
          401: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
          403: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
          404: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        if (!req.user) {
          throw new Error("Authentication required") as never;
        }
        await requirePermission(req, { permission: "patient-identifier:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const identifier = await prisma.patientIdentifier.findUnique({
        where: { id },
        include: {
          patient: {
            select: { id: true, organizationId: true },
          },
        },
      });

      if (!identifier) {
        throw new NotFoundError("PatientIdentifier", id);
      }

      requireSameOrganization(tenant, identifier.patient.organizationId);

      return reply.send({
        id: identifier.id,
        patientId: identifier.patientId,
        type: identifier.type,
        valueHmac: identifier.valueHmac,
        isPrimary: identifier.isPrimary,
        createdAt: identifier.createdAt.toISOString(),
      });
    }
  );

  // PUT /api/v1/patient-identifiers/:id — Update identifier
  app.put(
    "/api/v1/patient-identifiers/:id",
    {
      schema: {
        params: PatientIdentifierParamsSchema,
        body: UpdatePatientIdentifierInputSchema,
        response: {
          200: PatientIdentifierResponseSchema,
          400: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
          401: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
          403: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
          404: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        if (!req.user) {
          throw new Error("Authentication required") as never;
        }
        await requirePermission(req, { permission: "patient-identifier:update" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };
      const { type, value, isPrimary } = request.body as {
        type?: "CURP" | "RFC" | "PASAPORTE" | "OTRO";
        value?: string;
        isPrimary?: boolean;
      };

      const identifier = await prisma.patientIdentifier.findUnique({
        where: { id },
        include: {
          patient: {
            select: { id: true, organizationId: true },
          },
        },
      });

      if (!identifier) {
        throw new NotFoundError("PatientIdentifier", id);
      }

      requireSameOrganization(tenant, identifier.patient.organizationId);

      // Validate CURP format when type is CURP and value is being updated
      if (value !== undefined && type === "CURP") {
        validateCURP(value);
      }

      const data: Record<string, unknown> = {};
      let newValueHmac: string | undefined;
      let encrypted: { ciphertext: string; iv: string; authTag: string } | undefined;

      if (type !== undefined) data.type = type;
      if (value !== undefined) {
        newValueHmac = await computeCurpHmac(value, tenant.organizationId);
        data.valueHmac = newValueHmac;
        encrypted = await encryptCurp(value);
        data.ciphertext = encrypted.ciphertext;
        data.iv = encrypted.iv;
        data.authTag = encrypted.authTag;
      }
      if (isPrimary !== undefined) data.isPrimary = isPrimary;

      // Check for duplicate if value/type changed
      if (newValueHmac !== undefined || type !== undefined) {
        const existing = await prisma.patientIdentifier.findFirst({
          where: {
            organizationId: tenant.organizationId,
            type: type ?? identifier.type,
            valueHmac: newValueHmac ?? identifier.valueHmac,
            id: { not: id },
          },
        });
        if (existing) {
          throw new ConflictError("Identifier already exists for this organization");
        }
      }

      if (isPrimary) {
        await prisma.patientIdentifier.updateMany({
          where: { patientId: identifier.patientId, type: type ?? identifier.type },
          data: { isPrimary: false },
        });
      }

      const [updated] = await prisma.$transaction([
        prisma.patientIdentifier.update({
          where: { id },
          data,
          select: {
            id: true,
            patientId: true,
            type: true,
            valueHmac: true,
            isPrimary: true,
            createdAt: true,
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: tenant.organizationId,
            action: "patient-identifier.update",
            entityType: "PatientIdentifier",
            entityId: id,
            metadata: { patientId: identifier.patientId, updatedFields: { type, isPrimary } },
            // NOTE: CURP value intentionally excluded from metadata
          },
        }),
      ]);

      return reply.send(updated);
    }
  );

  // DELETE /api/v1/patient-identifiers/:id — Delete identifier
  app.delete(
    "/api/v1/patient-identifiers/:id",
    {
      schema: {
        params: PatientIdentifierParamsSchema,
        response: {
          200: Type.Object({
            success: Type.Boolean(),
            message: Type.String(),
          }),
          401: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
          403: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
          404: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        if (!req.user) {
          throw new Error("Authentication required") as never;
        }
        await requirePermission(req, { permission: "patient-identifier:delete" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const identifier = await prisma.patientIdentifier.findUnique({
        where: { id },
        include: {
          patient: {
            select: { id: true, organizationId: true },
          },
        },
      });

      if (!identifier) {
        throw new NotFoundError("PatientIdentifier", id);
      }

      requireSameOrganization(tenant, identifier.patient.organizationId);

      await prisma.$transaction([
        prisma.patientIdentifier.delete({
          where: { id },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: tenant.organizationId,
            action: "patient-identifier.delete",
            entityType: "PatientIdentifier",
            entityId: id,
            metadata: { patientId: identifier.patientId, type: identifier.type },
          },
        }),
      ]);

      return reply.send({ success: true, message: "Identifier deleted" });
    }
  );
};

export default patientIdentifierRoutes;
