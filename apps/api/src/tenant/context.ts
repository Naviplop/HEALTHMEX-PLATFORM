import { prisma } from "../infrastructure/prisma.js";
import { UnauthorizedError, ForbiddenError } from "../lib/error.js";

// ============================================================
// Tenant context — PHASE 04
//
// Security contract:
// - The effective tenant comes from server-validated context, never from
//   client-trusted organizationId/clinicId/branchId values.
// - In development (no real auth yet), the client sends x-organization-id
//   and the server validates it against the database before accepting it.
// - In production, this header will be replaced by JWT/session validation.
// ============================================================

export interface TenantContext {
  organizationId: string;
  clinicId?: string;
  branchId?: string;
}

export interface TenantRequest {
  tenant: TenantContext | null;
}

/**
 * Resolve and validate the tenant context from the request.
 * Returns null when no organization context is available (e.g. bootstrap
 * endpoints that create the first organization).
 *
 * Throws UnauthorizedError when the organizationId header is present but
 * invalid/inactive.
 */
export async function resolveTenant(
  orgIdHeader: string | undefined,
): Promise<TenantContext | null> {
  if (!orgIdHeader) {
    return null;
  }

  const organization = await prisma.organization.findUnique({
    where: { id: orgIdHeader },
    select: { id: true, status: true, deletedAt: true },
  });

  if (!organization) {
    throw new UnauthorizedError(
      `Organization not found: ${orgIdHeader}`,
    );
  }

  if (organization.status !== "ACTIVE") {
    throw new UnauthorizedError(
      `Organization is not active: ${orgIdHeader} (status: ${organization.status})`,
    );
  }

  if (organization.deletedAt !== null) {
    throw new UnauthorizedError(
      `Organization has been deleted: ${orgIdHeader}`,
    );
  }

  return { organizationId: organization.id };
}

/**
 * Require a valid tenant context. Throws UnauthorizedError if no tenant
 * is resolved. Use this on endpoints that must operate within an
 * organization.
 */
export function requireTenant(tenant: TenantContext | null): TenantContext {
  if (!tenant) {
    throw new UnauthorizedError(
      "Missing tenant context. Provide x-organization-id header.",
    );
  }
  return tenant;
}

/**
 * Require that a resource belongs to the tenant's organization.
 * Throws ForbiddenError if the resource's organizationId does not match.
 */
export function requireSameOrganization(
  tenant: TenantContext,
  resourceOrganizationId: string | null | undefined,
): void {
  if (!resourceOrganizationId) {
    throw new ForbiddenError("Resource has no organization assignment");
  }
  if (resourceOrganizationId !== tenant.organizationId) {
    throw new ForbiddenError(
      "Resource does not belong to the requesting organization",
    );
  }
}