import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { requireTenant, requireSameOrganization, type TenantRequest } from "../tenant/context.js";
import { requirePermission } from "../middleware/authorization.js";
import { NotFoundError, ConflictError, ForbiddenError } from "../lib/error.js";

const CreateMembershipInputSchema = Type.Object({
  userId: Type.String({ format: "uuid" }),
  organizationId: Type.String({ format: "uuid" }),
  roleId: Type.String({ format: "uuid" }),
  clinicId: Type.Optional(Type.String({ format: "uuid" })),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
});

const UpdateMembershipInputSchema = Type.Object({
  roleId: Type.Optional(Type.String({ format: "uuid" })),
  clinicId: Type.Optional(Type.String({ format: "uuid" })),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
  status: Type.Optional(Type.Enum({ ACTIVE: "ACTIVE", INACTIVE: "INACTIVE" })),
});

const MembershipResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  userId: Type.String({ format: "uuid" }),
  organizationId: Type.String({ format: "uuid" }),
  roleId: Type.String({ format: "uuid" }),
  roleName: Type.String(),
  clinicId: Type.Optional(Type.String({ format: "uuid" })),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
  status: Type.String(),
  createdAt: Type.String({ format: "date-time" }),
  updatedAt: Type.String({ format: "date-time" }),
});

const MembershipListResponseSchema = Type.Object({
  memberships: Type.Array(MembershipResponseSchema),
  meta: Type.Object({
    page: Type.Number(),
    limit: Type.Number(),
    total: Type.Number(),
    totalPages: Type.Number(),
  }),
});

const membershipRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    "/api/v1/memberships",
    {
      schema: {
        body: CreateMembershipInputSchema,
        response: {
          201: MembershipResponseSchema,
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
        const { organizationId, roleId } = request.body as {
          organizationId: string;
          roleId: string;
        };

        requireSameOrganization(tenant, organizationId);

        // Prevent privilege escalation: cannot assign a role with more permissions than your own
        const requesterMembership = await prisma.organizationMembership.findFirst({
          where: {
            userId: req.user!.id,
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

        const targetRole = await prisma.role.findUnique({
          where: { id: roleId },
          include: {
            permissions: {
              include: {
                permission: true,
              },
            },
          },
        });

        if (!targetRole) {
          throw new NotFoundError("Role", roleId);
        }

        if (requesterMembership) {
          const requesterPerms = new Set(
            requesterMembership.role.permissions.map(
              (rp) => `${rp.permission.resource}:${rp.permission.action}`
            )
          );
          const targetPerms = targetRole.permissions.map(
            (rp) => `${rp.permission.resource}:${rp.permission.action}`
          );
          const hasEscalation = targetPerms.some((p) => !requesterPerms.has(p));
          if (hasEscalation) {
            throw new ForbiddenError("Cannot assign a role with permissions you do not possess");
          }
        }

        await requirePermission(req, { permission: "membership:create", organizationId });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const { userId, organizationId, roleId, clinicId, branchId } = request.body as {
        userId: string;
        organizationId: string;
        roleId: string;
        clinicId?: string;
        branchId?: string;
      };

      const existing = await prisma.organizationMembership.findUnique({
        where: { userId_organizationId: { userId, organizationId } },
        select: { id: true },
      });

      if (existing) {
        throw new ConflictError("User already has a membership in this organization");
      }

      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) {
        throw new NotFoundError("User", userId);
      }

      const [membership, auditLogEntry] = await prisma.$transaction([
        prisma.organizationMembership.create({
          data: {
            userId,
            organizationId,
            roleId,
            ...(clinicId ? { clinicId } : {}),
            ...(branchId ? { branchId } : {}),
            status: "ACTIVE",
          },
          include: {
            role: { select: { name: true } },
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId,
            action: "membership.create",
            entityType: "Membership",
            entityId: "",
            metadata: { userId, organizationId, roleId, clinicId, branchId },
          },
        }),
      ]);

      await prisma.auditLog.update({
        where: { id: auditLogEntry.id },
        data: { entityId: membership.id },
      });

      return reply.status(201).send({
        id: membership.id,
        userId: membership.userId,
        organizationId: membership.organizationId,
        roleId: membership.roleId,
        roleName: membership.role.name,
        clinicId: membership.clinicId ?? undefined,
        branchId: membership.branchId ?? undefined,
        status: membership.status,
        createdAt: membership.createdAt.toISOString(),
        updatedAt: membership.updatedAt.toISOString(),
      });
    }
  );

  app.get(
    "/api/v1/memberships",
    {
      schema: {
        response: {
          200: MembershipListResponseSchema,
          401: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          403: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        const tenant = requireTenant(req.tenant);
        await requirePermission(req, { permission: "membership:read", organizationId: tenant.organizationId });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);

      const memberships = await prisma.organizationMembership.findMany({
        where: {
          organizationId: tenant.organizationId,
        },
        include: {
          role: { select: { name: true } },
        },
      });

      return reply.send({
        memberships: memberships.map((m) => ({
          id: m.id,
          userId: m.userId,
          organizationId: m.organizationId,
          roleId: m.roleId,
          roleName: m.role.name,
          clinicId: m.clinicId ?? undefined,
          branchId: m.branchId ?? undefined,
          status: m.status,
          createdAt: m.createdAt.toISOString(),
          updatedAt: m.updatedAt.toISOString(),
        })),
        meta: {
          page: 1,
          limit: memberships.length,
          total: memberships.length,
          totalPages: 1,
        },
      });
    }
  );

  app.get(
    "/api/v1/memberships/:id",
    {
      schema: {
        params: Type.Object({ id: Type.String({ format: "uuid" }) }),
        response: {
          200: MembershipResponseSchema,
          401: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          403: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
          404: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        const tenant = requireTenant(req.tenant);
        await requirePermission(req, { permission: "membership:read", organizationId: tenant.organizationId });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const membership = await prisma.organizationMembership.findFirst({
        where: {
          id,
          organizationId: tenant.organizationId,
        },
        include: {
          role: { select: { name: true } },
        },
      });

      if (!membership) {
        throw new NotFoundError("Membership", id);
      }

      return reply.send({
        id: membership.id,
        userId: membership.userId,
        organizationId: membership.organizationId,
        roleId: membership.roleId,
        roleName: membership.role.name,
        clinicId: membership.clinicId ?? undefined,
        branchId: membership.branchId ?? undefined,
        status: membership.status,
        createdAt: membership.createdAt.toISOString(),
        updatedAt: membership.updatedAt.toISOString(),
      });
    }
  );

  app.put(
    "/api/v1/memberships/:id",
    {
      schema: {
        params: Type.Object({ id: Type.String({ format: "uuid" }) }),
        body: UpdateMembershipInputSchema,
        response: {
          200: MembershipResponseSchema,
          400: Type.Object({ error: Type.String(), message: Type.String(), statusCode: Type.Number() }),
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
        const { roleId } = request.body as { roleId?: string };

        const membership = await prisma.organizationMembership.findFirst({
          where: {
            id,
            organizationId: tenant.organizationId,
          },
        });

        if (!membership) {
          throw new NotFoundError("Membership", id);
        }

        // Prevent self-role-modification
        if (membership.userId === req.user!.id && roleId !== undefined) {
          throw new ForbiddenError("Cannot modify your own role assignment");
        }

        // Prevent privilege escalation on role change
        if (roleId) {
          const requesterMembership = await prisma.organizationMembership.findFirst({
            where: {
              userId: req.user!.id,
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

          const targetRole = await prisma.role.findUnique({
            where: { id: roleId },
            include: {
              permissions: {
                include: {
                  permission: true,
                },
              },
            },
          });

          if (!targetRole) {
            throw new NotFoundError("Role", roleId);
          }

          if (requesterMembership) {
            const requesterPerms = new Set(
              requesterMembership.role.permissions.map(
                (rp) => `${rp.permission.resource}:${rp.permission.action}`
              )
            );
            const targetPerms = targetRole.permissions.map(
              (rp) => `${rp.permission.resource}:${rp.permission.action}`
            );
            const hasEscalation = targetPerms.some((p) => !requesterPerms.has(p));
            if (hasEscalation) {
              throw new ForbiddenError("Cannot assign a role with permissions you do not possess");
            }
          }
        }

        await requirePermission(req, { permission: "membership:update", organizationId: tenant.organizationId });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };
      const { roleId, clinicId, branchId, status } = request.body as {
        roleId?: string;
        clinicId?: string;
        branchId?: string;
        status?: string;
      };

      const membership = await prisma.organizationMembership.findFirst({
        where: {
          id,
          organizationId: tenant.organizationId,
        },
      });

      if (!membership) {
        throw new NotFoundError("Membership", id);
      }

      if (roleId) {
        const role = await prisma.role.findUnique({ where: { id: roleId } });
        if (!role) {
          throw new NotFoundError("Role", roleId);
        }
      }

      const updateData: Record<string, unknown> = {};
      if (roleId !== undefined) updateData.roleId = roleId;
      if (clinicId !== undefined) updateData.clinicId = clinicId;
      if (branchId !== undefined) updateData.branchId = branchId;
      if (status !== undefined) updateData.status = status;

      const [updated] = await prisma.$transaction([
        prisma.organizationMembership.update({
          where: { id },
          data: updateData as Parameters<typeof prisma.organizationMembership.update>[0]["data"],
          include: {
            role: { select: { name: true } },
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: tenant.userId,
            organizationId: tenant.organizationId,
            action: "membership.update",
            entityType: "Membership",
            entityId: id,
            metadata: { updatedFields: { roleId, clinicId, branchId, status } },
          },
        }),
      ]);

      return reply.send({
        id: updated.id,
        userId: updated.userId,
        organizationId: updated.organizationId,
        roleId: updated.roleId,
        roleName: updated.role.name,
        clinicId: updated.clinicId ?? undefined,
        branchId: updated.branchId ?? undefined,
        status: updated.status,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      });
    }
  );

  app.delete(
    "/api/v1/memberships/:id",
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

        const membership = await prisma.organizationMembership.findFirst({
          where: {
            id,
            organizationId: tenant.organizationId,
          },
        });

        if (!membership) {
          throw new NotFoundError("Membership", id);
        }

        // Prevent self-removal
        if (membership.userId === req.user!.id) {
          throw new ForbiddenError("Cannot remove your own membership");
        }

        // Protect last administrator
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

        const isLastAdmin = adminMemberships.length === 1 && adminMemberships[0]?.userId === membership.userId;
        if (isLastAdmin) {
          throw new ForbiddenError("Cannot remove the last administrator from the organization");
        }

        await requirePermission(req, { permission: "membership:delete", organizationId: tenant.organizationId });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const membership = await prisma.organizationMembership.findFirst({
        where: {
          id,
          organizationId: tenant.organizationId,
        },
      });

      if (!membership) {
        throw new NotFoundError("Membership", id);
      }

      await prisma.$transaction([
        prisma.organizationMembership.update({
          where: { id },
          data: { status: "INACTIVE" },
        }),
        prisma.auditLog.create({
          data: {
            userId: tenant.userId,
            organizationId: tenant.organizationId,
            action: "membership.delete",
            entityType: "Membership",
            entityId: id,
            metadata: { deactivatedAt: new Date().toISOString() },
          },
        }),
      ]);

      return reply.send({
        success: true,
        message: "Membership deactivated",
      });
    }
  );
};

export default membershipRoutes;
