import { prisma } from "../infrastructure/prisma.js";
import { UnauthorizedError, ForbiddenError } from "../lib/error.js";

// ============================================================
// Tenant context — PHASE 04 + PHASE 05
//
// Security contract:
// - The effective tenant comes from server-validated context, never from
//   client-trusted organizationId/clinicId/branchId values.
// - Authentication comes from JWT (PHASE 05), not from x-organization-id.
// - x-organization-id is tenant context only, never a credential.
// - The server validates that the authenticated user is a member of
//   the organization specified in x-organization-id.
// ============================================================

export interface TenantContext {
  organizationId: string;
  clinicId?: string;
  branchId?: string;
  userId: string;
  userEmail: string;
}

export interface TenantRequest {
  tenant: TenantContext | null;
  user: {
    id: string;
    email: string;
    status: string;
  } | null;
}

/**
 * Resolve and validate the tenant context from the request.
 * Requires an authenticated user (set by auth middleware).
 * Validates that the user is a member of the organization
 * specified in x-organization-id header.
 *
 * Returns null when no organization context is available (e.g. bootstrap
 * endpoints that create the first organization).
 *
 * Throws UnauthorizedError when the organizationId header is present but
 * invalid/inactive or the user is not a member.
 */
export async function resolveTenant(
  orgIdHeader: string | undefined,
  user: { id: string; email: string; status: string } | null
): Promise<TenantContext | null> {
  if (!user) {
    return null;
  }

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

  // Verify user is a member of this organization
  const membership = await prisma.organizationMembership.findFirst({
    where: {
      userId: user.id,
      organizationId: orgIdHeader,
      status: "ACTIVE",
    },
    select: {
      id: true,
      clinicId: true,
      branchId: true,
    },
  });

  if (!membership) {
    throw new UnauthorizedError(
      `User is not a member of organization: ${orgIdHeader}`,
    );
  }

  return {
    organizationId: organization.id,
    ...(membership.clinicId ? { clinicId: membership.clinicId } : {}),
    ...(membership.branchId ? { branchId: membership.branchId } : {}),
    userId: user.id,
    userEmail: user.email,
  };
}

/**
 * Require a valid tenant context. Throws UnauthorizedError if no tenant
 * is resolved. Use this on endpoints that must operate within an
 * organization.
 */
export function requireTenant(tenant: TenantContext | null): TenantContext {
  if (!tenant) {
    throw new UnauthorizedError(
      "Missing tenant context. Provide x-organization-id header and valid authentication."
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
      "Resource does not belong to the requesting organization"
    );
  }
}
