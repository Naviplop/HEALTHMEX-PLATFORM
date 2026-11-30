import Fastify from "fastify";
import { Type } from "@sinclair/typebox";

export function buildApp(opts = {}) {
  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL ?? "info",
    },
    ...opts,
  });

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

  app.setErrorHandler((error, request, reply) => {
    request.log.error(error);
    const statusCode = (error as { statusCode?: number }).statusCode ?? 500;
    reply.status(statusCode).send({
      error: (error as Error).name,
      message: (error as Error).message,
      statusCode,
    });
  });

  return app;
}

export { Type };
