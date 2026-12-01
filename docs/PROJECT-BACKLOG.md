# Healthmex Project Backlog

All items from PHASE 01 are preserved. PHASE 02 scaffold items are added below.

## Open Questions from PHASE 01 (OQ-001 to OQ-029)

These questions remain open and must be answered by the project owner before PHASE 03 (infrastructure) or production deployment.

### Bloqueante Diseño Técnico (0)
None.

### Configuración de Clínica (13)
| ID | Pregunta | Módulo | Prioridad | Fase Objetivo | Estado | Criterio de Cierre |
|----|----------|--------|-----------|---------------|--------|-------------------|
| OQ-001 | ¿Cuál es el nombre legal de la organización/clínica inicial? | Organización / Clínica | Alta | PHASE 03 | Abierto | Nombre configurado en panel administrativo |
| OQ-002 | ¿Cuál es el RFC de la clínica inicial? | Organización / Clínica | Alta | PHASE 03 | Abierto | RFC configurado en panel administrativo |
| OQ-003 | ¿Cuál es la dirección de la clínica inicial? | Organización / Clínica | Alta | PHASE 03 | Abierto | Dirección configurada en panel administrativo |
| OQ-004 | ¿Cuál es el horario de atención de la clínica inicial? | Agenda / Citas | Alta | PHASE 03 | Abierto | Horarios configurados en panel administrativo |
| OQ-005 | ¿Cuáles son las especialidades médicas iniciales? | Especialidades | Alta | PHASE 03 | Abierto | Especialidades cargadas en base de datos |
| OQ-006 | ¿Quiénes son los médicos iniciales? | Médicos | Alta | PHASE 03 | Abierto | Médicos cargados en directorio |
| OQ-017 | ¿Cuál es el tiempo de inactividad antes de marcar conversación como abandonada? | Conversaciones | Media | PHASE 03 | Abierto | Valor configurado (default: 30 min) |
| OQ-018 | ¿Cuál es el tamaño máximo permitido para documentos de conocimiento? | Base de Conocimiento | Media | PHASE 03 | Abierto | Valor configurado (default: 10 MB) |
| OQ-019 | ¿Qué tipos de archivo se permiten para documentos de conocimiento? | Base de Conocimiento | Media | PHASE 03 | Abierto | Lista configurada (default: PDF, TXT, DOCX) |
| OQ-023 | ¿Cuál es el tiempo de expiración por defecto del token de verificación de un solo uso para envío de información adicional de visitante? | Solicitudes de Citas | Media | PHASE 03 | Abierto | Valor configurado (default: 24 horas) |
| OQ-024 | ¿Cuál es el número máximo de intentos de uso del token de verificación antes de invalidarlo? | Solicitudes de Citas | Media | PHASE 03 | Abierto | Valor configurado (default: 3 intentos) |
| OQ-025 | ¿Cuál es el tiempo de expiración por defecto del sessionId de visitante anónimo? | Conversaciones / Seguridad | Media | PHASE 03 | Abierto | Valor configurado (default: 30 min inactividad) |
| OQ-029 | ¿Cómo se inicia la asociación entre perfil de médico y cuenta de usuario (invitación de admin, auto-registro del médico)? | Médicos / Usuarios y Permisos | Media | PHASE 03 | Abierto | Flujo documentado e implementado |

### Operación en Producción (11)
| ID | Pregunta | Módulo | Prioridad | Fase Objetivo | Estado | Criterio de Cierre |
|----|----------|--------|-----------|---------------|--------|-------------------|
| OQ-007 | ¿Cuál es el proveedor de SMTP y las credenciales para notificaciones por correo? | Notificaciones | Alta | Producción | Abierto | Credenciales configuradas en secretos de despliegue |
| OQ-008 | ¿OpenAI es el proveedor de IA definitivo o se prefiere Azure OpenAI / Anthropic? | Asistentes Virtuales / IA | Alta | Producción | Abierto | Decisión documentada y proveedor configurado |
| OQ-009 | ¿Cuál es la cuota mensual esperada y presupuesto de tokens para IA? | Asistentes Virtuales / IA | Media | Producción | Abierto | Cuota y presupuesto definidos |
| OQ-010 | ¿Qué legislación mexicana de protección de datos personales aplica? | Privacidad / Seguridad | Alta | Producción | Abierto | Revisión legal documentada (LFPDPPP) |
| OQ-011 | ¿Requiere consentimiento explícito de pacientes para procesamiento de datos de salud? | Privacidad / Pacientes | Alta | Producción | Abierto | Flujo de consentimiento implementado |
| OQ-014 | ¿Cuál es el dominio de despliegue de la plataforma? | Despliegue / Infraestructura | Alta | Producción | Abierto | Dominio configurado en CORS, cookies, HTTPS, PWA |
| OQ-015 | ¿Dónde se desplegará (infraestructura propia, nube, servidor local)? | Despliegue / Infraestructura | Alta | Producción | Abierto | Estrategia de contenedores definida |
| OQ-016 | ¿Cuáles son los requisitos de SLA y disponibilidad? | Operación | Media | Producción | Abierto | Objetivos de uptime y tiempo de respuesta definidos |
| OQ-022 | ¿Cuál es la política de retención de datos de pacientes y conversaciones? | Privacidad / Auditoría | Media | Producción | Abierto | Política de retención documentada |
| OQ-026 | ¿Cuál es la política máxima de reintentos y backoff para notificaciones fallidas en el Outbox? | Notificaciones | Media | PHASE 03 | Abierto | Política configurada (default: 3 reintentos, backoff exponencial iniciando en 60s) |
| OQ-028 | ¿Qué campos se consideran "mínimo necesario" para acceso de recepción a información sensible de citas? | Seguridad / Privacidad | Media | PHASE 03 | Abierto | Campos definidos y aplicados en panel seguro |

### Mejora Futura (5)
| ID | Pregunta | Módulo | Prioridad | Fase Objetivo | Estado | Criterio de Cierre |
|----|----------|--------|-----------|---------------|--------|-------------------|
| OQ-012 | ¿Se requiere integración con sistemas de historiales clínicos existentes? | Integraciones | Baja | Posterior | Abierto | Decisión documentada |
| OQ-013 | ¿Se requiere integración con laboratorios o farmacias? | Integraciones | Baja | Posterior | Abierto | Decisión documentada |
| OQ-020 | ¿Cuántos roles de usuario adicionales se necesitan más allá de los 5 definidos? | Usuarios y Permisos | Baja | Posterior | Abierto | Roles adicionales definidos |
| OQ-021 | ¿Se requiere autenticación multifactor (MFA) para personal de la clínica? | Seguridad | Baja | Posterior | Abierto | Decisión documentada |
| OQ-027 | ¿Existe un límite máximo de reprogramaciones por cita antes de requerir intervención de administración? | Solicitudes de Citas / Agenda | Baja | Posterior | Abierto | Límite definido o confirmado sin límite |

## PHASE 02 Scaffold Items

| ID | Descripción | Prioridad | Fase | Estado | Criterio de Cierre |
|----|-------------|-----------|------|--------|-------------------|
| PH2-001 | Monorepo con pnpm workspaces + Turborepo | Crítica | PHASE 02 | Completado | pnpm install, turbo build funcionando |
| PH2-002 | Frontend público con TanStack Start 1.0 + React | Crítica | PHASE 02 | Completado | App web compila y sirve en dev |
| PH2-003 | Panel administrativo con TanStack Start 1.0 + React | Crítica | PHASE 02 | Completado | App admin compila y sirve en dev |
| PH2-004 | Backend API con Fastify 5 + TypeScript + TypeBox | Crítica | PHASE 02 | Completado | Endpoint /api/health funcionando |
| PH2-005 | Contratos compartidos en packages/contracts | Crítica | PHASE 02 | Completado | TypeBox schemas usados por frontend y backend |
| PH2-006 | Paquete UI compartido en packages/ui | Alta | PHASE 02 | Completado | Componentes base exportados |
| PH2-007 | Configuración TypeScript compartida | Alta | PHASE 02 | Completado | tsconfig base heredado por todos los paquetes/apps |
| PH2-008 | Configuración ESLint compartida | Alta | PHASE 02 | Completado | eslint.config.js heredado por todos los paquetes/apps |
| PH2-009 | Paquete Prisma como owner del esquema futuro | Alta | PHASE 02 | Completado | schema.prisma placeholder sin modelos clínicos |
| PH2-010 | Paquete AI con interfaces y contratos | Media | PHASE 02 | Completado | Interfaces de proveedor IA definidas |
| PH2-011 | Dockerfiles para web, admin, api | Alta | PHASE 02 | Completado | Imágenes multi-stage, usuario no root, health checks |
| PH2-012 | docker-compose.yml para PostgreSQL + Redis | Alta | PHASE 02 | Completado | Servicios definidos (no iniciados en PHASE 02) |
| PH2-013 | CI workflow (lint, typecheck, test, build, audit) | Crítica | PHASE 02 | Completado | GitHub Actions workflow configurado |
| PH2-014 | Security workflow (CodeQL, dependabot, audit) | Crítica | PHASE 02 | Completado | GitHub Actions security configurado |
| PH2-015 | CodeQL workflow | Alta | PHASE 02 | Completado | Análisis estático configurado |
| PH2-016 | Vitest tests para apps y paquetes | Alta | PHASE 02 | Completado | Tests unitarios pasando |
| PH2-017 | Playwright smoke tests para web y admin | Alta | PHASE 02 | Completado | Tests E2E pasando |
| PH2-018 | PROJECT-BACKLOG.md con preguntas OQ-001 a OQ-029 | Crítica | PHASE 02 | Completado | Backlog conservado y actualizado |
| PH2-019 | PHASE-02-SCAFFOLD-REPORT.md | Crítica | PHASE 02 | Pendiente | Reporte entregado para aprobación humana |
| PH2-020 | .gitignore, .editorconfig, .npmrc, README.md | Media | PHASE 02 | Completado | Archivos de configuración raíz creados |

## PHASE 03 Infrastructure Items

| ID | Descripción | Prioridad | Fase | Estado | Criterio de Cierre |
|----|-------------|-----------|------|--------|-------------------|
| PH3-001 | Docker Compose con PostgreSQL + Redis (localhost-only, healthchecks, volúmenes) | Crítica | PHASE 03 | Completado | `docker compose config` válido, puertos 5433/6380, `restart: unless-stopped` |
| PH3-002 | Archivos de entorno (.env.example, .env.docker.example, .gitignore) | Crítica | PHASE 03 | Completado | Plantillas creadas, archivos reales gitignored |
| PH3-003 | Paquete @repo/prisma: schema.prisma con HealthCheck, cliente Prisma singleton, migraciones | Crítica | PHASE 03 | Completado | `prisma validate` OK, `prisma generate` OK, cliente accesible vía imports |
| PH3-004 | Conexión PostgreSQL en apps/api vía Prisma + healthcheck /api/health/db | Crítica | PHASE 03 | Completado | Endpoint responde `connected: true`, prueba SELECT 1 pasa |
| PH3-005 | Conexión Redis en apps/api vía ioredis + healthcheck /api/health/redis | Crítica | PHASE 03 | Completado | Endpoint responde `connected: true`, prueba PING pasa |
| PH3-006 | Integración BullMQ en apps/api (Queue, Worker, graceful shutdown) | Alta | PHASE 03 | Completado | Prueba de job pasa, cierre ordenado de conexiones |
| PH3-007 | Pruebas de infraestructura (PostgreSQL, Redis, BullMQ) | Alta | PHASE 03 | Completado | 8 pruebas pasando en `apps/api/src/infrastructure.test.ts` |
| PH3-008 | Documentación PHASE-03-INFRASTRUCTURE.md | Media | PHASE 03 | Completado | Guía de inicio, detención, verificación y solución de errores |
| PH3-009 | Validación de calidad: typecheck, lint, test, build, prisma validate/generate | Crítica | PHASE 03 | Completado | Todos los quality gates pasan en turbo |
| PH3-010 | Commit y push de cambios PHASE 03 a origin/master | Crítica | PHASE 03 | Completado | Cambios en repositorio remoto |

## PHASE 04 Domain API Items

| ID | Descripción | Prioridad | Fase | Estado | Criterio de Cierre |
|----|-------------|-----------|------|--------|-------------------|
| PH4-001 | Modelos de dominio en schema.prisma (Organization, Clinic, Branch, User, Membership, Role, Permission, AuditLog) | Crítica | PHASE 04 | Completado | `prisma validate` OK, migración aplicada |
| PH4-002 | Middleware de tenant (resolveTenant, requireTenant, requireSameOrganization) | Crítica | PHASE 04 | Completado | Middleware valida x-organization-id contra DB |
| PH4-003 | Endpoints CRUD de Organization (POST/GET/PUT/DELETE) | Crítica | PHASE 04 | Completado | 11 pruebas pasando |
| PH4-004 | Endpoints CRUD de Clinic (POST/GET/PUT/DELETE) | Crítica | PHASE 04 | Completado | 10 pruebas pasando |
| PH4-005 | Endpoints CRUD de Branch (POST/GET/PUT/DELETE) | Crítica | PHASE 04 | Completado | 7 pruebas pasando |
| PH4-006 | Pruebas de isolamiento multitenant (IDOR, cross-tenant rejection) | Crítica | PHASE 04 | Completado | 5 pruebas de seguridad pasando |
| PH4-007 | Logs de auditoría para operaciones de delete | Alta | PHASE 04 | Completado | 1 prueba de auditoría pasando |
| PH4-008 | Documentación PHASE-04-DOMAIN-API.md | Media | PHASE 04 | Completado | Guía de API, seguridad, endpoints |
| PH4-009 | Validación de calidad: typecheck, lint, test | Crítica | PHASE 04 | Completado | 41 pruebas pasando, quality gates OK |
| PH4-010 | Commit y push de cambios PHASE 04 a origin/master | Crítica | PHASE 04 | Pendiente | Cambios en repositorio remoto |
| PH4-011 | Documentar investigación de RLS (Row Level Security) y decisión de no implementar | Media | PHASE 04 | Completado | Sección RLS en PHASE-04-DOMAIN-API.md |
| PH4-012 | Implementar OpenAPI/Swagger generation a partir de schemas TypeBox | Baja | PHASE 05 | Pendiente | Endpoints documentados automáticamente |
| PH4-013 | Endpoints CRUD de User y OrganizationMembership | Media | PHASE 05 | Pendiente | Endpoints de usuarios y membresías |
| PH4-014 | Endpoints CRUD de Role y Permission | Media | PHASE 05 | Pendiente | Endpoints de roles y permisos |

## Notas

- PHASE 02: Scaffold completo. Todos los items completados (PH2-001 a PH2-020). Listo para aprobación humana.
- PHASE 03: Infraestructura implementada (PostgreSQL, Redis, Docker Compose, Prisma, BullMQ). Items PH3-001 a PH3-010 completados.
- PHASE 04: Domain API implementada (Organization, Clinic, Branch CRUD + multitenant security). Items PH4-001 a PH4-009 completados. PH4-010 pendiente (commit y push).
- No se implementan modelos clínicos, autenticación, usuarios, pacientes, doctores, citas, asistentes IA, integración OpenAI, procesamiento documental ni notificaciones en PHASE 04.
- PHASE 04 implementa modelos de dominio en `schema.prisma` y API REST con seguridad multitenant basada en `x-organization-id`.
- Todas las preguntas abiertas OQ-001 a OQ-029 se conservan sin modificación.
