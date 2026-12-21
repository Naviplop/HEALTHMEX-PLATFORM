# DATABASE — Healthmex Platform Database Schema Extension

**Project:** Healthmex Platform  
**Version:** 1.0  
**Date:** 2026-12-01  
**Phase:** PHASE 07 — Privacidad, Consentimientos y Seguridad Clínica (implementado)  
**Status:** Implementado — PHASE 06 (Patient Identity) y PHASE 07 (Privacidad, Consentimiento, Seguridad Clínica) modelos materializados en `schema.prisma` y migraciones aplicadas  
**Scope:** Documentación del modelo de datos implementado. `schema.prisma` modificado con entidades de identidad del paciente, privacidad, consentimiento y seguridad clínica. Migración `20261201195830_add_patient_identity` y `20261201200200_add_phase07_models` aplicadas a PostgreSQL.

---

## 1. Modelo de entidades (relacional)

El modelo de datos existente en PHASE 04 comprende: `Organization`, `Clinic`, `Branch`, `User`, `OrganizationMembership`, `Role`, `Permission`, `RolePermission`, `AuditLog` y `HealthCheck`. Esta extensión documenta las entidades propuestas para los módulos A–G sin alterar el schema actual.

### 1.1 Entidades de identidad (módulos A, B, C)

| Entidad | Propósito | Relaciones clave |
|---------|-----------|------------------|
| `User` | Identidad de acceso (autenticación) | 1:N `OrganizationMembership` (existente, PHASE 04) |
| `Patient` | Identidad del paciente (registro clínico-administrativo) | N:1 `Organization`, N:1 `Clinic`, N:1? `Branch`, 1:N `PatientIdentifier`, 1:N `PatientContact`, 1:N `PatientRepresentative`, 1:N `ConsentRecord` |
| `PatientIdentifier` | Identificadores secundarios (CURP, RFC, pasaporte, etc.) | N:1 `Patient` |
| `PatientContact` | Contactos del paciente (teléfono, correo, emergencia) | N:1 `Patient` |
| `PatientRepresentative` | Representante legal o informante del paciente | N:1 `Patient`, 1:N `RepresentativeAuthorization` |
| `RepresentativeAuthorization` | Autorización administrativa o de acceso clínico | N:1 `Patient`, N:1 `PatientRepresentative` |

### 1.2 Entidades de privacidad y consentimiento (módulo D)

| Entidad | Propósito | Relaciones clave |
|---------|-----------|------------------|
| `ConsentRecord` | Registro inmutable de consentimiento / retiro | N:1 `Patient`, N:1? `PatientRepresentative`, N:1? `User` |

### 1.3 Entidades de seguridad clínica (módulo E)

| Entidad | Propósito | Relaciones clave |
|---------|-----------|------------------|
| `ServiceCapability` | Capacidad de servicio ofrecida por la clínica/sucursal | N:1 `Clinic`, N:1? `Branch` |
| `IntakeSubmission` | Cuestionario de admisión (intake) de un paciente | N:1 `Patient`, N:1? `Clinic`, N:1? `Branch` |
| `IntakeResponse` | Respuesta individual a una pregunta del cuestionario | N:1 `IntakeSubmission` |
| `ClinicalSafetyRule` | Regla de seguridad clínica versionada, aprobada por responsable médico | (estándar, sin FK de dominio obligatoria) |
| `SafetyAssessment` | Resultado del triaje (RED / YELLOW / GREEN) | N:1 `IntakeSubmission` |
| `HumanReview` | Revisión humana asociada a una evaluación | N:1 `SafetyAssessment` |
| `ReferralRecord` | Derivación a servicios externos (urgencia) | N:1 `SafetyAssessment` |

### 1.4 Entidades existentes (PHASE 04, preservadas sin cambios)

| Entidad | Propósito |
|---------|-----------|
| `Organization` | Entidad raíz multitenant |
| `Clinic` | Clínica dentro de una organización |
| `Branch` | Sucursal dentro de una clínica |
| `OrganizationMembership` | Asociación usuario-organización |
| `Role` | Rol de permisos |
| `Permission` | Permiso individual |
| `RolePermission` | Asociación rol-permiso |
| `AuditLog` | Registro de acciones auditables |
| `HealthCheck` | Conectividad de infraestructura (no clínico) |

---

## 2. Detalle de entidades propuestas

### 2.1 Patient

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | NO | Clave primaria |
| `organizationId` | UUID | NO | Organización propietaria (tenant) |
| `clinicId` | UUID | NO | Clínica a la que pertenece |
| `branchId` | UUID | SÍ | Sucursal de referencia (opcional) |
| `firstName` | String | NO | Nombre(s) |
| `lastName` | String | NO | Apellido(s) |
| `dateOfBirth` | Date | SÍ | Fecha de nacimiento |
| `sex` | String | SÍ | Sexo registrado |
| `status` | Enum | NO | ACTIVE / INACTIVE / DECEASED |
| `createdAt` | DateTime | NO | Fecha de creación |
| `updatedAt` | DateTime | NO | Última actualización |
| `deletedAt` | DateTime | SÍ | Soft delete |

Índices propuestos: `organizationId`, `clinicId`, `deletedAt`, `status`.

### 2.2 PatientIdentifier

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | NO | Clave primaria |
| `patientId` | UUID | NO | FK a `Patient` |
| `type` | Enum | NO | CURP / RFC / PASAPORTE / OTRO |
| `value` | String | NO | Valor cifrado (at-rest) |
| `valueHmac` | String | NO | HMAC para búsqueda protegida |
| `isPrimary` | Boolean | NO | Identificador principal |
| `createdAt` | DateTime | NO | Fecha de creación |

Índices: `patientId`, `valueHmac` (único por tipo), `type`.

**Regla de seguridad:** `value` (texto plano del identificador, ej. CURP) nunca se indexa para búsqueda directa. La búsqueda se realiza sobre `valueHmac`. `value` se cifra antes de persistir.

### 2.3 PatientContact

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | NO | Clave primaria |
| `patientId` | UUID | NO | FK a `Patient` |
| `type` | Enum | NO | TELEFONO / CORREO / EMERGENCIA |
| `value` | String | NO | Valor de contacto |
| `isVerified` | Boolean | NO | Verificado |
| `isPrimary` | Boolean | NO | Contacto principal |
| `createdAt` | DateTime | NO | Fecha de creación |

### 2.4 PatientRepresentative

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | NO | Clave primaria |
| `patientId` | UUID | NO | FK a `Patient` |
| `representativeUserId` | UUID | SÍ | FK a `User` si tiene cuenta autenticada |
| `firstName` | String | NO | Nombre(s) |
| `lastName` | String | NO | Apellido(s) |
| `relationship` | String | NO | Relación declarada (padre, tutor, apoderado, familiar, etc.) |
| `contactPhone` | String | SÍ | Teléfono de contacto |
| `contactEmail` | String | SÍ | Correo de contacto |
| `status` | Enum | NO | ACTIVE / INACTIVE / REVOKED |
| `createdAt` | DateTime | NO | Fecha de creación |
| `revokedAt` | DateTime | SÍ | Fecha de revocación |

**Regla:** La relación declarada no implica autorización clínica. Requiere `RepresentativeAuthorization` explícita.

### 2.5 RepresentativeAuthorization

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | NO | Clave primaria |
| `patientId` | UUID | NO | FK a `Patient` |
| `representativeId` | UUID | NO | FK a `PatientRepresentative` |
| `type` | Enum | NO | ADMINISTRATIVE / CLINICAL_ACCESS |
| `scope` | String | SÍ | Alcance de la autorización |
| `grantedAt` | DateTime | NO | Fecha de otorgamiento |
| `expiresAt` | DateTime | SÍ | Fecha de expiración |
| `revokedAt` | DateTime | SÍ | Fecha de revocación |
| `revokedBy` | UUID | SÍ | Usuario que revocó |
| `createdAt` | DateTime | NO | Fecha de creación |

**ADMINISTRATIVE:** Citas y trámites administrativos. Sin acceso a información clínica sensible.
**CLINICAL_ACCESS:** Acceso a expediente clínico. Más restringido, requiere documentación explícita.

### 2.6 ConsentRecord

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | NO | Clave primaria |
| `patientId` | UUID | NO | FK a `Patient` |
| `representativeId` | UUID | SÍ | FK a `PatientRepresentative` (si aplica) |
| `userId` | UUID | SÍ | FK a `User` (si aplica) |
| `type` | Enum | NO | DATA_PROCESSING / HEALTH_DATA / MARKETING / THIRD_PARTY_SHARING / EMERGENCY_CONTACT |
| `version` | String | NO | Versión del aviso de privacidad / términos |
| `granted` | Boolean | NO | true = consiente / false = no consiente o retira |
| `grantedAt` | DateTime | NO | Fecha y hora del consentimiento |
| `withdrawnAt` | DateTime | SÍ | Fecha y hora de retiro |
| `ipAddress` | String | SÍ | Dirección IP de origen |
| `userAgent` | String | SÍ | User agent de origen |
| `createdAt` | DateTime | NO | Fecha de creación del registro |

**Inmutabilidad:** Un retiro genera un nuevo registro (`granted = false`, `withdrawnAt` poblado). No se elimina ni edita el registro original.

### 2.7 ServiceCapability

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | NO | Clave primaria |
| `clinicId` | UUID | NO | FK a `Clinic` |
| `branchId` | UUID | SÍ | FK a `Branch` (opcional) |
| `name` | String | NO | Nombre de la capacidad/servicio |
| `description` | String | SÍ | Descripción |
| `isActive` | Boolean | NO | Capacidad activa |
| `createdAt` | DateTime | NO | Fecha de creación |

### 2.8 IntakeSubmission

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | NO | Clave primaria |
| `patientId` | UUID | NO | FK a `Patient` |
| `clinicId` | UUID | SÍ | FK a `Clinic` |
| `branchId` | UUID | SÍ | FK a `Branch` |
| `submittedAt` | DateTime | NO | Fecha de envío del cuestionario |
| `status` | Enum | NO | PENDING / ASSESSED / REVIEWED / REFERRED |
| `createdAt` | DateTime | NO | Fecha de creación |

### 2.9 IntakeResponse

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | NO | Clave primaria |
| `submissionId` | UUID | NO | FK a `IntakeSubmission` |
| `questionId` | String | NO | Identificador de la pregunta del cuestionario |
| `answer` | Json | SÍ | Respuesta (texto, opción, booleano, etc.) |
| `createdAt` | DateTime | NO | Fecha de creación |

### 2.10 ClinicalSafetyRule

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | NO | Clave primaria |
| `name` | String | NO | Nombre de la regla |
| `version` | String | NO | Versión de la regla |
| `approvedBy` | String | NO | Responsable médico que aprueba |
| `approvedAt` | DateTime | NO | Fecha de aprobación |
| `isActive` | Boolean | NO | Regla vigente |
| `definition` | Json | NO | Definición lógica de la regla (condición → resultado) |
| `createdAt` | DateTime | NO | Fecha de creación |

**Regla:** Las reglas son versionadas y aprobadas por el responsable médico. No se crean diagnósticos ni protocolos clínicos sin aprobación profesional. El motor de reglas es independiente del LLM.

### 2.11 SafetyAssessment

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | NO | Clave primaria |
| `submissionId` | UUID | NO | FK a `IntakeSubmission` |
| `result` | Enum | NO | RED / YELLOW / GREEN |
| `assessedAt` | DateTime | NO | Fecha de evaluación |
| `ruleVersion` | String | NO | Versión de regla aplicada |
| `notes` | String | SÍ | Observaciones |
| `createdAt` | DateTime | NO | Fecha de creación |

**Resultados:**
- RED: posible urgencia → derivación prioritaria.
- YELLOW: información insuficiente o revisión humana.
- GREEN: sin señal detectada en el cuestionario. **Nunca significa que se descartó una urgencia.**

### 2.12 HumanReview

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | NO | Clave primaria |
| `assessmentId` | UUID | NO | FK a `SafetyAssessment` |
| `reviewerId` | UUID | NO | FK a `User` (revisor humano) |
| `reviewedAt` | DateTime | NO | Fecha de revisión |
| `outcome` | String | SÍ | Resultado de la revisión humana |
| `createdAt` | DateTime | NO | Fecha de creación |

### 2.13 ReferralRecord

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | UUID | NO | Clave primaria |
| `assessmentId` | UUID | NO | FK a `SafetyAssessment` |
| `referralType` | Enum | NO | URGENCIA_EXTERNA / ESPECIALIDAD / OTRO |
| `destination` | String | SÍ | Servicio o institución de destino |
| `referredAt` | DateTime | NO | Fecha de derivación |
| `notes` | String | SÍ | Observaciones de derivación |
| `createdAt` | DateTime | NO | Fecha de creación |

---

## 3. Reglas de integridad referencial

- Soft delete en `Organization`, `Clinic`, `Branch`, `Patient` mediante `deletedAt`. Las consultas excluyen registros con `deletedAt !== null`.
- `Patient` pertenece a una organización (`organizationId`) y una clínica (`clinicId`). El aislamiento multitenant se aplica a nivel de aplicación (middleware de tenant PHASE 04).
- `PatientIdentifier.valueHmac` permite búsqueda protegida sin exponer el valor plano.
- `ConsentRecord` es inmutable: retiros se registran como nuevos registros, nunca se edita ni elimina el original.
- `RepresentativeAuthorization` de tipo CLINICAL_ACCESS requiere revisión explícita; no se infiere de `PatientRepresentative.relationship`.

---

## 4. Schema Prisma y migraciones implementadas

El schema `packages/prisma/schema.prisma` fue modificado con las entidades de PHASE 06 (`Patient`, `PatientIdentifier`, `PatientContact`, `PatientRepresentative`, `RepresentativeAuthorization`) y PHASE 07 (`ConsentRecord`, `ServiceCapability`, `IntakeSubmission`, `IntakeResponse`, `ClinicalSafetyRule`, `SafetyAssessment`, `HumanReview`, `ReferralRecord`, `VisitorSession`). Se crearon y aplicaron las migraciones `20261201195830_add_patient_identity` y `20261201200200_add_phase07_models` a PostgreSQL. `prisma validate` y `prisma generate` se ejecutaron con éxito.

Materialización por fase:

- **PHASE 05 (IAM):** `User`, `OrganizationMembership`, `Role`, `Permission`, `RolePermission` (existentes; cambios relacionados con autenticación y autorización completados).
- **PHASE 06 (Identidad del paciente y representación):** `Patient`, `PatientIdentifier`, `PatientContact`, `PatientRepresentative`, `RepresentativeAuthorization` — implementados en `schema.prisma`, migración aplicada, endpoints CRUD implementados, 33 pruebas pasando.
- **PHASE 07 (Privacidad, consentimientos y seguridad clínica):** `ConsentRecord`, `ServiceCapability`, `IntakeSubmission`, `IntakeResponse`, `ClinicalSafetyRule`, `SafetyAssessment`, `HumanReview`, `ReferralRecord`, `VisitorSession` — implementados en `schema.prisma`, migración aplicada, endpoints CRUD implementados, 22 pruebas pasando en `phase07.test.ts`.

Cada materialización queda sujeta a aprobación humana de la fase correspondiente.
