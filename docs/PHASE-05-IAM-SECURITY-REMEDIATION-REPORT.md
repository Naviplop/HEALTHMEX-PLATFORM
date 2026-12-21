# PHASE 05 — Identity & Access Management (IAM) Security Remediation Report

**Project:** Healthmex Platform  
**Scope:** IAM exclusively (authentication, authorization, bootstrap, rate limiting, JWT hardening, audit logging)  
**Status:** Complete — all quality gates pass (lint, typecheck, build, tests: 44/44)  
**Branch:** master (working tree, uncommitted)

---

## Executive Summary

PHASE 05 remediated CRITICAL and HIGH security findings from the platform security audit across the Identity & Access Management layer. All changes are in the `apps/api` service (Fastify 5 + TypeScript) with Redis-backed token revocation and PostgreSQL-backed RBAC.

---

## Findings Remediated

| ID | Severity | Finding | Status | Files |
|----|----------|---------|--------|-------|
| C-01 | CRITICAL | JWT revocation — no mechanism to invalidate tokens | Fixed | `src/lib/auth.ts`, `src/middleware/auth.ts`, `src/routes/auth.ts` |
| C-02 | CRITICAL | RBAC — permissions not enforced on IAM routes | Fixed | `src/routes/user.ts`, `membership.ts`, `role.ts`, `permission.ts`, `organization.ts`, `clinic.ts`, `branch.ts` |
| H-01 | HIGH | Bootstrap — public org creation without auth | Fixed | `src/routes/organization.ts`, `src/middleware/auth.ts` |
| H-02 | HIGH | Registration — no rate limiting on auth endpoints | Fixed | `src/routes/auth.ts`, `src/lib/rate-limit.ts` |
| H-03 | HIGH | Bootstrap — no auto admin membership for first org | Fixed | `src/routes/organization.ts` |
| M-01 | MEDIUM | JWT — missing issuer/audience claims | Fixed | `src/lib/auth.ts` |
| M-02 | MEDIUM | JWT — no jti (JWT ID) claim | Fixed | `src/lib/auth.ts` |
| L-01 | LOW | JWT — no token type (`typ`) validation | Fixed | `src/lib/auth.ts` |
| L-02 | LOW | JWT secret — weak/default secrets accepted | Fixed | `src/lib/auth.ts`, `.env`, `.env.example` |

---

## Phase A — JWT Revocation (C-01)

### Changes

**`src/lib/auth.ts`:**
- Added `jti` (UUID-based JWT ID), `iss` (issuer), `aud` (audience), `typ` (token type) claims to all access tokens
- `generateAccessToken()` now returns `{ token, jti, expiresAt }`
- `revokeToken(jti, ttlSeconds)` — Redis-backed revocation using `revoked:{jti}` key with TTL
- `isTokenRevoked(jti)` — checks Redis for revocation marker
- `validateAccessToken()` — verifies signature, `iss`, `aud`, `exp`, `jti`, then checks Redis blacklist; fail-closed if Redis is unavailable
- Weak secret rejection (< 32 chars or known defaults)

**`src/middleware/auth.ts`:**
- `validateAccessToken()` called in preHandler; checks Redis revocation list
- Removed `POST /api/v1/auth/login` and `POST /api/v1/auth/register` from `PUBLIC_PATHS` — wait, no: login/register remain public (they need to be). Only `POST /api/v1/organizations` was removed from public paths.

**`src/routes/auth.ts`:**
- Logout now uses `jti`-based Redis revocation instead of storing the full token

---

## Phase B — Real RBAC (C-02)

### Changes

Applied `requirePermission()` to **all** IAM routes:

| Route | Permissions Required |
|-------|---------------------|
| `POST /api/v1/users` | `user:create` |
| `GET /api/v1/users` | `user:read` |
| `GET /api/v1/users/:id` | `user:read` |
| `PUT /api/v1/users/:id` | `user:update` |
| `DELETE /api/v1/users/:id` | `user:delete` |
| `POST /api/v1/memberships` | `membership:create` |
| `GET /api/v1/memberships` | `membership:read` |
| `PUT /api/v1/memberships/:id` | `membership:update` |
| `DELETE /api/v1/memberships/:id` | `membership:delete` |
| `POST /api/v1/roles` | `role:create` |
| `GET /api/v1/roles` | `role:read` |
| `PUT /api/v1/roles/:id` | `role:update` |
| `DELETE /api/v1/roles/:id` | `role:delete` |
| `POST /api/v1/permissions` | `permission:create` |
| `GET /api/v1/permissions` | `permission:read` |
| `PUT /api/v1/permissions/:id` | `permission:update` |
| `DELETE /api/v1/permissions/:id` | `permission:delete` |
| `POST /api/v1/organizations` | `organization:create` (bootstrap exempt) |
| `GET /api/v1/organizations` | `organization:read` |
| `GET /api/v1/organizations/:id` | `organization:read` |
| `PUT /api/v1/organizations/:id` | `organization:update` |
| `DELETE /api/v1/organizations/:id` | `organization:delete` |
| `POST /api/v1/clinics` | `clinic:create` |
| `GET /api/v1/clinics` | `clinic:read` |
| `GET /api/v1/clinics/:id` | `clinic:read` |
| `PUT /api/v1/clinics/:id` | `clinic:update` |
| `DELETE /api/v1/clinics/:id` | `clinic:delete` |
| `POST /api/v1/branches` | `branch:create` |
| `GET /api/v1/branches` | `branch:read` |
| `GET /api/v1/branches/:id` | `branch:read` |
| `PUT /api/v1/branches/:id` | `branch:update` |
| `DELETE /api/v1/branches/:id` | `branch:delete` |

### Additional Protections

- **Privilege escalation prevention:** Users cannot assign a role that includes permissions they don't possess
- **Self-modification blocked:** Users cannot modify or delete their own user record
- **Last-admin protection:** Cannot delete the last active administrator in an organization
- **Audit logging:** All CREATE/UPDATE/DELETE operations on orgs, clinics, and branches are logged via Prisma transactions
- **Tenant scoping:** All resources are scoped to the authenticated user's organization via `x-organization-id` header validation

---

## Phase C — Bootstrap/Registration (H-01, H-02, H-03)

### Changes

**`src/routes/organization.ts`:**
- `POST /api/v1/organizations` removed from `PUBLIC_PATHS` — now requires authentication
- Bootstrap mode: if zero organizations exist, first creation is allowed without `organization:create` permission (but still requires valid JWT)
- Bootstrap auto-creates in a single Prisma transaction:
  1. The organization
  2. All 30 bootstrap permissions (org, clinic, branch, user, membership, role, permission CRUD)
  3. "Administrador" role with all permissions
  4. Admin membership for the requesting user
  5. Audit log entry (`organization.bootstrap` or `organization.create`)
- Duplicate organization name check (409 Conflict)
- Audit logging on CREATE/UPDATE/DELETE

---

## Phase D — Rate Limiting (H-01)

### Changes

**`src/lib/rate-limit.ts`:**
- `RateLimitError` class (429 status)
- `checkRateLimit(key, maxRequests, windowSeconds)` — Redis fixed-window counter with `INCR` + `EXPIRE`
- `rateLimit(maxRequests, windowSeconds)` middleware factory using `ip:url` as the rate limit key
- Configurable via `RATE_LIMIT_MAX_REQUESTS` (default: 10) and `RATE_LIMIT_WINDOW_SECONDS` (default: 60) env vars

**Applied to routes:**

| Endpoint | Limit | Window |
|----------|-------|--------|
| `POST /api/v1/auth/login` | 5 requests | 60 seconds |
| `POST /api/v1/auth/register` | 3 requests | 60 seconds |
| `POST /api/v1/organizations` | 5 requests | 60 seconds |

---

## Phase E — JWT Hardening (M-01, M-02, L-01, L-02)

### Changes

**`src/lib/auth.ts`:**
- `iss = "healthmex"` — validated on every token
- `aud = "healthmex-api"` — validated on every token
- `jti` — UUIDv4-based random identifier, validated present on every token
- `typ = "JWT"` — validated on every token
- Weak secret rejection: secrets shorter than 32 characters or matching known defaults (`change-me-in-production`, `healthmex-dev-jwt-secret-change-in-production`, empty string)

**`.env`:**
- Updated `JWT_SECRET` to a strong, non-default value (46+ characters)

**`.env.example`:**
- Updated with guidance to generate a cryptographically random secret (`openssl rand -base64 48`)
- Minimum 32 characters required
- Example value is clearly marked as non-production

---

## Phase F — Audit & OpenAPI

### Audit Logging

All IAM mutations (CREATE, UPDATE, DELETE) on organizations, clinics, and branches are recorded in the `auditLog` table via Prisma transactions, capturing:
- `userId` — who performed the action
- `organizationId` — tenant context
- `action` — e.g., `organization.create`, `clinic.update`, `branch.delete`
- `entityType` and `entityId`
- `metadata` — additional context (e.g., bootstrap flag, old/new names)

### OpenAPI Documentation

All authenticated routes include `security: [{ bearerAuth: [] }]` in their OpenAPI schemas. Swagger UI is registered in `src/index.ts` and available at `/docs`.

---

## Quality Gates

| Gate | Command | Result |
|------|---------|--------|
| Lint | `pnpm run lint` | Pass |
| Typecheck | `pnpm run typecheck` | Pass |
| Build | `pnpm run build` | Pass |
| Tests | `pnpm run test` | 44/44 pass |

### Test Coverage

- **app.test.ts** (2 tests): App builds, health endpoint responds
- **infrastructure.test.ts** (6 tests): PostgreSQL connectivity, Redis connectivity, health endpoints
- **domain.test.ts** (36 tests): Organization CRUD, Clinic CRUD, Branch CRUD, multitenant isolation, JWT authentication, audit logging

---

## Files Modified

| File | Change |
|------|--------|
| `apps/api/src/lib/auth.ts` | JWT hardening: jti/iss/aud/typ, weak secret rejection, Redis revocation |
| `apps/api/src/lib/password.ts` | (unchanged) bcrypt hash/compare |
| `apps/api/src/lib/rate-limit.ts` | NEW: Redis fixed-window rate limiter |
| `apps/api/src/lib/error.ts` | (unchanged) AppError hierarchy |
| `apps/api/src/middleware/auth.ts` | JWT validation with Redis blacklist check |
| `apps/api/src/middleware/authorization.ts` | `requirePermission` middleware |
| `apps/api/src/routes/auth.ts` | Login/register/logout/me with rate limiting, jti-based logout |
| `apps/api/src/routes/user.ts` | RBAC on all user routes |
| `apps/api/src/routes/membership.ts` | RBAC on all membership routes |
| `apps/api/src/routes/role.ts` | RBAC on all role routes |
| `apps/api/src/routes/permission.ts` | RBAC on all permission routes |
| `apps/api/src/routes/organization.ts` | Bootstrap, RBAC, rate limiting, audit logging |
| `apps/api/src/routes/clinic.ts` | RBAC, audit logging, tenant-scoped |
| `apps/api/src/routes/branch.ts` | RBAC, audit logging, tenant-scoped |
| `apps/api/src/domain.test.ts` | Updated tests for auth-required org creation |
| `apps/api/src/.env` | Strong JWT_SECRET |
| `apps/api/.env.example` | JWT secret generation guidance |

---

## Known Limitations / Future Work

1. Rate limiting keys use `ip:url` — behind a load balancer, `ip` may need to be replaced with `X-Forwarded-For` or a user ID
2. Redis fail-closed: if Redis is down, token validation fails (tokens cannot be verified without revocation check). This is intentional for security but may impact availability
3. No refresh token rotation implemented (access tokens are 15-minute TTL only)
4. Password complexity rules not enforced beyond bcrypt hashing
5. Multi-factor authentication (MFA) not yet implemented

---

## Security Contract

- **Authentication:** JWT `Authorization: Bearer <token>` is the sole auth mechanism
- **Tenant context:** `x-organization-id` header is tenant context only, never a credential
- **Fail-closed:** Redis unavailability causes token validation to reject all tokens
- **No secrets in logs:** JWT secrets, passwords, and tokens are never logged
- **No commits:** All changes are in the working tree, uncommitted per instructions