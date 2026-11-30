import { Type, Static } from "@sinclair/typebox";

// Health check response
export const HealthResponseSchema = Type.Object({
  status: Type.String(),
  timestamp: Type.String(),
  version: Type.String(),
});

export type HealthResponse = Static<typeof HealthResponseSchema>;

// API error response
export const ErrorResponseSchema = Type.Object({
  error: Type.String(),
  message: Type.String(),
  statusCode: Type.Number(),
});

export type ErrorResponse = Static<typeof ErrorResponseSchema>;

// Pagination metadata
export const PaginationMetaSchema = Type.Object({
  page: Type.Number(),
  limit: Type.Number(),
  total: Type.Number(),
  totalPages: Type.Number(),
});

export type PaginationMeta = Static<typeof PaginationMetaSchema>;

// API response envelope - concrete schema (not generic factory)
export const ApiResponseSchema = Type.Object({
  success: Type.Boolean(),
  data: Type.Record(Type.String(), Type.Unknown()),
  error: Type.Optional(ErrorResponseSchema),
  meta: Type.Optional(PaginationMetaSchema),
});

export type ApiResponse = Static<typeof ApiResponseSchema>;

// HTTP method constants
export const HttpMethod = {
  GET: "GET",
  POST: "POST",
  PUT: "PUT",
  PATCH: "PATCH",
  DELETE: "DELETE",
} as const;

export type HttpMethod = (typeof HttpMethod)[keyof typeof HttpMethod];

// Route health
export const HealthCheckSchema = Type.Object({
  ok: Type.Boolean(),
  service: Type.String(),
});

export type HealthCheck = Static<typeof HealthCheckSchema>;

// Domain contracts
export * from "./domain.js";
