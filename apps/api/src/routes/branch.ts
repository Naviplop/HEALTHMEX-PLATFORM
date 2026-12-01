import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { BranchStatus } from "@prisma/client";
import { requireTenant, requireSameOrganization, type TenantRequest } from "../tenant/context.js";
import { NotFoundError, ConflictError } from "../lib/error.js";

// ============================================================
// Branch schemas (TypeBox) — PHASE 04
// ============================================================

const CreateBranchInputSchema = Type.Object({
  clinicId: Type.String({ format: "uuid" }),
  organizationId: Type.String({ format: "uuid" }),
  name: Type.String({ minLength: 1, maxLength: 255 }),
});

const UpdateBranchInputSchema = Type.Object({
  name: Type.Optional(Type.String({ minLength: 1, maxLength: 255 })),
  status: Type.Optional(Type.Enum({ ACTIVE: "ACTIVE", INACTIVE: "INACTIVE" })),
});

const BranchResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  clinicId: Type.String({ format: "uuid" }),
  organizationId: Type.String({ format: "uuid" }),
  name: Type.String(),
  status: Type.String(),
  createdAt: Type.String({ format: "date-time" }),
  updatedAt: Type.String({ format: "date-time" }),
  deletedAt: Type.Optional(Type.String({ format: "date-time" })),
});

const BranchListResponseSchema = Type.Object({
  branches: Type.Array(BranchResponseSchema),
  meta: Type.Object({
    page: Type.Number(),
    limit: Type.Number(),
    total: Type.Number(),
    totalPages: Type.Number(),
  }),
});

// ============================================================
// Branch routes — PHASE 04
//
// Security rules:
// - All endpoints require valid tenant context
// - Branch must belong to the tenant's organization
// - Branch's clinic must belong to the same organization
// - Never trust client-provided organizationId for authorization
// ============================================================

const branchRoutes: FastifyPluginAsync = async (app) => {
  // POST /api/v1/branches — Create branch (requires tenant)
  app.post(
    "/api/v1/branches",
    {
      schema: {
        body: CreateBranchInputSchema,
        response: {
          201: BranchResponseSchema,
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
      const { clinicId, organizationId, name } = request.body as {
        clinicId: string;
        organizationId: string;
        name: string;
      };

      // Security: organizationId from client must match tenant
      requireSameOrganization(tenant, organizationId);

      // Verify clinic exists, is active, and belongs to the same organization
      const clinic = await prisma.clinic.findUnique({
        where: { id: clinicId },
        select: {
          id: true,
          organizationId: true,
          name: true,
          status: true,
          deletedAt: true,
        },
      });

      if (!clinic || clinic.deletedAt !== null || clinic.status !== "ACTIVE") {
        throw new NotFoundError("Clinic", clinicId);
      }

      // Security: clinic must belong to the same organization as the tenant
      requireSameOrganization(tenant, clinic.organizationId);

      // Also verify the organizationId in the body matches the clinic's organization
      if (clinic.organizationId !== organizationId) {
        throw new ConflictError("Clinic does not belong to the specified organization");
      }

      // Check for duplicate name within clinic
      const existing = await prisma.branch.findFirst({
        where: {
          clinicId,
          name,
          deletedAt: null,
        },
      });
      if (existing) {
        throw new ConflictError(`Branch with name "${name}" already exists in this clinic`);
      }

      const branch = await prisma.branch.create({
        data: {
          clinicId,
          organizationId,
          name,
        },
        select: {
          id: true,
          clinicId: true,
          organizationId: true,
          name: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          deletedAt: true,
        },
      });

      return reply.status(201).send(branch);
    }
  );

  // GET /api/v1/branches — List branches (tenant-scoped)
  app.get(
    "/api/v1/branches",
    {
      schema: {
        response: {
          200: BranchListResponseSchema,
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

      const branches = await prisma.branch.findMany({
        where: {
          organizationId: tenant.organizationId,
          deletedAt: null,
        },
        select: {
          id: true,
          clinicId: true,
          organizationId: true,
          name: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          deletedAt: true,
        },
      });

      return reply.send({
        branches,
        meta: {
          page: 1,
          limit: branches.length,
          total: branches.length,
          totalPages: 1,
        },
      });
    }
  );

  // GET /api/v1/branches/:id — Get branch (tenant-scoped)
  app.get(
    "/api/v1/branches/:id",
    {
      schema: {
        params: Type.Object({
          id: Type.String({ format: "uuid" }),
        }),
        response: {
          200: BranchResponseSchema,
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

      const branch = await prisma.branch.findUnique({
        where: { id },
        select: {
          id: true,
          clinicId: true,
          organizationId: true,
          name: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          deletedAt: true,
        },
      });

      if (!branch || branch.deletedAt !== null) {
        throw new NotFoundError("Branch", id);
      }

      // Security: branch must belong to tenant's organization
      requireSameOrganization(tenant, branch.organizationId);

      return reply.send(branch);
    }
  );

  // PUT /api/v1/branches/:id — Update branch (tenant-scoped)
  app.put(
    "/api/v1/branches/:id",
    {
      schema: {
        params: Type.Object({
          id: Type.String({ format: "uuid" }),
        }),
        body: UpdateBranchInputSchema,
        response: {
          200: BranchResponseSchema,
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

      const branch = await prisma.branch.findUnique({
        where: { id },
        select: {
          id: true,
          organizationId: true,
          name: true,
          status: true,
          deletedAt: true,
        },
      });

      if (!branch || branch.deletedAt !== null) {
        throw new NotFoundError("Branch", id);
      }

      // Security: branch must belong to tenant's organization
      requireSameOrganization(tenant, branch.organizationId);

      // Check name uniqueness within clinic if changing
      if (name && name !== branch.name) {
        const branchWithClinic = await prisma.branch.findUnique({
          where: { id },
          select: { clinicId: true },
        });
        const existing = await prisma.branch.findFirst({
          where: {
            clinicId: branchWithClinic?.clinicId ?? "",
            name,
            deletedAt: null,
          },
        });
        if (existing) {
          throw new ConflictError(`Branch with name "${name}" already exists in this clinic`);
        }
      }

      const updated = await prisma.branch.update({
        where: { id },
        data: {
          ...(name !== undefined ? { name } : {}),
          ...(status !== undefined ? { status: status as BranchStatus } : {}),
        },
        select: {
          id: true,
          clinicId: true,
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

  // DELETE /api/v1/branches/:id — Soft delete (tenant-scoped)
  app.delete(
    "/api/v1/branches/:id",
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

      const branch = await prisma.branch.findUnique({
        where: { id },
        select: {
          id: true,
          organizationId: true,
          deletedAt: true,
        },
      });

      if (!branch || branch.deletedAt !== null) {
        throw new NotFoundError("Branch", id);
      }

      // Security: branch must belong to tenant's organization
      requireSameOrganization(tenant, branch.organizationId);

      await prisma.$transaction([
        prisma.branch.update({
          where: { id },
          data: { deletedAt: new Date() },
        }),
        prisma.auditLog.create({
          data: {
            userId: null,
            organizationId: tenant.organizationId,
            action: "branch.delete",
            entityType: "Branch",
            entityId: id,
            metadata: { deletedAt: new Date().toISOString() },
          },
        }),
      ]);

      return reply.send({
        success: true,
        message: "Branch deleted",
      });
    }
  );
};

export default branchRoutes;