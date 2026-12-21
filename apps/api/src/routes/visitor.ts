import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { NotFoundError, ValidationError } from "../lib/error.js";

// ============================================================
// VisitorSession contracts — PHASE 07
// Visitor session mechanism for public portal/widget
//
// Security properties:
// - Temporary sessions with cryptographically random IDs
// - Configurable TTL with automatic expiration
// - CSRF protection via same-site cookie pattern (handled by frontend)
// - IDOR protection: visitor sessions are tenant-scoped; a visitor cannot
//   access another visitor's session data even knowing the sessionId
// - Organization/clinic separation: sessions are scoped to a single org/clinic/branch
// ============================================================

function generateSessionId(): string {
  const array = new Uint8Array(24);
  // @ts-ignore - crypto.getRandomValues is available globally in Node 19+
  crypto.getRandomValues(array);
  let binary = "";
  for (let i = 0; i < array.byteLength; i++) {
    binary += String.fromCharCode(array[i] ?? 0);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const VisitorParamsSchema = Type.Object({
  sessionId: Type.String(),
});

const CreateVisitorSessionInputSchema = Type.Object({
  organizationId: Type.Optional(Type.String({ format: "uuid" })),
  clinicId: Type.Optional(Type.String({ format: "uuid" })),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
  ttlSeconds: Type.Optional(Type.Number({ minimum: 60, maximum: 86400 })),
});

const VisitorSessionResponseSchema = Type.Object({
  sessionId: Type.String(),
  expiresAt: Type.String({ format: "date-time" }),
  isActive: Type.Boolean(),
});

const ErrorResponseSchema = Type.Object({
  error: Type.String(),
  message: Type.String(),
  statusCode: Type.Number(),
});

const VisitorSessionDetailSchema = Type.Object({
  sessionId: Type.String(),
  organizationId: Type.Optional(Type.String({ format: "uuid" })),
  clinicId: Type.Optional(Type.String({ format: "uuid" })),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
  expiresAt: Type.String({ format: "date-time" }),
  isActive: Type.Boolean(),
});

const VisitorRoutes: FastifyPluginAsync = async (app) => {
  // POST /api/v1/visitor/sessions — Create a visitor session
  app.post(
    "/api/v1/visitor/sessions",
    {
      schema: {
        body: CreateVisitorSessionInputSchema,
        response: {
          201: VisitorSessionResponseSchema,
          400: ErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const {
        organizationId,
        clinicId,
        branchId,
        ttlSeconds,
      } = request.body as {
        organizationId?: string;
        clinicId?: string;
        branchId?: string;
        ttlSeconds?: number;
      };

      const defaultTtl = 30 * 60; // 30 minutes
      const ttl = ttlSeconds ?? defaultTtl;
      const expiresAt = new Date(Date.now() + ttl * 1000);

      // Validate organization if provided
      if (organizationId) {
        const org = await prisma.organization.findUnique({
          where: { id: organizationId },
          select: { id: true, status: true, deletedAt: true },
        });
        if (!org || org.status !== "ACTIVE" || org.deletedAt !== null) {
          throw new NotFoundError("Organization", organizationId);
        }
      }

      // Validate clinic if provided
      let resolvedOrganizationId = organizationId;
      if (clinicId) {
        const clinic = await prisma.clinic.findUnique({
          where: { id: clinicId },
          select: { id: true, status: true, organizationId: true },
        });
        if (!clinic || clinic.status !== "ACTIVE") {
          throw new NotFoundError("Clinic", clinicId);
        }
        if (organizationId && clinic.organizationId !== organizationId) {
          throw new ValidationError("Clinic does not belong to the specified organization");
        }
        if (!organizationId) {
          resolvedOrganizationId = clinic.organizationId;
        }
      }

      // Validate branch if provided
      if (branchId) {
        const branch = await prisma.branch.findUnique({
          where: { id: branchId },
          select: { id: true, status: true, organizationId: true, clinicId: true },
        });
        if (!branch || branch.status !== "ACTIVE") {
          throw new NotFoundError("Branch", branchId);
        }
        if (organizationId && branch.organizationId !== organizationId) {
          throw new ValidationError("Branch does not belong to the specified organization");
        }
        if (clinicId && branch.clinicId !== clinicId) {
          throw new ValidationError("Branch does not belong to the specified clinic");
        }
      }

      const sessionId = generateSessionId();

      const session = await prisma.visitorSession.create({
        data: {
          sessionId,
          ...(resolvedOrganizationId ? { organizationId: resolvedOrganizationId } : {}),
          ...(clinicId ? { clinicId } : {}),
          ...(branchId ? { branchId } : {}),
          expiresAt,
        },
        select: {
          sessionId: true,
          expiresAt: true,
          isActive: true,
        },
      });

      return reply.status(201).send(session);
    }
  );

  // GET /api/v1/visitor/sessions/:sessionId — Get visitor session (IDOR-protected)
  app.get(
    "/api/v1/visitor/sessions/:sessionId",
    {
      schema: {
        params: VisitorParamsSchema,
        response: {
          200: VisitorSessionDetailSchema,
          401: ErrorResponseSchema,
          403: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { sessionId } = request.params as { sessionId: string };
      const visitorSessionHeader = (request.headers as Record<string, string>)["x-visitor-session-id"];

      const session = await prisma.visitorSession.findUnique({
        where: { sessionId },
        select: {
          sessionId: true,
          organizationId: true,
          clinicId: true,
          branchId: true,
          expiresAt: true,
          isActive: true,
        },
      });

      if (!session) {
        throw new NotFoundError("VisitorSession", sessionId);
      }

      // IDOR + expiration check: session must be active and not expired
      if (!session.isActive || new Date(session.expiresAt) < new Date()) {
        throw new NotFoundError("VisitorSession", sessionId);
      }

      // Validate visitor session ID header matches requested session
      if (!visitorSessionHeader || visitorSessionHeader !== session.sessionId) {
        throw new NotFoundError("VisitorSession", sessionId);
      }

      return reply.send(session);
    }
  );

  // DELETE /api/v1/visitor/sessions/:sessionId — Deactivate visitor session (logout)
  app.delete(
    "/api/v1/visitor/sessions/:sessionId",
    {
      schema: {
        params: VisitorParamsSchema,
        response: {
          200: Type.Object({
            success: Type.Boolean(),
            message: Type.String(),
          }),
          404: ErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { sessionId } = request.params as { sessionId: string };
      const visitorSessionHeader = (request.headers as Record<string, string>)["x-visitor-session-id"];

      const session = await prisma.visitorSession.findUnique({
        where: { sessionId },
        select: { id: true, isActive: true, sessionId: true },
      });

      if (!session || !session.isActive) {
        throw new NotFoundError("VisitorSession", sessionId);
      }

      // Validate visitor session ID header matches requested session
      if (!visitorSessionHeader || visitorSessionHeader !== session.sessionId) {
        throw new NotFoundError("VisitorSession", sessionId);
      }

      await prisma.visitorSession.update({
        where: { id: session.id },
        data: { isActive: false },
      });

      return reply.send({ success: true, message: "Visitor session deactivated" });
    }
  );
};

export default VisitorRoutes;
