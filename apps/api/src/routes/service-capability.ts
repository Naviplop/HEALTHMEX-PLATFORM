import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { requireTenant, requireSameOrganization, type TenantRequest } from "../tenant/context.js";
import { requirePermission } from "../middleware/authorization.js";
import { NotFoundError, ForbiddenError } from "../lib/error.js";

// ============================================================
// ServiceCapability contracts — PHASE 07 (module E)
// Capacidades de servicio ofrecidas por clínica/sucursal
// ============================================================

const CapabilityParamsSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
});

const CapabilityListQuerySchema = Type.Object({
  page: Type.Optional(Type.String()),
  limit: Type.Optional(Type.String()),
  clinicId: Type.Optional(Type.String({ format: "uuid" })),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
  isActive: Type.Optional(Type.String()),
});

const serviceCapabilityRoutes: FastifyPluginAsync = async (app) => {
  // POST /api/v1/service-capabilities — Create service capability
  app.post(
    "/api/v1/service-capabilities",
    {
      schema: {
        body: Type.Object({
          clinicId: Type.String({ format: "uuid" }),
          branchId: Type.Optional(Type.String({ format: "uuid" })),
          name: Type.String({ minLength: 1, maxLength: 255 }),
          description: Type.Optional(Type.String()),
          isActive: Type.Optional(Type.Boolean()),
        }),
        response: {
          201: Type.Object({
            id: Type.String({ format: "uuid" }),
            clinicId: Type.String({ format: "uuid" }),
            name: Type.String(),
            isActive: Type.Boolean(),
            createdAt: Type.String({ format: "date-time" }),
          }),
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
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        if (!req.user) {
          throw new Error("Authentication required") as never;
        }
        await requirePermission(req, { permission: "serviceCapability:create" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { clinicId, branchId, name, description, isActive } = request.body as {
        clinicId: string;
        branchId?: string;
        name: string;
        description?: string;
        isActive?: boolean;
      };

      // Verify clinic belongs to tenant's organization
      const clinic = await prisma.clinic.findUnique({
        where: { id: clinicId },
        select: { id: true, organizationId: true },
      });
      if (!clinic || clinic.organizationId !== tenant.organizationId) {
        throw new ForbiddenError("Clinic does not belong to the requesting organization");
      }

      // Verify branch if provided
      if (branchId) {
        const branch = await prisma.branch.findUnique({
          where: { id: branchId },
          select: { id: true, organizationId: true, clinicId: true },
        });
        if (!branch || branch.organizationId !== tenant.organizationId || branch.clinicId !== clinicId) {
          throw new ForbiddenError("Branch does not belong to the requesting organization or clinic");
        }
      }

      const capabilityData: Record<string, unknown> = {
        clinicId,
        name,
        isActive: isActive ?? true,
      };
      if (branchId) {
        capabilityData.branchId = branchId;
      }
      if (description !== undefined) {
        capabilityData.description = description;
      }

      const capability = await prisma.serviceCapability.create({
        data: capabilityData as never,
        select: {
          id: true,
          clinicId: true,
          branchId: true,
          name: true,
          description: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user!.id,
          organizationId: tenant.organizationId,
          action: "serviceCapability.create",
          entityType: "ServiceCapability",
          entityId: capability.id,
          metadata: { clinicId, name, isActive: capability.isActive },
        },
      });

      return reply.status(201).send(capability);
    }
  );

  // GET /api/v1/service-capabilities — List service capabilities (tenant-scoped)
  app.get(
    "/api/v1/service-capabilities",
    {
      schema: {
        querystring: CapabilityListQuerySchema,
        response: {
          200: Type.Object({
            serviceCapabilities: Type.Array(
              Type.Object({
                id: Type.String({ format: "uuid" }),
                clinicId: Type.String({ format: "uuid" }),
                branchId: Type.Optional(Type.String({ format: "uuid" })),
                name: Type.String(),
                description: Type.Optional(Type.String()),
                isActive: Type.Boolean(),
                createdAt: Type.String({ format: "date-time" }),
                updatedAt: Type.String({ format: "date-time" }),
              })
            ),
            meta: Type.Object({
              page: Type.Number(),
              limit: Type.Number(),
              total: Type.Number(),
              totalPages: Type.Number(),
            }),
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
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        if (!req.user) {
          throw new Error("Authentication required") as never;
        }
        await requirePermission(req, { permission: "serviceCapability:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const query = request.query as {
        page?: string;
        limit?: string;
        clinicId?: string;
        branchId?: string;
        isActive?: string;
      };
      const page = Math.max(1, parseInt(query.page ?? "1", 10));
      const limit = Math.min(100, Math.max(1, parseInt(query.limit ?? "20", 10)));

      const where: any = {
        clinic: { organizationId: tenant.organizationId, deletedAt: null },
      };
      if (query.clinicId) where.clinicId = query.clinicId;
      if (query.branchId) where.branchId = query.branchId;
      if (query.isActive !== undefined) where.isActive = query.isActive === "true";

      const [caps, total] = await prisma.$transaction([
        prisma.serviceCapability.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { createdAt: "desc" },
        }),
        prisma.serviceCapability.count({ where }),
      ]);

      return reply.send({
        serviceCapabilities: caps,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    }
  );

  // GET /api/v1/service-capabilities/:id — Get service capability by ID
  app.get(
    "/api/v1/service-capabilities/:id",
    {
      schema: {
        params: CapabilityParamsSchema,
        response: {
          200: Type.Object({
            id: Type.String({ format: "uuid" }),
            clinicId: Type.String({ format: "uuid" }),
            name: Type.String(),
            isActive: Type.Boolean(),
            createdAt: Type.String({ format: "date-time" }),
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
        await requirePermission(req, { permission: "serviceCapability:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const cap = await prisma.serviceCapability.findUnique({
        where: { id },
        select: {
          id: true,
          clinicId: true,
          name: true,
          isActive: true,
          createdAt: true,
          clinic: { select: { organizationId: true } },
        },
      });

      if (!cap) {
        throw new NotFoundError("ServiceCapability", id);
      }

      requireSameOrganization(tenant, cap.clinic.organizationId);

      return reply.send(cap);
    }
  );

  // PUT /api/v1/service-capabilities/:id — Update service capability
  app.put(
    "/api/v1/service-capabilities/:id",
    {
      schema: {
        params: CapabilityParamsSchema,
        body: Type.Object({
          name: Type.Optional(Type.String({ minLength: 1, maxLength: 255 })),
          description: Type.Optional(Type.String()),
          isActive: Type.Optional(Type.Boolean()),
          clinicId: Type.Optional(Type.String({ format: "uuid" })),
          branchId: Type.Optional(Type.String({ format: "uuid" })),
        }),
        response: {
          200: Type.Object({
            id: Type.String({ format: "uuid" }),
            name: Type.String(),
            isActive: Type.Boolean(),
          }),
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
        await requirePermission(req, { permission: "serviceCapability:update" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };
      const { name, description, isActive, clinicId, branchId } = request.body as {
        name?: string;
        description?: string;
        isActive?: boolean;
        clinicId?: string;
        branchId?: string;
      };

      const cap = await prisma.serviceCapability.findUnique({
        where: { id },
        select: { id: true, clinicId: true, clinic: { select: { organizationId: true } } },
      });

      if (!cap) {
        throw new NotFoundError("ServiceCapability", id);
      }

      requireSameOrganization(tenant, cap.clinic.organizationId);

      const data: Record<string, unknown> = {};
      if (name !== undefined) data.name = name;
      if (description !== undefined) data.description = description;
      if (isActive !== undefined) data.isActive = isActive;
      if (clinicId !== undefined) data.clinicId = clinicId;
      if (branchId !== undefined) data.branchId = branchId;

      const updated = await prisma.serviceCapability.update({
        where: { id },
        data,
        select: {
          id: true,
          clinicId: true,
          name: true,
          description: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user!.id,
          organizationId: tenant.organizationId,
          action: "serviceCapability.update",
          entityType: "ServiceCapability",
          entityId: id,
          metadata: data as any,
        },
      });

      return reply.send(updated);
    }
  );

  // DELETE /api/v1/service-capabilities/:id — Soft delete (set isActive=false)
  app.delete(
    "/api/v1/service-capabilities/:id",
    {
      schema: {
        params: CapabilityParamsSchema,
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
        await requirePermission(req, { permission: "serviceCapability:delete" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const cap = await prisma.serviceCapability.findUnique({
        where: { id },
        select: { id: true, clinicId: true, clinic: { select: { organizationId: true } } },
      });

      if (!cap) {
        throw new NotFoundError("ServiceCapability", id);
      }

      requireSameOrganization(tenant, cap.clinic.organizationId);

      await prisma.serviceCapability.update({
        where: { id },
        data: { isActive: false },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user!.id,
          organizationId: tenant.organizationId,
          action: "serviceCapability.deactivate",
          entityType: "ServiceCapability",
          entityId: id,
          metadata: { clinicId: cap.clinicId },
        },
      });

      return reply.send({ success: true, message: "Service capability deactivated" });
    }
  );
};

export default serviceCapabilityRoutes;
