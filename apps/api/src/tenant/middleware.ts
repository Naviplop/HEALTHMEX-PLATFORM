import { FastifyInstance } from "fastify";
import { resolveTenant, type TenantRequest } from "./context.js";

// ============================================================
// Tenant middleware — PHASE 04 + PHASE 05
//
// Reads x-organization-id header, validates against database,
// verifies user membership, and attaches tenant context to request.
// Registered directly on the top-level app so it applies to
// all routes regardless of registration order.
// ============================================================

export function registerTenantMiddleware(app: FastifyInstance): void {
  app.addHook("preHandler", async (request, reply) => {
    const req = request as unknown as TenantRequest;
    const orgIdHeader = request.headers["x-organization-id"] as string | undefined;
    const user = req.user;

    try {
      req.tenant = await resolveTenant(orgIdHeader, user);
    } catch (err) {
      req.tenant = null;
      return reply.status(401).send({
        error: "TenantValidationError",
        message: err instanceof Error ? err.message : "Invalid tenant context",
        statusCode: 401,
      });
    }
  });
}

export default registerTenantMiddleware;
