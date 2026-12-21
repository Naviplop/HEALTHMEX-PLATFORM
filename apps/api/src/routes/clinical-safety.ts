import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { TriageResult } from "@prisma/client";
import { requireTenant, requireSameOrganization, type TenantRequest } from "../tenant/context.js";
import { requirePermission } from "../middleware/authorization.js";
import { NotFoundError, ForbiddenError, ValidationError, ConflictError } from "../lib/error.js";
import {
  evaluateIntake,
  createSafetyAssessment,
  getResultDescription,
  getRecommendedAction,
} from "../lib/rule-engine.js";

// ============================================================
// Clinical Safety contracts — PHASE 07 (module E)
// ClinicalSafetyRule, SafetyAssessment, HumanReview, ReferralRecord
// Motor de reglas independiente del LLM. Triaje RED/YELLOW/GREEN.
// ============================================================

const RuleParamsSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
});

const clinicalSafetyRoutes: FastifyPluginAsync = async (app) => {
  // -----------------------------------------------------------
  // ClinicalSafetyRule CRUD
  // -----------------------------------------------------------

  // POST /api/v1/clinical-safety/rules — Create clinical safety rule
  app.post(
    "/api/v1/clinical-safety/rules",
    {
      schema: {
        body: Type.Object({
          name: Type.String({ minLength: 1, maxLength: 255 }),
          version: Type.String({ minLength: 1, maxLength: 100 }),
          approvedBy: Type.String({ minLength: 1 }),
          approvedAt: Type.String({ format: "date-time" }),
          isActive: Type.Optional(Type.Boolean()),
          definition: Type.Record(Type.String(), Type.Unknown()),
        }),
        response: {
          201: Type.Object({
            id: Type.String({ format: "uuid" }),
            name: Type.String(),
            version: Type.String(),
            approvedBy: Type.String(),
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
        await requirePermission(req, { permission: "clinicalSafetyRule:create" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { name, version, approvedBy, approvedAt, isActive, definition } = request.body as {
        name: string;
        version: string;
        approvedBy: string;
        approvedAt: string;
        isActive?: boolean;
        definition: Record<string, unknown>;
      };

      // Prevent duplicate active rule with same name+version
      const existing = await prisma.clinicalSafetyRule.findFirst({
        where: { name, version },
      });
      if (existing) {
        throw new ConflictError("A rule with this name and version already exists");
      }

      const rule = await prisma.clinicalSafetyRule.create({
        data: {
          name,
          version,
          approvedBy,
          approvedAt: new Date(approvedAt),
          isActive: isActive ?? true,
          definition: definition as any,
        },
        select: {
          id: true,
          name: true,
          version: true,
          approvedBy: true,
          approvedAt: true,
          isActive: true,
          createdAt: true,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user!.id,
          organizationId: tenant.organizationId,
          action: "clinicalSafetyRule.create",
          entityType: "ClinicalSafetyRule",
          entityId: rule.id,
          metadata: { name, version, isActive: rule.isActive },
        },
      });

      return reply.status(201).send(rule);
    }
  );

  // GET /api/v1/clinical-safety/rules — List clinical safety rules
  app.get(
    "/api/v1/clinical-safety/rules",
    {
      schema: {
        response: {
          200: Type.Object({
            rules: Type.Array(
              Type.Object({
                id: Type.String({ format: "uuid" }),
                name: Type.String(),
                version: Type.String(),
                approvedBy: Type.String(),
                isActive: Type.Boolean(),
                createdAt: Type.String({ format: "date-time" }),
              })
            ),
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
        await requirePermission(req, { permission: "clinicalSafetyRule:read" });
      },
    },
    async (_request, reply) => {
      const rules = await prisma.clinicalSafetyRule.findMany({
        orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
        select: {
          id: true,
          name: true,
          version: true,
          approvedBy: true,
          approvedAt: true,
          isActive: true,
          createdAt: true,
        },
      });

      return reply.send({ rules });
    }
  );

  // PUT /api/v1/clinical-safety/rules/:id — Update clinical safety rule
  app.put(
    "/api/v1/clinical-safety/rules/:id",
    {
      schema: {
        params: RuleParamsSchema,
        body: Type.Object({
          name: Type.Optional(Type.String({ minLength: 1, maxLength: 255 })),
          version: Type.Optional(Type.String({ minLength: 1, maxLength: 100 })),
          approvedBy: Type.Optional(Type.String({ minLength: 1 })),
          approvedAt: Type.Optional(Type.String({ format: "date-time" })),
          isActive: Type.Optional(Type.Boolean()),
          definition: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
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
        await requirePermission(req, { permission: "clinicalSafetyRule:update" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };
      const { name, version, approvedBy, approvedAt, isActive, definition } = request.body as {
        name?: string;
        version?: string;
        approvedBy?: string;
        approvedAt?: string;
        isActive?: boolean;
        definition?: Record<string, unknown>;
      };

      const rule = await prisma.clinicalSafetyRule.findUnique({
        where: { id },
        select: { id: true },
      });

      if (!rule) {
        throw new NotFoundError("ClinicalSafetyRule", id);
      }

      const data: Record<string, unknown> = {};
      if (name !== undefined) data.name = name;
      if (version !== undefined) data.version = version;
      if (approvedBy !== undefined) data.approvedBy = approvedBy;
      if (approvedAt !== undefined) data.approvedAt = new Date(approvedAt);
      if (isActive !== undefined) data.isActive = isActive;
      if (definition !== undefined) data.definition = definition as any;

      const updated = await prisma.clinicalSafetyRule.update({
        where: { id },
        data,
        select: { id: true, name: true, isActive: true, version: true },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user!.id,
          organizationId: tenant.organizationId,
          action: "clinicalSafetyRule.update",
          entityType: "ClinicalSafetyRule",
          entityId: id,
          metadata: data as any,
        },
      });

      return reply.send(updated);
    }
  );

  // -----------------------------------------------------------
  // SafetyAssessment — triage evaluation
  // -----------------------------------------------------------

  // POST /api/v1/clinical-safety/assessments — Evaluate intake and create assessment
  app.post(
    "/api/v1/clinical-safety/assessments",
    {
      schema: {
        body: Type.Object({
          submissionId: Type.String({ format: "uuid" }),
          result: Type.Enum({ RED: "RED", YELLOW: "YELLOW", GREEN: "GREEN" }),
          ruleVersion: Type.String({ minLength: 1 }),
          notes: Type.Optional(Type.String()),
        }),
        response: {
          201: Type.Object({
            id: Type.String({ format: "uuid" }),
            submissionId: Type.String({ format: "uuid" }),
            result: Type.String(),
            assessedAt: Type.String({ format: "date-time" }),
            ruleVersion: Type.String(),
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
        await requirePermission(req, { permission: "safetyAssessment:create" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { submissionId, result, ruleVersion, notes } = request.body as {
        submissionId: string;
        result: TriageResult;
        ruleVersion: string;
        notes?: string;
      };

      // Verify submission belongs to tenant's organization
      const submission = await prisma.intakeSubmission.findUnique({
        where: { id: submissionId },
        select: { id: true, patientId: true, patient: { select: { organizationId: true } } },
      });

      if (!submission) {
        throw new NotFoundError("IntakeSubmission", submissionId);
      }

      if (!submission.patient) {
        throw new NotFoundError("Patient", "submission.patient");
      }

      requireSameOrganization(tenant, submission.patient.organizationId);

      const assessment = await createSafetyAssessment(submissionId, result, ruleVersion, notes);

      // Update intake submission status to ASSESSED
      await prisma.intakeSubmission.update({
        where: { id: submissionId },
        data: { status: "ASSESSED" },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user!.id,
          organizationId: tenant.organizationId,
          action: "safetyAssessment.create",
          entityType: "SafetyAssessment",
          entityId: assessment.id,
          metadata: { submissionId, result, ruleVersion },
        },
      });

      return reply.status(201).send({
        id: assessment.id,
        submissionId: assessment.submissionId,
        result: assessment.result,
        assessedAt: assessment.assessedAt,
        ruleVersion: assessment.ruleVersion,
      });
    }
  );

  // POST /api/v1/clinical-safety/assessments/evaluate — Auto-evaluate intake using rule engine
  app.post(
    "/api/v1/clinical-safety/assessments/evaluate",
    {
      schema: {
        body: Type.Object({
          submissionId: Type.String({ format: "uuid" }),
          notes: Type.Optional(Type.String()),
        }),
        response: {
          200: Type.Object({
            assessmentId: Type.String({ format: "uuid" }),
            submissionId: Type.String({ format: "uuid" }),
            result: Type.String(),
            ruleVersion: Type.String(),
            description: Type.String(),
            recommendedAction: Type.String(),
            matchedRules: Type.Array(
              Type.Object({
                ruleId: Type.String(),
                name: Type.String(),
                result: Type.String(),
                priority: Type.Number(),
              })
            ),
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
        await requirePermission(req, { permission: "safetyAssessment:create" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { submissionId, notes } = request.body as {
        submissionId: string;
        notes?: string;
      };

      // Get submission with responses
      const submission = await prisma.intakeSubmission.findUnique({
        where: { id: submissionId },
        select: {
          id: true,
          patientId: true,
          patient: { select: { organizationId: true } },
          responses: { select: { questionId: true, answer: true } },
        },
      });

      if (!submission) {
        throw new NotFoundError("IntakeSubmission", submissionId);
      }

      if (!submission.patient) {
        throw new NotFoundError("Patient", "submission.patient");
      }

      requireSameOrganization(tenant, submission.patient.organizationId);

      // Build answers map from responses
      const answers: Record<string, unknown> = {};
      for (const resp of submission.responses) {
        answers[resp.questionId] = resp.answer;
      }

      // Evaluate using rule engine (independent of LLM)
      const evaluation = await evaluateIntake(answers, submissionId);

      // Persist assessment
      const assessment = await createSafetyAssessment(
        submissionId,
        evaluation.result,
        evaluation.ruleVersion,
        notes
      );

      // Update intake status
      await prisma.intakeSubmission.update({
        where: { id: submissionId },
        data: { status: "ASSESSED" },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user!.id,
          organizationId: tenant.organizationId,
          action: "safetyAssessment.evaluate",
          entityType: "SafetyAssessment",
          entityId: assessment.id,
          metadata: { submissionId, result: evaluation.result, ruleVersion: evaluation.ruleVersion },
        },
      });

      return reply.send({
        assessmentId: assessment.id,
        submissionId: assessment.submissionId,
        result: assessment.result,
        ruleVersion: assessment.ruleVersion,
        description: getResultDescription(assessment.result),
        recommendedAction: getRecommendedAction(assessment.result),
        matchedRules: evaluation.matchedRules,
      });
    }
  );

  // GET /api/v1/clinical-safety/assessments — List assessments (tenant-scoped)
  app.get(
    "/api/v1/clinical-safety/assessments",
    {
      schema: {
        response: {
          200: Type.Object({
            assessments: Type.Array(
              Type.Object({
                id: Type.String({ format: "uuid" }),
                submissionId: Type.String({ format: "uuid" }),
                result: Type.String(),
                assessedAt: Type.String({ format: "date-time" }),
                ruleVersion: Type.String(),
                createdAt: Type.String({ format: "date-time" }),
              })
            ),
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
        await requirePermission(req, { permission: "safetyAssessment:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);

      const assessments = await prisma.safetyAssessment.findMany({
        where: {
          submission: {
            patient: { organizationId: tenant.organizationId, deletedAt: null },
          },
        },
        orderBy: { assessedAt: "desc" },
        select: {
          id: true,
          submissionId: true,
          result: true,
          assessedAt: true,
          ruleVersion: true,
          createdAt: true,
        },
      });

      return reply.send({ assessments });
    }
  );

  // -----------------------------------------------------------
  // HumanReview — human escalation for YELLOW results
  // -----------------------------------------------------------

  // POST /api/v1/clinical-safety/reviews — Create human review
  app.post(
    "/api/v1/clinical-safety/reviews",
    {
      schema: {
        body: Type.Object({
          assessmentId: Type.String({ format: "uuid" }),
          reviewerId: Type.String({ format: "uuid" }),
          outcome: Type.Optional(Type.String()),
        }),
        response: {
          201: Type.Object({
            id: Type.String({ format: "uuid" }),
            assessmentId: Type.String({ format: "uuid" }),
            reviewerId: Type.String({ format: "uuid" }),
            reviewedAt: Type.String({ format: "date-time" }),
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
        await requirePermission(req, { permission: "humanReview:create" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { assessmentId, reviewerId, outcome } = request.body as {
        assessmentId: string;
        reviewerId: string;
        outcome?: string;
      };

      // Verify assessment belongs to tenant's organization
      const assessment = await prisma.safetyAssessment.findUnique({
        where: { id: assessmentId },
        select: {
          id: true,
          submission: { select: { patient: { select: { organizationId: true } } } },
        },
      });

      if (!assessment) {
        throw new NotFoundError("SafetyAssessment", assessmentId);
      }

      if (!assessment.submission.patient) {
        throw new NotFoundError("Patient", "assessment.submission.patient");
      }

      requireSameOrganization(tenant, assessment.submission.patient.organizationId);

      // Verify reviewer is a member of the organization
      const membership = await prisma.organizationMembership.findFirst({
        where: { userId: reviewerId, organizationId: tenant.organizationId, status: "ACTIVE" },
        select: { id: true },
      });
      if (!membership) {
        throw new ForbiddenError("Reviewer is not an active member of this organization");
      }

      const reviewData: Record<string, unknown> = {
        assessmentId,
        reviewerId,
      };
      if (outcome !== undefined) {
        reviewData.outcome = outcome;
      }

      const review = await prisma.humanReview.create({
        data: reviewData as never,
        select: {
          id: true,
          assessmentId: true,
          reviewerId: true,
          reviewedAt: true,
          createdAt: true,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user!.id,
          organizationId: tenant.organizationId,
          action: "humanReview.create",
          entityType: "HumanReview",
          entityId: review.id,
          metadata: { assessmentId, reviewerId, outcome },
        },
      });

      return reply.status(201).send(review);
    }
  );

  // GET /api/v1/clinical-safety/reviews — List human reviews (tenant-scoped)
  app.get(
    "/api/v1/clinical-safety/reviews",
    {
      schema: {
        response: {
          200: Type.Object({
            reviews: Type.Array(
              Type.Object({
                id: Type.String({ format: "uuid" }),
                assessmentId: Type.String({ format: "uuid" }),
                reviewerId: Type.String({ format: "uuid" }),
                reviewedAt: Type.String({ format: "date-time" }),
                outcome: Type.Optional(Type.String()),
              })
            ),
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
        await requirePermission(req, { permission: "humanReview:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);

      const reviews = await prisma.humanReview.findMany({
        where: {
          assessment: {
            submission: {
              patient: { organizationId: tenant.organizationId, deletedAt: null },
            },
          },
        },
        orderBy: { reviewedAt: "desc" },
        select: {
          id: true,
          assessmentId: true,
          reviewerId: true,
          reviewedAt: true,
          outcome: true,
        },
      });

      return reply.send({ reviews });
    }
  );

  // -----------------------------------------------------------
  // ReferralRecord — referral to external services (RED results)
  // -----------------------------------------------------------

  // POST /api/v1/clinical-safety/referrals — Create referral record
  app.post(
    "/api/v1/clinical-safety/referrals",
    {
      schema: {
        body: Type.Object({
          assessmentId: Type.String({ format: "uuid" }),
          referralType: Type.Enum({ URGENCIA_EXTERNA: "URGENCIA_EXTERNA", ESPECIALIDAD: "ESPECIALIDAD", OTRO: "OTRO" }),
          destination: Type.Optional(Type.String()),
          notes: Type.Optional(Type.String()),
        }),
        response: {
          201: Type.Object({
            id: Type.String({ format: "uuid" }),
            assessmentId: Type.String({ format: "uuid" }),
            referralType: Type.String(),
            referredAt: Type.String({ format: "date-time" }),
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
        await requirePermission(req, { permission: "referralRecord:create" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { assessmentId, referralType, destination, notes } = request.body as {
        assessmentId: string;
        referralType: "URGENCIA_EXTERNA" | "ESPECIALIDAD" | "OTRO";
        destination?: string;
        notes?: string;
      };

      // Verify assessment belongs to tenant's organization
      const assessment = await prisma.safetyAssessment.findUnique({
        where: { id: assessmentId },
        select: {
          id: true,
          result: true,
          submission: { select: { patient: { select: { organizationId: true } } } },
        },
      });

      if (!assessment) {
        throw new NotFoundError("SafetyAssessment", assessmentId);
      }

      if (!assessment.submission.patient) {
        throw new NotFoundError("Patient", "assessment.submission.patient");
      }

      requireSameOrganization(tenant, assessment.submission.patient.organizationId);

      // Referrals are only valid for RED results
      if (assessment.result !== "RED") {
        throw new ValidationError("Referral records can only be created for RED triage results");
      }

      // Update intake status to REFERRED
      const assessmentFull = await prisma.safetyAssessment.findUnique({
        where: { id: assessmentId },
        select: { submissionId: true },
      });

      await prisma.intakeSubmission.update({
        where: { id: assessmentFull!.submissionId },
        data: { status: "REFERRED" },
      });

      const referralData: Record<string, unknown> = {
        assessmentId,
        referralType,
      };
      if (destination !== undefined) {
        referralData.destination = destination;
      }
      if (notes !== undefined) {
        referralData.notes = notes;
      }

      const referral = await prisma.referralRecord.create({
        data: referralData as never,
        select: {
          id: true,
          assessmentId: true,
          referralType: true,
          destination: true,
          referredAt: true,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user!.id,
          organizationId: tenant.organizationId,
          action: "referralRecord.create",
          entityType: "ReferralRecord",
          entityId: referral.id,
          metadata: { assessmentId, referralType, destination },
        },
      });

      return reply.status(201).send(referral);
    }
  );

  // GET /api/v1/clinical-safety/referrals — List referrals (tenant-scoped)
  app.get(
    "/api/v1/clinical-safety/referrals",
    {
      schema: {
        response: {
          200: Type.Object({
            referrals: Type.Array(
              Type.Object({
                id: Type.String({ format: "uuid" }),
                assessmentId: Type.String({ format: "uuid" }),
                referralType: Type.String(),
                destination: Type.Optional(Type.String()),
                referredAt: Type.String({ format: "date-time" }),
              })
            ),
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
        await requirePermission(req, { permission: "referralRecord:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);

      const referrals = await prisma.referralRecord.findMany({
        where: {
          assessment: {
            submission: {
              patient: { organizationId: tenant.organizationId, deletedAt: null },
            },
          },
        },
        orderBy: { referredAt: "desc" },
        select: {
          id: true,
          assessmentId: true,
          referralType: true,
          destination: true,
          referredAt: true,
        },
      });

      return reply.send({ referrals });
    }
  );
};

export default clinicalSafetyRoutes;
