import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { ClinicStatus } from "@prisma/client";
import { requireTenant, requireSameOrganization, type TenantRequest } from "../tenant/context.js";
import { NotFoundError, ConflictError } from "../lib/error.js";

// ============================================================
// Clinic schemas (TypeBox) — PHASE 04
// ============================================================

const CreateClinicInputSchema = Type.Object({
  organizationId: Type.String({ format: "uuid" }),
  name: Type.String({ minLength: 1, maxLength: 255 }),
});

const UpdateClinicInputSchema = Type.Object({
  name: Type.Optional(Type.String({ minLength: 1, maxLength: 255 })),
  status: Type.Optional(Type.Enum({ ACTIVE: "ACTIVE", INACTIVE: "INACTIVE" })),
});

const ClinicResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  organizationId: Type.String({ format: "uuid" }),
  name: Type.String(),
  status: Type.String(),
  createdAt: Type.String({ format: "date-time" }),
  updatedAt: Type.String({ format: "date-time" }),
  deletedAt: Type.Optional(Type.String({ format: "date-time" })),
});

const ClinicListResponseSchema = Type.Object({
  clinics: Type.Array(ClinicResponseSchema),
  meta: Type.Object({
    page: Type.Number(),
    limit: Type.Number(),
    total: Type.Number(),
    totalPages: Type.Number(),
  }),
});

// ============================================================
// Clinic routes — PHASE 04
//
// Security rules:
// - All endpoints require valid tenant context
// - Clinic must belong to the tenant's organization
// - Never trust client-provided organizationId for authorization
// ============================================================

const clinicRoutes: FastifyPluginAsync = async (app) => {
  // POST /api/v1/clinics — Create clinic (requires tenant)
  app.post(
    "/api/v1/clinics",
    {
      schema: {
        body: CreateClinicInputSchema,
        response: {
          201: ClinicResponseSchema,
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
          409: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
        },
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { organizationId, name } = request.body as {
        organizationId: string;
        name: string;
      };

      // Security: organizationId from client must match tenant
      requireSameOrganization(tenant, organizationId);

      // Verify organization exists and is active
      const organization = await prisma.organization.findUnique({
        where: { id: organizationId },
        select: { id: true, status: true, deletedAt: true },
      });

      if (!organization || organization.deletedAt !== null || organization.status !== "ACTIVE") {
        throw new NotFoundError("Organization", organizationId);
      }

      // Check for duplicate name within organization
      const existing = await prisma.clinic.findFirst({
        where: {
          organizationId,
          name,
          deletedAt: null,
        },
      });
      if (existing) {
        throw new ConflictError(`Clinic with name "${name}" already exists in this organization`);
      }

      const clinic = await prisma.clinic.create({
        data: {
          organizationId,
          name,
        },
        select: {
          id: true,
          organizationId: true,
          name: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          deletedAt: true,
        },
      });

      return reply.status(201).send(clinic);
    }
  );

  // GET /api/v1/clinics — List clinics (tenant-scoped)
  app.get(
    "/api/v1/clinics",
    {
      schema: {
        response: {
          200: ClinicListResponseSchema,
          401: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
        },
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);

      const clinics = await prisma.clinic.findMany({
        where: {
          organizationId: tenant.organizationId,
          deletedAt: null,
        },
        select: {
          id: true,
          organizationId: true,
          name: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          deletedAt: true,
        },
      });

      return reply.send({
        clinics,
        meta: {
          page: 1,
          limit: clinics.length,
          total: clinics.length,
          totalPages: 1,
        },
      });
    }
  );

  // GET /api/v1/clinics/:id — Get clinic (tenant-scoped)
  app.get(
    "/api/v1/clinics/:id",
    {
      schema: {
        params: Type.Object({
          id: Type.String({ format: "uuid" }),
        }),
        response: {
          200: ClinicResponseSchema,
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
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const clinic = await prisma.clinic.findUnique({
        where: { id },
        select: {
          id: true,
          organizationId: true,
          name: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          deletedAt: true,
        },
      });

      if (!clinic || clinic.deletedAt !== null) {
        throw new NotFoundError("Clinic", id);
      }

      // Security: clinic must belong to tenant's organization
      requireSameOrganization(tenant, clinic.organizationId);

      return reply.send(clinic);
    }
  );

  // PUT /api/v1/clinics/:id — Update clinic (tenant-scoped)
  app.put(
    "/api/v1/clinics/:id",
    {
      schema: {
        params: Type.Object({
          id: Type.String({ format: "uuid" }),
        }),
        body: UpdateClinicInputSchema,
        response: {
          200: ClinicResponseSchema,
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
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };
      const { name, status } = request.body as { name?: string; status?: string };

      const clinic = await prisma.clinic.findUnique({
        where: { id },
        select: {
          id: true,
          organizationId: true,
          name: true,
          status: true,
          deletedAt: true,
        },
      });

      if (!clinic || clinic.deletedAt !== null) {
        throw new NotFoundError("Clinic", id);
      }

      // Security: clinic must belong to tenant's organization
      requireSameOrganization(tenant, clinic.organizationId);

      // Check name uniqueness within organization if changing
      if (name && name !== clinic.name) {
        const existing = await prisma.clinic.findFirst({
          where: {
            organizationId: clinic.organizationId,
            name,
            deletedAt: null,
          },
        });
        if (existing) {
          throw new ConflictError(`Clinic with name "${name}" already exists in this organization`);
        }
      }

      const updated = await prisma.clinic.update({
        where: { id },
        data: {
          ...(name !== undefined ? { name } : {}),
          ...(status !== undefined ? { status: status as ClinicStatus } : {}),
        },
        select: {
          id: true,
          organizationId: true,
          name: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          deletedAt: true,
        },
      });

      return reply.send(updated);
    }
  );

  // DELETE /api/v1/clinics/:id — Soft delete (tenant-scoped)
  app.delete(
    "/api/v1/clinics/:id",
    {
      schema: {
        params: Type.Object({
          id: Type.String({ format: "uuid" }),
        }),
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
          409: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
        },
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const clinic = await prisma.clinic.findUnique({
        where: { id },
        select: {
          id: true,
          organizationId: true,
          deletedAt: true,
        },
      });

      if (!clinic || clinic.deletedAt !== null) {
        throw new NotFoundError("Clinic", id);
      }

      // Security: clinic must belong to tenant's organization
      requireSameOrganization(tenant, clinic.organizationId);

      await prisma.$transaction([
        prisma.clinic.update({
          where: { id },
          data: { deletedAt: new Date() },
        }),
        prisma.auditLog.create({
          data: {
            userId: null,
            organizationId: tenant.organizationId,
            action: "clinic.delete",
            entityType: "Clinic",
            entityId: id,
            metadata: { deletedAt: new Date().toISOString() },
          },
        }),
      ]);

      return reply.send({
        success: true,
        message: "Clinic deleted",
      });
    }
  );
};

export default clinicRoutes;