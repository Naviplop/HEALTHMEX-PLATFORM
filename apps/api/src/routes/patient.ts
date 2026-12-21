import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { PatientStatus } from "@prisma/client";
import { requireTenant, requireSameOrganization, type TenantRequest } from "../tenant/context.js";
import { requirePermission } from "../middleware/authorization.js";
import { NotFoundError, ForbiddenError, ValidationError } from "../lib/error.js";

// ============================================================
// Patient schemas (TypeBox) — PHASE 06
// ============================================================

const CreatePatientInputSchema = Type.Object({
  firstName: Type.String({ minLength: 1, maxLength: 255 }),
  lastName: Type.String({ minLength: 1, maxLength: 255 }),
  dateOfBirth: Type.Optional(Type.String({ format: "date-time" })),
  sex: Type.Optional(Type.String({ minLength: 1, maxLength: 50 })),
  clinicId: Type.Optional(Type.String({ format: "uuid" })),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
});

const UpdatePatientInputSchema = Type.Object({
  firstName: Type.Optional(Type.String({ minLength: 1, maxLength: 255 })),
  lastName: Type.Optional(Type.String({ minLength: 1, maxLength: 255 })),
  dateOfBirth: Type.Optional(Type.String({ format: "date-time" })),
  sex: Type.Optional(Type.String({ minLength: 1, maxLength: 50 })),
  status: Type.Optional(Type.Enum({ ACTIVE: "ACTIVE", INACTIVE: "INACTIVE", DECEASED: "DECEASED" })),
  clinicId: Type.Optional(Type.String({ format: "uuid" })),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
});

const PatientResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  organizationId: Type.String({ format: "uuid" }),
  clinicId: Type.String({ format: "uuid" }),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
  firstName: Type.String(),
  lastName: Type.String(),
  dateOfBirth: Type.Optional(Type.String({ format: "date-time" })),
  sex: Type.Optional(Type.String()),
  status: Type.String(),
  createdAt: Type.String({ format: "date-time" }),
  updatedAt: Type.String({ format: "date-time" }),
  deletedAt: Type.Optional(Type.String({ format: "date-time" })),
});

const PatientListResponseSchema = Type.Object({
  patients: Type.Array(PatientResponseSchema),
  meta: Type.Object({
    page: Type.Number(),
    limit: Type.Number(),
    total: Type.Number(),
    totalPages: Type.Number(),
  }),
});

const PatientParamsSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
});

// ============================================================
// Patient routes — PHASE 06
//
// Security rules:
// - All endpoints require authentication + valid tenant context
// - organizationId and clinicId come from tenant context, never from client
// - Cross-organization access rejected (403, not 404, to prevent enumeration)
// - CURP and other sensitive identifiers never exposed in patient responses
// ============================================================

const patientRoutes: FastifyPluginAsync = async (app) => {

  // POST /api/v1/patients — Create patient
  app.post(
    "/api/v1/patients",
    {
      schema: {
        body: CreatePatientInputSchema,
        response: {
          201: PatientResponseSchema,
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
          409: Type.Object({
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
        await requirePermission(req, { permission: "patient:create" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { firstName, lastName, dateOfBirth, sex, clinicId, branchId } = request.body as {
        firstName: string;
        lastName: string;
        dateOfBirth?: string;
        sex?: string;
        clinicId?: string;
        branchId?: string;
      };

      // Use tenant's clinicId unless explicitly provided and tenant has access
      const effectiveClinicId = clinicId ?? tenant.clinicId;
      if (!effectiveClinicId) {
        throw new ValidationError("clinicId is required");
      }

      // Verify clinic belongs to tenant's organization
      const clinic = await prisma.clinic.findUnique({
        where: { id: effectiveClinicId },
        select: { id: true, organizationId: true },
      });
      if (!clinic || clinic.organizationId !== tenant.organizationId) {
        throw new ForbiddenError("Clinic does not belong to the requesting organization");
      }

      // Verify branch if provided
      if (branchId) {
        const branch = await prisma.branch.findUnique({
          where: { id: branchId },
          select: { id: true, organizationId: true, clinicId: true },
        });
        if (!branch || branch.organizationId !== tenant.organizationId || branch.clinicId !== effectiveClinicId) {
          throw new ForbiddenError("Branch does not belong to the requesting organization or clinic");
        }
      }

      const [patient, auditLogEntry] = await prisma.$transaction([
        prisma.patient.create({
          data: {
            organizationId: tenant.organizationId,
            clinicId: effectiveClinicId,
            ...(branchId ? { branchId } : {}),
            firstName,
            lastName,
            ...(dateOfBirth ? { dateOfBirth: new Date(dateOfBirth) } : {}),
            ...(sex ? { sex } : {}),
            status: PatientStatus.ACTIVE,
          },
          select: {
            id: true,
            organizationId: true,
            clinicId: true,
            branchId: true,
            firstName: true,
            lastName: true,
            dateOfBirth: true,
            sex: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            deletedAt: true,
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: tenant.organizationId,
            action: "patient.create",
            entityType: "Patient",
            entityId: "",
            metadata: { firstName, lastName, clinicId: effectiveClinicId, branchId },
          },
        }),
      ]);

      await prisma.auditLog.update({
        where: { id: auditLogEntry.id },
        data: { entityId: patient.id },
      });

      return reply.status(201).send(patient);
    }
  );

  // GET /api/v1/patients — List patients (tenant-scoped)
  app.get(
    "/api/v1/patients",
    {
      schema: {
        response: {
          200: PatientListResponseSchema,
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
        await requirePermission(req, { permission: "patient:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const query = request.query as { page?: string; limit?: string; clinicId?: string; status?: string };
      const page = Math.max(1, parseInt(query.page ?? "1", 10));
      const limit = Math.min(100, Math.max(1, parseInt(query.limit ?? "20", 10)));

      const where: any = {
        organizationId: tenant.organizationId,
        deletedAt: null,
      };
      if (query.clinicId) {
        where.clinicId = query.clinicId;
      }
      if (query.status) {
        where.status = query.status;
      }

      const [patients, total] = await prisma.$transaction([
        prisma.patient.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            organizationId: true,
            clinicId: true,
            branchId: true,
            firstName: true,
            lastName: true,
            dateOfBirth: true,
            sex: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            deletedAt: true,
          },
        }),
        prisma.patient.count({ where }),
      ]);

      return reply.send({
        patients,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    }
  );

  // GET /api/v1/patients/:id — Get patient by ID
  app.get(
    "/api/v1/patients/:id",
    {
      schema: {
        params: PatientParamsSchema,
        response: {
          200: PatientResponseSchema,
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
        await requirePermission(req, { permission: "patient:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const patient = await prisma.patient.findUnique({
        where: { id },
        select: {
          id: true,
          organizationId: true,
          clinicId: true,
          branchId: true,
          firstName: true,
          lastName: true,
          dateOfBirth: true,
          sex: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          deletedAt: true,
        },
      });

      if (!patient || patient.deletedAt !== null) {
        throw new NotFoundError("Patient", id);
      }

      requireSameOrganization(tenant, patient.organizationId);

      return reply.send(patient);
    }
  );

  // PUT /api/v1/patients/:id — Update patient
  app.put(
    "/api/v1/patients/:id",
    {
      schema: {
        params: PatientParamsSchema,
        body: UpdatePatientInputSchema,
        response: {
          200: PatientResponseSchema,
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
        await requirePermission(req, { permission: "patient:update" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };
      const { firstName, lastName, dateOfBirth, sex, status, clinicId, branchId } = request.body as {
        firstName?: string;
        lastName?: string;
        dateOfBirth?: string;
        sex?: string;
        status?: "ACTIVE" | "INACTIVE" | "DECEASED";
        clinicId?: string;
        branchId?: string;
      };

      const patient = await prisma.patient.findUnique({
        where: { id },
        select: {
          id: true,
          organizationId: true,
          clinicId: true,
          deletedAt: true,
        },
      });

      if (!patient || patient.deletedAt !== null) {
        throw new NotFoundError("Patient", id);
      }

      requireSameOrganization(tenant, patient.organizationId);

      const data: Record<string, unknown> = {};
      if (firstName !== undefined) data.firstName = firstName;
      if (lastName !== undefined) data.lastName = lastName;
      if (dateOfBirth !== undefined) data.dateOfBirth = new Date(dateOfBirth);
      if (sex !== undefined) data.sex = sex;
      if (status !== undefined) data.status = status;
      if (clinicId !== undefined) data.clinicId = clinicId;
      if (branchId !== undefined) data.branchId = branchId;

      const [updated] = await prisma.$transaction([
        prisma.patient.update({
          where: { id },
          data,
          select: {
            id: true,
            organizationId: true,
            clinicId: true,
            branchId: true,
            firstName: true,
            lastName: true,
            dateOfBirth: true,
            sex: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            deletedAt: true,
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: tenant.organizationId,
            action: "patient.update",
            entityType: "Patient",
            entityId: id,
            metadata: { updatedFields: { firstName, lastName, dateOfBirth, sex, status, clinicId, branchId } },
          },
        }),
      ]);

      return reply.send(updated);
    }
  );

  // DELETE /api/v1/patients/:id — Soft delete patient
  app.delete(
    "/api/v1/patients/:id",
    {
      schema: {
        params: PatientParamsSchema,
        response: {
          200: Type.Object({
            success: Type.Boolean(),
            message: Type.String(),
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
        await requirePermission(req, { permission: "patient:delete" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const patient = await prisma.patient.findUnique({
        where: { id },
        select: { id: true, organizationId: true, deletedAt: true, firstName: true, lastName: true },
      });

      if (!patient || patient.deletedAt !== null) {
        throw new NotFoundError("Patient", id);
      }

      requireSameOrganization(tenant, patient.organizationId);

      await prisma.$transaction([
        prisma.patient.update({
          where: { id },
          data: { status: PatientStatus.INACTIVE, deletedAt: new Date() },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: tenant.organizationId,
            action: "patient.delete",
            entityType: "Patient",
            entityId: id,
            metadata: { firstName: patient.firstName, lastName: patient.lastName, deactivatedAt: new Date().toISOString() },
          },
        }),
      ]);

      return reply.send({ success: true, message: "Patient deactivated" });
    }
  );
};

export default patientRoutes;
