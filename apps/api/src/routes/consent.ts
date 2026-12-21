import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { ConsentType } from "@prisma/client";
import { requireTenant, requireSameOrganization, type TenantRequest } from "../tenant/context.js";
import { requirePermission } from "../middleware/authorization.js";
import { NotFoundError, ForbiddenError, ValidationError } from "../lib/error.js";

// ============================================================
// ConsentRecord contracts — PHASE 07 (module D)
// Consent types:
//   A: CITAS_CONTACTO     (citas y contacto)
//   B: DATOS_PERSONALES   (datos personales)
//   C: ACCESO_CLINICO     (acceso clínico)
//   D: CONSENTIMIENTO_INFORMADO (consentimiento informado)
// ============================================================

const ConsentParamsSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
});

const ConsentListQuerySchema = Type.Object({
  page: Type.Optional(Type.String()),
  limit: Type.Optional(Type.String()),
  patientId: Type.Optional(Type.String({ format: "uuid" })),
  type: Type.Optional(Type.String()),
  granted: Type.Optional(Type.String()),
});

// POST /api/v1/consents — Create consent record (A: citas/contacto, B: datos personales, C: acceso clínico, D: consentimiento informado)
const consentRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    "/api/v1/consents",
    {
      schema: {
        body: Type.Object({
          patientId: Type.String({ format: "uuid" }),
          representativeId: Type.Optional(Type.String({ format: "uuid" })),
          type: Type.Enum({
            CITAS_CONTACTO: "CITAS_CONTACTO",
            DATOS_PERSONALES: "DATOS_PERSONALES",
            ACCESO_CLINICO: "ACCESO_CLINICO",
            CONSENTIMIENTO_INFORMADO: "CONSENTIMIENTO_INFORMADO",
          }),
          version: Type.String({ minLength: 1, maxLength: 100 }),
          granted: Type.Boolean(),
          ipAddress: Type.Optional(Type.String()),
          userAgent: Type.Optional(Type.String()),
        }),
        response: {
          201: Type.Object({
            id: Type.String({ format: "uuid" }),
            patientId: Type.String({ format: "uuid" }),
            type: Type.String(),
            version: Type.String(),
            granted: Type.Boolean(),
            grantedAt: Type.String({ format: "date-time" }),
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
        await requirePermission(req, { permission: "consent:create" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const {
        patientId,
        representativeId,
        type,
        version,
        granted,
        ipAddress,
        userAgent,
      } = request.body as {
        patientId: string;
        representativeId?: string;
        type: ConsentType;
        version: string;
        granted: boolean;
        ipAddress?: string;
        userAgent?: string;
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

      // If representative is specified, verify they belong to this patient and organization
      if (representativeId) {
        const rep = await prisma.patientRepresentative.findUnique({
          where: { id: representativeId },
          select: { id: true, patientId: true, status: true },
        });
        if (!rep || rep.patientId !== patientId || rep.status !== "ACTIVE") {
          throw new ForbiddenError("Representative is not active for this patient");
        }
      }

      // Verify representative authorization for clinical access consents
      if (type === "ACCESO_CLINICO" || type === "CONSENTIMIENTO_INFORMADO") {
        if (representativeId) {
          const auth = await prisma.representativeAuthorization.findFirst({
            where: {
              patientId,
              representativeId,
              type: "CLINICAL_ACCESS",
              revokedAt: null,
            },
          });
          if (!auth) {
            throw new ForbiddenError("CLINICAL_ACCESS authorization required for clinical consent types");
          }
        }
      }

      const consentData: Record<string, unknown> = {
        patientId,
        type,
        version,
        granted,
      };
      if (representativeId) {
        consentData.representativeId = representativeId;
      }
      if (req.user) {
        consentData.userId = req.user.id;
      }
      if (ipAddress) {
        consentData.ipAddress = ipAddress;
      } else if (request.ip) {
        consentData.ipAddress = request.ip;
      }
      if (userAgent) {
        consentData.userAgent = userAgent;
      } else if (request.headers["user-agent"]) {
        consentData.userAgent = request.headers["user-agent"];
      }

      const consent = await prisma.consentRecord.create({
        data: consentData as never,
        select: {
          id: true,
          patientId: true,
          type: true,
          version: true,
          granted: true,
          grantedAt: true,
          createdAt: true,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user!.id,
          organizationId: tenant.organizationId,
          action: "consent.create",
          entityType: "ConsentRecord",
          entityId: consent.id,
          metadata: { patientId, type, version, granted },
        },
      });

      return reply.status(201).send(consent);
    }
  );

  // GET /api/v1/consents — List consent records (tenant-scoped)
  app.get(
    "/api/v1/consents",
    {
      schema: {
        querystring: ConsentListQuerySchema,
        response: {
          200: Type.Object({
            consentRecords: Type.Array(
              Type.Object({
                id: Type.String({ format: "uuid" }),
                patientId: Type.String({ format: "uuid" }),
                type: Type.String(),
                version: Type.String(),
                granted: Type.Boolean(),
                grantedAt: Type.String({ format: "date-time" }),
                withdrawnAt: Type.Optional(Type.String({ format: "date-time" })),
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
        await requirePermission(req, { permission: "consent:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const query = request.query as {
        page?: string;
        limit?: string;
        patientId?: string;
        type?: string;
        granted?: string;
      };
      const page = Math.max(1, parseInt(query.page ?? "1", 10));
      const limit = Math.min(100, Math.max(1, parseInt(query.limit ?? "20", 10)));

      const where: any = {
        patient: { organizationId: tenant.organizationId, deletedAt: null },
      };
      if (query.patientId) where.patientId = query.patientId;
      if (query.type) where.type = query.type;
      if (query.granted !== undefined) where.granted = query.granted === "true";

      const [records, total] = await prisma.$transaction([
        prisma.consentRecord.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            patientId: true,
            type: true,
            version: true,
            granted: true,
            grantedAt: true,
            withdrawnAt: true,
            createdAt: true,
          },
        }),
        prisma.consentRecord.count({ where }),
      ]);

      return reply.send({
        consentRecords: records,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    }
  );

  // GET /api/v1/consents/:id — Get consent record by ID
  app.get(
    "/api/v1/consents/:id",
    {
      schema: {
        params: ConsentParamsSchema,
        response: {
          200: Type.Object({
            id: Type.String({ format: "uuid" }),
            patientId: Type.String({ format: "uuid" }),
            type: Type.String(),
            version: Type.String(),
            granted: Type.Boolean(),
            grantedAt: Type.String({ format: "date-time" }),
            withdrawnAt: Type.Optional(Type.String({ format: "date-time" })),
            createdAt: Type.String({ format: "date-time" }),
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
        await requirePermission(req, { permission: "consent:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const consent = await prisma.consentRecord.findUnique({
        where: { id },
        select: {
          id: true,
          patientId: true,
          type: true,
          version: true,
          granted: true,
          grantedAt: true,
          withdrawnAt: true,
          createdAt: true,
          patient: { select: { organizationId: true } },
        },
      });

      if (!consent) {
        throw new NotFoundError("ConsentRecord", id);
      }

      requireSameOrganization(tenant, consent.patient.organizationId);

      return reply.send(consent);
    }
  );

  // POST /api/v1/consents/:id/withdraw — Withdraw consent (creates new record with granted=false)
  app.post(
    "/api/v1/consents/:id/withdraw",
    {
      schema: {
        params: ConsentParamsSchema,
        response: {
          200: Type.Object({
            id: Type.String({ format: "uuid" }),
            patientId: Type.String({ format: "uuid" }),
            type: Type.String(),
            version: Type.String(),
            granted: Type.Boolean(),
            withdrawnAt: Type.String({ format: "date-time" }),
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
        await requirePermission(req, { permission: "consent:withdraw" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };

      const consent = await prisma.consentRecord.findUnique({
        where: { id },
        select: {
          id: true,
          patientId: true,
          type: true,
          version: true,
          granted: true,
          patient: { select: { organizationId: true } },
        },
      });

      if (!consent) {
        throw new NotFoundError("ConsentRecord", id);
      }

      requireSameOrganization(tenant, consent.patient.organizationId);

      if (!consent.granted) {
        throw new ValidationError("Consent is already not granted");
      }

      // Withdrawal: create a new immutable record with granted=false and withdrawnAt set
      const withdrawData: Record<string, unknown> = {
        patientId: consent.patientId,
        type: consent.type,
        version: consent.version,
        granted: false,
        grantedAt: new Date(),
        withdrawnAt: new Date(),
      };
      if (request.ip) {
        withdrawData.ipAddress = request.ip;
      }
      if (request.headers["user-agent"]) {
        withdrawData.userAgent = request.headers["user-agent"];
      }

      const withdrawn = await prisma.consentRecord.create({
        data: withdrawData as never,
        select: {
          id: true,
          patientId: true,
          type: true,
          version: true,
          granted: true,
          withdrawnAt: true,
          createdAt: true,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user!.id,
          organizationId: tenant.organizationId,
          action: "consent.withdraw",
          entityType: "ConsentRecord",
          entityId: withdrawn.id,
          metadata: { patientId: consent.patientId, type: consent.type, originalConsentId: id },
        },
      });

      return reply.send(withdrawn);
    }
  );
};

export default consentRoutes;
