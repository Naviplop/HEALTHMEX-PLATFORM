import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { OrganizationStatus } from "@prisma/client";
import { requireTenant, requireSameOrganization, type TenantRequest } from "../tenant/context.js";
import { NotFoundError, ConflictError } from "../lib/error.js";

// ============================================================
// Organization schemas (TypeBox) — PHASE 04
// ============================================================

const CreateOrganizationInputSchema = Type.Object({
  name: Type.String({ minLength: 1, maxLength: 255 }),
});

const UpdateOrganizationInputSchema = Type.Object({
  name: Type.Optional(Type.String({ minLength: 1, maxLength: 255 })),
  status: Type.Optional(Type.Enum({ ACTIVE: "ACTIVE", INACTIVE: "INACTIVE", SUSPENDED: "SUSPENDED" })),
});

const OrganizationResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  name: Type.String(),
  status: Type.String(),
  createdAt: Type.String({ format: "date-time" }),
  updatedAt: Type.String({ format: "date-time" }),
  deletedAt: Type.Optional(Type.String({ format: "date-time" })),
});

const OrganizationListResponseSchema = Type.Object({
  organizations: Type.Array(OrganizationResponseSchema),
  meta: Type.Object({
    page: Type.Number(),
    limit: Type.Number(),
    total: Type.Number(),
    totalPages: Type.Number(),
  }),
});

// ============================================================
// Organization routes — PHASE 04
//
// Security rules:
// - POST (create): no tenant context required (bootstrap operation)
// - GET/PUT/DELETE: require valid tenant context matching the organization
// - Never trust client-provided organizationId for authorization
// ============================================================

const organizationRoutes: FastifyPluginAsync = async (app) => {

  // POST /api/v1/organizations — Create organization (bootstrap, no tenant required)
  app.post(
    "/api/v1/organizations",
    {
      schema: {
        body: CreateOrganizationInputSchema,
        response: {
          201: OrganizationResponseSchema,
          400: Type.Object({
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
      const { name } = request.body as { name: string };

      // Check for duplicate name
      const existing = await prisma.organization.findUnique({
        where: { name },
      });
      if (existing) {
        throw new ConflictError(`Organization with name "${name}" already exists`);
      }

      const organization = await prisma.organization.create({
        data: { name },
        select: {
          id: true,
          name: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          deletedAt: true,
        },
      });

      return reply.status(201).send(organization);
    }
  );

  // GET /api/v1/organizations — List organizations (tenant-scoped)
  app.get(
    "/api/v1/organizations",
    {
      schema: {
        response: {
          200: OrganizationListResponseSchema,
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

      const organizations = await prisma.organization.findMany({
        where: {
          id: tenant.organizationId,
          deletedAt: null,
        },
        select: {
          id: true,
          name: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          deletedAt: true,
        },
      });

      return reply.send({
        organizations,
        meta: {
          page: 1,
          limit: organizations.length,
          total: organizations.length,
          totalPages: 1,
        },
      });
    }
  );

  // GET /api/v1/organizations/:id — Get organization (tenant-scoped)
  app.get(
    "/api/v1/organizations/:id",
    {
      schema: {
        params: Type.Object({
          id: Type.String({ format: "uuid" }),
        }),
        response: {
          200: OrganizationResponseSchema,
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

      // Security: never trust client-provided org ID. Must match tenant.
      requireSameOrganization(tenant, id);

      const organization = await prisma.organization.findUnique({
        where: { id },
        select: {
          id: true,
          name: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          deletedAt: true,
        },
      });

      if (!organization) {
        throw new NotFoundError("Organization", id);
      }

      if (organization.deletedAt !== null) {
        throw new NotFoundError("Organization", id);
      }

      return reply.send(organization);
    }
  );

  // PUT /api/v1/organizations/:id — Update organization (tenant-scoped)
  app.put(
    "/api/v1/organizations/:id",
    {
      schema: {
        params: Type.Object({
          id: Type.String({ format: "uuid" }),
        }),
        body: UpdateOrganizationInputSchema,
        response: {
          200: OrganizationResponseSchema,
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

      // Security: must match tenant organization
      requireSameOrganization(tenant, id);

      const organization = await prisma.organization.findUnique({
        where: { id },
        select: {
          id: true,
          name: true,
          status: true,
          deletedAt: true,
        },
      });

      if (!organization) {
        throw new NotFoundError("Organization", id);
      }

      if (organization.deletedAt !== null) {
        throw new NotFoundError("Organization", id);
      }

      // Check name uniqueness if changing
      if (name && name !== organization.name) {
        const existing = await prisma.organization.findUnique({
          where: { name },
        });
        if (existing) {
          throw new ConflictError(`Organization with name "${name}" already exists`);
        }
      }

      const updated = await prisma.organization.update({
        where: { id },
        data: {
          ...(name !== undefined ? { name } : {}),
          ...(status !== undefined ? { status: status as OrganizationStatus } : {}),
        },
        select: {
          id: true,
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

  // DELETE /api/v1/organizations/:id — Soft delete (tenant-scoped)
  app.delete(
    "/api/v1/organizations/:id",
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
        },
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      // Security: must match tenant organization
      requireSameOrganization(tenant, id);

      const organization = await prisma.organization.findUnique({
        where: { id },
        select: { id: true, deletedAt: true },
      });

      if (!organization) {
        throw new NotFoundError("Organization", id);
      }

      if (organization.deletedAt !== null) {
        throw new ConflictError("Organization is already deleted");
      }

      await prisma.$transaction([
        prisma.organization.update({
          where: { id },
          data: { deletedAt: new Date() },
        }),
        prisma.auditLog.create({
          data: {
            userId: null,
            organizationId: tenant.organizationId,
            action: "organization.delete",
            entityType: "Organization",
            entityId: id,
            metadata: { deletedAt: new Date().toISOString() },
          },
        }),
      ]);

      return reply.send({
        success: true,
        message: "Organization deleted",
      });
    }
  );
};

export default organizationRoutes;