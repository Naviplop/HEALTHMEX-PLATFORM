import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { requireTenant, requireSameOrganization, type TenantRequest } from "../tenant/context.js";
import { requirePermission } from "../middleware/authorization.js";
import { NotFoundError } from "../lib/error.js";

// ============================================================
// PatientRepresentative schemas (TypeBox) — PHASE 06
// ============================================================

const CreatePatientRepresentativeInputSchema = Type.Object({
  patientId: Type.String({ format: "uuid" }),
  representativeUserId: Type.Optional(Type.String({ format: "uuid" })),
  firstName: Type.String({ minLength: 1, maxLength: 255 }),
  lastName: Type.String({ minLength: 1, maxLength: 255 }),
  relationship: Type.String({ minLength: 1, maxLength: 100 }),
  contactPhone: Type.Optional(Type.String({ maxLength: 50 })),
  contactEmail: Type.Optional(Type.String({ maxLength: 255 })),
});

const UpdatePatientRepresentativeInputSchema = Type.Object({
  representativeUserId: Type.Optional(Type.String({ format: "uuid" })),
  firstName: Type.Optional(Type.String({ minLength: 1, maxLength: 255 })),
  lastName: Type.Optional(Type.String({ minLength: 1, maxLength: 255 })),
  relationship: Type.Optional(Type.String({ minLength: 1, maxLength: 100 })),
  contactPhone: Type.Optional(Type.String({ maxLength: 50 })),
  contactEmail: Type.Optional(Type.String({ maxLength: 255 })),
  status: Type.Optional(Type.Enum({ ACTIVE: "ACTIVE", INACTIVE: "INACTIVE", REVOKED: "REVOKED" })),
});

const PatientRepresentativeResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  patientId: Type.String({ format: "uuid" }),
  representativeUserId: Type.Optional(Type.String({ format: "uuid" })),
  firstName: Type.String(),
  lastName: Type.String(),
  relationship: Type.String(),
  contactPhone: Type.Optional(Type.String()),
  contactEmail: Type.Optional(Type.String()),
  status: Type.String(),
  createdAt: Type.String({ format: "date-time" }),
  revokedAt: Type.Optional(Type.String({ format: "date-time" })),
});

const PatientRepresentativeListResponseSchema = Type.Object({
  representatives: Type.Array(PatientRepresentativeResponseSchema),
  meta: Type.Object({
    page: Type.Number(),
    limit: Type.Number(),
    total: Type.Number(),
    totalPages: Type.Number(),
  }),
});

const PatientRepresentativeParamsSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
});

// ============================================================
// PatientRepresentative routes — PHASE 06
//
// Security rules:
// - Relationship declared does NOT imply clinical access authorization
// - Requires separate RepresentativeAuthorization for clinical access
// - organizationId from tenant context, never from client
// ============================================================

const patientRepresentativeRoutes: FastifyPluginAsync = async (app) => {

  // POST /api/v1/patient-representatives — Create representative
  app.post(
    "/api/v1/patient-representatives",
    {
      schema: {
        body: CreatePatientRepresentativeInputSchema,
        response: {
          201: PatientRepresentativeResponseSchema,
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
        await requirePermission(req, { permission: "patient-representative:create" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { patientId, representativeUserId, firstName, lastName, relationship, contactPhone, contactEmail } = request.body as {
        patientId: string;
        representativeUserId?: string;
        firstName: string;
        lastName: string;
        relationship: string;
        contactPhone?: string;
        contactEmail?: string;
      };

      const patient = await prisma.patient.findUnique({
        where: { id: patientId },
        select: { id: true, organizationId: true },
      });
      if (!patient) {
        throw new NotFoundError("Patient", patientId);
      }
      requireSameOrganization(tenant, patient.organizationId);

      // Verify representativeUserId exists if provided
      if (representativeUserId) {
        const user = await prisma.user.findUnique({
          where: { id: representativeUserId },
          select: { id: true },
        });
        if (!user) {
          throw new NotFoundError("User", representativeUserId);
        }
      }

      const [representative, auditLogEntry] = await prisma.$transaction([
        prisma.patientRepresentative.create({
          data: {
            patientId,
            ...(representativeUserId ? { representativeUserId } : {}),
            firstName,
            lastName,
            relationship,
            ...(contactPhone ? { contactPhone } : {}),
            ...(contactEmail ? { contactEmail } : {}),
            status: "ACTIVE",
          },
          select: {
            id: true,
            patientId: true,
            representativeUserId: true,
            firstName: true,
            lastName: true,
            relationship: true,
            contactPhone: true,
            contactEmail: true,
            status: true,
            createdAt: true,
            revokedAt: true,
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: tenant.organizationId,
            action: "patient-representative.create",
            entityType: "PatientRepresentative",
            entityId: "",
            metadata: { patientId, relationship, hasUserAccount: !!representativeUserId },
          },
        }),
      ]);

      await prisma.auditLog.update({
        where: { id: auditLogEntry.id },
        data: { entityId: representative.id },
      });

      return reply.status(201).send(representative);
    }
  );

  // GET /api/v1/patient-representatives — List representatives for a patient
  app.get(
    "/api/v1/patient-representatives",
    {
      schema: {
        querystring: Type.Object({
          patientId: Type.String({ format: "uuid" }),
          page: Type.Optional(Type.String()),
          limit: Type.Optional(Type.String()),
        }),
        response: {
          200: PatientRepresentativeListResponseSchema,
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
        await requirePermission(req, { permission: "patient-representative:read" });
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

      const patient = await prisma.patient.findUnique({
        where: { id: patientId },
        select: { id: true, organizationId: true },
      });
      if (!patient) {
        throw new NotFoundError("Patient", patientId);
      }
      requireSameOrganization(tenant, patient.organizationId);

      const [representatives, total] = await prisma.$transaction([
        prisma.patientRepresentative.findMany({
          where: { patientId },
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            patientId: true,
            representativeUserId: true,
            firstName: true,
            lastName: true,
            relationship: true,
            contactPhone: true,
            contactEmail: true,
            status: true,
            createdAt: true,
            revokedAt: true,
          },
        }),
        prisma.patientRepresentative.count({ where: { patientId } }),
      ]);

      return reply.send({
        representatives,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    }
  );

  // GET /api/v1/patient-representatives/:id — Get representative by ID
  app.get(
    "/api/v1/patient-representatives/:id",
    {
      schema: {
        params: PatientRepresentativeParamsSchema,
        response: {
          200: PatientRepresentativeResponseSchema,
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
        await requirePermission(req, { permission: "patient-representative:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const representative = await prisma.patientRepresentative.findUnique({
        where: { id },
        include: {
          patient: {
            select: { id: true, organizationId: true },
          },
        },
      });

      if (!representative) {
        throw new NotFoundError("PatientRepresentative", id);
      }

      requireSameOrganization(tenant, representative.patient.organizationId);

      return reply.send(representative);
    }
  );

  // PUT /api/v1/patient-representatives/:id — Update representative
  app.put(
    "/api/v1/patient-representatives/:id",
    {
      schema: {
        params: PatientRepresentativeParamsSchema,
        body: UpdatePatientRepresentativeInputSchema,
        response: {
          200: PatientRepresentativeResponseSchema,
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
        await requirePermission(req, { permission: "patient-representative:update" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };
      const { representativeUserId, firstName, lastName, relationship, contactPhone, contactEmail, status } = request.body as {
        representativeUserId?: string;
        firstName?: string;
        lastName?: string;
        relationship?: string;
        contactPhone?: string;
        contactEmail?: string;
        status?: "ACTIVE" | "INACTIVE" | "REVOKED";
      };

      const representative = await prisma.patientRepresentative.findUnique({
        where: { id },
        include: {
          patient: {
            select: { id: true, organizationId: true },
          },
        },
      });

      if (!representative) {
        throw new NotFoundError("PatientRepresentative", id);
      }

      requireSameOrganization(tenant, representative.patient.organizationId);

      if (representativeUserId !== undefined) {
        const user = await prisma.user.findUnique({
          where: { id: representativeUserId },
          select: { id: true },
        });
        if (!user) {
          throw new NotFoundError("User", representativeUserId);
        }
      }

      const data: Record<string, unknown> = {};
      if (representativeUserId !== undefined) data.representativeUserId = representativeUserId;
      if (firstName !== undefined) data.firstName = firstName;
      if (lastName !== undefined) data.lastName = lastName;
      if (relationship !== undefined) data.relationship = relationship;
      if (contactPhone !== undefined) data.contactPhone = contactPhone;
      if (contactEmail !== undefined) data.contactEmail = contactEmail;
      if (status !== undefined) {
        data.status = status;
        if (status === "REVOKED") {
          data.revokedAt = new Date();
        }
      }

      const [updated] = await prisma.$transaction([
        prisma.patientRepresentative.update({
          where: { id },
          data,
          select: {
            id: true,
            patientId: true,
            representativeUserId: true,
            firstName: true,
            lastName: true,
            relationship: true,
            contactPhone: true,
            contactEmail: true,
            status: true,
            createdAt: true,
            revokedAt: true,
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: tenant.organizationId,
            action: "patient-representative.update",
            entityType: "PatientRepresentative",
            entityId: id,
            metadata: { patientId: representative.patientId, updatedFields: { firstName, lastName, relationship, status } },
          },
        }),
      ]);

      return reply.send(updated);
    }
  );

  // DELETE /api/v1/patient-representatives/:id — Revoke representative (soft delete)
  app.delete(
    "/api/v1/patient-representatives/:id",
    {
      schema: {
        params: PatientRepresentativeParamsSchema,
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
        await requirePermission(req, { permission: "patient-representative:delete" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const representative = await prisma.patientRepresentative.findUnique({
        where: { id },
        include: {
          patient: {
            select: { id: true, organizationId: true },
          },
        },
      });

      if (!representative) {
        throw new NotFoundError("PatientRepresentative", id);
      }

      requireSameOrganization(tenant, representative.patient.organizationId);

      await prisma.$transaction([
        prisma.patientRepresentative.update({
          where: { id },
          data: { status: "REVOKED", revokedAt: new Date() },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: tenant.organizationId,
            action: "patient-representative.delete",
            entityType: "PatientRepresentative",
            entityId: id,
            metadata: { patientId: representative.patientId, revokedAt: new Date().toISOString() },
          },
        }),
      ]);

      return reply.send({ success: true, message: "Representative revoked" });
    }
  );
};

export default patientRepresentativeRoutes;
