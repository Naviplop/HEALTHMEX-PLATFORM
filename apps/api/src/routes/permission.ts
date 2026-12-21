import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { requireTenant, type TenantRequest } from "../tenant/context.js";
import { requirePermission } from "../middleware/authorization.js";
import { NotFoundError, ConflictError } from "../lib/error.js";

const CreatePermissionInputSchema = Type.Object({
  name: Type.String({ minLength: 1, maxLength: 100 }),
  resource: Type.String({ minLength: 1, maxLength: 100 }),
  action: Type.String({ minLength: 1, maxLength: 100 }),
});

const UpdatePermissionInputSchema = Type.Object({
  name: Type.Optional(Type.String({ minLength: 1, maxLength: 100 })),
  resource: Type.Optional(Type.String({ minLength: 1, maxLength: 100 })),
  action: Type.Optional(Type.String({ minLength: 1, maxLength: 100 })),
});

const PermissionResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  name: Type.String(),
  resource: Type.String(),
  action: Type.String(),
  createdAt: Type.String({ format: "date-time" }),
});

const PermissionListResponseSchema = Type.Object({
  permissions: Type.Array(PermissionResponseSchema),
  meta: Type.Object({
    page: Type.Number(),
    limit: Type.Number(),
    total: Type.Number(),
    totalPages: Type.Number(),
  }),
});

const permissionRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    "/api/v1/permissions",
    {
      schema: {
        body: CreatePermissionInputSchema,
        response: {
          201: PermissionResponseSchema,
          400: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          401: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          403: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          409: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        requireTenant(req.tenant);
        await requirePermission(req, { permission: "permission:create" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      requireTenant(req.tenant);
      const { name, resource, action } = request.body as {
        name: string;
        resource: string;
        action: string;
      };

      const existing = await prisma.permission.findUnique({ where: { name } });
      if (existing) {
        throw new ConflictError(`Permission with name "${name}" already exists`);
      }

      const [permission, auditLogEntry] = await prisma.$transaction([
        prisma.permission.create({
          data: { name, resource, action },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: req.tenant!.organizationId,
            action: "permission.create",
            entityType: "Permission",
            entityId: "",
            metadata: { name, resource, action },
          },
        }),
      ]);

      await prisma.auditLog.update({
        where: { id: auditLogEntry.id },
        data: { entityId: permission.id },
      });

      return reply.status(201).send({
        id: permission.id,
        name: permission.name,
        resource: permission.resource,
        action: permission.action,
        createdAt: permission.createdAt.toISOString(),
      });
    }
  );

  app.get(
    "/api/v1/permissions",
    {
      schema: {
        response: {
          200: PermissionListResponseSchema,
          401: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          403: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        requireTenant(req.tenant);
        await requirePermission(req, { permission: "permission:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      requireTenant(req.tenant);

      const permissions = await prisma.permission.findMany();

      return reply.send({
        permissions: permissions.map((p) => ({
          id: p.id,
          name: p.name,
          resource: p.resource,
          action: p.action,
          createdAt: p.createdAt.toISOString(),
        })),
        meta: {
          page: 1,
          limit: permissions.length,
          total: permissions.length,
          totalPages: 1,
        },
      });
    }
  );

  app.get(
    "/api/v1/permissions/:id",
    {
      schema: {
        params: Type.Object({ id: Type.String({ format: "uuid" }) }),
        response: {
          200: PermissionResponseSchema,
          401: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          403: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          404: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        requireTenant(req.tenant);
        await requirePermission(req, { permission: "permission:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const permission = await prisma.permission.findUnique({ where: { id } });

      if (!permission) {
        throw new NotFoundError("Permission", id);
      }

      return reply.send({
        id: permission.id,
        name: permission.name,
        resource: permission.resource,
        action: permission.action,
        createdAt: permission.createdAt.toISOString(),
      });
    }
  );

  app.put(
    "/api/v1/permissions/:id",
    {
      schema: {
        params: Type.Object({ id: Type.String({ format: "uuid" }) }),
        body: UpdatePermissionInputSchema,
        response: {
          200: PermissionResponseSchema,
          400: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          401: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          403: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          404: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          409: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        requireTenant(req.tenant);
        await requirePermission(req, { permission: "permission:update" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      requireTenant(req.tenant);
      const { id } = request.params as { id: string };
      const { name, resource, action } = request.body as {
        name?: string;
        resource?: string;
        action?: string;
      };

      const permission = await prisma.permission.findUnique({ where: { id } });
      if (!permission) {
        throw new NotFoundError("Permission", id);
      }

      if (name && name !== permission.name) {
        const existing = await prisma.permission.findUnique({ where: { name } });
        if (existing) {
          throw new ConflictError(`Permission with name "${name}" already exists`);
        }
      }

      const [updated] = await prisma.$transaction([
        prisma.permission.update({
          where: { id },
          data: {
            ...(name !== undefined ? { name } : {}),
            ...(resource !== undefined ? { resource } : {}),
            ...(action !== undefined ? { action } : {}),
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: req.tenant!.organizationId,
            action: "permission.update",
            entityType: "Permission",
            entityId: id,
            metadata: { updatedFields: { name, resource, action } },
          },
        }),
      ]);

      return reply.send({
        id: updated.id,
        name: updated.name,
        resource: updated.resource,
        action: updated.action,
        createdAt: updated.createdAt.toISOString(),
      });
    }
  );

  app.delete(
    "/api/v1/permissions/:id",
    {
      schema: {
        params: Type.Object({ id: Type.String({ format: "uuid" }) }),
        response: {
          200: Type.Object({ success: Type.Boolean(), message: Type.String() }),
          401: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          403: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          404: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          409: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        requireTenant(req.tenant);
        await requirePermission(req, { permission: "permission:delete" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const permission = await prisma.permission.findUnique({
        where: { id },
        include: { roles: true },
      });

      if (!permission) {
        throw new NotFoundError("Permission", id);
      }

      if (permission.roles.length > 0) {
        throw new ConflictError(
          `Permission "${permission.name}" is assigned to ${permission.roles.length} role(s). Remove assignments first.`
        );
      }

      await prisma.$transaction([
        prisma.permission.delete({ where: { id } }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: req.tenant!.organizationId,
            action: "permission.delete",
            entityType: "Permission",
            entityId: id,
            metadata: { name: permission.name },
          },
        }),
      ]);

      return reply.send({
        success: true,
        message: "Permission deleted",
      });
    }
  );
};

export default permissionRoutes;
