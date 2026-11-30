import Fastify from "fastify";
import { Type } from "@sinclair/typebox";
import { validateEnv, config } from "./infrastructure/env.js";
import { prisma, checkDatabaseConnection } from "./infrastructure/prisma.js";
import { checkRedisConnection } from "./infrastructure/redis.js";
import { registerErrorHandler } from "./lib/error.js";
import { registerTenantMiddleware } from "./tenant/middleware.js";
import organizationRoutes from "./routes/organization.js";
import clinicRoutes from "./routes/clinic.js";
import branchRoutes from "./routes/branch.js";

export function buildApp(opts = {}) {
  validateEnv();

  const app = Fastify({
    logger: {
      level: config.logLevel,
    },
    ...opts,
  });

  // Register tenant middleware (multitenant security)
  registerTenantMiddleware(app);

  // Register uniform error handler
  registerErrorHandler(app);

  // Register domain routes
  app.register(organizationRoutes);
  app.register(clinicRoutes);
  app.register(branchRoutes);

  app.get(
    "/api/health",
    {
      schema: {
        response: {
          200: Type.Object({
            status: Type.String(),
            timestamp: Type.String(),
            version: Type.String(),
          }),
        },
      },
    },
    async () => {
      return {
        status: "ok",
        timestamp: new Date().toISOString(),
        version: "0.1.0",
      };
    }
  );

  app.get(
    "/api/health/db",
    {
      schema: {
        response: {
          200: Type.Object({
            database: Type.String(),
            connected: Type.Boolean(),
            timestamp: Type.String(),
          }),
        },
      },
    },
    async () => {
      const connected = await checkDatabaseConnection();
      return {
        database: "postgresql",
        connected,
        timestamp: new Date().toISOString(),
      };
    }
  );

  app.get(
    "/api/health/redis",
    {
      schema: {
        response: {
          200: Type.Object({
            redis: Type.String(),
            connected: Type.Boolean(),
            timestamp: Type.String(),
          }),
        },
      },
    },
    async () => {
      const connected = await checkRedisConnection();
      return {
        redis: "redis",
        connected,
        timestamp: new Date().toISOString(),
      };
    }
  );

  return app;
}

export { Type, prisma, config };
export { checkDatabaseConnection, checkRedisConnection };