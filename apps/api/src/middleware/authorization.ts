import { FastifyInstance } from "fastify";
import { prisma } from "../infrastructure/prisma.js";
import { ForbiddenError, UnauthorizedError } from "../lib/error.js";
import { type AuthenticatedRequest } from "./auth.js";

export interface AuthorizationInput {
  permission: string;
  organizationId?: string;
  clinicId?: string;
  branchId?: string;
}

export async function requirePermission(
  req: AuthenticatedRequest,
  input: AuthorizationInput
): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError("Authentication required");
  }

  const memberships = await prisma.organizationMembership.findMany({
    where: {
      userId: req.user.id,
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

  if (memberships.length === 0) {
    throw new ForbiddenError("User has no active memberships");
  }

  const hasPermission = memberships.some((membership) => {
    const permission = membership.role.permissions.find(
      (rp) =>
        rp.permission.resource + ":" + rp.permission.action === input.permission
    );
    if (!permission) {
      return false;
    }

    if (input.organizationId && membership.organizationId !== input.organizationId) {
      return false;
    }

    if (input.clinicId && membership.clinicId !== input.clinicId) {
      return false;
    }

    if (input.branchId && membership.branchId !== input.branchId) {
      return false;
    }

    return true;
  });

  if (!hasPermission) {
    throw new ForbiddenError(
      `Insufficient permissions for: ${input.permission}`
    );
  }
}

export function registerAuthorizationMiddleware(
  app: FastifyInstance,
  getInput: (request: unknown) => AuthorizationInput
): void {
  app.addHook("preHandler", async (request) => {
    const req = request as unknown as AuthenticatedRequest;
    const input = getInput(request);
    await requirePermission(req, input);
  });
}

export default registerAuthorizationMiddleware;
