import { Type, Static } from "@sinclair/typebox";

// ============================================================
// Organization contracts
// ============================================================

export const CreateOrganizationInputSchema = Type.Object({
  name: Type.String({ minLength: 1, maxLength: 255 }),
});

export type CreateOrganizationInput = Static<typeof CreateOrganizationInputSchema>;

export const UpdateOrganizationInputSchema = Type.Object({
  name: Type.Optional(Type.String({ minLength: 1, maxLength: 255 })),
  status: Type.Optional(Type.Enum({ ACTIVE: "ACTIVE", INACTIVE: "INACTIVE", SUSPENDED: "SUSPENDED" })),
});

export type UpdateOrganizationInput = Static<typeof UpdateOrganizationInputSchema>;

export const OrganizationResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  name: Type.String(),
  status: Type.String(),
  createdAt: Type.String({ format: "date-time" }),
  updatedAt: Type.String({ format: "date-time" }),
  deletedAt: Type.Optional(Type.String({ format: "date-time" })),
});

export type OrganizationResponse = Static<typeof OrganizationResponseSchema>;

export const OrganizationListResponseSchema = Type.Object({
  organizations: Type.Array(OrganizationResponseSchema),
  meta: Type.Object({
    page: Type.Number(),
    limit: Type.Number(),
    total: Type.Number(),
    totalPages: Type.Number(),
  }),
});

export type OrganizationListResponse = Static<typeof OrganizationListResponseSchema>;

// ============================================================
// Clinic contracts
// ============================================================

export const CreateClinicInputSchema = Type.Object({
  organizationId: Type.String({ format: "uuid" }),
  name: Type.String({ minLength: 1, maxLength: 255 }),
});

export type CreateClinicInput = Static<typeof CreateClinicInputSchema>;

export const UpdateClinicInputSchema = Type.Object({
  name: Type.Optional(Type.String({ minLength: 1, maxLength: 255 })),
  status: Type.Optional(Type.Enum({ ACTIVE: "ACTIVE", INACTIVE: "INACTIVE" })),
});

export type UpdateClinicInput = Static<typeof UpdateClinicInputSchema>;

export const ClinicResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  organizationId: Type.String({ format: "uuid" }),
  name: Type.String(),
  status: Type.String(),
  createdAt: Type.String({ format: "date-time" }),
  updatedAt: Type.String({ format: "date-time" }),
  deletedAt: Type.Optional(Type.String({ format: "date-time" })),
});

export type ClinicResponse = Static<typeof ClinicResponseSchema>;

export const ClinicListResponseSchema = Type.Object({
  clinics: Type.Array(ClinicResponseSchema),
  meta: Type.Object({
    page: Type.Number(),
    limit: Type.Number(),
    total: Type.Number(),
    totalPages: Type.Number(),
  }),
});

export type ClinicListResponse = Static<typeof ClinicListResponseSchema>;

// ============================================================
// Branch contracts
// ============================================================

export const CreateBranchInputSchema = Type.Object({
  clinicId: Type.String({ format: "uuid" }),
  organizationId: Type.String({ format: "uuid" }),
  name: Type.String({ minLength: 1, maxLength: 255 }),
});

export type CreateBranchInput = Static<typeof CreateBranchInputSchema>;

export const UpdateBranchInputSchema = Type.Object({
  name: Type.Optional(Type.String({ minLength: 1, maxLength: 255 })),
  status: Type.Optional(Type.Enum({ ACTIVE: "ACTIVE", INACTIVE: "INACTIVE" })),
});

export type UpdateBranchInput = Static<typeof UpdateBranchInputSchema>;

export const BranchResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  clinicId: Type.String({ format: "uuid" }),
  organizationId: Type.String({ format: "uuid" }),
  name: Type.String(),
  status: Type.String(),
  createdAt: Type.String({ format: "date-time" }),
  updatedAt: Type.String({ format: "date-time" }),
  deletedAt: Type.Optional(Type.String({ format: "date-time" })),
});

export type BranchResponse = Static<typeof BranchResponseSchema>;

export const BranchListResponseSchema = Type.Object({
  branches: Type.Array(BranchResponseSchema),
  meta: Type.Object({
    page: Type.Number(),
    limit: Type.Number(),
    total: Type.Number(),
    totalPages: Type.Number(),
  }),
});

export type BranchListResponse = Static<typeof BranchListResponseSchema>;

// ============================================================
// Error contracts
// ============================================================

export const TenantErrorSchema = Type.Object({
  error: Type.String(),
  message: Type.String(),
  statusCode: Type.Number(),
  tenantViolation: Type.Boolean(),
});

export type TenantError = Static<typeof TenantErrorSchema>;

export const AuthorizationErrorSchema = Type.Object({
  error: Type.String(),
  message: Type.String(),
  statusCode: Type.Number(),
  requiredPermission: Type.Optional(Type.String()),
});

export type AuthorizationError = Static<typeof AuthorizationErrorSchema>;

export const NotFoundErrorSchema = Type.Object({
  error: Type.String(),
  message: Type.String(),
  statusCode: Type.Number(),
  resource: Type.String(),
  resourceId: Type.Optional(Type.String()),
});

export type NotFoundError = Static<typeof NotFoundErrorSchema>;

// ============================================================
// Tenant context
// ============================================================

export const TenantContextSchema = Type.Object({
  organizationId: Type.String({ format: "uuid" }),
  clinicId: Type.Optional(Type.String({ format: "uuid" })),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
});

export type TenantContext = Static<typeof TenantContextSchema>;