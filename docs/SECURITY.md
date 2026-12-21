# SECURITY — Healthmex Platform Security Model

**Project:** Healthmex Platform  
**Version:** 1.0  
**Date:** 2026-12-01  
**Phase:** PHASE 07 — Privacidad, Consentimientos y Seguridad Clínica (implementado)  
**Status:** Implementado — Dictamen GREEN  
**Scope:** Implementación completa del modelo de seguridad: IAM con JWT/RBAC en 39 rutas, consentimiento A-D, sesiones de visitante públicas, triaje clínico RED/YELLOW/GREEN independiente del LLM, referrals, multitenant isolation, audit logging.

---

## 1. Visión general de seguridad

La seguridad de HEALTHMEX está diseñada desde la fundación sobre tres capas:

1. **Aislamiento multitenant (Organization → Clinic → Branch):** implementado en PHASE 04 mediante middleware de tenant (`x-organization-id`) y `requireSameOrganization()`. No se confía en valores proporcionados por el cliente para autorización.
2. **Identity & Access Management (IAM):** identidad de acceso (`User`) separada de identidad del paciente (`Patient`). Roles y permisos granulares.
3. **Protección de datos de salud:** datos sensibles (expediente clínico, CURP, notas médicas) con acceso restringido por rol y autorización explícita. No se asume HIPAA; se aplica normativa mexicana (LFPDPPP).

**Límites del consultorio ambulatorio:** No existe servicio propio de urgencias. El camino de emergencia recomienda atención inmediata en servicios de urgencia externos y no depende exclusivamente de una respuesta generativa.

---

## 2. Identity & Access Management (IAM)

### 2.1 Identidad de acceso vs. identidad del paciente

| Concepto | Entidad | Propósito |
|----------|---------|-----------|
| Identidad de acceso | `User` | Credenciales de autenticación (correo, contraseña hasheada, sesión). |
| Identidad del paciente | `Patient` | Registro clínico-administrativo. Puede existir sin `User`. |

**Regla no negociable:** No se confunde `User` con `Patient`. Un `User` autenticado no tiene acceso automático a datos clínicos de ningún paciente solo por existir como usuario.

### 2.2 Niveles de autorización

| Nivel | Entidad de referencia | Alcance |
|-------|----------------------|---------|
| Organización | `Organization` | Datos institucionales, configuración global, todos los usuarios de la organización. |
| Clínica | `Clinic` | Médicos, especialidades, asistentes, solicitudes de cita, pacientes de la clínica. |
| Sucursal | `Branch` | Horarios de sucursal, dirección, médicos que atienden en esa sucursal. |
| Paciente | `Patient` | Datos propios del paciente, consentimientos, representaciones. |
| Representante | `PatientRepresentative` | Persona autorizada para representar al paciente. |

**Regla:** Un usuario no puede acceder a datos de otra organización, clínica o sucursal sin el alcance correspondiente. El alcance se verifica en cada acción.

### 2.3 Roles existentes (PHASE 01, preservados)

| ID | Rol | Autenticado | Perfil de acceso |
|----|-----|-------------|------------------|
| ROLE-001 | Visitante | No | Público, anónimo (sesión `sessionId`) |
| ROLE-002 | Paciente | Sí | Propios datos personales |
| ROLE-003 | Médico | Sí | Propio perfil y citas asignadas (lectura limitada) |
| ROLE-004 | Recepción | Sí | Solicitudes y citas de la clínica/sucursal asignada |
| ROLE-005 | Administrador | Sí | Toda la organización/clínica/sucursal asignada |

**Restricciones del Administrador (no negociables):**
- No puede editar ni eliminar registros de auditoría (solo lectura).
- No puede bypassar inmutabilidad de auditoría, restricciones de seguridad ni restricciones de privacidad.
- No puede acceder a datos de otra organización, clínica o sucursal sin el alcance correspondiente.

### 2.4 Clasificación de datos (usuarios y pacientes)

| ID | Categoría | Ejemplos | Quién puede acceder |
|----|-----------|----------|-------------------|
| DAT-001 | Datos administrativos de paciente | Nombre, correo, teléfono, fecha de nacimiento, documento de identidad | Paciente (propio), Recepción (clínica), Administrador (clínica) |
| DAT-002 | Información clínica sensible | Motivos de consulta, diagnósticos, notas clínicas, historial clínico | Paciente (propio), Médico (citas asignadas, mínimo necesario). Recepción NO puede leer ni escribir notas clínicas. |
| DAT-003 | Datos de auditoría | Timestamp, usuario, acción, entidad afectada | Administrador (lectura completa), Recepción (lectura de su clínica) |

**Regla de separación:** Los datos administrativos (DAT-001) se distinguen de la información clínica sensible (DAT-002). El correo de notificación solo contiene datos administrativos no sensibles.

---

## 3. Patient Representatives y autorizaciones

### 3.1 Representante legal vs. familiar

**Regla no negociable:** No se asume que un familiar tiene autorización clínica por el solo parentesco. La existencia de un `PatientRepresentative` con relación declarada (padre, tutor, apoderado, familiar) no otorga por sí sola autorización de acceso clínico.

### 3.2 Tipos de autorización (`RepresentativeAuthorization`)

| Tipo | Alcance | Incluye acceso clínico |
|------|---------|------------------------|
| ADMINISTRATIVE | Gestión de citas, trámites administrativos, datos de contacto | No |
| CLINICAL_ACCESS | Acceso a expediente clínico, notas, historial | Sí |

**Regla:** Toda autorización de acceso clínico debe ser explícita, documentada y revocable. No se infiere de la relación familiar ni de la existencia de un representante registrado.

### 3.3 Declaraciones de terceros

**Regla no negociable:** No se convierten declaraciones de terceros en información clínica verificada. Un representante o familiar que declara síntomas o antecedentes del paciente no crea un registro clínico verificado sin evaluación profesional.

---

## 4. Protección de identificadores sensibles (CURP)

| Requisito | Implementación propuesta |
|-----------|--------------------------|
| Identificador secundario | CURP no es clave primaria de `Patient` ni de `PatientIdentifier`. |
| Almacenamiento cifrado | `PatientIdentifier.value` cifrado at-rest. |
| Búsqueda protegida | Búsqueda sobre `valueHmac` (HMAC del valor), nunca texto plano indexado. |
| No exponer en logs | CURP y otros identificadores no se escriben en logs de aplicación. |
| No exponer en notificaciones | CORREO y notificaciones no contienen CURP ni documentos de identidad. |
| Permitir ausencia | Un paciente puede existir sin CURP. |
| No usar como contraseña | CURP nunca se usa como contraseña ni como factor de autenticación. |

---

## 5. Reglas de seguridad transversales

| ID | Regla |
|----|-------|
| SEC-001 | El `organizationId` efectivo proviene del contexto de tenant validado por el servidor (header `x-organization-id` en PHASE 04; JWT/sesión en PHASE 05+), nunca de valores proporcionados por el cliente. |
| SEC-002 | Acceso a recursos de otra organización devuelve 403 (no 404) para evitar enumeración (IDOR protection). |
| SEC-003 | Soft delete: registros con `deletedAt !== null` se excluyen de consultas. |
| SEC-004 | Los errores no contienen IDs de otras organizaciones ni identificadores sensibles de terceros. |
| SEC-005 | Contraseñas hasheadas con sal; nunca se almacenan ni recuperan en texto plano. |
| SEC-006 | Sesiones expiran tras inactividad configurable (valor por defecto: 30 minutos). |
| SEC-007 | Tras N intentos fallidos de inicio de sesión (valor por defecto: 5), la cuenta se bloquea temporalmente (valor por defecto: 15 minutos). |
| SEC-008 | El cierre de sesión invalida el token de autenticación inmediatamente. |
| SEC-009 | Los endpoints del panel administrativo requieren rol de Administrador o Recepción autenticado. |
| SEC-010 | Los endpoints de datos de pacientes requieren autenticación y verificación de propiedad. |
| SEC-011 | Un visitante no puede acceder a solicitudes o conversaciones de otros visitantes, incluso conociendo el número de referencia. |
| SEC-012 | El número de referencia de una solicitud de cita es un identificador de negocio público, no una credencial de autenticación. No otorga acceso a información sensible por sí solo. |
| SEC-013 | Los registros de auditoría son inmutables: no pueden editarse ni eliminarse tras su creación. |
| SEC-014 | Las acciones sensibles (cambio de estado de cita, escalamiento, cambio de system prompt, acceso a datos de paciente) se ejecutan como unidad de trabajo atómica: cambio + registro de auditoría + notificación en Outbox dentro de la misma transacción. |
| SEC-015 | El asistente virtual no diagnostica, no prescribe, no confirma citas, no accede a información de otros pacientes. |
| SEC-016 | El motor de reglas de seguridad clínica es independiente del LLM y utiliza reglas versionadas aprobadas por el responsable médico. |

---

## 6. Auditoría y trazabilidad

- `AuditLog` (PHASE 04): registra acciones de dominio con `userId`, `organizationId`, `action`, `entityType`, `entityId`, `metadata`, `ipAddress`, `createdAt`.
- `ConsentRecord` (propuesto): registro inmutable de consentimiento y retiro.
- `RepresentativeAuthorization` (propuesto): registro de otorgamiento, expiración y revocación de autorizaciones.
- Los registros de auditoría y consentimiento son inmutables. Los retiros se registran como nuevos registros, no se edita el original.

---

## 7. Riesgos de seguridad identificados

| ID | Riesgo | Impacto | Mitigación propuesta |
|----|--------|---------|----------------------|
| R-SEC-001 | Autenticación de usuario no implementada (PHASE 04 usa solo `x-organization-id`) | Acceso sin identidad de usuario verificada | Implementar JWT/sesión en PHASE 05 |
| R-SEC-002 | CURP almacenado sin cifrado | Exposición de dato sensible | Cifrado at-rest + búsqueda por HMAC |
| R-SEC-003 | Asumir autorización clínica por parentesco | Acceso no autorizado a expediente | Requerir `RepresentativeAuthorization` explícita (type=CLINICAL_ACCESS) |
| R-SEC-004 | IDOR en endpoints de pacientes | Enumeración/exposición de datos de otros pacientes | Verificación de propiedad en cada acción + respuesta 403 |
| R-SEC-005 | LLM emite diagnóstico o prescripción | Riesgo clínico y legal | Reglas del asistente (AST-R) + motor de reglas independiente del LLM |

---

## 8. Estado de implementación (PHASE 07 — Completado)

El módulo de seguridad clínica y privacidad está implementado en PHASE 07:

- **ConsentRecord:** CRUD con 4 tipos de consentimiento (CITAS_CONTACTO / A, DATOS_PERSONALES / B, ACCESO_CLINICO / C, CONSENTIMIENTO_INFORMADO / D), retiro inmutable, filtrado por organización.
- **ServiceCapability:** CRUD de capacidades de servicio por clínica/sucursal.
- **IntakeSubmission / IntakeResponse:** Cuestionario de admisión con respuestas.
- **ClinicalSafetyRule:** Reglas versionadas aprobadas por responsable médico.
- **SafetyAssessment:** Triaje RED/YELLOW/GREEN (automático via motor de reglas o manual).
- **HumanReview:** Revisión humana para evaluaciones YELLOW.
- **ReferralRecord:** Derivación a urgencia externa (solo RED).
- **VisitorSession:** Sesiones públicas sin autenticación, TTL configurable, IDs aleatorios, protección IDOR + expiración.
- **rule-engine.ts:** Motor de reglas independiente del LLM.
- **Rutas públicas:** `POST /api/v1/visitor/sessions`, `GET /api/v1/visitor/sessions/:sessionId`, `DELETE /api/v1/visitor/sessions/:sessionId` (sin auth).
- **Permisos RBAC añadidos en bootstrap:** `consent:create/read/withdraw`, `serviceCapability:create/read/update/delete`, `intake:create/read`, `clinicalSafetyRule:create/read/update`, `safetyAssessment:create/read`, `humanReview:create/read`, `referralRecord:create/read`.
- **Pruebas:** 22 pruebas de integración pasando en `apps/api/src/phase07.test.ts`. Suite completa: 156 pruebas pasando.
- **Calidad:** typecheck, lint y build pasan con 0 errores.

**Reglas de seguridad transversales actualizadas (SEC-017 a SEC-020):**

| ID | Regla |
|----|-------|
| SEC-017 | Las sesiones de visitante son públicas (sin autenticación) pero requieren `organizationId` y `clinicId` válidos. Expiración por TTL y protección contra IDOR. |
| SEC-018 | Los registros de consentimiento son inmutables: retiros crean nuevos registros con `granted = false`, nunca se edita ni elimina el original. |
| SEC-019 | Los `ReferralRecord` solo pueden crearse para evaluaciones con resultado RED (triaje de urgencia). |
| SEC-020 | El motor de reglas de triaje es determinista e independiente del LLM. No se pueden crear ni modificar reglas clínicas vía LLM.

---

