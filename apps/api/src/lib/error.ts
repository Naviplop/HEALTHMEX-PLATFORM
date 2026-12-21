import { Type, Static } from "@sinclair/typebox";

// ============================================================
// Uniform error responses — PHASE 04
// ============================================================

export const ErrorResponseSchema = Type.Object({
  error: Type.String(),
  message: Type.String(),
  statusCode: Type.Number(),
});

export type ErrorResponse = Static<typeof ErrorResponseSchema>;

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = code;
    this.statusCode = statusCode;
    this.code = code;
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, resourceId?: string) {
    super(
      resourceId
        ? `${resource} not found: ${resourceId}`
        : `${resource} not found`,
      404,
      "NotFoundError",
    );
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string) {
    super(message, 401, "UnauthorizedError");
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string) {
    super(message, 403, "ForbiddenError");
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, "ConflictError");
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400, "ValidationError");
  }
}

export class TenantError extends AppError {
  constructor(message: string) {
    super(message, 403, "TenantError");
  }
}

export class AuthenticationError extends AppError {
  constructor(message = "Authentication required") {
    super(message, 401, "AuthenticationError");
    this.name = "AuthenticationError";
  }
}

// ============================================================
// Error handler for Fastify
// ============================================================

export function registerErrorHandler(app: ImportedApp): void {
  app.setErrorHandler((error, request, reply) => {
    const req = request as FastifyRequest;
    const res = reply as FastifyReply;
    const appError = error as AppError;
    const statusCode = appError.statusCode ?? 500;
    const code = appError.code ?? "InternalServerError";
    const message = appError.message ?? "Internal server error";

    req.log.error({
      err: error,
      statusCode,
      code,
      path: req.url,
      method: req.method,
    }, "Request error");

    // Never leak tenant information in error messages to the client
    const safeMessage =
      statusCode >= 500
        ? "Internal server error"
        : message;

    res.status(statusCode).send({
      error: code,
      message: safeMessage,
      statusCode,
    });
  });
}

// Type for Fastify app (avoid circular import)
interface ImportedApp {
  setErrorHandler: (handler: (err: unknown, request: unknown, reply: unknown) => void) => void;
  log: { error: (obj: unknown, msg: string) => void };
}

interface FastifyRequest {
  url: string;
  method: string;
  log: { error: (obj: unknown, msg: string) => void };
}

interface FastifyReply {
  status: (code: number) => FastifyReply;
  send: (body: unknown) => void;
}