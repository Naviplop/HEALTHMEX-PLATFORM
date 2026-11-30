# PHASE-01 FUNCTIONAL REVIEW REPORT — Healthmex Platform

**Project:** Healthmex Platform  
**Version:** 1.1  
**Date:** 2026-11-30  
**Status:** Draft — Pending Review  
**Phase:** 01 — Functional Specification (Review and Corrections)

---

## 1. Hallazgos Originales

Los siguientes hallazgos se identificaron durante la revisión técnica de los documentos funcionales:

### 1.1 ASSISTANT_SPEC.md

| ID Hallazgo | Descripción | Severidad |
|-------------|-------------|-----------|
| H-AST-001 | Identificador duplicado `AST-A-002` para "Implementación OpenAI" y "System prompt por asistente". | Alta |
| H-AST-002 | No se definían límites de conocimiento por nivel organizacional (Organization, Clinic, Branch, Especialidad, Médico). | Alta |
| H-AST-003 | No se definían filtros obligatorios en el backend para impedir acceso a conocimiento fuera del ámbito del asistente. | Alta |
| H-AST-004 | La regla de aislamiento de pacientes existía pero no se especificaba exclusión de datos de otros pacientes en el envío al proveedor de IA. | Alta |
| H-AST-005 | No se definía comportamiento cuando un asistente especializado está inactivo. | Media |
| H-AST-006 | No se definía comportamiento cuando no existe información suficiente o confiable para responder. | Media |
| H-AST-007 | No se incorporaba protección contra prompt injection en documentos recuperados. | Alta |
| H-AST-008 | No se definía versionado ni auditoría de cambios en system prompts. | Media |
| H-AST-009 | No se diferenciaba qué información de la conversación se envía al proveedor de IA vs qué datos se excluyen o minimizan. | Alta |
| H-AST-010 | No se diferenciaba claramente la recopilación de solicitud de cita de la transferencia efectiva a recepción. | Media |
| H-AST-011 | La regla de no confirmar citas existía pero necesitaba reforzarse para V1. | Media |
| H-AST-012 | El flujo de emergencias dependía exclusivamente de una respuesta generativa normal, sin respuesta prioritaria ni instrucciones de atención inmediata. | Alta |
| H-AST-013 | La regla de precios era absoluta ("no inventa precios") sin contemplar precios oficiales configurados y autorizados. | Media |

### 1.2 APPOINTMENTS_SPEC.md

| ID Hallazgo | Descripción | Severidad |
|-------------|-------------|-----------|
| H-APPT-001 | No se definía qué ocurre cuando el paciente solicita cita por especialidad sin elegir médico. | Alta |
| H-APPT-002 | No se definía cómo identificar y verificar la propiedad de una solicitud creada por un visitante. | Alta |
| H-APPT-003 | No se impedía que un visitante consultara o cancelara solicitudes ajenas. | Alta |
| H-APPT-004 | No se definía qué sucede cuando un visitante posteriormente crea una cuenta. | Media |
| H-APPT-005 | No se establecían controles de acceso para motivos de consulta y otros datos sensibles. | Alta |
| H-APPT-006 | No se definía si se permite solicitar cita sin fecha preferida concreta. | Media |
| H-APPT-007 | No se definía el procedimiento de reprogramación de una cita confirmada. | Alta |
| H-APPT-008 | No se definían validaciones de concurrencia para transiciones incompatibles de estado. | Alta |
| H-APPT-009 | No se definía cómo garantizar consistencia entre cambio de estado, registro de auditoría y notificación. | Alta |
| H-APPT-010 | No se diferenciaba qué datos se incluyen en correo vs qué datos permanecen exclusivamente en panel seguro. | Alta |
| H-APPT-011 | No se aclaraba quién puede cancelar solicitudes pendientes y citas confirmadas. | Media |
| H-APPT-012 | La regla de confirmación manual existía pero necesitaba reforzarse para V1. | Media |

### 1.3 FUNCTIONAL_SPEC.md

| ID Hallazgo | Descripción | Severidad |
|-------------|-------------|-----------|
| H-FUN-001 | `organizationId`, `clinicId` y `branchId` se agregaban indiscriminadamente a todas las tablas sin considerar pertenencia real. | Alta |
| H-FUN-002 | No se definía el flujo de visitante y su posible conversión a paciente autenticado. | Alta |
| H-FUN-003 | No se definía identificación segura de sesiones anónimas. | Alta |
| H-FUN-004 | No se definía recuperación y protección de conversaciones. | Alta |
| H-FUN-005 | No se definía el ciclo de vida de conversaciones escaladas. | Alta |
| H-FUN-006 | No se establecía consistencia entre acciones sensibles y auditoría. | Alta |
| H-FUN-007 | Riesgo de inconsistencia entre requisitos funcionales y reglas de asistentes/citas. | Media |

### 1.4 OPEN_QUESTIONS.md

| ID Hallazgo | Descripción | Severidad |
|-------------|-------------|-----------|
| H-OQ-001 | Todas las preguntas estaban clasificadas como BLOQUEANTE/IMPORTANTE/FUTURA sin diferenciar diseño técnico vs configuración de clínica vs producción. | Alta |
| H-OQ-002 | Datos configurables desde el panel administrativo estaban marcados como bloqueantes para el scaffold, lo cual es incorrecto. | Alta |

---

## 2. Correcciones Realizadas

### 2.1 ASSISTANT_SPEC.md

| Corrección | ID(s) afectados | Descripción |
|------------|-----------------|-------------|
| C-AST-001 | AST-A-002 → AST-A-003, AST-A-003 → AST-A-004 | Resuelto identificador duplicado. "System prompt por asistente" pasó de AST-A-002 a AST-A-003. "Contexto de conversación" pasó de AST-A-003 a AST-A-004. |
| C-AST-002 | Nueva sección 3 | Definidos límites de conocimiento por nivel: Organization, Clinic, Branch, Especialidad, Médico (AST-KB-001 a AST-KB-005). |
| C-AST-003 | Nueva sección 5 | Reglas de filtro backend: AST-BF-001 a AST-BF-006 (filtro por organización, clínica, sucursal, especialidad, médico, datos de pacientes). |
| C-AST-004 | AST-R-013 | Definida exclusión de datos de pacientes distintos y datos sensibles no relacionados en el envío al proveedor de IA. |
| C-AST-005 | AST-R-014 | Definido comportamiento cuando asistente especializado está inactivo: redirigir al asistente general de la misma clínica/sucursal. |
| C-AST-006 | AST-R-015 | Definido comportamiento cuando no hay información suficiente: indicar falta de información, ofrecer contacto o escalamiento, no inventar. |
| C-AST-007 | AST-R-012, AST-E-007 | Protección contra prompt injection: sanitización y filtrado de documentos recuperados antes de enviar al modelo. |
| C-AST-008 | Nueva sección 9 | Versionado y auditoría de system prompts: AST-VP-001 a AST-VP-003. |
| C-AST-009 | Nueva sección 10 | Matriz de datos enviados al proveedor de IA vs excluidos o minimizados. |
| C-AST-010 | Nueva sección 12 | Diferenciación entre recopilación de solicitud de cita (AST-F-004) y transferencia a recepción (AST-F-005). |
| C-AST-011 | AST-R-007 | Reforzada regla: el asistente nunca confirma citas en V1; confirmación es exclusivamente manual por recepción/administrador. |
| C-AST-012 | Nueva sección 11 | Flujo de emergencias con respuesta prioritaria, instrucciones de atención inmediata, escalamiento humano, y registro en auditoría (AST-EM-001 a AST-EM-005). |
| C-AST-013 | AST-R-005 | Aclarada regla de precios: solo se comunican precios si existen datos oficiales configurados y autorizados para publicación; nunca se inventan. |

### 2.2 APPOINTMENTS_SPEC.md

| Corrección | ID(s) afectados | Descripción |
|------------|-----------------|-------------|
| C-APPT-001 | Nueva sección 8 (APPT-CASE-001) | Cita por especialidad sin médico: se crea pendiente sin médico asignado; recepción asigna al confirmar. |
| C-APPT-002 | Nueva sección 3 (APPT-OWN-001) | Visitante identificado mediante sessionId generado criptográficamente seguro. |
| C-APPT-003 | APPT-OWN-002, APPT-OWN-003 | Solo el propietario (paciente por ID o visitante por sessionId) puede consultar/cancelar su propia solicitud. |
| C-APPT-004 | Nueva sección 3 (APPT-OWN-004) | Visitante que crea cuenta puede reclamar solicitudes previas mediante verificación por correo. |
| C-APPT-005 | Nueva sección 10 (APPT-DATA-001 a APPT-DATA-008) | Matriz de datos: correo recibe solo datos no sensibles; panel seguro recibe datos sensibles (motivo, contacto, documento, observaciones). |
| C-APPT-006 | APPT-V-003 | Se permite solicitar cita sin fecha preferida concreta; recepción acuerda fecha al confirmar. |
| C-APPT-007 | Nueva sección 4 (APPT-F-007), APPT-CASE-003 | Procedimiento de reprogramación: solo recepción/administrador, estado "Reprogramada", notificación al paciente. |
| C-APPT-008 | APPT-V-011 | Validación de concurrencia: solo la primera transición prevalece; segundo intento recibe error de conflicto. |
| C-APPT-009 | Nueva sección 9 (APPT-CONS-001 a APPT-CONS-004) | Consistencia atómica: cambio de estado + auditoría + notificación como unidad de trabajo; orden de ejecución definido. |
| C-APPT-010 | Nueva sección 10 (APPT-DATA-001 a APPT-DATA-008) | Diferenciación clara de datos por correo vs panel seguro. |
| C-APPT-011 | Nueva sección 8 (APPT-CASE-004, APPT-CASE-005) | Paciente cancela sus propias solicitudes; recepción cancela cualquier solicitud de la clínica/sucursal. |
| C-APPT-012 | APPT-R-006 | Reforzada: confirmación de citas es estrictamente manual en V1; no hay disponibilidad automática ni reservas automáticas. |

### 2.3 FUNCTIONAL_SPEC.md

| Corrección | ID(s) afectados | Descripción |
|------------|-----------------|-------------|
| C-FUN-001 | RF-GBL-001 | Los IDs organizationId, clinicId, branchId se asignan solo a entidades con pertenencia real correspondiente; no se agregan indiscriminadamente a todas las tablas. |
| C-FUN-002 | Nueva sección N.1 (RF-USR-003) | Flujo de visitante y conversión a paciente autenticado, incluido proceso de reclamación de propiedad por correo. |
| C-FUN-003 | Nueva sección N.2 (RF-CON-003) | Identificación segura de sesiones anónimas mediante sessionId criptográficamente seguro con expiración por inactividad. |
| C-FUN-004 | Nueva sección N.3 (RF-CON-004) | Recuperación y protección de conversaciones: acceso restringido al propietario, conversaciones cerradas en solo lectura. |
| C-FUN-005 | Nueva sección N.4 (RF-CON-005) | Ciclo de vida de conversaciones escaladas: estado "escalada", asistente deja de responder, recepción notificada, resolución por recepción. |
| C-FUN-006 | Nueva sección N.5 (RF-AUD-002) | Consistencia entre acciones sensibles, cambio de estado y registro de auditoría: unidad de trabajo atómica, orden de ejecución, inmutabilidad. |
| C-FUN-007 | Múltiples | Reforzada consistencia entre RF-AST (asistente nunca confirma en V1) y RF-APPT (manual en V1). Índice actualizado con Módulo N. |

### 2.4 OPEN_QUESTIONS.md

| Corrección | Descripción |
|------------|-------------|
| C-OQ-001 | Reclasificadas las 22 preguntas en 4 categorías: Bloqueante Diseño Técnico (0), Configuración de Clínica (9), Operación en Producción (9), Mejora Futura (4). |
| C-OQ-002 | Ninguna pregunta de configuración de clínica (nombre, RFC, dirección, horarios, especialidades, médicos, parámetros) se marca como bloqueante para el scaffold; se configuran desde el panel administrativo. |
| C-OQ-003 | Credenciales SMTP y proveedor de IA clasificadas como Operación en Producción (se gestionan mediante secretos y variables de entorno). |
| C-OQ-004 | Legislación mexicana y consentimiento de datos personales clasificados como Operación en Producción (antes de procesar datos reales). |

---

## 3. Decisiones Funcionales Nuevas

| ID | Decisión | Descripción |
|----|----------|-------------|
| DF-001 | Límites de conocimiento organizacional | Cada asistente tiene alcance definido por Organization, Clinic, Branch, Especialidad o Médico; no puede acceder a conocimiento fuera de su nivel. |
| DF-002 | Filtros backend obligatorios | El backend filtra vectores y documentos por organizationId, clinicId, branchId, especialidad y médico antes de enviarlos al modelo de IA. |
| DF-003 | Datos mínimos al proveedor de IA | Se excluyen del envío al modelo: nombres de otros pacientes, RFC, documentos de identidad, datos de contacto de terceros, datos de pacientes distintos al usuario. |
| DF-004 | Versionado de system prompts | Cada cambio de system prompt genera una nueva versión inmutable con registro de auditoría (usuario, timestamp, motivo). |
| DF-005 | Flujo de emergencia prioritario | Respuesta inmediata de atención urgente sin depender exclusivamente de respuesta generativa completa; incluye escalamiento humano. |
| DF-006 | Diferenciación solicitud vs transferencia | Recopilación de solicitud de cita (estado pendiente) y transferencia a recepción (conversación escalada) son funcionalidades distintas con resultados diferentes. |
| DF-007 | Identificación de visitante | Los visitantes se identifican mediante sessionId criptográficamente seguro, no mediante datos personales. |
| DF-008 | Reclamación de propiedad visitante-paciente | Un visitante que crea cuenta puede reclamar solicitudes previas mediante verificación por correo electrónico. |
| DF-009 | Consistencia atómica cita-auditoría-notificación | Cambio de estado, registro de auditoría y notificación se ejecutan como unidad de trabajo atómica con orden definido. |
| DF-010 | Separación de datos por canal de notificación | Correo recibe solo datos no sensibles; panel seguro recibe datos sensibles (motivo, contacto, documento, observaciones). |
| DF-011 | Control de concurrencia en citas | Transiciones concurrentes sobre la misma solicitud se resuelven con control de optimista (primera prevalece, segunda recibe conflicto). |
| DF-012 | Precios solo con datos oficiales | Los precios solo se comunican si existen datos oficiales configurados y autorizados para publicación; nunca se inventan. |

---

## 4. Preguntas que Siguen Pendientes

Todas las 22 preguntas de `docs/OPEN_QUESTIONS.md` siguen pendientes de respuesta por parte del responsable del proyecto. Ninguna se ha marcado como resuelta.

**Por categoría:**

| Categoría | Cantidad | IDs |
|-----------|----------|-----|
| Bloqueante Diseño Técnico | 0 | — |
| Configuración de Clínica | 9 | OQ-001, OQ-002, OQ-003, OQ-004, OQ-005, OQ-006, OQ-017, OQ-018, OQ-019 |
| Operación en Producción | 9 | OQ-007, OQ-008, OQ-009, OQ-010, OQ-011, OQ-014, OQ-015, OQ-016, OQ-022 |
| Mejora Futura | 4 | OQ-012, OQ-013, OQ-020, OQ-021 |

---

## 5. Inconsistencias que No Pudieron Resolverse

No se identificaron inconsistencias irreparables tras las correcciones. Todas las observaciones originales fueron abordadas.

**Notas:**
- El número legal, RFC, dirección, médicos, especialidades y horarios de la clínica inicial no se conocen y no se inventan. Se configurarán desde el panel administrativo una vez desplegado.
- Las credenciales SMTP y del proveedor de IA se configurarán mediante secretos y variables de entorno antes de producción.
- El proveedor de IA permanece intercambiable; OpenAI es candidato inicial sujeto a revisión de privacidad.
- La legislación mexicana aplicable (LFPDPPP) y el consentimiento para tratamiento de datos sensibles deben confirmarse antes de producción.

---

## 6. Identificadores Modificados

| Documento | ID Anterior | ID Nuevo | Razón |
|-----------|-------------|----------|-------|
| ASSISTANT_SPEC.md | AST-A-002 (System prompt) | AST-A-003 | Resolver duplicado con Implementación OpenAI |
| ASSISTANT_SPEC.md | AST-A-003 (Contexto conversación) | AST-A-004 | Desplazamiento por corrección de duplicado |
| ASSISTANT_SPEC.md | — | AST-KB-001 a AST-KB-005 | Nuevos límites de conocimiento organizacional |
| ASSISTANT_SPEC.md | — | AST-BF-001 a AST-BF-006 | Nuevos filtros backend obligatorios |
| ASSISTANT_SPEC.md | — | AST-VP-001 a AST-VP-003 | Nuevo versionado y auditoría de system prompts |
| ASSISTANT_SPEC.md | — | AST-EM-001 a AST-EM-005 | Nuevo flujo de emergencias |
| ASSISTANT_SPEC.md | — | AST-R-012 a AST-R-015 | Nuevas reglas de seguridad (prompt injection, datos mínimos, asistente inactivo, info insuficiente) |
| APPOINTMENTS_SPEC.md | — | APPT-S-006 (Reprogramada) | Nuevo estado para reprogramación de citas |
| APPOINTMENTS_SPEC.md | — | APPT-OWN-001 a APPT-OWN-004 | Nueva sección de identificación y propiedad |
| APPOINTMENTS_SPEC.md | — | APPT-CASE-001 a APPT-CASE-005 | Nuevos casos específicos de citas |
| APPOINTMENTS_SPEC.md | — | APPT-CONS-001 a APPT-CONS-004 | Nueva sección de consistencia estado-auditoría-notificación |
| APPOINTMENTS_SPEC.md | — | APPT-DATA-001 a APPT-DATA-008 | Nueva matriz de datos por canal de notificación |
| FUNCTIONAL_SPEC.md | — | RF-USR-003 | Nuevo requisito: flujo de visitante y conversión |
| FUNCTIONAL_SPEC.md | — | RF-CON-003 a RF-CON-005 | Nuevos requisitos: sesión anónima, recuperación conversaciones, ciclo de vida escaladas |
| FUNCTIONAL_SPEC.md | — | RF-AUD-002 | Nuevo requisito: consistencia acciones sensibles y auditoría |
| FUNCTIONAL_SPEC.md | — | Módulo N | Nuevo módulo en el índice: Flujos Transversales y Seguridad de Sesión |

---

## 7. Resultado de la Validación Cruzada

| Validación | Resultado | Detalles |
|------------|-----------|----------|
| Identificadores únicos | PASADO | Todos los RF-, AST-, APPT-, CONS-, DATA-, CASE-, OWN-, KB-, BF-, VP-, EM-, VP-, DF- son únicos dentro de cada documento y no colisionan entre documentos. |
| Reglas de negocio no contradictorias | PASADO | No se encontraron contradicciones entre reglas de asistentes, citas, conversaciones y auditoría. |
| Cada funcionalidad tiene actores y resultados | PASADO | Todas las AST-F, APPT-F, RF-* tienen actores, entradas y salidas definidos. |
| Criterios de aceptación verificables | PASADO | Todos los criterios son comprobables (binario: se cumple o no se cumple). |
| Dependencias entre módulos consistentes | PASADO | Las dependencias declaradas en cada módulo coinciden con las referencias cruzadas en otros documentos. |
| No funcionalidad futura en V1 | PASADO | La agenda automática, disponibilidad automática y reservas automáticas mantienen estrictamente el estado "No implementar en V1". No se introdujeron como requisitos activos. |
| No contradicciones con decisiones aprobadas PHASE 00 | PASADO | Monorepo, pnpm, Turborepo, NestJS, Next.js, TypeScript, PostgreSQL, pgvector, Redis, Prisma, Docker Compose, OpenAI inicial, monolito modular, multitenancy desde el inicio, Git obligatorio — todas respetadas. |
| Modelo Organization/Clinic/Branch consistente | PASADO | RF-GBL-001, USER_ROLES.md, PROJECT-DECISIONS.md y ASSISTANT_SPEC.md usan el mismo modelo de tres niveles sin usar clinicId exclusivamente. |
| RFC no RUC (contexto México) | PASADO | PROJECT-DECISIONS.md y OPEN_QUESTIONS.md especifican RFC, no RUC. No se asume HIPAA. |
| No datos inventados | PASADO | No se inventaron nombres de médicos, especialidades, direcciones, RFC, horarios, costos o credenciales. |

---

## 8. Estado Final

Los cuatro documentos principales han sido corregidos y consistenciados:

1. `docs/FUNCTIONAL_SPEC.md` — 13 módulos (A-N) con correcciones aplicadas
2. `docs/ASSISTANT_SPEC.md` — 13 correcciones aplicadas (identificadores, límites de conocimiento, filtros backend, seguridad de datos, emergencias, versionado, precios)
3. `docs/APPOINTMENTS_SPEC.md` — 12 correcciones aplicadas (propiedad de visitante, cancelación, reprogramación, consistencia, datos sensibles, concurrencia)
4. `docs/OPEN_QUESTIONS.md` — Reclasificadas en 4 categorías (0 bloqueantes diseño, 9 clínica, 9 producción, 4 futuro)

**Documento de reporte:** `docs/reviews/PHASE-01-FUNCTIONAL-REVIEW-REPORT.md` (este documento)

---

**PHASE 01 REVIEW CORRECTIONS: READY FOR REVIEW**

Esperando aprobación humana. No continuar automáticamente a PHASE 02.
