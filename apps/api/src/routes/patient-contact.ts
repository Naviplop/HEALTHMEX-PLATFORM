import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { requireTenant, requireSameOrganization, type TenantRequest } from "../tenant/context.js";
import { requirePermission } from "../middleware/authorization.js";
import { NotFoundError } from "../lib/error.js";

// ============================================================
// PatientContact schemas (TypeBox) — PHASE 06
// ============================================================

const CreatePatientContactInputSchema = Type.Object({
  patientId: Type.String({ format: "uuid" }),
  type: Type.Enum({ TELEFONO: "TELEFONO", CORREO: "CORREO", EMERGENCIA: "EMERGENCIA" }),
  value: Type.String({ minLength: 1, maxLength: 255 }),
  isVerified: Type.Optional(Type.Boolean()),
  isPrimary: Type.Optional(Type.Boolean()),
});

const UpdatePatientContactInputSchema = Type.Object({
  type: Type.Optional(Type.Enum({ TELEFONO: "TELEFONO", CORREO: "CORREO", EMERGENCIA: "EMERGENCIA" })),
  value: Type.Optional(Type.String({ minLength: 1, maxLength: 255 })),
  isVerified: Type.Optional(Type.Boolean()),
  isPrimary: Type.Optional(Type.Boolean()),
});

const PatientContactResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  patientId: Type.String({ format: "uuid" }),
  type: Type.String(),
  value: Type.String(),
  isVerified: Type.Boolean(),
  isPrimary: Type.Boolean(),
  createdAt: Type.String({ format: "date-time" }),
});

const PatientContactListResponseSchema = Type.Object({
  contacts: Type.Array(PatientContactResponseSchema),
  meta: Type.Object({
    page: Type.Number(),
    limit: Type.Number(),
    total: Type.Number(),
    totalPages: Type.Number(),
  }),
});

const PatientContactParamsSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
});

// ============================================================
// PatientContact routes — PHASE 06
//
// Security rules:
// - organizationId from tenant context, never from client
// - Contact data (phone, email) is administrative (DAT-001), not clinical
// ============================================================

const patientContactRoutes: FastifyPluginAsync = async (app) => {

  // POST /api/v1/patient-contacts — Create contact
  app.post(
    "/api/v1/patient-contacts",
    {
      schema: {
        body: CreatePatientContactInputSchema,
        response: {
          201: PatientContactResponseSchema,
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
        await requirePermission(req, { permission: "patient-contact:create" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { patientId, type, value, isVerified, isPrimary } = request.body as {
        patientId: string;
        type: "TELEFONO" | "CORREO" | "EMERGENCIA";
        value: string;
        isVerified?: boolean;
        isPrimary?: boolean;
      };

      const patient = await prisma.patient.findUnique({
        where: { id: patientId },
        select: { id: true, organizationId: true },
      });
      if (!patient) {
        throw new NotFoundError("Patient", patientId);
      }
      requireSameOrganization(tenant, patient.organizationId);

      if (isPrimary) {
        await prisma.patientContact.updateMany({
          where: { patientId, type },
          data: { isPrimary: false },
        });
      }

      const [contact, auditLogEntry] = await prisma.$transaction([
        prisma.patientContact.create({
          data: {
            patientId,
            type,
            value,
            isVerified: isVerified ?? false,
            isPrimary: isPrimary ?? false,
          },
          select: {
            id: true,
            patientId: true,
            type: true,
            value: true,
            isVerified: true,
            isPrimary: true,
            createdAt: true,
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: tenant.organizationId,
            action: "patient-contact.create",
            entityType: "PatientContact",
            entityId: "",
            metadata: { patientId, type, isPrimary: isPrimary ?? false },
          },
        }),
      ]);

      await prisma.auditLog.update({
        where: { id: auditLogEntry.id },
        data: { entityId: contact.id },
      });

      return reply.status(201).send(contact);
    }
  );

  // GET /api/v1/patient-contacts — List contacts for a patient
  app.get(
    "/api/v1/patient-contacts",
    {
      schema: {
        querystring: Type.Object({
          patientId: Type.String({ format: "uuid" }),
          page: Type.Optional(Type.String()),
          limit: Type.Optional(Type.String()),
        }),
        response: {
          200: PatientContactListResponseSchema,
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
        await requirePermission(req, { permission: "patient-contact:read" });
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

      const [contacts, total] = await prisma.$transaction([
        prisma.patientContact.findMany({
          where: { patientId },
          skip: (page - 1) * limit,
          take: limit,
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
          select: {
            id: true,
            patientId: true,
            type: true,
            value: true,
            isVerified: true,
            isPrimary: true,
            createdAt: true,
          },
        }),
        prisma.patientContact.count({ where: { patientId } }),
      ]);

      return reply.send({
        contacts,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    }
  );

  // GET /api/v1/patient-contacts/:id — Get contact by ID
  app.get(
    "/api/v1/patient-contacts/:id",
    {
      schema: {
        params: PatientContactParamsSchema,
        response: {
          200: PatientContactResponseSchema,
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
        await requirePermission(req, { permission: "patient-contact:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const contact = await prisma.patientContact.findUnique({
        where: { id },
        include: {
          patient: {
            select: { id: true, organizationId: true },
          },
        },
      });

      if (!contact) {
        throw new NotFoundError("PatientContact", id);
      }

      requireSameOrganization(tenant, contact.patient.organizationId);

      return reply.send(contact);
    }
  );

  // PUT /api/v1/patient-contacts/:id — Update contact
  app.put(
    "/api/v1/patient-contacts/:id",
    {
      schema: {
        params: PatientContactParamsSchema,
        body: UpdatePatientContactInputSchema,
        response: {
          200: PatientContactResponseSchema,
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
        await requirePermission(req, { permission: "patient-contact:update" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };
      const { type, value, isVerified, isPrimary } = request.body as {
        type?: "TELEFONO" | "CORREO" | "EMERGENCIA";
        value?: string;
        isVerified?: boolean;
        isPrimary?: boolean;
      };

      const contact = await prisma.patientContact.findUnique({
        where: { id },
        include: {
          patient: {
            select: { id: true, organizationId: true },
          },
        },
      });

      if (!contact) {
        throw new NotFoundError("PatientContact", id);
      }

      requireSameOrganization(tenant, contact.patient.organizationId);

      if (isPrimary) {
        await prisma.patientContact.updateMany({
          where: { patientId: contact.patientId, type: contact.type },
          data: { isPrimary: false },
        });
      }

      const data: Record<string, unknown> = {};
      if (type !== undefined) data.type = type;
      if (value !== undefined) data.value = value;
      if (isVerified !== undefined) data.isVerified = isVerified;
      if (isPrimary !== undefined) data.isPrimary = isPrimary;

      const [updated] = await prisma.$transaction([
        prisma.patientContact.update({
          where: { id },
          data,
          select: {
            id: true,
            patientId: true,
            type: true,
            value: true,
            isVerified: true,
            isPrimary: true,
            createdAt: true,
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: tenant.organizationId,
            action: "patient-contact.update",
            entityType: "PatientContact",
            entityId: id,
            metadata: { patientId: contact.patientId, updatedFields: { type, isVerified, isPrimary } },
          },
        }),
      ]);

      return reply.send(updated);
    }
  );

  // DELETE /api/v1/patient-contacts/:id — Delete contact
  app.delete(
    "/api/v1/patient-contacts/:id",
    {
      schema: {
        params: PatientContactParamsSchema,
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
        await requirePermission(req, { permission: "patient-contact:delete" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const contact = await prisma.patientContact.findUnique({
        where: { id },
        include: {
          patient: {
            select: { id: true, organizationId: true },
          },
        },
      });

      if (!contact) {
        throw new NotFoundError("PatientContact", id);
      }

      requireSameOrganization(tenant, contact.patient.organizationId);

      await prisma.$transaction([
        prisma.patientContact.delete({
          where: { id },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: tenant.organizationId,
            action: "patient-contact.delete",
            entityType: "PatientContact",
            entityId: id,
            metadata: { patientId: contact.patientId, type: contact.type },
          },
        }),
      ]);

      return reply.send({ success: true, message: "Contact deleted" });
    }
  );
};

export default patientContactRoutes;
