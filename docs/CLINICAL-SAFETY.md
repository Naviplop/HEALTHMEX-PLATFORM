# CLINICAL-SAFETY — Healthmex Platform Clinical Safety

**Project:** Healthmex Platform  
**Version:** 1.0  
**Date:** 2026-12-01  
**Phase:** PHASE 07 — Privacidad, Consentimientos y Seguridad Clínica (implementado)  
**Status:** Implementado — Dictamen GREEN  
**Scope:** Implementación completa del módulo de seguridad clínica: ConsentRecord (tipos A-D), ServiceCapability, IntakeSubmission/IntakeResponse, ClinicalSafetyRule, SafetyAssessment, HumanReview, ReferralRecord, VisitorSession, motor de reglas RED/YELLOW/GREEN independiente del LLM, endpoints REST, pruebas de integración.

---

## 1. Visión general

El módulo de seguridad clínica de HEALTHMEX implementa un sistema de triaje basado en reglas versionadas y aprobadas por el responsable médico. El motor de reglas es **independiente del LLM** y no depende de respuestas generativas para tomar decisiones de seguridad.

**Límites del consultorio ambulatorio:** HEALTHMEX opera inicialmente como un consultorio ambulatorio con atención médica ambulatoria, **sin servicio propio de urgencias**. El camino de emergencia recomienda atención inmediata en servicios de urgencia externos y no depende exclusivamente de una respuesta generativa ni de que el usuario acepte el escalamiento.

---

## 2. Entidades de seguridad clínica

| Entidad | Propósito |
|---------|-----------|
| `ServiceCapability` | Capacidad de servicio ofrecida por la clínica/sucursal |
| `IntakeSubmission` | Cuestionario de admisión (intake) de un paciente |
| `IntakeResponse` | Respuesta individual a una pregunta del cuestionario |
| `ClinicalSafetyRule` | Regla de seguridad clínica versionada, aprobada por responsable médico |
| `SafetyAssessment` | Resultado del triaje (RED / YELLOW / GREEN) |
| `HumanReview` | Revisión humana asociada a una evaluación |
| `ReferralRecord` | Derivación a servicios externos (urgencia) |

---

## 3. Flujo de triaje de tres resultados

El motor de reglas evalúa cada `IntakeSubmission` y produce exactamente uno de tres resultados:

### 3.1 RED — Posible urgencia

**Significado:** El cuestionario detecta señales que sugieren una posible urgencia médica.

**Acción requerida:**
- Derivación prioritaria a servicios de urgencia externos (no hay servicio propio de urgencias).
- Crear `ReferralRecord` con tipo `URGENCIA_EXTERNA`.
- Notificar a recepción con prioridad en la cola de notificaciones.
- El asistente recomienda atención inmediata.

**No es un diagnóstico.** RED indica que se detectaron señales de posible urgencia y se recomienda atención inmediata.

### 3.2 YELLOW — Información insuficiente o revisión humana

**Significado:** El cuestionario no tiene información suficiente para determinar si existe una señal de urgencia, o la regla requiere revisión humana.

**Acción requerida:**
- Marcar para revisión humana (`HumanReview`).
- Un profesional de la salud revisa la información disponible.
- El asistente indica que no dispone de información suficiente y ofrece contactar a la clínica o escalar a atención humana.
- No se inventa respuestas.

### 3.3 GREEN — Sin señal detectada en el cuestionario

**Significado:** El cuestionario no detectó señales de urgencia en las respuestas proporcionadas.

**Regla crítica:** **GREEN nunca significa que se ha descartado una urgencia.** El cuestionario es una herramienta de filtros, no un diagnóstico. Una urgencia puede no ser detectable mediante el cuestionario.

**Acción requerida:**
- Continuar con el flujo normal (solicitud de cita pendiente, conversación con asistente, etc.).
- El asistente no descarta urgencia; simplemente no detectó señal en el cuestionario.

---

## 4. Motor de reglas (independiente del LLM)

### 4.1 Principios

| Principio | Descripción |
|-----------|-------------|
| Independiente del LLM | El motor de reglas no depende del modelo de IA para tomar decisiones de seguridad. Las reglas se evalúan de forma determinista sobre las respuestas del cuestionario. |
| Reglas versionadas | Cada `ClinicalSafetyRule` tiene una versión. Las reglas vigentes se identifican por `isActive = true`. |
| Aprobadas por responsable médico | Ninguna regla se crea ni se activa sin aprobación documentada del responsable médico. |
| No crea diagnósticos | El motor de reglas clasifica (RED/YELLOW/GREEN), no emite diagnósticos médicos ni protocolos de tratamiento. |
| No modifica reglas clínicas vía LLM | El LLM no puede crear, editar ni desactivar reglas de seguridad clínica. |

### 4.2 Evaluación

1. El paciente/visitante completa el `IntakeSubmission` con respuestas (`IntakeResponse`).
2. El motor de reglas evalúa las respuestas contra las `ClinicalSafetyRule` vigentes.
3. Se produce un `SafetyAssessment` con resultado RED / YELLOW / GREEN.
4. Según el resultado:
   - RED → `ReferralRecord` (urgencia externa) + notificación prioritaria a recepción.
   - YELLOW → `HumanReview` + notificación a recepción.
   - GREEN → continúa flujo normal, sin descartar urgencia.
5. Todo se registra en `AuditLog` como acción sensible.

---

## 5. Reglas de conducta del asistente relacionadas con seguridad clínica

| ID | Regla |
|----|-------|
| CS-R-001 | El asistente virtual no diagnostica condiciones médicas. |
| CS-R-002 | El asistente virtual no prescribe medicamentos, dosis ni tratamientos. |
| CS-R-003 | El asistente virtual no descarta urgencias. GREEN nunca significa descarte de urgencia. |
| CS-R-004 | El asistente reconoce posibles emergencias y recomienda atención inmediata en servicios de urgencia externos. |
| CS-R-005 | El camino de emergencia es independiente del escalamiento ordinario. No depende exclusivamente de una respuesta generativa ni de que el usuario acepte el escalamiento. |
| CS-R-006 | Una vez escalada una conversación, el asistente deja de responder nuevos mensajes en esa conversación (solo lectura para el asistente). |
| CS-R-007 | El asistente no modifica reglas clínicas ni crea protocolos de seguridad. |
| CS-R-008 | El asistente no inventa servicios, médicos, especialidades ni capacidades que no existan en el directorio o base de conocimiento de la clínica. |

---

## 6. Servicios de urgencia (ausencia de servicio propio)

HEALTHMEX no cuenta con servicio propio de urgencias. Toda posible urgencia detectada (resultado RED) se deriva a servicios de urgencia externos. El sistema:

- No opera una sala de urgencias.
- No despacha ambulancias.
- No proporciona atención de urgencia presencial.
- Recomienda al usuario acudir a servicios de urgencia externos o llamar a números de emergencia (ej. 911 en México).

Esta limitación debe comunicarse claramente a los usuarios en la interfaz y en las notificaciones derivadas.

---

## 7. Riesgos clínicos identificados

| ID | Riesgo | Impacto | Mitigación propuesta |
|----|--------|---------|----------------------|
| R-CLIN-001 | Interpretar GREEN como descarte de urgencia | Usuario no busca atención de urgencia cuando la necesita | Comunicación explícita: GREEN no descarta urgencia |
| R-CLIN-002 | Dependencia del LLM para decisiones de seguridad | Decisión de seguridad basada en respuesta generativa no determinista | Motor de reglas independiente del LLM, reglas versionadas aprobadas por médico |
| R-CLIN-003 | Asistente emite diagnóstico o prescripción | Riesgo clínico y legal para el paciente y la clínica | Reglas de conducta del asistente (CS-R, AST-R) + revisión humana |
| R-CLIN-004 | Ausencia de servicio propio de urgencias | Retraso en atención de urgencia | ReferralRecord a servicios externos + recomendación de atención inmediata |
| R-CLIN-005 | Declaraciones de terceros tomadas como información clínica verificada | Información clínica inexacta en el expediente | No convertir declaraciones de terceros en información clínica verificada (regla no negociable) |
| R-CLIN-006 | Reglas de seguridad no aprobadas por responsable médico | Reglas sin validación clínica profesional | Reglas versionadas con `approvedBy` y `approvedAt` obligatorios |

---

## 8. Estado de implementación (PHASE 07 — Completado)

El módulo de seguridad clínica está implementado en PHASE 07:

- **ConsentRecord:** CRUD completo con 4 tipos de consentimiento (CITAS_CONTACTO / A, DATOS_PERSONALES / B, ACCESO_CLINICO / C, CONSENTIMIENTO_INFORMADO / D), retiro de consentimiento como nuevo registro inmutable (`granted = false`, `withdrawnAt` poblado).
- **ServiceCapability:** CRUD de capacidades de servicio por clínica/sucursal.
- **IntakeSubmission / IntakeResponse:** Cuestionario de admisión con respuestas individuales.
- **ClinicalSafetyRule:** Reglas versionadas aprobadas por responsable médico, definición lógica en JSON.
- **SafetyAssessment:** Evaluación automática via motor de reglas o creación manual, resultado RED/YELLOW/GREEN.
- **HumanReview:** Revisión humana asociada a evaluaciones YELLOW.
- **ReferralRecord:** Derivación a servicios externos (solo para evaluaciones RED).
- **VisitorSession:** Sesiones de visitante públicas (sin auth), TTL configurable, IDs aleatorios, protección contra IDOR y expiración.
- **rule-engine.ts:** Motor de reglas independiente del LLM (`evaluateIntake`, `createSafetyAssessment`, `getResultDescription`, `getRecommendedAction`).
- **Pruebas:** 22 pruebas de integración pasando en `apps/api/src/phase07.test.ts`.
- **Calidad:** typecheck, lint y build pasan con 0 errores.

**Permisos de RBAC añadidos en bootstrap:** `consent:create`, `consent:read`, `consent:withdraw`, `serviceCapability:create/read/update/delete`, `intake:create/read`, `clinicalSafetyRule:create/read/update`, `safetyAssessment:create/read`, `humanReview:create/read`, `referralRecord:create/read`.

**Rutas públicas:** `POST /api/v1/visitor/sessions`, `GET /api/v1/visitor/sessions/:sessionId`, `DELETE /api/v1/visitor/sessions/:sessionId` (sin autenticación).
