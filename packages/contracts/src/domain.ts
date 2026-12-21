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

// ============================================================
// ConsentRecord contracts (module D: Privacy & Consent Management)
// ============================================================

export const ConsentTypeSchema = Type.Enum({
  CITAS_CONTACTO: "CITAS_CONTACTO",
  DATOS_PERSONALES: "DATOS_PERSONALES",
  ACCESO_CLINICO: "ACCESO_CLINICO",
  CONSENTIMIENTO_INFORMADO: "CONSENTIMIENTO_INFORMADO",
});

export type ConsentType = Static<typeof ConsentTypeSchema>;

export const CreateConsentRecordInputSchema = Type.Object({
  patientId: Type.String({ format: "uuid" }),
  representativeId: Type.Optional(Type.String({ format: "uuid" })),
  type: ConsentTypeSchema,
  version: Type.String({ minLength: 1, maxLength: 100 }),
  granted: Type.Boolean(),
  ipAddress: Type.Optional(Type.String()),
  userAgent: Type.Optional(Type.String()),
});

export type CreateConsentRecordInput = Static<typeof CreateConsentRecordInputSchema>;

export const UpdateConsentRecordInputSchema = Type.Object({
  granted: Type.Optional(Type.Boolean()),
  withdrawnAt: Type.Optional(Type.String({ format: "date-time" })),
});

export type UpdateConsentRecordInput = Static<typeof UpdateConsentRecordInputSchema>;

export const ConsentRecordResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  patientId: Type.String({ format: "uuid" }),
  representativeId: Type.Optional(Type.String({ format: "uuid" })),
  userId: Type.Optional(Type.String({ format: "uuid" })),
  type: Type.String(),
  version: Type.String(),
  granted: Type.Boolean(),
  grantedAt: Type.String({ format: "date-time" }),
  withdrawnAt: Type.Optional(Type.String({ format: "date-time" })),
  ipAddress: Type.Optional(Type.String()),
  userAgent: Type.Optional(Type.String()),
  createdAt: Type.String({ format: "date-time" }),
});

export type ConsentRecordResponse = Static<typeof ConsentRecordResponseSchema>;

export const ConsentRecordListResponseSchema = Type.Object({
  consentRecords: Type.Array(ConsentRecordResponseSchema),
  meta: Type.Object({
    page: Type.Number(),
    limit: Type.Number(),
    total: Type.Number(),
    totalPages: Type.Number(),
  }),
});

export type ConsentRecordListResponse = Static<typeof ConsentRecordListResponseSchema>;

// ============================================================
// ServiceCapability contracts (module E: Clinical Safety)
// ============================================================

export const CreateServiceCapabilityInputSchema = Type.Object({
  clinicId: Type.String({ format: "uuid" }),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
  name: Type.String({ minLength: 1, maxLength: 255 }),
  description: Type.Optional(Type.String()),
  isActive: Type.Optional(Type.Boolean()),
});

export type CreateServiceCapabilityInput = Static<typeof CreateServiceCapabilityInputSchema>;

export const UpdateServiceCapabilityInputSchema = Type.Object({
  name: Type.Optional(Type.String({ minLength: 1, maxLength: 255 })),
  description: Type.Optional(Type.String()),
  isActive: Type.Optional(Type.Boolean()),
  clinicId: Type.Optional(Type.String({ format: "uuid" })),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
});

export type UpdateServiceCapabilityInput = Static<typeof UpdateServiceCapabilityInputSchema>;

export const ServiceCapabilityResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  clinicId: Type.String({ format: "uuid" }),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
  name: Type.String(),
  description: Type.Optional(Type.String()),
  isActive: Type.Boolean(),
  createdAt: Type.String({ format: "date-time" }),
  updatedAt: Type.String({ format: "date-time" }),
});

export type ServiceCapabilityResponse = Static<typeof ServiceCapabilityResponseSchema>;

export const ServiceCapabilityListResponseSchema = Type.Object({
  serviceCapabilities: Type.Array(ServiceCapabilityResponseSchema),
  meta: Type.Object({
    page: Type.Number(),
    limit: Type.Number(),
    total: Type.Number(),
    totalPages: Type.Number(),
  }),
});

export type ServiceCapabilityListResponse = Static<typeof ServiceCapabilityListResponseSchema>;

// ============================================================
// IntakeSubmission / IntakeResponse contracts (module F: Appointment Intake — schema only)
// ============================================================

export const IntakeStatusSchema = Type.Enum({
  PENDING: "PENDING",
  ASSESSED: "ASSESSED",
  REVIEWED: "REVIEWED",
  REFERRED: "REFERRED",
});

export type IntakeStatus = Static<typeof IntakeStatusSchema>;

export const CreateIntakeSubmissionInputSchema = Type.Object({
  patientId: Type.String({ format: "uuid" }),
  clinicId: Type.Optional(Type.String({ format: "uuid" })),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
  responses: Type.Optional(
    Type.Array(
      Type.Object({
        questionId: Type.String({ minLength: 1 }),
        answer: Type.Optional(Type.Unknown()),
      })
    )
  ),
});

export type CreateIntakeSubmissionInput = Static<typeof CreateIntakeSubmissionInputSchema>;

export const IntakeSubmissionResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  patientId: Type.String({ format: "uuid" }),
  clinicId: Type.Optional(Type.String({ format: "uuid" })),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
  submittedAt: Type.String({ format: "date-time" }),
  status: Type.String(),
  createdAt: Type.String({ format: "date-time" }),
  updatedAt: Type.String({ format: "date-time" }),
});

export type IntakeSubmissionResponse = Static<typeof IntakeSubmissionResponseSchema>;

export const IntakeResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  submissionId: Type.String({ format: "uuid" }),
  questionId: Type.String(),
  answer: Type.Optional(Type.Unknown()),
  createdAt: Type.String({ format: "date-time" }),
});

export type IntakeResponse = Static<typeof IntakeResponseSchema>;

// ============================================================
// ClinicalSafetyRule contracts (module E: Clinical Safety)
// ============================================================

export const CreateClinicalSafetyRuleInputSchema = Type.Object({
  name: Type.String({ minLength: 1, maxLength: 255 }),
  version: Type.String({ minLength: 1, maxLength: 100 }),
  approvedBy: Type.String({ minLength: 1 }),
  approvedAt: Type.String({ format: "date-time" }),
  isActive: Type.Optional(Type.Boolean()),
  definition: Type.Record(Type.String(), Type.Unknown()),
});

export type CreateClinicalSafetyRuleInput = Static<typeof CreateClinicalSafetyRuleInputSchema>;

export const UpdateClinicalSafetyRuleInputSchema = Type.Object({
  name: Type.Optional(Type.String({ minLength: 1, maxLength: 255 })),
  version: Type.Optional(Type.String({ minLength: 1, maxLength: 100 })),
  approvedBy: Type.Optional(Type.String({ minLength: 1 })),
  approvedAt: Type.Optional(Type.String({ format: "date-time" })),
  isActive: Type.Optional(Type.Boolean()),
  definition: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
});

export type UpdateClinicalSafetyRuleInput = Static<typeof UpdateClinicalSafetyRuleInputSchema>;

export const ClinicalSafetyRuleResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  name: Type.String(),
  version: Type.String(),
  approvedBy: Type.String(),
  approvedAt: Type.String({ format: "date-time" }),
  isActive: Type.Boolean(),
  definition: Type.Record(Type.String(), Type.Unknown()),
  createdAt: Type.String({ format: "date-time" }),
  updatedAt: Type.String({ format: "date-time" }),
});

export type ClinicalSafetyRuleResponse = Static<typeof ClinicalSafetyRuleResponseSchema>;

// ============================================================
// SafetyAssessment contracts (module E: Clinical Safety)
// ============================================================

export const TriageResultSchema = Type.Enum({
  RED: "RED",
  YELLOW: "YELLOW",
  GREEN: "GREEN",
});

export type TriageResult = Static<typeof TriageResultSchema>;

export const CreateSafetyAssessmentInputSchema = Type.Object({
  submissionId: Type.String({ format: "uuid" }),
  result: TriageResultSchema,
  ruleVersion: Type.String({ minLength: 1 }),
  notes: Type.Optional(Type.String()),
});

export type CreateSafetyAssessmentInput = Static<typeof CreateSafetyAssessmentInputSchema>;

export const SafetyAssessmentResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  submissionId: Type.String({ format: "uuid" }),
  result: Type.String(),
  assessedAt: Type.String({ format: "date-time" }),
  ruleVersion: Type.String(),
  notes: Type.Optional(Type.String()),
  createdAt: Type.String({ format: "date-time" }),
});

export type SafetyAssessmentResponse = Static<typeof SafetyAssessmentResponseSchema>;

// ============================================================
// HumanReview contracts (module E: Clinical Safety)
// ============================================================

export const CreateHumanReviewInputSchema = Type.Object({
  assessmentId: Type.String({ format: "uuid" }),
  reviewerId: Type.String({ format: "uuid" }),
  outcome: Type.Optional(Type.String()),
});

export type CreateHumanReviewInput = Static<typeof CreateHumanReviewInputSchema>;

export const HumanReviewResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  assessmentId: Type.String({ format: "uuid" }),
  reviewerId: Type.String({ format: "uuid" }),
  reviewedAt: Type.String({ format: "date-time" }),
  outcome: Type.Optional(Type.String()),
  createdAt: Type.String({ format: "date-time" }),
});

export type HumanReviewResponse = Static<typeof HumanReviewResponseSchema>;

// ============================================================
// ReferralRecord contracts (module E: Clinical Safety)
// ============================================================

export const ReferralTypeSchema = Type.Enum({
  URGENCIA_EXTERNA: "URGENCIA_EXTERNA",
  ESPECIALIDAD: "ESPECIALIDAD",
  OTRO: "OTRO",
});

export type ReferralType = Static<typeof ReferralTypeSchema>;

export const CreateReferralRecordInputSchema = Type.Object({
  assessmentId: Type.String({ format: "uuid" }),
  referralType: ReferralTypeSchema,
  destination: Type.Optional(Type.String()),
  notes: Type.Optional(Type.String()),
});

export type CreateReferralRecordInput = Static<typeof CreateReferralRecordInputSchema>;

export const ReferralRecordResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  assessmentId: Type.String({ format: "uuid" }),
  referralType: Type.String(),
  destination: Type.Optional(Type.String()),
  referredAt: Type.String({ format: "date-time" }),
  notes: Type.Optional(Type.String()),
  createdAt: Type.String({ format: "date-time" }),
});

export type ReferralRecordResponse = Static<typeof ReferralRecordResponseSchema>;

// ============================================================
// VisitorSession contracts (visitor session for public portal/widget)
// ============================================================

export const CreateVisitorSessionInputSchema = Type.Object({
  organizationId: Type.Optional(Type.String({ format: "uuid" })),
  clinicId: Type.Optional(Type.String({ format: "uuid" })),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
  ttlSeconds: Type.Optional(Type.Number({ minimum: 60, maximum: 86400 })),
});

export type CreateVisitorSessionInput = Static<typeof CreateVisitorSessionInputSchema>;

export const VisitorSessionResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  sessionId: Type.String(),
  organizationId: Type.Optional(Type.String({ format: "uuid" })),
  clinicId: Type.Optional(Type.String({ format: "uuid" })),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
  expiresAt: Type.String({ format: "date-time" }),
  isActive: Type.Boolean(),
  createdAt: Type.String({ format: "date-time" }),
});

export type VisitorSessionResponse = Static<typeof VisitorSessionResponseSchema>;