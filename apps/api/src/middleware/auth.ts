import { FastifyInstance } from "fastify";
import { prisma } from "../infrastructure/prisma.js";
import {
  validateAccessToken,
  extractBearerToken,
} from "../lib/auth.js";
import { AuthenticationError } from "../lib/error.js";

const PUBLIC_PATHS: { method: string; path: string }[] = [
  { method: "GET", path: "/api/health" },
  { method: "GET", path: "/api/health/db" },
  { method: "GET", path: "/api/health/redis" },
  { method: "POST", path: "/api/v1/auth/login" },
  { method: "POST", path: "/api/v1/auth/register" },
  { method: "POST", path: "/api/v1/visitor/sessions" },
  { method: "GET", path: "/api/v1/visitor/sessions/:sessionId" },
  { method: "DELETE", path: "/api/v1/visitor/sessions/:sessionId" },
  { method: "POST", path: "/api/v1/conversations" },
  { method: "GET", path: "/api/v1/conversations/:id" },
  { method: "POST", path: "/api/v1/conversations/:id/messages" },
  { method: "GET", path: "/api/v1/conversations/:id/messages" },
  { method: "DELETE", path: "/api/v1/conversations/:id" },
  { method: "POST", path: "/api/v1/conversations/:id/request-escalation" },
];

function pathMatchesPattern(pattern: string, url: string): boolean {
  const patternParts = pattern.split("/");
  const urlParts = url.split("/");
  if (patternParts.length !== urlParts.length) {
    return false;
  }
  return patternParts.every((part, i) => {
    if (part.startsWith(":")) {
      return true;
    }
    return part === urlParts[i];
  });
}

export interface AuthenticatedRequest {
  user: {
    id: string;
    email: string;
    status: string;
  } | null;
  tenant: {
    organizationId: string;
    clinicId?: string;
    branchId?: string;
    userId: string;
    userEmail: string;
  } | null;
}

export function registerAuthMiddleware(app: FastifyInstance): void {
  app.addHook("preHandler", async (request) => {
    const req = request as unknown as AuthenticatedRequest;
    req.user = null;
    req.tenant = null;

    const url = request.url;
    const isPublic = PUBLIC_PATHS.some(
      (p) => p.method === request.method && pathMatchesPattern(p.path, url)
    );

    const authorization = request.headers.authorization as string | undefined;
    const token = extractBearerToken(authorization);

    // For public routes, authentication is optional: set req.user if a valid
    // token is provided, but do not require it.
    // For protected routes, authentication is mandatory.
    if (token) {
      const payload = await validateAccessToken(token);
      if (payload) {
        const user = await prisma.user.findUnique({
          where: { id: payload.sub },
          select: { id: true, email: true, status: true },
        });
        if (user && user.status === "ACTIVE") {
          req.user = { id: user.id, email: user.email, status: user.status };
        }
      }
    }

    if (isPublic) {
      return;
    }

    if (!token) {
      throw new AuthenticationError("Missing or invalid Authorization header. Use: Bearer <token>");
    }

    if (!req.user) {
      throw new AuthenticationError("Invalid or expired token");
    }
  });
}

export default registerAuthMiddleware;
