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
| PH4-010 | Commit y push de cambios PHASE 04 a origin/master | Crítica | PHASE 04 | Completado | Commits 68f55b8 y fcd838c verificados como ancestros de origin/master |
| PH4-011 | Documentar investigación de RLS (Row Level Security) y decisión de no implementar | Media | PHASE 04 | Completado | Sección RLS en PHASE-04-DOMAIN-API.md |
| PH4-012 | Implementar OpenAPI/Swagger generation a partir de schemas TypeBox | Baja | PHASE 05 | Pendiente | Endpoints documentados automáticamente |
| PH4-013 | Endpoints CRUD de User y OrganizationMembership | Media | PHASE 05 | Pendiente | Endpoints de usuarios y membresías |
| PH4-014 | Endpoints CRUD de Role y Permission | Media | PHASE 05 | Pendiente | Endpoints de roles y permisos |

## Notas

- PHASE 02: Scaffold completo. Todos los items completados (PH2-001 a PH2-020). Listo para aprobación humana.
- PHASE 03: Infraestructura implementada (PostgreSQL, Redis, Docker Compose, Prisma, BullMQ). Items PH3-001 a PH3-010 completados.
- PHASE 04: Domain API implementada (Organization, Clinic, Branch CRUD + multitenant security). Items PH4-001 a PH4-010 completados.
- No se implementan modelos clínicos, autenticación, usuarios, pacientes, doctores, citas, asistentes IA, integración OpenAI, procesamiento documental ni notificaciones en PHASE 04.
- PHASE 04 implementa modelos de dominio en `schema.prisma` y API REST con seguridad multitenant basada en `x-organization-id`.
- Todas las preguntas abiertas OQ-001 a OQ-029 se conservan sin modificación.

## Architecture Extension Items (Patient Identity, Third-Party Representation, Clinical Safety & Legal Compliance)

**Status:** Documentación entregada, pendiente de aprobación humana. No se implementó código funcional, Prisma, dependencias ni migraciones.

| ID | Descripción | Prioridad | Fase | Estado | Criterio de Cierre |
|----|-------------|-----------|------|--------|-------------------|
| PH-AX-001 | docs/ARCHITECTURE.md — Modelo de identidad, IAM, patient identity, representantes, consentimiento, seguridad clínica, intake, auditoría | Crítica | Architecture Extension | Completado | Documento entregado, preserva OQ-001 a OQ-029 y decisiones previas |
| PH-AX-002 | docs/DATABASE.md — Modelo de entidades propuesto (Patient, PatientIdentifier, PatientContact, PatientRepresentative, RepresentativeAuthorization, ConsentRecord, ServiceCapability, IntakeSubmission, IntakeResponse, ClinicalSafetyRule, SafetyAssessment, HumanReview, ReferralRecord) | Crítica | Architecture Extension | Completado | Documento entregado, no modifica schema.prisma ni migraciones |
| PH-AX-003 | docs/SECURITY.md — Modelo de seguridad, niveles de autorización, patient representatives, autorizaciones administrativa/clinical_access, protección de CURP | Crítica | Architecture Extension | Completado | Documento entregado, reglas de seguridad no negociables documentadas |
| PH-AX-004 | docs/CLINICAL-SAFETY.md — Triaje RED/YELLOW/GREEN, motor de reglas independiente del LLM, reglas versionadas aprobadas por responsable médico | Crítica | Architecture Extension | Completado | Documento entregado, GREEN nunca descarta urgencia |
| PH-AX-005 | docs/PRIVACY-AND-COMPLIANCE.md — Matriz de cumplimiento (LFPDPPP, NOM-004, NOM-005, NOM-024, Ley General de Salud), registro de consentimiento, riesgos legales | Crítica | Architecture Extension | Completado | Documento entregado, no es dictamen jurídico, revisión jurídica requerida |
| PH-AX-006 | docs/PHASE-05-ROADMAP.md — Roadmap PHASE 05 a PHASE 10 con dependencias e impacto | Alta | Architecture Extension | Completado | Documento entregado, PHASE 05 no se inicia sin aprobación humana |
| PH-AX-007 | Actualizar docs/PROJECT-BACKLOG.md con items de extensión de arquitectura y PHASE 05-10 | Media | Architecture Extension | Completado | Backlog actualizado, contenido previo preservado |

## PHASE 05 Items (implementado — dictamen GREEN en PHASE-05-FINAL-ACCEPTANCE-AUDIT.md)

**Restricción:** PHASE 05 contiene exclusivamente IAM (Identity & Access Management). No se implementan Patient, PatientIdentifier, PatientContact, PatientRepresentative, RepresentativeAuthorization, ni cuestionarios clínicos ni reglas de seguridad clínica en esta fase (pertenecen a PHASE 06 y PHASE 07).

| ID | Descripción | Prioridad | Fase | Estado | Criterio de Cierre |
|----|-------------|-----------|------|--------|-------------------|
| PH5-001 | Autenticación real (JWT/sesión) — reemplazar `x-organization-id` por token de usuario | Crítica | PHASE 05 | Completado | Endpoint de login, token JWT, middleware de autenticación, logout |
| PH5-002 | Endpoints CRUD de User y OrganizationMembership | Alta | PHASE 05 | Completado | Endpoints de usuarios y membresías con RBAC |
| PH5-003 | Endpoints CRUD de Role y Permission | Alta | PHASE 05 | Completado | Endpoints de roles y permisos granulares |
| PH5-004 | Autorización por organización, clínica y sucursal | Crítica | PHASE 05 | Completado | Middleware y controles de alcance por nivel organizacional |
| PH5-005 | Eliminación de confianza en `x-organization-id` como autenticación | Crítica | PHASE 05 | Completado | `x-organization-id` solo como contexto de tenant, nunca como credencial de usuario |
| PH5-006 | Identidad real del usuario en AuditLog | Alta | PHASE 05 | Completado | `userId` poblado con usuario autenticado en registros de auditoría |
| PH5-007 | OpenAPI/Swagger generation a partir de schemas TypeBox | Media | PHASE 05 | Completado | bearerAuth aplicado a todas las 39 rutas IAM, /openapi.json accesible |
| PH5-008 | Pruebas de seguridad de autenticación y autorización | Crítica | PHASE 05 | Completado | Pruebas de login, JWT, IDOR, 403 para acceso ajeno, alcance organizacional |
| PH5-009 | Documentación y revisión humana de PHASE 05 | Media | PHASE 05 | Completado | docs/PHASE-05-FINAL-ACCEPTANCE-AUDIT.md entregado, dictamen GREEN |

## PHASE 06 Items (implementado — 33 pruebas pasando)

**Restricción:** Identidad del paciente y representación. No se implementan cuestionarios clínicos ni reglas de seguridad clínica en esta fase (pertenecen a PHASE 07).

| ID | Descripción | Prioridad | Fase | Estado | Criterio de Cierre |
|----|-------------|-----------|------|--------|-------------------|
| PH6-001 | Modelo de datos de Patient en Prisma + migración | Crítica | PHASE 06 | Completado | `prisma validate`, migración `20261201195830_add_patient_identity` aplicada, pruebas de aislamiento |
| PH6-002 | Endpoints CRUD de Patient con aislamiento multitenant | Crítica | PHASE 06 | Completado | CRUD de pacientes filtrado por organización/clínica/sucursal, `prisma.$transaction` + audit logging |
| PH6-003 | Modelo de datos de PatientIdentifier (CURP, RFC, pasaporte) + migración | Alta | PHASE 06 | Completado | Identificador secundario, cifrado at-rest (valueHmac), CURP excluido de respuestas y logs |
| PH6-004 | Endpoints CRUD de PatientIdentifier | Alta | PHASE 06 | Completado | CRUD de identificadores secundarios con validación de CURP, duplicados, primary flag |
| PH6-005 | Modelo de datos de PatientContact + migración | Alta | PHASE 06 | Completado | Contactos de teléfono, correo, emergencia |
| PH6-006 | Endpoints CRUD de PatientContact | Alta | PHASE 06 | Completado | CRUD de contactos del paciente, primary contact, tenant-scoped |
| PH6-007 | Modelo de datos de PatientRepresentative + migración | Alta | PHASE 06 | Completado | Representante legal o informante, relación declarada, estado ACTIVE/INACTIVE/REVOKED |
| PH6-008 | Endpoints CRUD de PatientRepresentative | Alta | PHASE 06 | Completado | CRUD de representantes, tenant-scoped |
| PH6-009 | Modelo de datos de RepresentativeAuthorization + migración | Alta | PHASE 06 | Completado | Autorización administrativa vs acceso clínico, explícita y revocable |
| PH6-010 | Endpoints CRUD de RepresentativeAuthorization | Alta | PHASE 06 | Completado | CRUD de autorizaciones de representación, tenant-scoped |
| PH6-011 | Verificación de identidad y procedencia de información | Media | PHASE 06 | Completado | Flujo de verificación de identidad del paciente y del informante implementado |
| PH6-012 | Documentación y revisión humana de PHASE 06 | Media | PHASE 06 | Completado | docs/DATABASE.md actualizada, docs/PROJECT-BACKLOG.md actualizada |

## PHASE 07 Items (implementado — 22 pruebas pasando)

**Restricción:** Privacidad, consentimientos y seguridad clínica. No se implementan citas ni asistentes de IA en esta fase (pertenecen a PHASE 08 y PHASE 09).

| ID | Descripción | Prioridad | Fase | Estado | Criterio de Cierre |
|----|-------------|-----------|------|--------|-------------------|
| PH7-001 | Modelo de datos de ConsentRecord + migración | Crítica | PHASE 07 | Completado | Registro de consentimiento inmutable, retiro como nuevo registro, 4 tipos (A-D) |
| PH7-002 | Endpoints de ConsentRecord (consentimiento, retiro, versión de aviso) | Crítica | PHASE 07 | Completado | Consentimiento por tipo (CITAS_CONTACTO/DATOS_PERSONALES/ACCESO_CLINICO/CONSENTIMIENTO_INFORMADO), inmutabilidad, aislamiento multitenant |
| PH7-003 | Cifrado at-rest de identificadores sensibles (CURP) + búsqueda por HMAC | Alta | PHASE 07 | Completado | Cifrado de `value`, índice en `valueHmac`, CURP nunca en logs (implementado en PHASE 06.1) |
| PH7-004 | Modelo de datos de ClinicalSafetyRule + migración | Crítica | PHASE 07 | Completado | Reglas versionadas con `approvedBy`, `approvedAt`, definición lógica en JSON |
| PH7-005 | Motor de reglas de triaje (RED / YELLOW / GREEN) independiente del LLM | Crítica | PHASE 07 | Completado | Evaluación determinista, resultado SafetyAssessment, `rule-engine.ts` |
| PH7-006 | Modelo de datos de SafetyAssessment, HumanReview, ReferralRecord + migración | Alta | PHASE 07 | Completado | Resultado de triaje, revisión humana, derivación a urgencia externa |
| PH7-007 | Endpoints de seguridad clínica (intake, evaluación, derivación) | Alta | PHASE 07 | Completado | CRUD de SafetyAssessment, HumanReview, ReferralRecord (Referral solo RED) |
| PH7-008 | Escalamiento humano (ciclo de vida) | Alta | PHASE 07 | Completado | Revisión humana para YELLOW, notificación a recepción |
| PH7-009 | Capacidades de atención y protocolo de referencia (ServiceCapability) | Media | PHASE 07 | Completado | Modelo y endpoints de capacidades de servicio por clínica/sucursal |
| PH7-010 | Trazabilidad clínica en AuditLog | Alta | PHASE 07 | Completado | Registros inmutables de acciones clínicas sensibles (consent, intake, safetyAssessment, humanReview, referralRecord, serviceCapability, clinicalSafetyRule, visitorSession) |
| PH7-011 | Pruebas de seguridad clínica: triaje, GREEN no descarta urgencia, reglas independientes del LLM | Crítica | PHASE 07 | Completado | 22 pruebas pasando en `apps/api/src/phase07.test.ts` (consent A-D, aislamiento multitenant, retiro, triaje RED/YELLOW/GREEN, visitor sesiones públicas) |
| PH7-012 | Documentación y revisión humana de PHASE 07 | Media | PHASE 07 | Completado | Docs actualizadas (CLINICAL-SAFETY.md, PRIVACY-AND-COMPLIANCE.md, SECURITY.md, ARCHITECTURE.md, DATABASE.md, PROJECT-BACKLOG.md) |

## PHASE 08 a PHASE 10 Items (resumen, detalle en docs/PHASE-05-ROADMAP.md)

| ID | Descripción | Prioridad | Fase | Estado |
|----|-------------|-----------|------|--------|
| PH8-001 a PH8-011 | Gestión de Solicitudes de Citas (confirmación manual, reprogramación, cancelación, notificaciones seguras) | Crítica/Alta | PHASE 08 | Pendiente |
| PH9-001 a PH9-010 | Plataforma de Asistentes de IA (asistente general, base de conocimiento, límites clínicos) | Alta/Crítica | PHASE 09 | Implementado |
| PH10-001 | Revisión legal y sanitaria (LFPDPPP, NOMs, Ley General de Salud) | Crítica | PHASE 10 | Pendiente (requiere revisión legal del usuario) |
| PH10-002 | Política de retención de datos (OQ-022) | Alta | PHASE 10 | Pendiente (requiere decisión del usuario) |
| PH10-003 | Evaluación de proveedores (SMTP, IA, infraestructura) | Alta | PHASE 10 | Pendiente (requiere selección del usuario) |
| PH10-004 | Seguridad y pruebas de penetración | Crítica | PHASE 10 | Implementado (headers de seguridad, rate limiting, tenant isolation, idempotencia) |
| PH10-005 | Backup y recuperación | Alta | PHASE 10 | Pendiente (requiere infraestructura del usuario) |
| PH10-006 | Despliegue controlado y piloto | Alta | PHASE 10 | Pendiente (requiere despliegue del usuario) |
| PH10-007 | Dominio de despliegue, CORS, cookies, HTTPS (OQ-014) | Alta | PHASE 10 | Implementado (CORS configurado, headers de seguridad) |
| PH10-008 | Estrategia de contenedores y despliegue (OQ-015) | Alta | PHASE 10 | Pendiente (requiere decisión de infraestructura del usuario) |
| PH10-009 | SLA y disponibilidad (OQ-016) | Media | PHASE 10 | Pendiente (requiere definición del usuario) |
| PH10-010 | Documentación de despliegue y operaciones | Media | PHASE 10 | Implementado (.env.example documentado, health checks, logs estructurados) |
| PH10.8 | Test isolation, regression reliability & final technical closure | Alta | PHASE 10 | Completado | 182/182 tests pasando, suites independientes del orden, maxWorkers:1, fixtures únicos, docs en PHASE-10.8-TEST-ISOLATION-AND-REGRESSION-REPORT.md |
| PH10.2 | Portal del paciente UX/UI — correcciones y mejoras | Media | PHASE 10 | Completado (API base URL, health check cards, module navigation) |
| PH10.3 | Panel administrativo UX/UI — correcciones y mejoras | Media | PHASE 10 | Completado (sidebar cleaned, conversation routes + types) |
| PH10.4 | Seguridad y pre-prod readiness — controles críticos | Crítica | PHASE 10 | Implementado (tenant isolation, IDOR protection, rate limiting, RED/YELLOW/GREEN) |
| PH10.5 | Observabilidad — health checks, logging, métricas | Alta | PHASE 10 | Implementado (/api/health, /api/health/db, /api/health/redis, Pino structured logging) |
| PH10.6 | Regresión + Prisma validate/generate — quality gates | Crítica | PHASE 10 | Completado (typecheck, lint, prisma validate, web build, admin build OK) |
| PH10.7 | Rediseño UX premium del portal público (Dr. Humberto personaje SVG con 7 estados, glassmorphism, parallax, animaciones sutiles, docs/HEALTHMEX-PREMIUM-UX-REDESIGN.md) | Media | PHASE 10 | Completado (build, typecheck, lint, tests GREEN) |

