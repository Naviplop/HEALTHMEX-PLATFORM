import Fastify from "fastify";
import fastifyCors from "@fastify/cors";
import fastifySwagger from "@fastify/swagger";
import fastifySwaggerUi from "@fastify/swagger-ui";
import { Type } from "@sinclair/typebox";
import { validateEnv, config } from "./infrastructure/env.js";
import { registerErrorHandler } from "./lib/error.js";
import { registerAuthMiddleware } from "./middleware/auth.js";
import { registerTenantMiddleware } from "./tenant/middleware.js";
import { registerRoutes } from "./routes/index.js";
import { registerHealthEndpoints } from "./health/index.js";

const corsOrigin = process.env.CORS_ORIGIN ?? "http://localhost:5174";

export function buildApp(opts = {}) {
  validateEnv();

  const app = Fastify({
    logger: {
      level: config.logLevel,
    },
    ...opts,
  });

  // Register CORS — must run before auth middleware so OPTIONS preflight bypasses auth
  app.register(fastifyCors, {
    origin: corsOrigin,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-organization-id"],
    credentials: true,
  });

  // Register uniform error handler
  registerErrorHandler(app);

  // Register security headers for all responses
  app.addHook("onResponse", async (_request, reply) => {
    reply.header("X-Content-Type-Options", "nosniff");
    reply.header("X-Frame-Options", "DENY");
    reply.header("Referrer-Policy", "strict-origin-when-cross-origin");
    reply.header(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' http://localhost:3001; frame-ancestors 'none';"
    );
    if (config.nodeEnv === "production") {
      reply.header("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
  });

  // Register Swagger (OpenAPI) documentation
  app.register(fastifySwagger, {
    openapi: {
      info: {
        title: "Healthmex API",
        description: "Healthmex Platform API - Identity & Access Management",
        version: "0.1.0",
      },
      servers: [{ url: "http://localhost:8080" }],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT",
          },
        },
      },
    },
  });

  app.get(
    "/openapi.json",
    {
      schema: {
        response: {
          200: Type.Any(),
          401: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
        },
        security: [{ bearerAuth: [] }],
      },
    },
    async (_request, reply) => {
      return reply.send(app.swagger());
    }
  );

  app.register(fastifySwaggerUi, {
    routePrefix: "/docs",
    uiConfig: {
      docExpansion: "list",
      deepLinking: false,
    },
    uiHooks: {
      onRequest: () => {},
    },
    staticCSP: true,
    transformStaticCSP: (header) => header,
  });

  // Register authentication middleware (JWT validation)
  registerAuthMiddleware(app);

  // Register tenant middleware (organization context resolution)
  registerTenantMiddleware(app);

  // Register all routes
  registerRoutes(app);

  // Register health endpoints
  registerHealthEndpoints(app);

  return app;
}
