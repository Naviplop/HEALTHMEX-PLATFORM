import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import {
  ConversationStatus,
  MessageRole,
  TriageResult,
} from "@prisma/client";
import { requireTenant, requireSameOrganization, type TenantRequest } from "../tenant/context.js";
import { requirePermission } from "../middleware/authorization.js";
import { NotFoundError, ForbiddenError, ValidationError } from "../lib/error.js";
import { getRedisClient } from "../infrastructure/redis.js";
import { rateLimit } from "../lib/rate-limit.js";
import {
  type AIProvider,
  createProvider,
  defaultAIConfig,
  createDrHumbertoAgent,
  ConversationMemory,
} from "@repo/ai";
import {
  evaluateIntake,
  createSafetyAssessment,
} from "../lib/rule-engine.js";
import {
  ADVANCED_SYSTEM_PROMPT,
} from "@repo/ai";

// ============================================================
// Conversation routes — PHASE 09
// Virtual assistant conversations for patients and visitors.
//
// Public routes (no auth): start conversation (visitor), send message,
// get message history, end conversation.
// Auth routes: get conversation, escalate to human.
// ============================================================

const ConversationParamsSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
});

const StartConversationInputSchema = Type.Object({
  clinicId: Type.String({ format: "uuid" }),
  branchId: Type.Optional(Type.String({ format: "uuid" })),
  visitorSessionId: Type.Optional(Type.String()),
  patientId: Type.Optional(Type.String({ format: "uuid" })),
});

const SendMessageInputSchema = Type.Object({
  content: Type.String({ minLength: 1, maxLength: 4000 }),
});

const MessageResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  role: Type.String(),
  content: Type.String(),
  createdAt: Type.String({ format: "date-time" }),
});

const ConversationResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  status: Type.String(),
  escalatedAt: Type.Optional(Type.String({ format: "date-time" })),
  createdAt: Type.String({ format: "date-time" }),
  updatedAt: Type.String({ format: "date-time" }),
});

const ErrorResponseSchema = Type.Object({
  error: Type.String(),
  message: Type.String(),
  statusCode: Type.Number(),
});

// Using advanced system prompt from agent module
const SYSTEM_PROMPT = ADVANCED_SYSTEM_PROMPT;

const conversationRoutes: FastifyPluginAsync = async (app) => {
  // -----------------------------------------------------------
  // POST /api/v1/conversations — Start conversation (public or auth)
  // -----------------------------------------------------------
  app.post(
    "/api/v1/conversations",
    {
      schema: {
        body: StartConversationInputSchema,
        response: {
          201: ConversationResponseSchema,
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
          403: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const {
        clinicId,
        branchId,
        visitorSessionId,
        patientId,
      } = request.body as {
        clinicId: string;
        branchId?: string;
        visitorSessionId?: string;
        patientId?: string;
      };

      // Validate clinic exists and is active
      const clinic = await prisma.clinic.findUnique({
        where: { id: clinicId },
        select: { id: true, organizationId: true, status: true, deletedAt: true },
      });

      if (!clinic || clinic.status !== "ACTIVE" || clinic.deletedAt !== null) {
        throw new NotFoundError("Clinic", clinicId);
      }

      const organizationId = clinic.organizationId;

      // Validate branch if provided
      if (branchId) {
        const branch = await prisma.branch.findUnique({
          where: { id: branchId },
          select: { id: true, organizationId: true, clinicId: true, status: true },
        });
        if (!branch || branch.status !== "ACTIVE" || branch.clinicId !== clinicId || branch.organizationId !== organizationId) {
          throw new ForbiddenError("Branch does not belong to the specified clinic or organization");
        }
      }

      // Validate visitor session if provided (public access)
      let effectiveVisitorSessionId: string | undefined;
      if (visitorSessionId) {
        const session = await prisma.visitorSession.findUnique({
          where: { sessionId: visitorSessionId },
          select: { id: true, isActive: true, expiresAt: true, organizationId: true, clinicId: true },
        });
        if (!session || !session.isActive || new Date(session.expiresAt) < new Date()) {
          throw new NotFoundError("VisitorSession", visitorSessionId);
        }
        if (session.organizationId !== organizationId || (session.clinicId && session.clinicId !== clinicId)) {
          throw new ForbiddenError("Visitor session does not match the specified organization or clinic");
        }
        effectiveVisitorSessionId = session.id;
      }

      // Validate patient if provided (auth required)
      let effectivePatientId: string | undefined;
      if (patientId) {
        if (!req.user) {
          throw new ForbiddenError("Authentication required to specify a patient");
        }
        const patient = await prisma.patient.findUnique({
          where: { id: patientId },
          select: { id: true, organizationId: true, deletedAt: true },
        });
        if (!patient || patient.deletedAt !== null) {
          throw new NotFoundError("Patient", patientId);
        }
        requireSameOrganization({ organizationId } as any, patient.organizationId);
        effectivePatientId = patientId;
      }

      // Determine tenant context
      let tenantOrgId = organizationId;
      let tenantClinicId: string | undefined = clinicId;
      let tenantBranchId: string | undefined = branchId;

      if (req.user && req.tenant) {
        requireSameOrganization(req.tenant, organizationId);
        tenantOrgId = req.tenant.organizationId;
        tenantClinicId = req.tenant.clinicId ?? clinicId;
        tenantBranchId = req.tenant.branchId ?? branchId;
      }

      const conversation = await prisma.conversation.create({
        data: {
          organizationId: tenantOrgId,
          clinicId: tenantClinicId,
          ...(tenantBranchId ? { branchId: tenantBranchId } : {}),
          ...(effectiveVisitorSessionId ? { visitorSessionId: effectiveVisitorSessionId } : {}),
          ...(effectivePatientId ? { patientId: effectivePatientId } : {}),
          status: ConversationStatus.ACTIVE,
        },
        select: {
          id: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      // Create system welcome message
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          role: MessageRole.SYSTEM,
          content: SYSTEM_PROMPT,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user?.id ?? null,
          organizationId: tenantOrgId,
          action: "conversation.create",
          entityType: "Conversation",
          entityId: conversation.id,
          metadata: { clinicId, branchId, visitorSessionId, patientId },
        },
      });

      return reply.status(201).send({
        id: conversation.id,
        status: conversation.status,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
      });
    }
  );

  // -----------------------------------------------------------
  // GET /api/v1/conversations/:id — Get conversation (public visitor or auth)
  // -----------------------------------------------------------
  app.get(
    "/api/v1/conversations/:id",
    {
      schema: {
        params: ConversationParamsSchema,
        response: {
          200: Type.Object({
            id: Type.String({ format: "uuid" }),
            organizationId: Type.String({ format: "uuid" }),
            clinicId: Type.String({ format: "uuid" }),
            branchId: Type.Optional(Type.String({ format: "uuid" })),
            status: Type.String(),
            escalatedAt: Type.Optional(Type.String({ format: "date-time" })),
            messages: Type.Array(MessageResponseSchema),
            createdAt: Type.String({ format: "date-time" }),
            updatedAt: Type.String({ format: "date-time" }),
          }),
          401: ErrorResponseSchema,
          403: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
        security: [{ bearerAuth: [] }],
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const { id } = request.params as { id: string };
      const visitorSessionHeader = (request.headers as Record<string, string>)["x-visitor-session-id"];

      const conversation = await prisma.conversation.findUnique({
        where: { id },
        include: {
          messages: {
            where: {
              role: { not: MessageRole.SYSTEM },
            },
            orderBy: { createdAt: "asc" },
            select: { id: true, role: true, content: true, createdAt: true },
          },
        },
      });

      if (!conversation) {
        throw new NotFoundError("Conversation", id);
      }

      // Verify access: either auth user with same org, or visitor session match
      if (req.user) {
        const tenant = requireTenant(req.tenant);
        requireSameOrganization(tenant, conversation.organizationId);
        await requirePermission(req, { permission: "conversation:read" });
      } else if (conversation.visitorSessionId) {
        // Validate visitor session ID header matches conversation's session
        // Header contains the random sessionId string, so look up by that and compare UUIDs
        if (!visitorSessionHeader) {
          throw new NotFoundError("Conversation", id);
        }
        const session = await prisma.visitorSession.findUnique({
          where: { sessionId: visitorSessionHeader },
          select: { id: true, isActive: true, expiresAt: true },
        });
        if (!session || !session.isActive || new Date(session.expiresAt) < new Date()) {
          throw new NotFoundError("Conversation", id);
        }
        if (session.id !== conversation.visitorSessionId) {
          throw new NotFoundError("Conversation", id);
        }
      } else {
        throw new ForbiddenError("Access denied");
      }

      return reply.send({
        id: conversation.id,
        organizationId: conversation.organizationId,
        clinicId: conversation.clinicId,
        branchId: conversation.branchId,
        status: conversation.status,
        escalatedAt: conversation.escalatedAt,
        messages: conversation.messages,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
      });
    }
  );

  // -----------------------------------------------------------
  // POST /api/v1/conversations/:id/messages — Send message (public or auth)
  // -----------------------------------------------------------
  app.post(
    "/api/v1/conversations/:id/messages",
    {
      schema: {
        params: ConversationParamsSchema,
        body: SendMessageInputSchema,
        headers: Type.Object({
          "idempotency-key": Type.Optional(Type.String({ minLength: 1, maxLength: 128 })),
        }),
        response: {
          200: Type.Object({
            userMessage: MessageResponseSchema,
            assistantMessage: Type.Optional(MessageResponseSchema),
            escalated: Type.Boolean(),
            conversationStatus: Type.String(),
          }),
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
          403: ErrorResponseSchema,
          404: ErrorResponseSchema,
          409: ErrorResponseSchema,
          429: ErrorResponseSchema,
        },
      },
      preHandler: async (request) => {
        await rateLimit(20, 60)(request as { ip: string; url: string });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const { id } = request.params as { id: string };
      const { content } = request.body as { content: string };
      const idempotencyKey = (request.headers as Record<string, string>)["idempotency-key"];
      const visitorSessionHeader = (request.headers as Record<string, string>)["x-visitor-session-id"];

      // Idempotency: reject duplicate requests with the same key
      if (idempotencyKey) {
        const redis = getRedisClient();
        const idemKey = `idem:conversation:${id}:${idempotencyKey}`;
        const alreadyProcessed = await redis.get(idemKey);
        if (alreadyProcessed) {
          return reply.status(409).send({
            error: "IdempotencyError",
            message: "Request with this idempotency key has already been processed",
            statusCode: 409,
          });
        }
      }

      const conversation = await prisma.conversation.findUnique({
        where: { id },
        select: {
          id: true,
          organizationId: true,
          clinicId: true,
          status: true,
          patientId: true,
          visitorSessionId: true,
          escalatedAt: true,
        },
      });

      if (!conversation) {
        throw new NotFoundError("Conversation", id);
      }

      // Verify access: auth user must match org, visitor session must match
      if (req.user) {
        const tenant = requireTenant(req.tenant);
        requireSameOrganization(tenant, conversation.organizationId);
      } else if (conversation.visitorSessionId) {
        // Validate visitor session ID header matches conversation's session
        // Header contains the random sessionId string, so look up by that and compare UUIDs
        if (!visitorSessionHeader) {
          throw new NotFoundError("Conversation", id);
        }
        const session = await prisma.visitorSession.findUnique({
          where: { sessionId: visitorSessionHeader },
          select: { id: true, isActive: true, expiresAt: true },
        });
        if (!session || !session.isActive || new Date(session.expiresAt) < new Date()) {
          throw new NotFoundError("Conversation", id);
        }
        if (session.id !== conversation.visitorSessionId) {
          throw new NotFoundError("Conversation", id);
        }
      } else {
        throw new ForbiddenError("Access denied");
      }

      if (conversation.status !== ConversationStatus.ACTIVE) {
        throw new ValidationError(`Conversation is ${conversation.status}. Cannot send messages.`);
      }

      // Save user message
      const userMessage = await prisma.message.create({
        data: {
          conversationId: id,
          role: MessageRole.USER,
          content,
        },
        select: { id: true, role: true, content: true, createdAt: true },
      });

      // Process through conversation engine
      const result = await processAssistantMessage(req, conversation, content);

      // Set idempotency key after successful processing (24h TTL)
      if (idempotencyKey) {
        const redis = getRedisClient();
        const idemKey = `idem:conversation:${id}:${idempotencyKey}`;
        await redis.set(idemKey, "1", "EX", 86400);
      }

      return reply.send({
        userMessage,
        assistantMessage: result.assistantMessage,
        escalated: result.escalated,
        conversationStatus: result.conversationStatus,
      });
    }
  );

  // -----------------------------------------------------------
  // GET /api/v1/conversations/:id/messages — Get message history
  // -----------------------------------------------------------
  app.get(
    "/api/v1/conversations/:id/messages",
    {
      schema: {
        params: ConversationParamsSchema,
        querystring: Type.Object({
          page: Type.Optional(Type.String()),
          limit: Type.Optional(Type.String()),
        }),
        response: {
          200: Type.Object({
            messages: Type.Array(MessageResponseSchema),
            meta: Type.Object({
              page: Type.Number(),
              limit: Type.Number(),
              total: Type.Number(),
              totalPages: Type.Number(),
            }),
          }),
          401: ErrorResponseSchema,
          403: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const { id } = request.params as { id: string };
      const query = request.query as { page?: string; limit?: string };
      const page = Math.max(1, parseInt(query.page ?? "1", 10));
      const limit = Math.min(100, Math.max(1, parseInt(query.limit ?? "50", 10)));
      const visitorSessionHeader = (request.headers as Record<string, string>)["x-visitor-session-id"];

      const conversation = await prisma.conversation.findUnique({
        where: { id },
        select: {
          id: true,
          organizationId: true,
          visitorSessionId: true,
          status: true,
        },
      });

      if (!conversation) {
        throw new NotFoundError("Conversation", id);
      }

      // Verify access
      if (req.user) {
        const tenant = requireTenant(req.tenant);
        requireSameOrganization(tenant, conversation.organizationId);
      } else if (conversation.visitorSessionId) {
        // Validate visitor session ID header matches conversation's session
        // Header contains the random sessionId string, so look up by that and compare UUIDs
        if (!visitorSessionHeader) {
          throw new NotFoundError("Conversation", id);
        }
        const session = await prisma.visitorSession.findUnique({
          where: { sessionId: visitorSessionHeader },
          select: { id: true, isActive: true, expiresAt: true },
        });
        if (!session || !session.isActive || new Date(session.expiresAt) < new Date()) {
          throw new NotFoundError("Conversation", id);
        }
        if (session.id !== conversation.visitorSessionId) {
          throw new NotFoundError("Conversation", id);
        }
      } else {
        throw new ForbiddenError("Access denied");
      }

      const [messages, total] = await prisma.$transaction([
        prisma.message.findMany({
          where: {
            conversationId: id,
            role: { not: MessageRole.SYSTEM },
          },
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { createdAt: "asc" },
          select: { id: true, role: true, content: true, createdAt: true },
        }),
        prisma.message.count({
          where: {
            conversationId: id,
            role: { not: MessageRole.SYSTEM },
          },
        }),
      ]);

      return reply.send({
        messages,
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
  // DELETE /api/v1/conversations/:id — End/revoke conversation
  // -----------------------------------------------------------
  app.delete(
    "/api/v1/conversations/:id",
    {
      schema: {
        params: ConversationParamsSchema,
        response: {
          200: Type.Object({
            success: Type.Boolean(),
            message: Type.String(),
          }),
          401: ErrorResponseSchema,
          403: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const { id } = request.params as { id: string };
      const visitorSessionHeader = (request.headers as Record<string, string>)["x-visitor-session-id"];

      const conversation = await prisma.conversation.findUnique({
        where: { id },
        select: {
          id: true,
          organizationId: true,
          visitorSessionId: true,
          status: true,
        },
      });

      if (!conversation) {
        throw new NotFoundError("Conversation", id);
      }

      // Verify access
      if (req.user) {
        const tenant = requireTenant(req.tenant);
        requireSameOrganization(tenant, conversation.organizationId);
        await requirePermission(req, { permission: "conversation:end" });
      } else if (conversation.visitorSessionId) {
        // Validate visitor session ID header matches conversation's session
        // Header contains the random sessionId string, so look up by that and compare UUIDs
        if (!visitorSessionHeader) {
          throw new NotFoundError("Conversation", id);
        }
        const session = await prisma.visitorSession.findUnique({
          where: { sessionId: visitorSessionHeader },
          select: { id: true, isActive: true, expiresAt: true },
        });
        if (!session || !session.isActive || new Date(session.expiresAt) < new Date()) {
          throw new NotFoundError("Conversation", id);
        }
        if (session.id !== conversation.visitorSessionId) {
          throw new NotFoundError("Conversation", id);
        }
      } else {
        throw new ForbiddenError("Access denied");
      }

      await prisma.conversation.update({
        where: { id },
        data: { status: ConversationStatus.CLOSED },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user?.id ?? null,
          organizationId: conversation.organizationId,
          action: "conversation.end",
          entityType: "Conversation",
          entityId: id,
          metadata: { previousStatus: conversation.status, newStatus: "CLOSED" },
        },
      });

      return reply.send({
        success: true,
        message: "Conversation ended",
      });
    }
  );

  // -----------------------------------------------------------
  // POST /api/v1/conversations/:id/request-escalation — Request human assistance (public, visitor)
  // -----------------------------------------------------------
  app.post(
    "/api/v1/conversations/:id/request-escalation",
    {
      schema: {
        params: ConversationParamsSchema,
        body: Type.Object({
          reason: Type.Optional(Type.String({ minLength: 1, maxLength: 500 })),
        }),
        headers: Type.Object({
          "idempotency-key": Type.Optional(Type.String({ minLength: 1, maxLength: 128 })),
        }),
        response: {
          200: Type.Object({
            id: Type.String({ format: "uuid" }),
            status: Type.String(),
            escalatedAt: Type.Optional(Type.String({ format: "date-time" })),
            requestedByVisitor: Type.Boolean(),
          }),
          400: ErrorResponseSchema,
          403: ErrorResponseSchema,
          404: ErrorResponseSchema,
          409: ErrorResponseSchema,
          429: ErrorResponseSchema,
        },
      },
      preHandler: async (request) => {
        await rateLimit(10, 60)(request as { ip: string; url: string });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const { id } = request.params as { id: string };
      const { reason } = request.body as { reason?: string };
      const idempotencyKey = (request.headers as Record<string, string>)["idempotency-key"];
      const visitorSessionHeader = (request.headers as Record<string, string>)["x-visitor-session-id"];

      // Idempotency: reject duplicate requests with the same key
      if (idempotencyKey) {
        const redis = getRedisClient();
        const idemKey = `idem:escalation:${id}:${idempotencyKey}`;
        const alreadyProcessed = await redis.get(idemKey);
        if (alreadyProcessed) {
          return reply.status(409).send({
            error: "IdempotencyError",
            message: "Escalation request with this idempotency key has already been processed",
            statusCode: 409,
          });
        }
      }

      const conversation = await prisma.conversation.findUnique({
        where: { id },
        select: {
          id: true,
          organizationId: true,
          clinicId: true,
          status: true,
          visitorSessionId: true,
          patientId: true,
          escalatedAt: true,
        },
      });

      if (!conversation) {
        throw new NotFoundError("Conversation", id);
      }

      // Verify access: visitor session must match
      if (req.user) {
        const tenant = requireTenant(req.tenant);
        requireSameOrganization(tenant, conversation.organizationId);
      } else if (conversation.visitorSessionId) {
        // Validate visitor session ID header matches conversation's session
        // Header contains the random sessionId string, so look up by that and compare UUIDs
        if (!visitorSessionHeader) {
          throw new NotFoundError("Conversation", id);
        }
        const session = await prisma.visitorSession.findUnique({
          where: { sessionId: visitorSessionHeader },
          select: { id: true, isActive: true, expiresAt: true },
        });
        if (!session || !session.isActive || new Date(session.expiresAt) < new Date()) {
          throw new NotFoundError("Conversation", id);
        }
        if (session.id !== conversation.visitorSessionId) {
          throw new NotFoundError("Conversation", id);
        }
      } else {
        throw new ForbiddenError("Access denied");
      }

      // Check if already escalated (idempotent)
      if (conversation.status === ConversationStatus.ESCALATED) {
        return reply.send({
          id: conversation.id,
          status: conversation.status,
          escalatedAt: conversation.escalatedAt?.toISOString(),
          requestedByVisitor: true,
        });
      }

      if (conversation.status !== ConversationStatus.ACTIVE) {
        throw new ValidationError(`Conversation is ${conversation.status}. Cannot request escalation.`);
      }

      const updated = await prisma.conversation.update({
        where: { id },
        data: {
          status: ConversationStatus.ESCALATED,
          escalatedAt: new Date(),
          escalatedById: null, // null = requested by visitor
        },
        select: {
          id: true,
          status: true,
          escalatedAt: true,
        },
      });

      // Set idempotency key after successful processing (24h TTL)
      if (idempotencyKey) {
        const redis = getRedisClient();
        const idemKey = `idem:escalation:${id}:${idempotencyKey}`;
        await redis.set(idemKey, "1", "EX", 86400);
      }

      await prisma.auditLog.create({
        data: {
          userId: req.user?.id ?? null,
          organizationId: conversation.organizationId,
          action: "conversation.request-escalation",
          entityType: "Conversation",
          entityId: id,
          metadata: { reason, previousStatus: conversation.status, newStatus: "ESCALATED", requestedByVisitor: true },
        },
      });

      // Add system message to conversation for context
      await prisma.message.create({
        data: {
          conversationId: id,
          role: MessageRole.SYSTEM,
          content: `[Escalación solicitada por visitante]${reason ? `: ${reason}` : ""}`,
        },
      });

      return reply.send({
        id: updated.id,
        status: updated.status,
        escalatedAt: updated.escalatedAt?.toISOString(),
        requestedByVisitor: true,
      });
    }
  );

  // -----------------------------------------------------------
  // POST /api/v1/conversations/:id/escalate — Escalate to human (auth required)
  // -----------------------------------------------------------
  app.post(
    "/api/v1/conversations/:id/escalate",
    {
      schema: {
        params: ConversationParamsSchema,
        body: Type.Object({
          reason: Type.Optional(Type.String()),
        }),
        response: {
          200: Type.Object({
            id: Type.String({ format: "uuid" }),
            status: Type.String(),
            escalatedAt: Type.Optional(Type.String({ format: "date-time" })),
          }),
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
          403: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
        security: [{ bearerAuth: [] }],
      },
      preHandler: async (request) => {
        const req = request as unknown as TenantRequest;
        if (!req.user) {
          throw new Error("Authentication required") as never;
        }
        await requirePermission(req, { permission: "conversation:read" });
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);
      const { id } = request.params as { id: string };
      const { reason } = request.body as { reason?: string };

      const conversation = await prisma.conversation.findUnique({
        where: { id },
        select: {
          id: true,
          organizationId: true,
          status: true,
          patientId: true,
        },
      });

      if (!conversation) {
        throw new NotFoundError("Conversation", id);
      }

      requireSameOrganization(tenant, conversation.organizationId);

      if (conversation.status !== ConversationStatus.ACTIVE) {
        throw new ValidationError(`Conversation is ${conversation.status}. Cannot escalate.`);
      }

      const updated = await prisma.conversation.update({
        where: { id },
        data: {
          status: ConversationStatus.ESCALATED,
          escalatedAt: new Date(),
          escalatedById: req.user!.id,
        },
        select: {
          id: true,
          status: true,
          escalatedAt: true,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user!.id,
          organizationId: tenant.organizationId,
          action: "conversation.escalate",
          entityType: "Conversation",
          entityId: id,
          metadata: { reason, previousStatus: conversation.status, newStatus: "ESCALATED" },
        },
      });

      return reply.send({
        id: updated.id,
        status: updated.status,
        escalatedAt: updated.escalatedAt?.toISOString(),
      });
    }
  );
};

export default conversationRoutes;

// ============================================================
// Admin conversation routes
// ============================================================

const adminConversationRoutes: FastifyPluginAsync = async (app) => {
  // -----------------------------------------------------------
  // GET /api/v1/admin/conversations — List all conversations (admin)
  // -----------------------------------------------------------
  app.get(
    "/api/v1/admin/conversations",
    {
      schema: {
        querystring: Type.Object({
          page: Type.Optional(Type.String()),
          limit: Type.Optional(Type.String()),
        }),
        response: {
          200: Type.Object({
            conversations: Type.Array(
              Type.Object({
                id: Type.String({ format: "uuid" }),
                status: Type.String(),
                patientId: Type.Optional(Type.String({ format: "uuid" })),
                visitorSessionId: Type.Optional(Type.String()),
                clinicId: Type.String({ format: "uuid" }),
                organizationId: Type.String({ format: "uuid" }),
                escalatedAt: Type.Optional(Type.String({ format: "date-time" })),
                createdAt: Type.String({ format: "date-time" }),
                updatedAt: Type.String({ format: "date-time" }),
              })
            ),
            meta: Type.Object({
              page: Type.Number(),
              limit: Type.Number(),
              total: Type.Number(),
              totalPages: Type.Number(),
            }),
          }),
          401: ErrorResponseSchema,
          403: ErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const tenant = requireTenant(req.tenant);

      await requirePermission(req, {
        permission: "conversation:read",
        organizationId: tenant.organizationId,
      });

      const page = Math.max(Number((request.query as { page?: string }).page ?? 1), 1);
      const limit = Math.min(Math.max(Number((request.query as { limit?: string }).limit ?? 20), 1), 100);
      const skip = (page - 1) * limit;

      const [conversations, total] = await prisma.$transaction([
        prisma.conversation.findMany({
          where: { organizationId: tenant.organizationId },
          orderBy: { updatedAt: "desc" },
          skip,
          take: limit,
          select: {
            id: true,
            status: true,
            patientId: true,
            visitorSessionId: true,
            clinicId: true,
            organizationId: true,
            escalatedAt: true,
            createdAt: true,
            updatedAt: true,
          },
        }),
        prisma.conversation.count({
          where: { organizationId: tenant.organizationId },
        }),
      ]);

      return reply.send({
        conversations,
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
  // GET /api/v1/admin/conversations/:id — Get conversation detail (admin)
  // -----------------------------------------------------------
  app.get(
    "/api/v1/admin/conversations/:id",
    {
      schema: {
        params: ConversationParamsSchema,
        response: {
          200: Type.Object({
            id: Type.String({ format: "uuid" }),
            status: Type.String(),
            patientId: Type.Optional(Type.String({ format: "uuid" })),
            visitorSessionId: Type.Optional(Type.String()),
            clinicId: Type.String({ format: "uuid" }),
            organizationId: Type.String({ format: "uuid" }),
            branchId: Type.Optional(Type.String({ format: "uuid" })),
            escalatedAt: Type.Optional(Type.String({ format: "date-time" })),
            messages: Type.Array(
              Type.Object({
                id: Type.String({ format: "uuid" }),
                role: Type.String(),
                content: Type.String(),
                createdAt: Type.String({ format: "date-time" }),
              })
            ),
            createdAt: Type.String({ format: "date-time" }),
            updatedAt: Type.String({ format: "date-time" }),
          }),
          401: ErrorResponseSchema,
          403: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const { id } = request.params as { id: string };
      const tenant = requireTenant(req.tenant);

      await requirePermission(req, {
        permission: "conversation:read",
        organizationId: tenant.organizationId,
      });

      const conversation = await prisma.conversation.findUnique({
        where: { id },
        include: {
          messages: {
            where: {
              role: { not: MessageRole.SYSTEM },
            },
            orderBy: { createdAt: "asc" },
            select: {
              id: true,
              role: true,
              content: true,
              createdAt: true,
            },
          },
        },
      });

      if (!conversation) {
        throw new NotFoundError("Conversation", id);
      }

      // Security: return 404 (not 403) to avoid leaking resource existence across tenants
      if (conversation.organizationId !== tenant.organizationId) {
        throw new NotFoundError("Conversation", id);
      }

      return reply.send({
        id: conversation.id,
        status: conversation.status,
        patientId: conversation.patientId ?? undefined,
        visitorSessionId: conversation.visitorSessionId ?? undefined,
        clinicId: conversation.clinicId,
        organizationId: conversation.organizationId,
        branchId: conversation.branchId ?? undefined,
        escalatedAt: conversation.escalatedAt?.toISOString() ?? null,
        messages: conversation.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          createdAt: m.createdAt.toISOString(),
        })),
        createdAt: conversation.createdAt.toISOString(),
        updatedAt: conversation.updatedAt.toISOString(),
      });
    }
  );

  // -----------------------------------------------------------
  // DELETE /api/v1/admin/conversations/:id — End conversation (admin)
  // -----------------------------------------------------------
  app.delete(
    "/api/v1/admin/conversations/:id",
    {
      schema: {
        params: ConversationParamsSchema,
        response: {
          200: Type.Object({
            success: Type.Boolean(),
            message: Type.String(),
          }),
          401: ErrorResponseSchema,
          403: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const { id } = request.params as { id: string };
      const tenant = requireTenant(req.tenant);

      await requirePermission(req, {
        permission: "conversation:end",
        organizationId: tenant.organizationId,
      });

      const conversation = await prisma.conversation.findUnique({
        where: { id },
      });

      if (!conversation) {
        throw new NotFoundError("Conversation", id);
      }

      requireSameOrganization(tenant, conversation.organizationId);

      await prisma.conversation.update({
        where: { id },
        data: {
          status: ConversationStatus.CLOSED,
          escalatedAt: conversation.escalatedAt ?? null,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user?.id ?? null,
          organizationId: tenant.organizationId,
          action: "conversation.admin.end",
          entityType: "Conversation",
          entityId: id,
          metadata: { source: "admin" },
        },
      });

      return reply.send({
        success: true,
        message: "Conversation ended",
      });
    }
  );

  // -----------------------------------------------------------
  // POST /api/v1/admin/conversations/:id/escalate — Escalate (admin)
  // -----------------------------------------------------------
  app.post(
    "/api/v1/admin/conversations/:id/escalate",
    {
      schema: {
        params: ConversationParamsSchema,
        body: Type.Object({
          reason: Type.Optional(Type.String()),
        }),
        response: {
          200: Type.Object({
            id: Type.String({ format: "uuid" }),
            status: Type.String(),
            escalatedAt: Type.Optional(Type.String({ format: "date-time" })),
          }),
          401: ErrorResponseSchema,
          403: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const req = request as unknown as TenantRequest;
      const { id } = request.params as { id: string };
      const { reason } = request.body as { reason?: string };
      const tenant = requireTenant(req.tenant);

      await requirePermission(req, {
        permission: "conversation:end",
        organizationId: tenant.organizationId,
      });

      const conversation = await prisma.conversation.findUnique({
        where: { id },
      });

      if (!conversation) {
        throw new NotFoundError("Conversation", id);
      }

      requireSameOrganization(tenant, conversation.organizationId);

      const updated = await prisma.conversation.update({
        where: { id },
        data: {
          status: ConversationStatus.ESCALATED,
          escalatedAt: new Date(),
          escalatedById: req.user?.id ?? null,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: req.user?.id ?? null,
          organizationId: tenant.organizationId,
          action: "conversation.admin.escalate",
          entityType: "Conversation",
          entityId: id,
          metadata: { reason, source: "admin" },
        },
      });

      return reply.send({
        id: updated.id,
        status: updated.status,
        escalatedAt: updated.escalatedAt?.toISOString() ?? null,
      });
    }
  );
};

export { adminConversationRoutes };


// ============================================================
// Conversation engine — orchestrates assistant response
// ============================================================

interface ProcessResult {
  assistantMessage: { id: string; role: string; content: string; createdAt: string } | null;
  escalated: boolean;
  conversationStatus: string;
}

// In-memory conversation memory store (in production, use Redis)
const conversationMemories = new Map<string, ConversationMemory>();

async function processAssistantMessage(
  req: TenantRequest,
  conversation: { id: string; organizationId: string; clinicId: string; status: string; patientId?: string | null; visitorSessionId?: string | null },
  userContent: string
): Promise<ProcessResult> {
  const provider: AIProvider = createProvider(defaultAIConfig);
  const isAvailable = provider.isAvailable();

  // ============================================================
  // CLINICAL SAFETY EVALUATION — runs BEFORE the agent, independent of it
  // Supports both identified patients (patientId) and anonymous visitors (visitorSessionId)
  // ============================================================
  let safetyResult: TriageResult | null = null;
  let safetyEvalError = false;

  try {
    const intake = await prisma.intakeSubmission.create({
      data: {
        clinicId: conversation.clinicId,
        ...(conversation.patientId ? { patientId: conversation.patientId } : {}),
        ...(conversation.visitorSessionId ? { visitorSessionId: conversation.visitorSessionId } : {}),
        conversationId: conversation.id,
        status: "PENDING",
      },
    });

    const answers = { q1: userContent };
    const evaluation = await evaluateIntake(answers, intake.id);

    safetyResult = evaluation.result;

    // Persist the safety assessment for every evaluation (RED, YELLOW, GREEN)
    await createSafetyAssessment(
      intake.id,
      evaluation.result,
      evaluation.ruleVersion,
      "Evaluación de seguridad clínica en conversación del asistente virtual"
    );

    // Keep submission and assessment for audit — associated with the conversation via conversationId
  } catch {
    // Fail-safe: if safety evaluation or persistence fails, do NOT continue as GREEN
    safetyEvalError = true;
  }

  // Fail-safe: safety evaluation could not be completed — escalate without agent
  if (safetyEvalError || safetyResult === null) {
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        status: ConversationStatus.ESCALATED,
        escalatedAt: new Date(),
        escalatedById: req.user?.id ?? null,
      },
    });

    const emergencyMsg = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: MessageRole.ASSISTANT,
        content: "No se pudo completar la evaluación de seguridad clínica. La conversación ha sido escalada a revisión humana. Por favor, contacte directamente a la clínica o acuda a servicios de urgencia externos si presenta síntomas graves.",
      },
      select: { id: true, role: true, content: true, createdAt: true },
    });

    return {
      assistantMessage: {
        id: emergencyMsg.id,
        role: emergencyMsg.role,
        content: emergencyMsg.content,
        createdAt: emergencyMsg.createdAt.toISOString(),
      },
      escalated: true,
      conversationStatus: ConversationStatus.ESCALATED,
    };
  }

  // RED result: stop normal conversational response, mark ESCALATED, emergency guidance
  if (safetyResult === "RED") {
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        status: ConversationStatus.ESCALATED,
        escalatedAt: new Date(),
        escalatedById: req.user?.id ?? null,
      },
    });

    const emergencyMsg = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: MessageRole.ASSISTANT,
        content: "Posible urgencia detectada. Se recomienda atención inmediata en servicios de urgencia externos. Esta conversación ha sido escalada a revisión humana de recepción.",
      },
      select: { id: true, role: true, content: true, createdAt: true },
    });

    return {
      assistantMessage: {
        id: emergencyMsg.id,
        role: emergencyMsg.role,
        content: emergencyMsg.content,
        createdAt: emergencyMsg.createdAt.toISOString(),
      },
      escalated: true,
      conversationStatus: ConversationStatus.ESCALATED,
    };
  }

  // ============================================================
  // DR. HUMBERTO INTELLIGENT AGENT
  // ============================================================
  
  // Get or create conversation memory
  let memory = conversationMemories.get(conversation.id);
  if (!memory) {
    memory = {
      mentionedSymptoms: [],
      appointmentRequested: false,
      topicsDiscussed: [],
      offTopicAttempts: 0,
      safetyLevelHistory: [],
    };
    conversationMemories.set(conversation.id, memory);
  }

  // Get clinic info for agent context
  const clinic = await prisma.clinic.findUnique({
    where: { id: conversation.clinicId },
    select: { id: true, name: true },
  });

  // Create/initialize agent
  const agent = createDrHumbertoAgent({
    clinicName: clinic?.name ?? "Healthmex",
    clinicId: conversation.clinicId,
    provider,
    enableTools: isAvailable,
  });

  // Restore memory
  agent.setMemory(memory);

  // Process message through intelligent agent
  const agentResult = await agent.processMessage(userContent);

  // Update memory store
  conversationMemories.set(conversation.id, agent.getMemory());

  let assistantContent = agentResult.response;
  let escalated = agentResult.shouldEscalate || agentResult.safetyLevel === "RED";

  // If agent wants to escalate, do it
  if (agentResult.shouldEscalate && !escalated) {
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        status: ConversationStatus.ESCALATED,
        escalatedAt: new Date(),
        escalatedById: req.user?.id ?? null,
      },
    });
    escalated = true;
  }

  // If AI provider is available and agent returned tool calls intent, execute them
  // (The agent's processMessage currently uses fallback, but when LLM is available we'd execute tools)
  // For now, the intelligent fallback handles everything without LLM

  // Save assistant message
  let assistantMessage: ProcessResult["assistantMessage"] = null;
  if (assistantContent) {
    const saved = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: MessageRole.ASSISTANT,
        content: assistantContent,
      },
      select: { id: true, role: true, content: true, createdAt: true },
    });
    assistantMessage = {
      id: saved.id,
      role: saved.role,
      content: saved.content,
      createdAt: saved.createdAt.toISOString(),
    };
  }

  // Handle escalation
  let conversationStatus = conversation.status;
  if (escalated) {
    conversationStatus = ConversationStatus.ESCALATED;
  }

  return {
    assistantMessage,
    escalated: (safetyResult as TriageResult) === TriageResult.RED || escalated,
    conversationStatus,
  };
}

// ============================================================
// Authorized tool execution
// ============================================================
