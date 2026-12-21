import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { IntakeStatus } from "@prisma/client";
import { requireTenant, requireSameOrganization, type TenantRequest } from "../tenant/context.js";
import { requirePermission } from "../middleware/authorization.js";
import { NotFoundError, ForbiddenError } from "../lib/error.js";

// ============================================================
// IntakeSubmission / IntakeResponse contracts — PHASE 07 (module F: schema only)
// Captura de cuestionario de admisión (intake) para triaje clínico
// ============================================================

const IntakeParamsSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
});

const IntakeListQuerySchema = Type.Object({
  page: Type.Optional(Type.String()),
  limit: Type.Optional(Type.String()),
  patientId: Type.Optional(Type.String({ format: "uuid" })),
  clinicId: Type.Optional(Type.String({ format: "uuid" })),
  status: Type.Optional(Type.String()),
});

const intakeRoutes: FastifyPluginAsync = async (app) => {
  // POST /api/v1/intake — Create intake submission with responses
  app.post(
    "/api/v1/intake",
    {
      schema: {
        body: Type.Object({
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
        }),
        response: {
          201: Type.Object({
            id: Type.String({ format: "uuid" }),
            patientId: Type.String({ format: "uuid" }),
            status: Type.String(),
            submittedAt: Type.String({ format: "date-time" }),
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
        await requirePermission(req, { permission: "intake:create" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { patientId, clinicId, branchId, responses } = request.body as {
        patientId: string;
        clinicId?: string;
        branchId?: string;
        responses?: Array<{ questionId: string; answer?: unknown }>;
      };

      // Verify patient belongs to tenant's organization
      const patient = await prisma.patient.findUnique({
        where: { id: patientId },
        select: { id: true, organizationId: true, deletedAt: true },
      });

      if (!patient || patient.deletedAt !== null) {
        throw new NotFoundError("Patient", patientId);
      }

      requireSameOrganization(tenant, patient.organizationId);

      // Verify clinic if provided
      let effectiveClinicId = clinicId;
      if (effectiveClinicId) {
        const clinic = await prisma.clinic.findUnique({
          where: { id: effectiveClinicId },
          select: { id: true, organizationId: true },
        });
        if (!clinic || clinic.organizationId !== tenant.organizationId) {
          throw new ForbiddenError("Clinic does not belong to the requesting organization");
        }
      } else if (tenant.clinicId) {
        effectiveClinicId = tenant.clinicId;
      }

      // Verify branch if provided
      if (branchId) {
        const branch = await prisma.branch.findUnique({
          where: { id: branchId },
          select: { id: true, organizationId: true, clinicId: true },
        });
        if (!branch || branch.organizationId !== tenant.organizationId || (effectiveClinicId && branch.clinicId !== effectiveClinicId)) {
          throw new ForbiddenError("Branch does not belong to the requesting organization or clinic");
        }
      }

      const [submission] = await prisma.$transaction([
        prisma.intakeSubmission.create({
          data: {
            patientId,
            ...(effectiveClinicId ? { clinicId: effectiveClinicId } : {}),
            ...(branchId ? { branchId } : {}),
            status: IntakeStatus.PENDING,
          },
          select: {
            id: true,
            patientId: true,
            clinicId: true,
            branchId: true,
            status: true,
            submittedAt: true,
            createdAt: true,
          },
        }),
      ]);

      // Create responses with the actual submission ID
      if (responses && responses.length > 0) {
        await prisma.intakeResponse.createMany({
          data: responses.map((r) => ({
            submissionId: submission.id,
            questionId: r.questionId,
            answer: r.answer as any,
          })),
        });
      }

      await prisma.auditLog.create({
        data: {
          userId: req.user!.id,
          organizationId: tenant.organizationId,
          action: "intake.create",
          entityType: "IntakeSubmission",
          entityId: submission.id,
          metadata: { patientId, clinicId: effectiveClinicId, branchId, responseCount: responses?.length ?? 0 },
        },
      });

      return reply.status(201).send(submission);
    }
  );

  // GET /api/v1/intake — List intake submissions (tenant-scoped)
  app.get(
    "/api/v1/intake",
    {
      schema: {
        querystring: IntakeListQuerySchema,
        response: {
          200: Type.Object({
            intakeSubmissions: Type.Array(
              Type.Object({
                id: Type.String({ format: "uuid" }),
                patientId: Type.String({ format: "uuid" }),
                clinicId: Type.Optional(Type.String({ format: "uuid" })),
                branchId: Type.Optional(Type.String({ format: "uuid" })),
                status: Type.String(),
                submittedAt: Type.String({ format: "date-time" }),
                createdAt: Type.String({ format: "date-time" }),
              })
            ),
            meta: Type.Object({
              page: Type.Number(),
              limit: Type.Number(),
              total: Type.Number(),
              totalPages: Type.Number(),
            }),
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
        await requirePermission(req, { permission: "intake:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const query = request.query as {
        page?: string;
        limit?: string;
        patientId?: string;
        clinicId?: string;
        status?: string;
      };
      const page = Math.max(1, parseInt(query.page ?? "1", 10));
      const limit = Math.min(100, Math.max(1, parseInt(query.limit ?? "20", 10)));

      const where: any = {
        patient: { organizationId: tenant.organizationId, deletedAt: null },
      };
      if (query.patientId) where.patientId = query.patientId;
      if (query.clinicId) where.clinicId = query.clinicId;
      if (query.status) where.status = query.status;

      const [submissions, total] = await prisma.$transaction([
        prisma.intakeSubmission.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { submittedAt: "desc" },
          select: {
            id: true,
            patientId: true,
            clinicId: true,
            branchId: true,
            submittedAt: true,
            status: true,
            createdAt: true,
            updatedAt: true,
          },
        }),
        prisma.intakeSubmission.count({ where }),
      ]);

      return reply.send({
        intakeSubmissions: submissions,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    }
  );

  // GET /api/v1/intake/:id — Get intake submission by ID with responses
  app.get(
    "/api/v1/intake/:id",
    {
      schema: {
        params: IntakeParamsSchema,
        response: {
          200: Type.Object({
            id: Type.String({ format: "uuid" }),
            patientId: Type.String({ format: "uuid" }),
            status: Type.String(),
            submittedAt: Type.String({ format: "date-time" }),
            responses: Type.Array(
              Type.Object({
                id: Type.String({ format: "uuid" }),
                questionId: Type.String(),
                answer: Type.Optional(Type.Unknown()),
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
        await requirePermission(req, { permission: "intake:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const submission = await prisma.intakeSubmission.findUnique({
        where: { id },
        select: {
          id: true,
          patientId: true,
          clinicId: true,
          branchId: true,
          status: true,
          submittedAt: true,
          createdAt: true,
          patient: { select: { organizationId: true } },
          responses: {
            select: { id: true, questionId: true, answer: true, createdAt: true },
            orderBy: { createdAt: "asc" },
          },
        },
      });

      if (!submission) {
        throw new NotFoundError("IntakeSubmission", id);
      }

      if (!submission.patient) {
        throw new NotFoundError("Patient", "submission.patient");
      }

      requireSameOrganization(tenant, submission.patient.organizationId);

      return reply.send(submission);
    }
  );
};

export default intakeRoutes;
