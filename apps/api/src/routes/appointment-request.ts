import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { AppointmentStatus } from "@prisma/client";
import { requireTenant, requireSameOrganization, type TenantRequest } from "../tenant/context.js";
import { requirePermission } from "../middleware/authorization.js";
import { NotFoundError, ForbiddenError, ValidationError } from "../lib/error.js";

// ============================================================
// AppointmentRequest contracts — PHASE 08
// Solicitudes de citas y gestión de recepción
//
// Estados de la cita:
//   PENDING  -> CONFIRMED / REJECTED / CANCELLED  (solo recepción confirma)
//   CONFIRMED -> COMPLETED / CANCELLED
// El asistente nunca confirma; solo recepción puede confirmar.
// ============================================================

const AppointmentParamsSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
});

const AppointmentListQuerySchema = Type.Object({
  page: Type.Optional(Type.String()),
  limit: Type.Optional(Type.String()),
  patientId: Type.Optional(Type.String({ format: "uuid" })),
  clinicId: Type.Optional(Type.String({ format: "uuid" })),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
  status: Type.Optional(Type.String()),
});

const AppointmentRequestRoutes: FastifyPluginAsync = async (app) => {
  // -----------------------------------------------------------
  // POST /api/v1/appointment-requests — Create appointment request (PENDING)
  // -----------------------------------------------------------
  app.post(
    "/api/v1/appointment-requests",
    {
      schema: {
        body: Type.Object({
          patientId: Type.String({ format: "uuid" }),
          clinicId: Type.String({ format: "uuid" }),
          branchId: Type.Optional(Type.String({ format: "uuid" })),
          requestedDateTime: Type.String({ format: "date-time" }),
          reason: Type.Optional(Type.String()),
          notes: Type.Optional(Type.String()),
        }),
        response: {
          201: Type.Object({
            id: Type.String({ format: "uuid" }),
            patientId: Type.String({ format: "uuid" }),
            clinicId: Type.String({ format: "uuid" }),
            branchId: Type.Optional(Type.String({ format: "uuid" })),
            requestedDateTime: Type.String({ format: "date-time" }),
            status: Type.String(),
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
        await requirePermission(req, { permission: "appointmentRequest:create" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const {
        patientId,
        clinicId,
        branchId,
        requestedDateTime,
        reason,
        notes,
      } = request.body as {
        patientId: string;
        clinicId: string;
        branchId?: string;
        requestedDateTime: string;
        reason?: string;
        notes?: string;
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

      // Verify clinic belongs to tenant's organization
      const clinic = await prisma.clinic.findUnique({
        where: { id: clinicId },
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
        if (!branch || branch.organizationId !== tenant.organizationId || branch.clinicId !== clinicId) {
          throw new ForbiddenError("Branch does not belong to the requesting organization or clinic");
        }
      }

      const requestedAt = new Date(requestedDateTime);
      if (isNaN(requestedAt.getTime())) {
        throw new ValidationError("Invalid requestedDateTime");
      }

      const appointment = await prisma.appointmentRequest.create({
        data: {
          patientId,
          clinicId,
          ...(branchId ? { branchId } : {}),
          requestedDateTime: requestedAt,
          status: AppointmentStatus.PENDING,
          ...(reason ? { reason } : {}),
          ...(notes ? { notes } : {}),
          createdById: req.user!.id,
        },
        select: {
          id: true,
          patientId: true,
          clinicId: true,
          branchId: true,
          requestedDateTime: true,
          status: true,
          createdAt: true,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user!.id,
          organizationId: tenant.organizationId,
          action: "appointmentRequest.create",
          entityType: "AppointmentRequest",
          entityId: appointment.id,
          metadata: { patientId, clinicId, branchId, requestedDateTime: requestedAt.toISOString(), status: "PENDING" },
        },
      });

      return reply.status(201).send(appointment);
    }
  );

  // -----------------------------------------------------------
  // GET /api/v1/appointment-requests — List appointment requests (tenant-scoped)
  // -----------------------------------------------------------
  app.get(
    "/api/v1/appointment-requests",
    {
      schema: {
        querystring: AppointmentListQuerySchema,
        response: {
          200: Type.Object({
            appointmentRequests: Type.Array(
              Type.Object({
                id: Type.String({ format: "uuid" }),
                patientId: Type.String({ format: "uuid" }),
                clinicId: Type.String({ format: "uuid" }),
                branchId: Type.Optional(Type.String({ format: "uuid" })),
                requestedDateTime: Type.String({ format: "date-time" }),
                status: Type.String(),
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
        await requirePermission(req, { permission: "appointmentRequest:read" });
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
        branchId?: string;
        status?: string;
      };
      const page = Math.max(1, parseInt(query.page ?? "1", 10));
      const limit = Math.min(100, Math.max(1, parseInt(query.limit ?? "20", 10)));

      const where: any = {
        clinic: { organizationId: tenant.organizationId },
        patient: { deletedAt: null },
      };
      if (query.patientId) where.patientId = query.patientId;
      if (query.clinicId) where.clinicId = query.clinicId;
      if (query.branchId) where.branchId = query.branchId;
      if (query.status) where.status = query.status;

      const [appointments, total] = await prisma.$transaction([
        prisma.appointmentRequest.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { requestedDateTime: "asc" },
          select: {
            id: true,
            patientId: true,
            clinicId: true,
            branchId: true,
            requestedDateTime: true,
            status: true,
            createdAt: true,
          },
        }),
        prisma.appointmentRequest.count({ where }),
      ]);

      return reply.send({
        appointmentRequests: appointments,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    }
  );

  // -----------------------------------------------------------
  // GET /api/v1/appointment-requests/:id — Get appointment request by ID
  // -----------------------------------------------------------
  app.get(
    "/api/v1/appointment-requests/:id",
    {
      schema: {
        params: AppointmentParamsSchema,
        response: {
          200: Type.Object({
            id: Type.String({ format: "uuid" }),
            patientId: Type.String({ format: "uuid" }),
            clinicId: Type.String({ format: "uuid" }),
            branchId: Type.Optional(Type.String({ format: "uuid" })),
            requestedDateTime: Type.String({ format: "date-time" }),
            status: Type.String(),
            reason: Type.Optional(Type.String()),
            notes: Type.Optional(Type.String()),
            createdById: Type.String({ format: "uuid" }),
            confirmedById: Type.Optional(Type.String({ format: "uuid" })),
            confirmedAt: Type.Optional(Type.String({ format: "date-time" })),
            cancelledAt: Type.Optional(Type.String({ format: "date-time" })),
            cancellationReason: Type.Optional(Type.String()),
            createdAt: Type.String({ format: "date-time" }),
            updatedAt: Type.String({ format: "date-time" }),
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
        await requirePermission(req, { permission: "appointmentRequest:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const appointment = await prisma.appointmentRequest.findUnique({
        where: { id },
        select: {
          id: true,
          patientId: true,
          clinicId: true,
          branchId: true,
          requestedDateTime: true,
          status: true,
          reason: true,
          notes: true,
          createdById: true,
          confirmedById: true,
          confirmedAt: true,
          cancelledAt: true,
          cancellationReason: true,
          createdAt: true,
          updatedAt: true,
          clinic: { select: { organizationId: true } },
          patient: { select: { organizationId: true } },
        },
      });

      if (!appointment) {
        throw new NotFoundError("AppointmentRequest", id);
      }

      requireSameOrganization(tenant, appointment.clinic.organizationId);

      return reply.send(appointment);
    }
  );

  // -----------------------------------------------------------
  // PATCH /api/v1/appointment-requests/:id/confirm — Confirm (recepción only)
  //   PENDING -> CONFIRMED. Assistant never confirms.
  // -----------------------------------------------------------
  app.patch(
    "/api/v1/appointment-requests/:id/confirm",
    {
      schema: {
        params: AppointmentParamsSchema,
        body: Type.Object({
          notes: Type.Optional(Type.String()),
        }),
        response: {
          200: Type.Object({
            id: Type.String({ format: "uuid" }),
            status: Type.String(),
            confirmedById: Type.Optional(Type.String({ format: "uuid" })),
            confirmedAt: Type.Optional(Type.String({ format: "date-time" })),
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
        await requirePermission(req, { permission: "appointmentRequest:confirm" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };
      const { notes } = request.body as { notes?: string };

      const appointment = await prisma.appointmentRequest.findUnique({
        where: { id },
        select: {
          id: true,
          status: true,
          clinic: { select: { organizationId: true } },
          patient: { select: { organizationId: true } },
        },
      });

      if (!appointment) {
        throw new NotFoundError("AppointmentRequest", id);
      }

      requireSameOrganization(tenant, appointment.clinic.organizationId);

      if (appointment.status !== AppointmentStatus.PENDING) {
        throw new ValidationError(`Cannot confirm appointment with status ${appointment.status}. Only PENDING appointments can be confirmed.`);
      }

      const confirmed = await prisma.appointmentRequest.update({
        where: { id },
        data: {
          status: AppointmentStatus.CONFIRMED,
          confirmedById: req.user!.id,
          confirmedAt: new Date(),
          ...(notes ? { notes } : {}),
        },
        select: {
          id: true,
          status: true,
          confirmedById: true,
          confirmedAt: true,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user!.id,
          organizationId: tenant.organizationId,
          action: "appointmentRequest.confirm",
          entityType: "AppointmentRequest",
          entityId: id,
          metadata: { previousStatus: appointment.status, newStatus: "CONFIRMED", confirmedBy: req.user!.id },
        },
      });

      return reply.send(confirmed);
    }
  );

  // -----------------------------------------------------------
  // PATCH /api/v1/appointment-requests/:id/reject — Reject
  //   PENDING -> REJECTED
  // -----------------------------------------------------------
  app.patch(
    "/api/v1/appointment-requests/:id/reject",
    {
      schema: {
        params: AppointmentParamsSchema,
        body: Type.Object({
          reason: Type.Optional(Type.String()),
        }),
        response: {
          200: Type.Object({
            id: Type.String({ format: "uuid" }),
            status: Type.String(),
            cancellationReason: Type.Optional(Type.String()),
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
        await requirePermission(req, { permission: "appointmentRequest:reject" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };
      const { reason } = request.body as { reason?: string };

      const appointment = await prisma.appointmentRequest.findUnique({
        where: { id },
        select: {
          id: true,
          status: true,
          clinic: { select: { organizationId: true } },
          patient: { select: { organizationId: true } },
        },
      });

      if (!appointment) {
        throw new NotFoundError("AppointmentRequest", id);
      }

      requireSameOrganization(tenant, appointment.clinic.organizationId);

      if (appointment.status !== AppointmentStatus.PENDING) {
        throw new ValidationError(`Cannot reject appointment with status ${appointment.status}. Only PENDING appointments can be rejected.`);
      }

      const rejected = await prisma.appointmentRequest.update({
        where: { id },
        data: {
          status: AppointmentStatus.REJECTED,
          ...(reason ? { cancellationReason: reason } : {}),
        },
        select: {
          id: true,
          status: true,
          cancellationReason: true,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user!.id,
          organizationId: tenant.organizationId,
          action: "appointmentRequest.reject",
          entityType: "AppointmentRequest",
          entityId: id,
          metadata: { previousStatus: appointment.status, newStatus: "REJECTED", reason },
        },
      });

      return reply.send(rejected);
    }
  );

  // -----------------------------------------------------------
  // PATCH /api/v1/appointment-requests/:id/cancel — Cancel
  //   PENDING -> CANCELLED, CONFIRMED -> CANCELLED
  // -----------------------------------------------------------
  app.patch(
    "/api/v1/appointment-requests/:id/cancel",
    {
      schema: {
        params: AppointmentParamsSchema,
        body: Type.Object({
          reason: Type.Optional(Type.String()),
        }),
        response: {
          200: Type.Object({
            id: Type.String({ format: "uuid" }),
            status: Type.String(),
            cancelledAt: Type.Optional(Type.String({ format: "date-time" })),
            cancellationReason: Type.Optional(Type.String()),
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
        await requirePermission(req, { permission: "appointmentRequest:cancel" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };
      const { reason } = request.body as { reason?: string };

      const appointment = await prisma.appointmentRequest.findUnique({
        where: { id },
        select: {
          id: true,
          status: true,
          clinic: { select: { organizationId: true } },
          patient: { select: { organizationId: true } },
        },
      });

      if (!appointment) {
        throw new NotFoundError("AppointmentRequest", id);
      }

      requireSameOrganization(tenant, appointment.clinic.organizationId);

      if (appointment.status !== AppointmentStatus.PENDING && appointment.status !== AppointmentStatus.CONFIRMED) {
        throw new ValidationError(`Cannot cancel appointment with status ${appointment.status}. Only PENDING or CONFIRMED appointments can be cancelled.`);
      }

      const cancelled = await prisma.appointmentRequest.update({
        where: { id },
        data: {
          status: AppointmentStatus.CANCELLED,
          cancelledAt: new Date(),
          ...(reason ? { cancellationReason: reason } : {}),
        },
        select: {
          id: true,
          status: true,
          cancelledAt: true,
          cancellationReason: true,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user!.id,
          organizationId: tenant.organizationId,
          action: "appointmentRequest.cancel",
          entityType: "AppointmentRequest",
          entityId: id,
          metadata: { previousStatus: appointment.status, newStatus: "CANCELLED", reason },
        },
      });

      return reply.send(cancelled);
    }
  );
};

export default AppointmentRequestRoutes;
