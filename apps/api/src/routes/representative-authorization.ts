import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { requireTenant, requireSameOrganization, type TenantRequest } from "../tenant/context.js";
import { requirePermission } from "../middleware/authorization.js";
import { NotFoundError, ConflictError, ValidationError, ForbiddenError } from "../lib/error.js";

// ============================================================
// RepresentativeAuthorization schemas (TypeBox) — PHASE 06
// ============================================================

const CreateRepresentativeAuthorizationInputSchema = Type.Object({
  patientId: Type.String({ format: "uuid" }),
  representativeId: Type.String({ format: "uuid" }),
  type: Type.Enum({ ADMINISTRATIVE: "ADMINISTRATIVE", CLINICAL_ACCESS: "CLINICAL_ACCESS" }),
  scope: Type.Optional(Type.String({ maxLength: 500 })),
  expiresAt: Type.Optional(Type.String({ format: "date-time" })),
});

const UpdateRepresentativeAuthorizationInputSchema = Type.Object({
  type: Type.Optional(Type.Enum({ ADMINISTRATIVE: "ADMINISTRATIVE", CLINICAL_ACCESS: "CLINICAL_ACCESS" })),
  scope: Type.Optional(Type.String({ maxLength: 500 })),
  expiresAt: Type.Optional(Type.String({ format: "date-time" })),
});

const RepresentativeAuthorizationResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  patientId: Type.String({ format: "uuid" }),
  representativeId: Type.String({ format: "uuid" }),
  type: Type.String(),
  scope: Type.Optional(Type.String()),
  grantedAt: Type.String({ format: "date-time" }),
  expiresAt: Type.Optional(Type.String({ format: "date-time" })),
  revokedAt: Type.Optional(Type.String({ format: "date-time" })),
  revokedBy: Type.Optional(Type.String({ format: "uuid" })),
  createdAt: Type.String({ format: "date-time" }),
});

const RepresentativeAuthorizationListResponseSchema = Type.Object({
  authorizations: Type.Array(RepresentativeAuthorizationResponseSchema),
  meta: Type.Object({
    page: Type.Number(),
    limit: Type.Number(),
    total: Type.Number(),
    totalPages: Type.Number(),
  }),
});

const RepresentativeAuthorizationParamsSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
});

// ============================================================
// RepresentativeAuthorization routes — PHASE 06
//
// Security rules:
// - ADMINISTRATIVE: appointment management and administrative tasks only
// - CLINICAL_ACCESS: clinical data access, requires explicit documentation
// - Relationship alone does NOT imply authorization
// - organizationId from tenant context, never from client
// ============================================================

const representativeAuthorizationRoutes: FastifyPluginAsync = async (app) => {

  // POST /api/v1/representative-authorizations — Create authorization
  app.post(
    "/api/v1/representative-authorizations",
    {
      schema: {
        body: CreateRepresentativeAuthorizationInputSchema,
        response: {
          201: RepresentativeAuthorizationResponseSchema,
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
        await requirePermission(req, { permission: "representative-authorization:create" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { patientId, representativeId, type, scope, expiresAt } = request.body as {
        patientId: string;
        representativeId: string;
        type: "ADMINISTRATIVE" | "CLINICAL_ACCESS";
        scope?: string;
        expiresAt?: string;
      };

      // Verify patient exists and belongs to tenant's organization
      const patient = await prisma.patient.findUnique({
        where: { id: patientId },
        select: { id: true, organizationId: true },
      });
      if (!patient) {
        throw new NotFoundError("Patient", patientId);
      }
      requireSameOrganization(tenant, patient.organizationId);

      // Verify representative exists and belongs to same patient
      const representative = await prisma.patientRepresentative.findUnique({
        where: { id: representativeId },
        select: { id: true, patientId: true, status: true },
      });
      if (!representative) {
        throw new NotFoundError("PatientRepresentative", representativeId);
      }
      if (representative.patientId !== patientId) {
        throw new ForbiddenError("Representative does not belong to the specified patient");
      }
      if (representative.status !== "ACTIVE") {
        throw new ValidationError("Representative is not active");
      }

      // Check for existing active authorization of same type
      const existing = await prisma.representativeAuthorization.findFirst({
        where: {
          patientId,
          representativeId,
          type,
          revokedAt: null,
        },
      });
      if (existing) {
        throw new ConflictError(`Active ${type} authorization already exists for this representative`);
      }

      const [authorization, auditLogEntry] = await prisma.$transaction([
        prisma.representativeAuthorization.create({
          data: {
            patientId,
            representativeId,
            type,
            ...(scope ? { scope } : {}),
            ...(expiresAt ? { expiresAt: new Date(expiresAt) } : {}),
            grantedAt: new Date(),
          },
          select: {
            id: true,
            patientId: true,
            representativeId: true,
            type: true,
            scope: true,
            grantedAt: true,
            expiresAt: true,
            revokedAt: true,
            revokedBy: true,
            createdAt: true,
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: tenant.organizationId,
            action: "representative-authorization.create",
            entityType: "RepresentativeAuthorization",
            entityId: "",
            metadata: { patientId, representativeId, type, scope },
          },
        }),
      ]);

      await prisma.auditLog.update({
        where: { id: auditLogEntry.id },
        data: { entityId: authorization.id },
      });

      return reply.status(201).send(authorization);
    }
  );

  // GET /api/v1/representative-authorizations — List authorizations
  app.get(
    "/api/v1/representative-authorizations",
    {
      schema: {
        querystring: Type.Object({
          patientId: Type.Optional(Type.String({ format: "uuid" })),
          page: Type.Optional(Type.String()),
          limit: Type.Optional(Type.String()),
        }),
        response: {
          200: RepresentativeAuthorizationListResponseSchema,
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
        await requirePermission(req, { permission: "representative-authorization:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { patientId, page: pageStr, limit: limitStr } = request.query as {
        patientId?: string;
        page?: string;
        limit?: string;
      };
      const page = Math.max(1, parseInt(pageStr ?? "1", 10));
      const limit = Math.min(100, Math.max(1, parseInt(limitStr ?? "20", 10)));

      const where: any = {};
      if (patientId) {
        const patient = await prisma.patient.findUnique({
          where: { id: patientId },
          select: { id: true, organizationId: true },
        });
        if (!patient) {
          throw new NotFoundError("Patient", patientId);
        }
        requireSameOrganization(tenant, patient.organizationId);
        where.patientId = patientId;
      }

      const [authorizations, total] = await prisma.$transaction([
        prisma.representativeAuthorization.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            patientId: true,
            representativeId: true,
            type: true,
            scope: true,
            grantedAt: true,
            expiresAt: true,
            revokedAt: true,
            revokedBy: true,
            createdAt: true,
          },
        }),
        prisma.representativeAuthorization.count({ where }),
      ]);

      return reply.send({
        authorizations,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    }
  );

  // GET /api/v1/representative-authorizations/:id — Get authorization by ID
  app.get(
    "/api/v1/representative-authorizations/:id",
    {
      schema: {
        params: RepresentativeAuthorizationParamsSchema,
        response: {
          200: RepresentativeAuthorizationResponseSchema,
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
        await requirePermission(req, { permission: "representative-authorization:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const authorization = await prisma.representativeAuthorization.findUnique({
        where: { id },
        include: {
          patient: {
            select: { id: true, organizationId: true },
          },
        },
      });

      if (!authorization) {
        throw new NotFoundError("RepresentativeAuthorization", id);
      }

      requireSameOrganization(tenant, authorization.patient.organizationId);

      return reply.send(authorization);
    }
  );

  // PUT /api/v1/representative-authorizations/:id — Update authorization
  app.put(
    "/api/v1/representative-authorizations/:id",
    {
      schema: {
        params: RepresentativeAuthorizationParamsSchema,
        body: UpdateRepresentativeAuthorizationInputSchema,
        response: {
          200: RepresentativeAuthorizationResponseSchema,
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
        await requirePermission(req, { permission: "representative-authorization:update" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };
      const { type, scope, expiresAt } = request.body as {
        type?: "ADMINISTRATIVE" | "CLINICAL_ACCESS";
        scope?: string;
        expiresAt?: string;
      };

      const authorization = await prisma.representativeAuthorization.findUnique({
        where: { id },
        include: {
          patient: {
            select: { id: true, organizationId: true },
          },
        },
      });

      if (!authorization) {
        throw new NotFoundError("RepresentativeAuthorization", id);
      }

      requireSameOrganization(tenant, authorization.patient.organizationId);

      const data: Record<string, unknown> = {};
      if (type !== undefined) data.type = type;
      if (scope !== undefined) data.scope = scope;
      if (expiresAt !== undefined) data.expiresAt = new Date(expiresAt);

      const [updated] = await prisma.$transaction([
        prisma.representativeAuthorization.update({
          where: { id },
          data,
          select: {
            id: true,
            patientId: true,
            representativeId: true,
            type: true,
            scope: true,
            grantedAt: true,
            expiresAt: true,
            revokedAt: true,
            revokedBy: true,
            createdAt: true,
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: tenant.organizationId,
            action: "representative-authorization.update",
            entityType: "RepresentativeAuthorization",
            entityId: id,
            metadata: { patientId: authorization.patientId, updatedFields: { type, scope, expiresAt } },
          },
        }),
      ]);

      return reply.send(updated);
    }
  );

  // DELETE /api/v1/representative-authorizations/:id — Revoke authorization
  app.delete(
    "/api/v1/representative-authorizations/:id",
    {
      schema: {
        params: RepresentativeAuthorizationParamsSchema,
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
        await requirePermission(req, { permission: "representative-authorization:delete" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const authorization = await prisma.representativeAuthorization.findUnique({
        where: { id },
        include: {
          patient: {
            select: { id: true, organizationId: true },
          },
        },
      });

      if (!authorization) {
        throw new NotFoundError("RepresentativeAuthorization", id);
      }

      requireSameOrganization(tenant, authorization.patient.organizationId);

      await prisma.$transaction([
        prisma.representativeAuthorization.update({
          where: { id },
          data: { revokedAt: new Date(), revokedBy: req.user!.id },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            organizationId: tenant.organizationId,
            action: "representative-authorization.delete",
            entityType: "RepresentativeAuthorization",
            entityId: id,
            metadata: { patientId: authorization.patientId, revokedAt: new Date().toISOString(), revokedBy: req.user!.id },
          },
        }),
      ]);

      return reply.send({ success: true, message: "Authorization revoked" });
    }
  );
};

export default representativeAuthorizationRoutes;
