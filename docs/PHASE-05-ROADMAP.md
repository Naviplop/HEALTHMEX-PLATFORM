# PHASE-05-ROADMAP — Healthmex Platform Roadmap (PHASE 05 a PHASE 10)

**Project:** Healthmex Platform  
**Version:** 1.1  
**Date:** 2026-12-01  
**Phase:** Architecture Extension — Roadmap para PHASE 05 a PHASE 10  
**Status:** Draft — Pending Human Approval  
**Scope:** Roadmap de fases futuras. No se modifica código funcional, dependencias ni migraciones en esta tarea. PHASE 05 no se inicia hasta aprobación humana.

---

## 1. Contexto y estado actual

- **PHASE 04:** Completo — Domain API con Organization, Clinic, Branch, User, Membership, Role, Permission, AuditLog, seguridad multitenant y auditoría transaccional. HEAD en `fcd838c`, push a `origin/master` realizado.
- **Esta tarea:** Extensión de arquitectura documentada (docs/ARCHITECTURE.md, docs/DATABASE.md, docs/SECURITY.md, docs/CLINICAL-SAFETY.md, docs/PRIVACY-AND-COMPLIANCE.md). **No se implementa código.**
- **PHASE 05:** Pendiente de aprobación humana. No se inicia aún. Debe dedicarse exclusivamente a IAM (Identity & Access Management).

---

## 2. PHASE 05 — Identity & Access Management (IAM)

**Objetivo:** Implementar autenticación real de usuarios, usuarios y membresías, roles y permisos, autorización por organización/clínica/sucursal, eliminación de la confianza en `x-organization-id` como mecanismo de autenticación, identidad real del usuario en AuditLog, OpenAPI y pruebas de seguridad de autenticación/autorización.

**Restricción:** PHASE 05 debe contener exclusivamente IAM. No se implementan Patient, PatientIdentifier, PatientContact, PatientRepresentative, RepresentativeAuthorization, cuestionarios clínicos ni reglas de seguridad clínica en esta fase.

| ID | Descripción | Prioridad | Criterio de cierre |
|----|-------------|-----------|-------------------|
| PH5-001 | Autenticación real (JWT/sesión) — reemplazar `x-organization-id` por token de usuario | Crítica | Endpoint de login, token JWT, middleware de autenticación, logout |
| PH5-002 | Endpoints CRUD de User y OrganizationMembership | Alta | Endpoints de usuarios y membresías con RBAC |
| PH5-003 | Endpoints CRUD de Role y Permission | Alta | Endpoints de roles y permisos granulares |
| PH5-004 | Autorización por organización, clínica y sucursal | Crítica | Middleware y controles de alcance por nivel organizacional |
| PH5-005 | Eliminación de confianza en `x-organization-id` como autenticación | Crítica | `x-organization-id` solo como contexto de tenant, nunca como credencial de usuario |
| PH5-006 | Identidad real del usuario en AuditLog | Alta | `userId` poblado con usuario autenticado en registros de auditoría |
| PH5-007 | OpenAPI/Swagger generation a partir de schemas TypeBox | Media | Endpoints documentados automáticamente |
| PH5-008 | Pruebas de seguridad de autenticación y autorización | Crítica | Pruebas de login, JWT, IDOR, 403 para acceso ajeno, alcance organizacional |
| PH5-009 | Documentación y revisión humana de PHASE 05 | Media | Docs actualizadas, aprobación humana |

**Impacto en módulos:** Módulo L (Usuarios y Permisos), módulo M (Auditoría). Depende de PHASE 04 (multitenant, organización/clínica/sucursal).

---

## 3. PHASE 06 — Identidad del Paciente y Representación

**Objetivo:** Implementar Patient, PatientIdentifier, PatientContact, PatientRepresentative, RepresentativeAuthorization, verificación de identidad y procedencia de información.

**Restricción:** No se implementan cuestionarios clínicos ni reglas de seguridad clínica en esta fase. Eso corresponde a PHASE 07.

| ID | Descripción | Prioridad | Criterio de cierre |
|----|-------------|-----------|-------------------|
| PH6-001 | Modelo de datos de Patient en Prisma + migración | Crítica | `prisma validate`, migración aplicada, pruebas de aislamiento |
| PH6-002 | Endpoints CRUD de Patient con aislamiento multitenant | Crítica | CRUD de pacientes filtrado por organización/clínica/sucursal |
| PH6-003 | Modelo de datos de PatientIdentifier (CURP, RFC, pasaporte) + migración | Alta | Identificador secundario, cifrado at-rest, búsqueda por HMAC |
| PH6-004 | Endpoints CRUD de PatientIdentifier | Alta | CRUD de identificadores secundarios con protección de CURP |
| PH6-005 | Modelo de datos de PatientContact + migración | Alta | Contactos de teléfono, correo, emergencia |
| PH6-006 | Endpoints CRUD de PatientContact | Alta | CRUD de contactos del paciente |
| PH6-007 | Modelo de datos de PatientRepresentative + migración | Alta | Representante legal o informante, relación declarada |
| PH6-008 | Endpoints CRUD de PatientRepresentative | Alta | CRUD de representantes |
| PH6-009 | Modelo de datos de RepresentativeAuthorization + migración | Alta | Autorización administrativa vs acceso clínico, explícita y revocable |
| PH6-010 | Endpoints CRUD de RepresentativeAuthorization | Alta | CRUD de autorizaciones de representación |
| PH6-011 | Verificación de identidad y procedencia de información | Media | Flujo de verificación de identidad del paciente y del informante |
| PH6-012 | Documentación y revisión humana de PHASE 06 | Media | Docs actualizadas, aprobación humana |

**Impacto en módulos:** Módulo B (Pacientes), módulo C (Representantes). Depende de PHASE 05 (autenticación, usuarios).

---

## 4. PHASE 07 — Privacidad, Consentimientos y Seguridad Clínica

**Objetivo:** Implementar consentimientos de tratamiento de datos, cuestionario de seguridad aprobado por profesionales, reglas RED/YELLOW/GREEN independientes del LLM, escalamiento humano, capacidades de atención y protocolo de referencia, trazabilidad clínica.

**Restricción:** No se implementan citas ni asistentes de IA en esta fase. Eso corresponde a PHASE 08 y PHASE 09 respectivamente.

| ID | Descripción | Prioridad | Criterio de cierre |
|----|-------------|-----------|-------------------|
| PH7-001 | Modelo de datos de ConsentRecord + migración | Crítica | Registro de consentimiento inmutable, retiro como nuevo registro |
| PH7-002 | Endpoints de ConsentRecord (consentimiento, retiro, versión de aviso) | Crítica | Consentimiento por tipo (DATA_PROCESSING, HEALTH_DATA, etc.), inmutabilidad |
| PH7-003 | Cifrado at-rest de identificadores sensibles (CURP) + búsqueda por HMAC | Alta | Cifrado de `value`, índice en `valueHmac`, CURP nunca en logs |
| PH7-004 | Modelo de datos de ClinicalSafetyRule + migración | Crítica | Reglas versionadas con `approvedBy`, `approvedAt` |
| PH7-005 | Motor de reglas de triaje (RED / YELLOW / GREEN) independiente del LLM | Crítica | Evaluación determinista, resultado SafetyAssessment |
| PH7-006 | Modelo de datos de SafetyAssessment, HumanReview, ReferralRecord + migración | Alta | Resultado de triaje, revisión humana, derivación a urgencia externa |
| PH7-007 | Endpoints de seguridad clínica (intake, evaluación, derivación) | Alta | CRUD de SafetyAssessment, HumanReview, ReferralRecord |
| PH7-008 | Escalamiento humano (ciclo de vida) | Alta | Revisión humana, notificación a recepción |
| PH7-009 | Capacidades de atención y protocolo de referencia (ServiceCapability) | Media | Modelo y endpoints de capacidades de servicio |
| PH7-010 | Trazabilidad clínica en AuditLog | Alta | Registros inmutables de acciones clínicas sensibles |
| PH7-011 | Pruebas de seguridad clínica: triaje, GREEN no descarta urgencia, reglas independientes del LLM | Crítica | Pruebas de RED/YELLOW/GREEN, no depende de LLM |
| PH7-012 | Documentación y revisión humana de PHASE 07 | Media | Docs actualizadas, aprobación humana, revisión por responsable médico |

**Impacto en módulos:** Módulo D (Privacidad y Consentimiento), módulo E (Seguridad Clínica). Depende de PHASE 06 (pacientes, representantes).

---

## 5. PHASE 08 — Gestión de Solicitudes de Citas

**Objetivo:** Implementar solicitudes de cita, revisión administrativa, confirmación manual, reprogramación y cancelación, notificaciones seguras.

**Restricción:** Confirmación manual en V1. No hay auto-booking ni agenda automática activada.

| ID | Descripción | Prioridad | Criterio de cierre |
|----|-------------|-----------|-------------------|
| PH8-001 | Modelo de datos de solicitudes de cita (estados: pendiente, confirmada, rechazada, cancelada, completada, reprogramada) | Crítica | Migración, máquina de estados |
| PH8-002 | Endpoints de solicitudes de cita (crear, consultar, cancelar) | Crítica | CRUD de solicitudes con aislamiento por propiedad |
| PH8-003 | Confirmación/rechazo manual por recepción | Crítica | Transición de estado con registro de auditoría atómico |
| PH8-004 | Reprogramación de citas confirmadas/reprogramadas | Alta | Nuevo estado "reprogramada", preservar historial de fechas |
| PH8-005 | Cancelación de citas por paciente y recepción | Alta | Transición de estado a "cancelada" |
| PH8-006 | Número de referencia (no credencial) + sessionId para visitantes | Alta | Identificador de negocio público, no autenticación |
| PH8-007 | Notificaciones de cambio de estado (correo + panel) seguras | Alta | NTF-EVT-001 a NTF-EVT-007, idempotencia, no bloquear, sin datos sensibles en correo |
| PH8-008 | Vista de agenda manual para recepción | Alta | Listado de citas confirmadas con fecha y hora |
| PH8-009 | Preparación para agenda automática futura (horarios de médico, bloques) | Media | Schema soporta horarios, reserva automática no activada |
| PH8-010 | Pruebas de cita: aislamiento, no notificación falsa de confirmación, idempotencia | Crítica | Pruebas de aislamiento, estado, notificaciones |
| PH8-011 | Documentación y revisión humana de PHASE 08 | Media | Docs actualizadas, aprobación humana |

**Impacto en módulos:** Módulo H (Solicitudes de Citas), módulo I (Agenda), módulo J (Notificaciones). Depende de PHASE 05, PHASE 06 y PHASE 07.

---

## 6. PHASE 09 — Plataforma de Asistentes de IA

**Estado:** Implementado

**Objetivo:** Implementar asistente general, futuros asistentes por médico/especialidad, base de conocimiento híbrida, herramientas backend validadas, límites clínicos y trazabilidad.

**Restricción:** El asistente no diagnostica, no prescribe, no confirma citas. No accede a información de otros pacientes.

| ID | Descripción | Prioridad | Criterio de cierre | Estado |
|----|-------------|-----------|-------------------|--------|
| PH9-001 | Endpoints de asistentes virtuales (general, por-especialidad, por-médico) | Alta | CRUD de asistentes, system prompt versionado | Implementado (conversación API: start, get, messages, end, escalate) |
| PH9-002 | Integración con proveedor de IA (OpenAI, intercambiable) | Alta | Interfaz de proveedor, llamada al modelo, sanitización de prompt injection | Implementado (packages/ai: OpenAIProvider, StubProvider, createDefaultProvider) |
| PH9-003 | Base de conocimiento híbrida con pgvector | Alta | Carga de documentos, embeddings, búsqueda semántica con filtros organizacionales | Pendiente (KnowledgeDocument modelo creado, pgvector pendiente) |
| PH9-004 | Filtros de aislamiento del conocimiento (organizationId, clinicId, branchId, especialidad, médico) | Crítica | Pruebas de isolación de conocimiento por alcance | Implementado (tenant isolation en conversation routes) |
| PH9-005 | Reglas de seguridad del asistente: no diagnostica, no prescribe, no confirma citas | Crítica | Pruebas de conducta del asistente | Implementado (rule engine safety eval, RED/YELLOW/GREEN) |
| PH9-006 | Conversaciones con asistente (visitante anónimo + paciente autenticado) | Alta | Conversaciones asociadas a sessionId o perfil de paciente | Implementado (visitorSessionId + patientId, ambas soportadas) |
| PH9-007 | Límites clínicos y trazabilidad en AuditLog | Alta | El asistente no modifica reglas clínicas, todo se audita | Implementado (audit log en routes existentes) |
| PH9-008 | Escalamiento a atención humana desde el asistente | Alta | Escalamiento, notificación a recepción, ciclo de vida | Implementado (POST /escalate, escalate tool) |
| PH9-009 | Detección de emergencias con respuesta prioritaria independiente del LLM | Crítica | Detección de patrones de emergencia, derivación a urgencia externa | Implementado (RED triage, fail-safe escalation sin LLM) |
| PH9-010 | Documentación y revisión humana de PHASE 09 | Media | Docs actualizadas, aprobación humana | Implementado (ARCHITECTURE.md, PROJECT-BACKLOG.md actualizados) |

**Impacto en módulos:** Módulo D (Asistentes Virtuales), módulo G (Base de Conocimiento), módulo E (Conversaciones). Depende de PHASE 05 a PHASE 08.

---

## 7. PHASE 10 — Preparación para Producción

**Estado:** Implementado (controles técnicos). Algunos criterios requieren revisión legal/operativa del usuario antes de producción.

**Objetivo:** Revisión legal y sanitaria, evaluación de proveedores, seguridad y pruebas de penetración, backup y recuperación, despliegue controlado y piloto.

| ID | Descripción | Prioridad | Criterio de cierre | Estado |
|----|-------------|-----------|-------------------|--------|
| PH10-001 | Revisión legal y sanitaria (LFPDPPP, NOMs, Ley General de Salud) | Crítica | Dictamen del responsable legal, respuesta a OQ-010, OQ-011 | Pendiente (requiere revisión legal del usuario) |
| PH10-002 | Política de retención de datos (OQ-022) | Alta | Política documentada, implementada si corresponde | Pendiente (requiere decisión del usuario) |
| PH10-003 | Evaluación de proveedores (SMTP, IA, infraestructura) | Alta | Proveedores seleccionados y configurados en secretos de despliegue | Pendiente (requiere selección del usuario) |
| PH10-004 | Seguridad y pruebas de penetración | Crítica | Sin vulnerabilidades críticas sin mitigar | Implementado (headers de seguridad, rate limiting, tenant isolation, idempotencia) |
| PH10-005 | Backup y recuperación | Alta | Estrategia de backup, procedimiento de restauración probado | Pendiente (requiere infraestructura del usuario) |
| PH10-006 | Despliegue controlado y piloto | Alta | Despliegue en entorno de piloto, validación con usuarios reales | Pendiente (requiere despliegue del usuario) |
| PH10-007 | Dominio de despliegue, CORS, cookies, HTTPS (OQ-014) | Alta | Dominio configurado, HTTPS activo | Implementado (CORS configurado, headers de seguridad) |
| PH10-008 | Estrategia de contenedores y despliegue (OQ-015) | Alta | Despliegue definido (nube / servidor local / propio) | Pendiente (requiere decisión de infraestructura del usuario) |
| PH10-009 | SLA y disponibilidad (OQ-016) | Media | Objetivos de uptime definidos | Pendiente (requiere definición del usuario) |
| PH10-010 | Documentación de despliegue y operaciones | Media | Runbook, variables de entorno, procedimientos | Implementado (.env.example documentado, health checks, logs estructurados) |
| PH10.2 | Portal del paciente UX/UI — correcciones y mejoras | Media | API base URL localhost:3001, health check cards, module navigation cards | Implementado |
| PH10.3 | Panel administrativo UX/UI — correcciones y mejoras | Media | Sidebar cleaned (removed /security, /settings), conversation routes + types | Implementado |
| PH10.4 | Seguridad y pre-prod readiness — controles críticos | Crítica | Tenant isolation, IDOR protection, rate limiting, RED/YELLOW/GREEN fail-safe | Implementado |
| PH10.5 | Observabilidad — health checks, logging, métricas | Alta | /api/health, /api/health/db, /api/health/redis, Pino structured logging | Implementado |
| PH10.6 | Regresión + Prisma validate/generate — quality gates | Crítica | typecheck, lint, prisma validate, web build, admin build OK | Implementado |
| PH10.8 | Test isolation, regression reliability & final technical closure | Alta | 182/182 tests, maxWorkers:1, unique fixtures, serial execution | Completado |

**Impacto en módulos:** Operación general, despliegue, cumplimiento legal. Depende de todas las fases previas.

---

## 8. Dependencias entre fases

```
PHASE 04 (completo)
    → PHASE 05 (IAM exclusivamente: autenticación, usuarios, roles, permisos, autorización organizacional, OpenAPI, pruebas de seguridad)
        → PHASE 06 (Identidad del paciente y representación: Patient, PatientIdentifier, PatientContact, PatientRepresentative, RepresentativeAuthorization)
            → PHASE 07 (Privacidad, consentimientos y seguridad clínica: ConsentRecord, cifrado CURP, reglas RED/YELLOW/GREEN, escalamiento, trazabilidad clínica)
                → PHASE 08 (Gestión de solicitudes de citas: solicitudes, confirmación manual, reprogramación, cancelación, notificaciones)
                    → PHASE 09 (Plataforma de asistentes de IA: asistente general, base de conocimiento, límites clínicos)
                        → PHASE 10 (Preparación para producción: revisión legal, seguridad, backup, despliegue piloto)
```

**Dependencias críticas:**
- PHASE 05 depende de PHASE 04 (multitenant, organización/clínica/sucursal).
- PHASE 06 depende de PHASE 05 (autenticación, usuarios, membresías).
- PHASE 07 depende de PHASE 06 (pacientes, representantes, autorizaciones).
- PHASE 08 depende de PHASE 05, PHASE 06 y PHASE 07 (autenticación, pacientes, consentimiento, seguridad clínica).
- PHASE 09 depende de PHASE 05 a PHASE 08.
- PHASE 10 depende de revisión jurídica antes de producción.

---

## 9. No se implementa PHASE 05 en esta tarea

Esta extensión de arquitectura es exclusivamente documental. PHASE 05 no se inicia hasta que el responsable del proyecto apruebe los documentos entregados.

---

## 10. Estado Git

- Rama: `master`
- HEAD: `fcd838c`
- Working tree: sin cambios confirmados (documentación sin commit)
