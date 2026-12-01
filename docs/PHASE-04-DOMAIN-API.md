# PHASE 04 — DOMAIN API — Healthmex Platform

**Project:** Healthmex Platform  
**Version:** 1.0  
**Date:** 2026-11-30  
**Phase:** 04 — Multitenant Domain API (Organization → Clinic → Branch)  
**Status:** COMPLETE — All tests passing, ready for commit

---

## 1. Resumen Ejecutivo

PHASE 04 implementa la API de dominio multitenant para Healthmex Platform, cubriendo las entidades Organization, Clinic y Branch con control de acceso basado en tenant (x-organization-id header), validación de pertenencia organizacional, y logs de auditoría.

No se implementan módulos funcionales (pacientes, citas, médicos, asistentes IA, etc.) — solo la capa de API de dominio con seguridad multitenant.

---

## 2. Arquitectura

```
┌─────────────────────────────────────────────────────────────────┐
│              Healthmex Platform (PHASE 04 — Domain API)         │
├─────────────────────────────────────────────────────────────────┤
│  Client (web / admin)                                           │
│  TanStack Start 1.0 + React 19                                  │
│  └── HTTP requests con header x-organization-id                 │
└─────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│  API — Fastify 5 + TypeScript                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  Tenant Middleware (preHandler global)                  │   │
│  │  • Lee x-organization-id                                │   │
│  │  • Valida contra PostgreSQL                             │   │
│  │  • Adjunta tenant al request                            │   │
│  └─────────────────────────────────────────────────────────┘   │
│         │                                                       │
│  ┌──────┴──────┐                                               │
│  ▼             ▼                                                │
│ Routes       Routes                                           │
│ /orgs        /clinics                                         │
│ /branches                                            │
│  ┌──────┴──────┐                                               │
│  ▼             ▼                                                │
│ Controllers  Controllers (requireTenant, requireSameOrg)       │
│  ┌──────┴──────┐                                               │
│  ▼             ▼                                                │
│ Prisma       Prisma (Organization, Clinic, Branch, AuditLog)   │
└─────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│  PostgreSQL 16 (pgvector)  :5433                                │
│  Redis 7                   :6380                                │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. Modelos de Dominio (Prisma)

| Modelo | Propósito | Relaciones |
|--------|-----------|------------|
| `Organization` | Entidad raíz multitenant | 1:N Clinic, 1:N Branch, 1:N Membership |
| `Clinic` | Clínica dentro de una organización | N:1 Organization, 1:N Branch |
| `Branch` | Sucursal dentro de una clínica | N:1 Organization, N:1 Clinic |
| `User` | Usuario del sistema | 1:N Membership |
| `OrganizationMembership` | Asociación usuario-organización | N:1 User, N:1 Organization |
| `Role` | Rol de permisos | 1:N RolePermission |
| `Permission` | Permiso individual | 1:N RolePermission |
| `RolePermission` | Asociación rol-permiso | N:1 Role, N:1 Permission |
| `AuditLog` | Registro de acciones auditables | N:1 Organization |

**Regla de seguridad clave:** El `organizationId` efectivo proviene del contexto de tenant validado por el servidor (header `x-organization-id`), nunca de valores proporcionados por el cliente.

---

## 4. Endpoints de API

### Organization

| Método | Ruta | Descripción | Tenant Requerido |
|--------|------|-------------|------------------|
| POST | `/api/v1/organizations` | Crear organización (bootstrap) | No |
| GET | `/api/v1/organizations` | Listar organizaciones del tenant | Sí |
| GET | `/api/v1/organizations/:id` | Obtener organización por ID | Sí (misma org) |
| PUT | `/api/v1/organizations/:id` | Actualizar organización | Sí (misma org) |
| DELETE | `/api/v1/organizations/:id` | Soft delete organización | Sí (misma org) |

### Clinic

| Método | Ruta | Descripción | Tenant Requerido |
|--------|------|-------------|------------------|
| POST | `/api/v1/clinics` | Crear clínica en organización | Sí (misma org) |
| GET | `/api/v1/clinics` | Listar clínicas del tenant | Sí |
| GET | `/api/v1/clinics/:id` | Obtener clínica por ID | Sí (misma org) |
| PUT | `/api/v1/clinics/:id` | Actualizar clínica | Sí (misma org) |
| DELETE | `/api/v1/clinics/:id` | Soft delete clínica | Sí (misma org) |

### Branch

| Método | Ruta | Descripción | Tenant Requerido |
|--------|------|-------------|------------------|
| POST | `/api/v1/branches` | Crear sucursal en clínica | Sí (misma org) |
| GET | `/api/v1/branches` | Listar sucursales del tenant | Sí |
| GET | `/api/v1/branches/:id` | Obtener sucursal por ID | Sí (misma org) |
| PUT | `/api/v1/branches/:id` | Actualizar sucursal | Sí (misma org) |
| DELETE | `/api/v1/branches/:id` | Soft delete sucursal | Sí (misma org) |

---

## 4.1 Reglas de Seguridad

1. **Tenant obligatorio:** Todos los endpoints excepto POST `/api/v1/organizations` requieren header `x-organization-id` válido.
2. **Validación de tenant:** El header se valida contra PostgreSQL (existe, activo, no eliminado).
3. **Same-organization check:** `requireSameOrganization()` garantiza que el recurso accedido pertenezca a la organización del tenant.
4. **No confiar en el cliente:** `organizationId` en el body se valida contra el tenant; nunca se usa para autorización.
5. **Soft delete:** Los eliminados se marcan con `deletedAt` y se excluyen de consultas.
6. **IDOR protection:** Acceso a recursos de otra organización devuelve 403 (no 404) para evitar enumeración.

---

## 5. Archivos Implementados

| Archivo | Descripción |
|---------|-------------|
| `packages/prisma/schema.prisma` | Modelos Organization, Clinic, Branch, User, Membership, Role, Permission, AuditLog |
| `packages/prisma/migrations/20261130220412_init/migration.sql` | Migración con pgcrypto + todas las tablas de dominio |
| `apps/api/src/tenant/context.ts` | `resolveTenant()`, `requireTenant()`, `requireSameOrganization()` |
| `apps/api/src/tenant/middleware.ts` | `registerTenantMiddleware()` — preHandler global para `x-organization-id` |
| `apps/api/src/lib/error.ts` | Jerarquía AppError + `registerErrorHandler()` |
| `apps/api/src/routes/organization.ts` | CRUD de organizaciones (TypeBox inline schemas) |
| `apps/api/src/routes/clinic.ts` | CRUD de clínicas (TypeBox inline schemas) |
| `apps/api/src/routes/branch.ts` | CRUD de sucursales (TypeBox inline schemas) |
| `apps/api/src/index.ts` | Registro de middleware tenant + rutas + error handler global |
| `apps/api/src/domain.test.ts` | 33 pruebas multitenant (CRUD, isolamiento, auditoría, seguridad) |

---

## 6. Pruebas

| Suite | Pruebas | Estado |
|-------|---------|--------|
| `domain.test.ts` | 33 | ✅ Pasando |
| `infrastructure.test.ts` | 6 | ✅ Pasando |
| `app.test.ts` | 2 | ✅ Pasando |
| **Total** | **41** | **✅ Todas pasando** |

Calidad de código: `pnpm typecheck`, `pnpm lint`, `pnpm test` — todos pasando.

---

## 7. Variables de Entorno

No se agregan nuevas variables. Las existentes (`DATABASE_URL`, `REDIS_HOST`, `REDIS_PORT`) se reutilizan.

---

## 8. Consideraciones de Seguridad

- El middleware de tenant está registrado directamente en la app de nivel superior (no dentro de un plugin encapsulado) para que se aplique a todas las rutas sin importar el orden de registro.
- Los errores 403 se devuelven antes que 404 cuando hay desajuste de organización, evitando filtración de existencia de recursos.
- Los soft deletes excluyen registros con `deletedAt !== null`.
- Los encabezados de error no contienen IDs de otras organizaciones.
- Los registros de auditoría y las operaciones de eliminación lógica se escriben dentro de una misma transacción PostgreSQL (`prisma.$transaction`) para garantizar atomicidad.

### Row Level Security (RLS)

Se investigó la viabilidad de PostgreSQL Row Level Security (RLS) como capa adicional de aislamiento multitenant.

**Decisión:** No se implementa RLS en PHASE 04. El aislamiento multitenant se gestiona exclusivamente a nivel de aplicación mediante:

1. Middleware de tenant que valida `x-organization-id` contra PostgreSQL en cada request.
2. `requireSameOrganization()` que verifica que el recurso accedido pertenezca a la organización del tenant.
3. Consultas filtradas siempre por `organizationId` del tenant (nunca consultas globales sin contexto de tenant).
4. Respuestas 403 (no 404) para acceso a recursos de otra organización, evitando enumeración.

**Justificación:** RLS requiere políticas por tabla, gestión de roles de PostgreSQL por tenant, y configuración de `row_security` en cada sesión. Esto añade complejidad operacional sin beneficio claro sobre el control de acceso a nivel de aplicación ya implementado. RLS puede reconsiderarse en fases posteriores si se requiere aislamiento a nivel de base de datos para cumplimiento normativo.

**Estado:** Pendiente de decisión de arquitectura. No se afirma que exista protección RLS.

---

## 9. Próximos Pasos (PHASE 05+)

1. Implementar autenticación JWT/sesión (reemplazar `x-organization-id` por token)
2. Implementar roles y permisos granulares (Role, Permission, RolePermission)
3. Implementar módulo de Pacientes
4. Implementar módulo de Citas (manual, sin auto-booking)
5. Implementar módulo de Asistentes Virtuales (OpenAI)
6. Implementar módulo de Base de Conocimiento (pgvector)
7. Implementar frontend para gestión de organizaciones, clínicas y sucursales

---

## 10. OpenAPI

OpenAPI no está implementado en PHASE 04. Los esquemas de validación de entrada y salida se definen con TypeBox en cada ruta de API (`apps/api/src/routes/`).

**Pendiente:** Agregar generación de OpenAPI/Swagger a partir de los schemas TypeBox para documentación automática de endpoints.

---

## 11. Estado de Aprobación

PHASE 04 está completo y listo para revisión humana.

- [x] Modelos de dominio definidos y migrados
- [x] Middleware de tenant implementado y funcionando
- [x] Endpoints CRUD de Organization, Clinic, Branch implementados
- [x] 33 pruebas de dominio pasando (CRUD, isolamiento multitenant, auditoría)
- [x] Typecheck, lint y tests pasando
- [ ] Revisión humana y aprobación
