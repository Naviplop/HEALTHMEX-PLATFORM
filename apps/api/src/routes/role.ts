import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { requireTenant, type TenantRequest } from "../tenant/context.js";
import { requirePermission } from "../middleware/authorization.js";
import { NotFoundError, ConflictError } from "../lib/error.js";

const CreateRoleInputSchema = Type.Object({
  name: Type.String({ minLength: 1, maxLength: 100 }),
  description: Type.Optional(Type.String({ maxLength: 500 })),
  permissionIds: Type.Optional(Type.Array(Type.String({ format: "uuid" }))),
});

const UpdateRoleInputSchema = Type.Object({
  name: Type.Optional(Type.String({ minLength: 1, maxLength: 100 })),
  description: Type.Optional(Type.String({ maxLength: 500 })),
});

const RoleResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  name: Type.String(),
  description: Type.Optional(Type.String()),
  permissions: Type.Array(
    Type.Object({
      id: Type.String({ format: "uuid" }),
      name: Type.String(),
      resource: Type.String(),
      action: Type.String(),
    })
  ),
  createdAt: Type.String({ format: "date-time" }),
  updatedAt: Type.String({ format: "date-time" }),
});

const RoleListResponseSchema = Type.Object({
  roles: Type.Array(RoleResponseSchema),
  meta: Type.Object({
    page: Type.Number(),
    limit: Type.Number(),
    total: Type.Number(),
    totalPages: Type.Number(),
  }),
});

const roleRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    "/api/v1/roles",
    {
      schema: {
        body: CreateRoleInputSchema,
        response: {
          201: RoleResponseSchema,
          400: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          401: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          403: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          409: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        const tenant = requireTenant(req.tenant);
        await requirePermission(req, { permission: "role:create", organizationId: tenant.organizationId });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      requireTenant(req.tenant);
      const { name, description, permissionIds } = request.body as {
        name: string;
        description?: string;
        permissionIds?: string[];
      };

      const existing = await prisma.role.findUnique({ where: { name } });
      if (existing) {
        throw new ConflictError(`Role with name "${name}" already exists`);
      }

      const data: Record<string, unknown> = { name };
      if (description !== undefined) data.description = description;
      if (permissionIds && permissionIds.length > 0) {
        data.permissions = {
          create: permissionIds.map((pid) => ({ permissionId: pid })),
        };
      }

      const [role, auditLogEntry] = await prisma.$transaction([
        prisma.role.create({
          data: data as Parameters<typeof prisma.role.create>[0]["data"],
          include: {
            permissions: {
              include: { permission: true },
            },
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: req.tenant!.organizationId,
            action: "role.create",
            entityType: "Role",
            entityId: "",
            metadata: { name, description },
          },
        }),
      ]);

      await prisma.auditLog.update({
        where: { id: auditLogEntry.id },
        data: { entityId: role.id },
      });

      return reply.status(201).send({
        id: role.id,
        name: role.name,
        description: role.description ?? undefined,
        permissions: role.permissions.map((rp) => ({
          id: rp.permission.id,
          name: rp.permission.name,
          resource: rp.permission.resource,
          action: rp.permission.action,
        })),
        createdAt: role.createdAt.toISOString(),
        updatedAt: role.updatedAt.toISOString(),
      });
    }
  );

  app.get(
    "/api/v1/roles",
    {
      schema: {
        response: {
          200: RoleListResponseSchema,
          401: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          403: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        requireTenant(req.tenant);
        await requirePermission(req, { permission: "role:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      requireTenant(req.tenant);

      const roles = await prisma.role.findMany({
        include: {
          permissions: {
            include: { permission: true },
          },
        },
      });

      return reply.send({
        roles: roles.map((r) => ({
          id: r.id,
          name: r.name,
          description: r.description ?? undefined,
          permissions: r.permissions.map((rp) => ({
            id: rp.permission.id,
            name: rp.permission.name,
            resource: rp.permission.resource,
            action: rp.permission.action,
          })),
          createdAt: r.createdAt.toISOString(),
          updatedAt: r.updatedAt.toISOString(),
        })),
        meta: {
          page: 1,
          limit: roles.length,
          total: roles.length,
          totalPages: 1,
        },
      });
    }
  );

  app.get(
    "/api/v1/roles/:id",
    {
      schema: {
        params: Type.Object({ id: Type.String({ format: "uuid" }) }),
        response: {
          200: RoleResponseSchema,
          401: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          403: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          404: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        requireTenant(req.tenant);
        await requirePermission(req, { permission: "role:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const role = await prisma.role.findUnique({
        where: { id },
        include: {
          permissions: {
            include: { permission: true },
          },
        },
      });

      if (!role) {
        throw new NotFoundError("Role", id);
      }

      return reply.send({
        id: role.id,
        name: role.name,
        description: role.description ?? undefined,
        permissions: role.permissions.map((rp) => ({
          id: rp.permission.id,
          name: rp.permission.name,
          resource: rp.permission.resource,
          action: rp.permission.action,
        })),
        createdAt: role.createdAt.toISOString(),
        updatedAt: role.updatedAt.toISOString(),
      });
    }
  );

  app.put(
    "/api/v1/roles/:id",
    {
      schema: {
        params: Type.Object({ id: Type.String({ format: "uuid" }) }),
        body: UpdateRoleInputSchema,
        response: {
          200: RoleResponseSchema,
          400: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          401: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          403: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          404: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        requireTenant(req.tenant);
        await requirePermission(req, { permission: "role:update" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      requireTenant(req.tenant);
      const { id } = request.params as { id: string };
      const { name, description } = request.body as {
        name?: string;
        description?: string;
      };

      const role = await prisma.role.findUnique({ where: { id } });
      if (!role) {
        throw new NotFoundError("Role", id);
      }

      if (name && name !== role.name) {
        const existing = await prisma.role.findUnique({ where: { name } });
        if (existing) {
          throw new ConflictError(`Role with name "${name}" already exists`);
        }
      }

      const updateData: Record<string, unknown> = {};
      if (name !== undefined) updateData.name = name;
      if (description !== undefined) updateData.description = description;

      const [updated] = await prisma.$transaction([
        prisma.role.update({
          where: { id },
          data: updateData as Parameters<typeof prisma.role.update>[0]["data"],
          include: {
            permissions: {
              include: { permission: true },
            },
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: req.tenant!.organizationId,
            action: "role.update",
            entityType: "Role",
            entityId: id,
            metadata: { updatedFields: { name, description } },
          },
        }),
      ]);

      return reply.send({
        id: updated.id,
        name: updated.name,
        description: updated.description ?? undefined,
        permissions: updated.permissions.map((rp) => ({
          id: rp.permission.id,
          name: rp.permission.name,
          resource: rp.permission.resource,
          action: rp.permission.action,
        })),
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      });
    }
  );

  app.delete(
    "/api/v1/roles/:id",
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
        await requirePermission(req, { permission: "role:delete" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const role = await prisma.role.findUnique({
        where: { id },
        include: { memberships: true },
      });

      if (!role) {
        throw new NotFoundError("Role", id);
      }

      if (role.memberships.length > 0) {
        throw new ConflictError(
          `Role "${role.name}" is assigned to ${role.memberships.length} membership(s). Remove assignments first.`
        );
      }

      await prisma.$transaction([
        prisma.role.delete({ where: { id } }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: req.tenant!.organizationId,
            action: "role.delete",
            entityType: "Role",
            entityId: id,
            metadata: { name: role.name },
          },
        }),
      ]);

      return reply.send({
        success: true,
        message: "Role deleted",
      });
    }
  );
};

export default roleRoutes;
