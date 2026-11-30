# PHASE 01 THIRD REVIEW REPORT — Healthmex Platform

**Project:** Healthmex Platform  
**Version:** 1.0  
**Date:** 2026-11-30  
**Status:** READY FOR HUMAN APPROVAL  
**Phase:** 01 — Functional Specification  
**Review:** Third Functional Review — Security Consistency Corrections

---

## 1. Resumen Ejecutivo

El tercer review de PHASE 01 se ha completado. Se aplicaron correcciones de consistencia de seguridad (H-01 a H-10) en 8 documentos de especificación. Todos los documentos han sido actualizados a versión 1.2 (APPOINTMENTS_SPEC.md) o se mantienen en versión 1.1 con correcciones aplicadas (USER_ROLES.md, USER_FLOWS.md, ACCEPTANCE_CRITERIA.md, ASSISTANT_SPEC.md, OPEN_QUESTIONS.md). NOTIFICATIONS_SPEC.md y FUNCTIONAL_SPEC.md fueron verificados y no requirieron cambios estructurales.

**Estado final:** READY FOR HUMAN APPROVAL  
**Bloqueo:** PHASE 01 permanece bloqueada hasta obtener aprobación humana del responsable del proyecto. No proceder a PHASE 02 (scaffold e implementación) sin esta aprobación.

---

## 2. Correcciones Aplicadas por Ítem

### H-01 — Appointment ownership and reference numbers

**Documentos afectados:** APPOINTMENTS_SPEC.md, USER_FLOWS.md, ACCEPTANCE_CRITERIA.md

**Cambios:**
- `APPT-OWN-001` a `APPT-OWN-007`: Definición completa de propiedad de solicitudes (sessionId para visitantes, cuenta para pacientes autenticados, número de referencia no es credencial).
- `APPT-OWN-M-001` a `APPT-OWN-M-007`: Mecanismo de token de un solo uso para envío de información adicional por visitante (expiración, un solo uso, límites de intentos, almacenamiento seguro como hash, revocación).
- `APPT-FIELD-001` a `APPT-FIELD-012`: Matriz de permisos a nivel de campo con separación de observaciones administrativas (recepción) vs notas clínicas (solo sistema externo).
- `APPT-C-019`, `APPT-C-020`: Criterios de aceptación que número de referencia no es credencial y requiere token de un solo uso.
- `UF-004`: `sessionId` criptográficamente seguro; número de referencia no es credencial.
- `UF-012`: Envío de información adicional requiere token de un solo uso o autenticación como paciente; número de referencia por sí solo no autoriza.
- `AC-APPT-002`: Corregido para requerir token de un solo uso en lugar de número de referencia solo.
- `AC-SEC-008`: Número de referencia no es credencial de autenticación.

### H-02 — Anonymous session security

**Documentos afectados:** USER_FLOWS.md, USER_ROLES.md, ACCEPTANCE_CRITERIA.md, FUNCTIONAL_SPEC.md

**Cambios:**
- `UFR-001`: `sessionId` generado de forma criptográficamente segura; número de referencia no es credencial.
- `UF-004`: `sessionId` criptográficamente seguro; visitante sin panel seguro.
- `USER_ROLES.md` `RUS-006`, `RUS-007`: Sesiones anónimas con `sessionId` seguro; visitante no accede a solicitudes ajenas.
- `AC-SEC-007`: `sessionId` único, no predecible, expira por inactividad; backend rechaza `sessionId` inválido/expirado.
- `RF-CON-003` (FUNCTIONAL_SPEC.md): Ya cubría identificación segura de sesiones anónimas.

### H-03 — Transactional Outbox

**Documentos afectados:** APPOINTMENTS_SPEC.md, NOTIFICATIONS_SPEC.md, ACCEPTANCE_CRITERIA.md, FUNCTIONAL_SPEC.md

**Cambios:**
- `APPT-CONS-001` a `APPT-CONS-008`: Transacción atómica PostgreSQL (cambio de estado + registro de auditoría + intención de notificación en Outbox); envío de correo no es atómico; orden de ejecución; recuperación ante fallo de cola; idempotencia; fallo permanente; notificación no revierte negocio.
- `NOTIFICATIONS_SPEC.md`: Ya cubría `NTF-R-003`, `NTF-R-004`, `NTF-A-003` (intención de notificación persistida junto con transacción de negocio).
- `AC-NTF-003`: Persistencia de intención de notificación junto con transacción de negocio.
- `RF-AUD-002` (FUNCTIONAL_SPEC.md): Consistencia entre acciones sensibles y auditoría (unidad de trabajo atómica).

### H-04 — Sensitive information and reception permissions

**Documentos afectados:** APPOINTMENTS_SPEC.md, USER_ROLES.md, NOTIFICATIONS_SPEC.md

**Cambios:**
- `APPT-FIELD-009`: Observaciones administrativas de recepción (recepción puede escribir, médico no, paciente no).
- `APPT-FIELD-010`: Notas clínicas (solo sistema clínico externo, no accesible desde panel de Healthmex).
- `APPT-FIELD-011`: Historial médico (solo sistema clínico externo).
- `USER_ROLES.md` `DAT-002`: Separación explícita de observaciones administrativas de recepción vs notas clínicas/historial médico; recepción no puede leer ni escribir notas clínicas.
- `USER_ROLES.md` Regla de separación: Observaciones administrativas diferentes de notas clínicas; correo solo con datos no sensibles.
- `NOTIFICATIONS_SPEC.md`: Regla de datos sensibles (plantillas de correo no incluyen motivos, contacto, documentos, observaciones de recepción).

### H-05 — Appointment state machine

**Documentos afectados:** APPOINTMENTS_SPEC.md, USER_FLOWS.md, ACCEPTANCE_CRITERIA.md, NOTIFICATIONS_SPEC.md

**Cambios:**
- `APPT-S-001` a `APPT-S-006`: Máquina de estados completa (Pendiente, Confirmada, Rechazada, Cancelada, Completada, Reprogramada) con transiciones permitidas y estados terminales.
- `APPT-R-007` a `APPT-R-012`: Reglas de negocio (rechazada no reactivable, completada inmutable, reprogramable desde confirmada o reprogramada, preservar historial).
- `UF-011`: Reprogramación permitida desde estado "confirmada" o "reprogramada"; preservar fecha/hora anterior en historial.
- `RF-APPT-013`, `RF-APPT-014`: Reprogramación desde confirmada o reprogramada; cancelación de pendiente, confirmada o reprogramada.
- `AC-APPT-001`: Reprogramación de cita confirmada o reprogramada con preservación de historial.

### H-06 — Organizational scope and role assignment

**Documentos afectados:** USER_ROLES.md, ACCEPTANCE_CRITERIA.md

**Cambios:**
- `USER_ROLES.md` `RUR-007`: Asignación de rol por nivel organizacional (organizationId, clinicId, branchId); alcance verificado en cada acción.
- `USER_ROLES.md` `RUM-001` a `RUM-008`: Ya cubría alcance por nivel organizacional.
- `RF-USR-007` (ACCEPTANCE_CRITERIA.md): Ya cubría alcance por nivel organizacional.

### H-07 — Knowledge base upload consistency

**Documentos afectados:** FUNCTIONAL_SPEC.md, USER_FLOWS.md

**Validación:** Ya cubierto por `RF-KB-001` a `RF-KB-006` (tipos de archivo, tamaño máximo, vectorización asíncrona, filtros de aislamiento organizacional) y `UF-014`. No se requirieron cambios.

### H-08 — Doctor directory and account relationship

**Documentos afectados:** USER_FLOWS.md, ACCEPTANCE_CRITERIA.md

**Cambios:**
- `UF-015`, `UF-016`: Ya cubría relación entre perfil de médico (directorio público) y cuenta de usuario autenticada.
- `AC-SEC-009`: Perfil de médico independiente de cuenta de usuario; médico puede tener perfil sin cuenta de usuario; asociación no inventa credenciales; médico con cuenta puede ver citas asignadas (vista de lectura).

### H-09 — Assistant activation

**Documentos afectados:** ASSISTANT_SPEC.md

**Cambios:**
- `AST-C-013`: Asistente recién creado está activo por defecto y puede recibir conversaciones.
- `AST-C-014`: Asistente desactivado no recibe nuevas conversaciones; redirección al asistente general de la misma clínica/sucursal.
- `AST-R-014`: Ya cubría asistente inactivo.

### H-10 — Open questions classification

**Documentos afectados:** OPEN_QUESTIONS.md

**Cambios:**
- Agregadas `OQ-023` a `OQ-030`: 8 preguntas abiertas derivadas de H-01 a H-10 (expiración de token, intentos máximos de token, expiración de sessionId, política de reintentos de Outbox, límite de reprogramaciones, campos mínimo necesario, asociación médico-cuenta, estado por defecto de asistente).
- Actualizados contadores: Configuración de Clínica = 14, Operación en Producción = 11, Mejora Futura = 5, Total = 30 (OQ-001 a OQ-030).
- Agregada nota sobre preguntas derivadas del tercer review.

---

## 3. Validación Cruzada (Cross-Document Validation)

| Área | Documentos verificados | Estado |
|------|----------------------|--------|
| NTF-EVT-001 a NTF-EVT-008 | NOTIFICATIONS_SPEC.md, ACCEPTANCE_CRITERIA.md, USER_FLOWS.md | ✓ Consistencia total |
| APPT-FIELD-001 a APPT-FIELD-012 | APPOINTMENTS_SPEC.md, USER_ROLES.md | ✓ Consistencia total |
| Máquina de estados (reprogramada) | APPOINTMENTS_SPEC.md, USER_FLOWS.md, ACCEPTANCE_CRITERIA.md, NOTIFICATIONS_SPEC.md | ✓ Consistencia total |
| Número de referencia no es credencial | APPOINTMENTS_SPEC.md, USER_FLOWS.md, ACCEPTANCE_CRITERIA.md | ✓ Consistencia total |
| Token de un solo uso | APPOINTMENTS_SPEC.md, USER_FLOWS.md, ACCEPTANCE_CRITERIA.md | ✓ Consistencia total |
| Outbox transaccional | APPOINTMENTS_SPEC.md, NOTIFICATIONS_SPEC.md, ACCEPTANCE_CRITERIA.md, FUNCTIONAL_SPEC.md | ✓ Consistencia total |
| Separación obs. adm. vs notas clínicas | APPOINTMENTS_SPEC.md, USER_ROLES.md, NOTIFICATIONS_SPEC.md | ✓ Consistencia total |
| Alcance organizacional | USER_ROLES.md, ACCEPTANCE_CRITERIA.md, FUNCTIONAL_SPEC.md | ✓ Consistencia total |

---

## 4. Documentos Actualizados

| Documento | Versión anterior | Versión actual | Cambios |
|-----------|-----------------|----------------|---------|
| APPOINTMENTS_SPEC.md | 1.1 | 1.2 | H-01, H-03, H-04, H-05 |
| USER_FLOWS.md | 1.1 | 1.1 | H-01, H-02, H-05 |
| USER_ROLES.md | 1.1 | 1.1 | H-04, H-06 |
| ACCEPTANCE_CRITERIA.md | 1.1 | 1.1 | H-01, H-02, H-05, H-08 |
| ASSISTANT_SPEC.md | 1.1 | 1.1 | H-09 |
| OPEN_QUESTIONS.md | 1.1 | 1.1 | H-10 |
| NOTIFICATIONS_SPEC.md | 1.1 | 1.1 | Sin cambios (verificación solo) |
| FUNCTIONAL_SPEC.md | 1.0 | 1.0 | Sin cambios (verificación solo) |
| PROJECT-DECISIONS.md | 1.0 | 1.0 | Sin cambios (referencia) |

---

## 5. Preguntas Abiertas Pendientes (OQ-023 a OQ-030)

Las siguientes 8 preguntas requieren respuesta del responsable del proyecto antes de proceder a PHASE 02:

| ID | Pregunta | Módulo | Categoría |
|----|----------|--------|-----------|
| OQ-023 | Tiempo de expiración del token de verificación de un solo uso | Solicitudes de Citas | Configuración de Clínica |
| OQ-024 | Número máximo de intentos de uso del token | Solicitudes de Citas | Configuración de Clínica |
| OQ-025 | Tiempo de expiración del `sessionId` de visitante anónimo | Conversaciones / Seguridad | Configuración de Clínica |
| OQ-026 | Política de reintentos y backoff del Outbox | Notificaciones | Operación en Producción |
| OQ-027 | Límite máximo de reprogramaciones por cita | Solicitudes de Citas / Agenda | Mejora Futura |
| OQ-028 | Campos "mínimo necesario" para acceso de recepción | Seguridad / Privacidad | Operación en Producción |
| OQ-029 | Flujo de asociación perfil de médico - cuenta de usuario | Médicos / Usuarios | Configuración de Clínica |
| OQ-030 | Estado por defecto de asistente recién creado | Asistentes Virtuales | Configuración de Clínica |

---

## 6. Estado de PHASE 01

**PHASE 01 THIRD REVIEW: COMPLETADO**  
**Estado general: READY FOR HUMAN APPROVAL**  
**Bloqueado para PHASE 02:** Sí, hasta obtener aprobación humana del responsable del proyecto.

No se ha creado código, schema, dependencias ni scaffold. No se han inventado datos de clínica, médicos, especialidades, precios, credenciales ni horarios.

---

## 7. Próximos Pasos (No Ejecutar Aún)

1. Obtener aprobación humana del responsable del proyecto sobre las correcciones H-01 a H-10.
2. Obtener respuestas a las preguntas OQ-023 a OQ-030 (y cualquier pregunta pendiente de OQ-001 a OQ-022).
3. Inicializar Git (`git init`).
4. Crear `pnpm-workspace.yaml` y `turbo.json`.
5. Crear scaffold de aplicaciones y paquetes.
6. Configurar Docker Compose para PostgreSQL + pgvector y Redis.
7. Inicializar schema de Prisma con modelo Organization/Clinic/Branch.

**No ejecutar el scaffold ni instalar dependencias hasta obtener las respuestas bloqueantes y la aprobación humana.**

---

**PHASE 01 STATUS: READY FOR HUMAN APPROVAL — BLOCKED FOR PHASE 02**
