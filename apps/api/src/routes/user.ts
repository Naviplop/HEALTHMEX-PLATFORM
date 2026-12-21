import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { requireTenant, requireSameOrganization, type TenantRequest } from "../tenant/context.js";
import { requirePermission } from "../middleware/authorization.js";
import { NotFoundError, ConflictError, ForbiddenError } from "../lib/error.js";
import { hashPassword } from "../lib/password.js";

const CreateUserInputSchema = Type.Object({
  email: Type.String({ format: "email", minLength: 1 }),
  password: Type.String({ minLength: 8 }),
  organizationId: Type.String({ format: "uuid" }),
  roleId: Type.String({ format: "uuid" }),
  clinicId: Type.Optional(Type.String({ format: "uuid" })),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
});

const UpdateUserInputSchema = Type.Object({
  email: Type.Optional(Type.String({ format: "email", minLength: 1 })),
  status: Type.Optional(Type.Enum({ ACTIVE: "ACTIVE", INACTIVE: "INACTIVE" })),
  password: Type.Optional(Type.String({ minLength: 8 })),
});

const UserResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  email: Type.String(),
  status: Type.String(),
  lastLoginAt: Type.Optional(Type.String({ format: "date-time" })),
  createdAt: Type.String({ format: "date-time" }),
  updatedAt: Type.String({ format: "date-time" }),
});

const UserListResponseSchema = Type.Object({
  users: Type.Array(UserResponseSchema),
  meta: Type.Object({
    page: Type.Number(),
    limit: Type.Number(),
    total: Type.Number(),
    totalPages: Type.Number(),
  }),
});

const userRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    "/api/v1/users",
    {
      schema: {
        body: CreateUserInputSchema,
        response: {
          201: UserResponseSchema,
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
        const { organizationId } = request.body as { organizationId: string };
        requireSameOrganization(tenant, organizationId);
        await requirePermission(req, { permission: "user:create", organizationId });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const { email, password, organizationId, roleId, clinicId, branchId } = request.body as {
        email: string;
        password: string;
        organizationId: string;
        roleId: string;
        clinicId?: string;
        branchId?: string;
      };

      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        throw new ConflictError(`User with email "${email}" already exists`);
      }

      const passwordHash = await hashPassword(password);

      const [user, auditLogEntry] = await prisma.$transaction([
        prisma.user.create({
          data: {
            email,
            passwordHash,
            status: "ACTIVE",
          },
          select: {
            id: true,
            email: true,
            status: true,
            lastLoginAt: true,
            createdAt: true,
            updatedAt: true,
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId,
            action: "user.create",
            entityType: "User",
            entityId: "",
            metadata: { email, organizationId, roleId, clinicId, branchId },
          },
        }),
      ]);

      await prisma.organizationMembership.create({
        data: {
          userId: user.id,
          organizationId,
          roleId,
          ...(clinicId ? { clinicId } : {}),
          ...(branchId ? { branchId } : {}),
          status: "ACTIVE",
        },
      });

      await prisma.auditLog.update({
        where: { id: auditLogEntry.id },
        data: { entityId: user.id },
      });

      return reply.status(201).send(user);
    }
  );

  app.get(
    "/api/v1/users",
    {
      schema: {
        response: {
          200: UserListResponseSchema,
          401: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          403: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        const tenant = requireTenant(req.tenant);
        await requirePermission(req, { permission: "user:read", organizationId: tenant.organizationId });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);

      const memberships = await prisma.organizationMembership.findMany({
        where: {
          organizationId: tenant.organizationId,
          status: "ACTIVE",
        },
        select: { userId: true },
      });

      const userIds = memberships.map((m) => m.userId);

      const users = await prisma.user.findMany({
        where: {
          id: { in: userIds },
        },
        select: {
          id: true,
          email: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      return reply.send({
        users,
        meta: {
          page: 1,
          limit: users.length,
          total: users.length,
          totalPages: 1,
        },
      });
    }
  );

  app.get(
    "/api/v1/users/:id",
    {
      schema: {
        params: Type.Object({ id: Type.String({ format: "uuid" }) }),
        response: {
          200: UserResponseSchema,
          401: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          403: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          404: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        const tenant = requireTenant(req.tenant);
        await requirePermission(req, { permission: "user:read", organizationId: tenant.organizationId });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const membership = await prisma.organizationMembership.findFirst({
        where: {
          userId: id,
          organizationId: tenant.organizationId,
          status: "ACTIVE",
        },
      });

      if (!membership) {
        throw new ForbiddenError("User does not belong to your organization");
      }

      const user = await prisma.user.findUnique({
        where: { id },
        select: {
          id: true,
          email: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!user) {
        throw new NotFoundError("User", id);
      }

      return reply.send(user);
    }
  );

  app.put(
    "/api/v1/users/:id",
    {
      schema: {
        params: Type.Object({ id: Type.String({ format: "uuid" }) }),
        body: UpdateUserInputSchema,
        response: {
          200: UserResponseSchema,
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
        const tenant = requireTenant(req.tenant);
        const { id } = request.params as { id: string };

        const membership = await prisma.organizationMembership.findFirst({
          where: {
            userId: id,
            organizationId: tenant.organizationId,
            status: "ACTIVE",
          },
        });

        if (!membership) {
          throw new ForbiddenError("User does not belong to your organization");
        }

        // Prevent self-escalation: a user cannot modify their own role
        if (id === req.user!.id) {
          const body = request.body as { status?: string; roleId?: string };
          if (body.roleId !== undefined) {
            throw new ForbiddenError("Cannot modify your own role assignment");
          }
        }

        await requirePermission(req, { permission: "user:update", organizationId: tenant.organizationId });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };
      const { email, status, password } = request.body as {
        email?: string;
        status?: string;
        password?: string;
      };

      const membership = await prisma.organizationMembership.findFirst({
        where: {
          userId: id,
          organizationId: tenant.organizationId,
          status: "ACTIVE",
        },
      });

      if (!membership) {
        throw new ForbiddenError("User does not belong to your organization");
      }

      const user = await prisma.user.findUnique({ where: { id } });
      if (!user) {
        throw new NotFoundError("User", id);
      }

      if (email && email !== user.email) {
        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) {
          throw new ConflictError(`User with email "${email}" already exists`);
        }
      }

      const data: Record<string, unknown> = {};
      if (email !== undefined) data.email = email;
      if (status !== undefined) data.status = status;
      if (password !== undefined) {
        data.passwordHash = await hashPassword(password);
      }

      const [updated] = await prisma.$transaction([
        prisma.user.update({
          where: { id },
          data,
          select: {
            id: true,
            email: true,
            status: true,
            lastLoginAt: true,
            createdAt: true,
            updatedAt: true,
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: tenant.userId,
            organizationId: tenant.organizationId,
            action: "user.update",
            entityType: "User",
            entityId: id,
            metadata: { updatedFields: { email, status } },
          },
        }),
      ]);

      return reply.send(updated);
    }
  );

  app.delete(
    "/api/v1/users/:id",
    {
      schema: {
        params: Type.Object({ id: Type.String({ format: "uuid" }) }),
        response: {
          200: Type.Object({ success: Type.Boolean(), message: Type.String() }),
          401: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          403: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          404: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        const tenant = requireTenant(req.tenant);
        const { id } = request.params as { id: string };

        // Prevent self-deletion
        if (id === req.user!.id) {
          throw new ForbiddenError("Cannot deactivate your own account");
        }

        const membership = await prisma.organizationMembership.findFirst({
          where: {
            userId: id,
            organizationId: tenant.organizationId,
            status: "ACTIVE",
          },
        });

        if (!membership) {
          throw new ForbiddenError("User does not belong to your organization");
        }

        // Protect last administrator: check if this is the only admin in the org
        const adminMemberships = await prisma.organizationMembership.findMany({
          where: {
            organizationId: tenant.organizationId,
            status: "ACTIVE",
          },
          include: {
            role: {
              include: {
                permissions: {
                  include: {
                    permission: true,
                  },
                },
              },
            },
          },
        });

        const isLastAdmin = adminMemberships.length === 1 && adminMemberships[0]?.userId === id;
        if (isLastAdmin) {
          throw new ForbiddenError("Cannot deactivate the last administrator in the organization");
        }

        await requirePermission(req, { permission: "user:delete", organizationId: tenant.organizationId });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const membership = await prisma.organizationMembership.findFirst({
        where: {
          userId: id,
          organizationId: tenant.organizationId,
          status: "ACTIVE",
        },
      });

      if (!membership) {
        throw new ForbiddenError("User does not belong to your organization");
      }

      const user = await prisma.user.findUnique({ where: { id } });
      if (!user) {
        throw new NotFoundError("User", id);
      }

      await prisma.$transaction([
        prisma.user.update({
          where: { id },
          data: { status: "INACTIVE" },
        }),
        prisma.organizationMembership.updateMany({
          where: { userId: id },
          data: { status: "INACTIVE" },
        }),
        prisma.auditLog.create({
          data: {
            userId: tenant.userId,
            organizationId: tenant.organizationId,
            action: "user.delete",
            entityType: "User",
            entityId: id,
            metadata: { deactivatedAt: new Date().toISOString() },
          },
        }),
      ]);

      return reply.send({
        success: true,
        message: "User deactivated",
      });
    }
  );
};

export default userRoutes;
