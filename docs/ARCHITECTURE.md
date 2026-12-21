# ARCHITECTURE — Healthmex Platform Architecture Extension

**Project:** Healthmex Platform  
**Version:** 1.0  
**Date:** 2026-12-01  
**Phase:** PHASE 07 — Privacidad, Consentimientos y Seguridad Clínica (implementado)  
**Status:** Implementado — Dictamen GREEN  
**Scope:** Implementación completa de módulos A–E (IAM, Patient Identity, Patient Representatives, Privacy & Consent, Clinical Safety). Módulos F (Appointment Intake) y G (Auditability) parcialmente implementados en PHASE 04/05, pendientes en PHASE 08/09.

---

## 1. Resumen Ejecutivo

Esta extensión de arquitectura incorpora los módulos A–G aprobados para la plataforma HEALTHMEX:

- **A. Identity & Access Management (IAM):** Identidad de acceso (User), roles, permisos, membresías organizacionales.
- **B. Patient Identity:** Identidad del paciente (Patient), identificadores secundarios (PatientIdentifier), contactos (PatientContact).
- **C. Patient Representatives:** Representación legal (PatientRepresentative) y autorizaciones (RepresentativeAuthorization).
- **D. Privacy & Consent Management:** Registro de consentimiento (ConsentRecord), gestión de privacidad bajo LFPDPPP.
- **E. Clinical Safety:** Motor de reglas de seguridad clínica independiente del LLM, triaje RED/YELLOW/GREEN.
- **F. Appointment Intake:** Captura de solicitudes de cita (IntakeSubmission, IntakeResponse).
- **G. Auditability and Compliance:** Trazabilidad, registro de auditoría, cumplimiento normativo mexicano.

El ámbito operativo inicial es un **único consultorio ambulatorio**, **sin servicio propio de urgencias**, con **confirmación manual de citas** y asistente virtual general. La arquitectura está preparada para expansión multiclínica (Organization → Clinic → Branch) ya implementada en PHASE 04.

**Límites del consultorio ambulatorio:** No existe servicio propio de urgencias. El camino de emergencia recomienda atención inmediata en servicios de urgencia externos y no depende exclusivamente de una respuesta generativa.

---

## 2. Modelo de Identidad

### 2.1 Identidad de acceso (User)

La **identidad de acceso** corresponde a la entidad `User` existente en PHASE 04. Representa una cuenta de autenticación en el sistema (correo, contraseña hasheada, estado de sesión).

- Un `User` **no es** un `Patient`.
- Un `User` puede tener rol de Paciente, Médico, Recepción o Administrador dentro de una `OrganizationMembership`.
- La autenticación es responsabilidad del módulo de IAM (pendiente de implementación en PHASE 05; PHASE 04 usa `x-organization-id` sin token de usuario).
- Un `User` no tiene acceso automático a datos clínicos de ningún paciente solo por existir como usuario.

### 2.2 Identidad del paciente (Patient)

La **identidad del paciente** es una entidad clínica y administrativa distinta de `User`. Un paciente puede existir sin tener cuenta de usuario autenticada (visitante que solicita cita).

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | Clave primaria generada por el sistema |
| `organizationId` | UUID | Organización propietaria |
| `clinicId` | UUID | Clínica a la que pertenece |
| `branchId` | UUID? | Sucursal de referencia (opcional) |
| `firstName` | String | Nombre(s) |
| `lastName` | String | Apellido(s) |
| `dateOfBirth` | Date? | Fecha de nacimiento (opcional) |
| `sex` | Enum? | Sexo registrado (opcional) |
| `status` | Enum | ACTIVE / INACTIVE / DECEASED |
| `createdAt` | DateTime | Fecha de creación del registro |
| `updatedAt` | DateTime | Última actualización |
| `deletedAt` | DateTime? | Soft delete |

**Regla clave:** No se exige CURP ni ningún documento de identidad para solicitar orientación o atención. Un paciente puede registrarse y recibir atención sin CURP.

### 2.3 PatientIdentifier (identificadores secundarios)

Un paciente puede tener cero o más identificadores secundarios. Ninguno es clave primaria.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | Clave primaria |
| `patientId` | UUID | FK a Patient |
| `type` | Enum | CURP / RFC / PASAPORTE / OTRO |
| `value` | String | Valor cifrado (at-rest) |
| `valueHmac` | String | HMAC del valor para búsqueda protegida |
| `isPrimary` | Boolean | Indica si es el identificador principal |
| `createdAt` | DateTime | Fecha de creación |

**Reglas sobre CURP:**
- Es un **identificador secundario**, nunca clave primaria.
- Almacenamiento cifrado (at-rest).
- Búsqueda protegida mediante HMAC (`valueHmac`), nunca texto plano en índice de búsqueda.
- No se expone en logs ni notificaciones.
- Se permite la ausencia de CURP.
- No se utiliza como contraseña ni como autenticación.

### 2.4 PatientContact (contactos del paciente)

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | Clave primaria |
| `patientId` | UUID | FK a Patient |
| `type` | Enum | TELEFONO / CORREO / EMERGENCIA |
| `value` | String | Valor de contacto |
| `isVerified` | Boolean | Verificación por correo/SMS |
| `isPrimary` | Boolean | Contacto principal |
| `createdAt` | DateTime | Fecha de creación |

### 2.5 PatientRepresentative (representante legal / informante)

Un representante legal o informante es una persona distinta del paciente que puede estar autorizada para actuar en su nombre. No se asume que un familiar tiene autorización clínica por el solo parentesco.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | Clave primaria |
| `patientId` | UUID | FK a Patient (paciente representado) |
| `representativeUserId` | UUID? | FK a User si el representante tiene cuenta autenticada |
| `firstName` | String | Nombre(s) del representante |
| `lastName` | String | Apellido(s) del representante |
| `relationship` | String | Tipo de relación (padre, tutor, apoderado, familiar, etc.) — declarada, no verificada clínicamente |
| `contactPhone` | String? | Teléfono de contacto |
| `contactEmail` | String? | Correo de contacto |
| `status` | Enum | ACTIVE / INACTIVE / REVOKED |
| `createdAt` | DateTime | Fecha de creación |
| `revokedAt` | DateTime? | Fecha de revocación |

**Regla:** La existencia de un `PatientRepresentative` no otorga por sí sola autorización de acceso clínico. Requiere una `RepresentativeAuthorization` explícita.

### 2.6 RepresentativeAuthorization (autorizaciones de representación)

Distingue dos tipos de autorización:

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | Clave primaria |
| `patientId` | UUID | FK a Patient |
| `representativeId` | UUID | FK a PatientRepresentative |
| `type` | Enum | ADMINISTRATIVE / CLINICAL_ACCESS |
| `scope` | String | Alcance de la autorización (citas, datos administrativos, expediente, etc.) |
| `grantedAt` | DateTime | Fecha de otorgamiento |
| `expiresAt` | DateTime? | Fecha de expiración (opcional) |
| `revokedAt` | DateTime? | Fecha de revocación |
| `revokedBy` | UUID? | Usuario que revocó |
| `createdAt` | DateTime | Fecha de creación |

**Autorización administrativa (ADMINISTRATIVE):** Permite gestionar citas, datos de contacto y trámites administrativos del paciente. No incluye acceso a información clínica sensible.

**Autorización de acceso clínico (CLINICAL_ACCESS):** Permite acceder a la información clínica del paciente (expediente, notas, historial). Más restringida. Requiere revisión y documentación explícita. No se asume por parentesco.

**Regla no negociable:** No se asume que un familiar tiene autorización clínica. Toda autorización clínica debe ser explícita, documentada y revocable.

### 2.7 OrganizationMembership, Role, Permission (existentes en PHASE 04)

Ya modelados en PHASE 04. Se preservan sin cambios. Se extienden conceptualmente para soportar los nuevos módulos de pacientes, representantes y consentimiento.

### 2.8 ConsentRecord (registro de consentimiento)

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | Clave primaria |
| `patientId` | UUID | FK a Patient |
| `representativeId` | UUID? | FK a PatientRepresentative si el consentimiento lo otorga un representante |
| `userId` | UUID? | FK a User si el consentimiento lo otorga el paciente autenticado |
| `type` | Enum | DATA_PROCESSING / HEALTH_DATA / MARKETING / THIRD_PARTY_SHARING / EMERGENCY_CONTACT |
| `version` | String | Versión del aviso de privacidad / términos aceptados |
| `granted` | Boolean | true = consiente, false = no consiente / retira |
| `grantedAt` | DateTime | Fecha y hora del consentimiento |
| `withdrawnAt` | DateTime? | Fecha y hora de retiro (si aplica) |
| `ipAddress` | String? | Dirección IP de origen (auditoría) |
| `userAgent` | String? | User agent de origen (auditoría) |
| `createdAt` | DateTime | Fecha de creación del registro |

**Regla:** Los registros de consentimiento son inmutables. Un retiro crea un nuevo registro con `granted = false` y `withdrawnAt` poblado, sin eliminar el original.

---

## 3. Ámbitos de Identidad

| Ámbito | Entidad | Descripción |
|--------|---------|-------------|
| Identidad de acceso | `User` | Credenciales de autenticación. No es paciente. |
| Identidad del paciente | `Patient` | Registro clínico-administrativo. Puede existir sin `User`. |
| Identidad del informante | `PatientContact` | Contactos de emergencia y comunicación del paciente. |
| Representación legal | `PatientRepresentative` | Persona autorizada para representar al paciente. |
| Autorización administrativa | `RepresentativeAuthorization` (type=ADMINISTRATIVE) | Gestión de citas y trámites administrativos. |
| Autorización de acceso clínico | `RepresentativeAuthorization` (type=CLINICAL_ACCESS) | Acceso a información clínica del paciente. |
| Consentimiento | `ConsentRecord` | Registro inmutable de consentimiento/retiro. |

---

## 4. Módulos A–G (arquitectura de alto nivel y fase objetivo)

| Módulo | Nombre | Fase objetivo | Contenido |
|--------|--------|---------------|-----------|
| A | Identity & Access Management | PHASE 05 | Autenticación de usuarios (`User`), autorización basada en roles (`Role`, `Permission`, `RolePermission`), membresías organizacionales (`OrganizationMembership`), alcance por nivel Organization / Clinic / Branch, eliminación de confianza en `x-organization-id` como autenticación, identidad real de usuario en `AuditLog`, OpenAPI, pruebas de seguridad de autenticación/autorización. |
| B | Patient Identity | PHASE 06 | Registro de pacientes (`Patient`), identificadores secundarios cifrados (`PatientIdentifier`), contactos (`PatientContact`), búsqueda protegida por HMAC para CURP, ausencia de CURP permitida. |
| C | Patient Representatives | PHASE 06 | Registro de representantes (`PatientRepresentative`), autorizaciones administrativas y de acceso clínico (`RepresentativeAuthorization`), no se asume autorización por parentesco. |
| D | Privacy & Consent Management | PHASE 07 — Implementado | Registro de consentimiento inmutable (`ConsentRecord`), tipos: CITAS_CONTACTO (A), DATOS_PERSONALES (B), ACCESO_CLINICO (C), CONSENTIMIENTO_INFORMADO (D), retiro de consentimiento como nuevo registro. |
| E | Clinical Safety | PHASE 07 — Implementado | `ServiceCapability`, `IntakeSubmission`, `IntakeResponse`, `ClinicalSafetyRule`, `SafetyAssessment`, `HumanReview`, `ReferralRecord`, motor de reglas independiente del LLM, triaje RED/YELLOW/GREEN, GREEN nunca significa descarte de urgencia, `VisitorSession` (público, TTL, IDs aleatorios). |
| F | Appointment Intake | PHASE 08 | Captura de solicitudes de cita, revisión administrativa, confirmación manual, reprogramación y cancelación, número de referencia no credencial, notificaciones seguras. |
| G | Auditability and Compliance | PHASE 05 / PHASE 07 | `AuditLog` (PHASE 04, PHASE 05 con identidad real de usuario), trazabilidad de consentimientos y autorizaciones (PHASE 07), registros inmutables de acciones sensibles. |

### A. Identity & Access Management (PHASE 05)

- Autenticación de usuarios (`User`).
- Autorización basada en roles (`Role`, `Permission`, `RolePermission`).
- Membresías organizacionales (`OrganizationMembership`).
- Alcance por nivel: Organization / Clinic / Branch (ya implementado en PHASE 04).
- Eliminación de la confianza en `x-organization-id` como mecanismo de autenticación (PHASE 05).
- Identidad real del usuario en `AuditLog` (PHASE 05).
- OpenAPI (PHASE 05).
- Pruebas de seguridad de autenticación y autorización (PHASE 05).

### B. Patient Identity (PHASE 06)

- Registro de pacientes (`Patient`).
- Identificadores secundarios cifrados (`PatientIdentifier`).
- Contactos (`PatientContact`).
- Búsqueda protegida por HMAC para CURP.
- Ausencia de CURP permitida.

### C. Patient Representatives (PHASE 06)

- Registro de representantes (`PatientRepresentative`).
- Autorizaciones administrativas y de acceso clínico (`RepresentativeAuthorization`).
- No se asume autorización por parentesco.

### D. Privacy & Consent Management (PHASE 07 — Implementado)

- Registro de consentimiento inmutable (`ConsentRecord`).
- Tipos: CITAS_CONTACTO (A), DATOS_PERSONALES (B), ACCESO_CLINICO (C), CONSENTIMIENTO_INFORMADO (D).
- Retiro de consentimiento registrado como nuevo registro (no se borra el original).
- Filtrado por organización, aislamiento multitenant.
- Permisos RBAC: `consent:create`, `consent:read`, `consent:withdraw`.
- Matriz de cumplimiento en `docs/PRIVACY-AND-COMPLIANCE.md`.

### E. Clinical Safety (PHASE 07 — Implementado)

- `ServiceCapability`: capacidades de servicio de la clínica.
- `IntakeSubmission`: cuestionario de admisión.
- `IntakeResponse`: respuestas al cuestionario.
- `ClinicalSafetyRule`: reglas versionadas aprobadas por responsable médico.
- `SafetyAssessment`: resultado del triaje (RED / YELLOW / GREEN).
- `HumanReview`: revisión humana cuando corresponde.
- `ReferralRecord`: derivación a servicios externos (solo RED).
- `VisitorSession`: sesiones públicas sin autenticación, TTL configurable, IDs aleatorios, protección IDOR + expiración.
- Motor de reglas independiente del LLM (`rule-engine.ts`).
- GREEN nunca significa que se descartó una urgencia.
- Documentado en `docs/CLINICAL-SAFETY.md`.

### F. Appointment Intake (PHASE 08)

- Captura de solicitudes de cita (pendiente de implementación; PHASE 04 solo tiene Organization/Clinic/Branch).
- Confirmación manual, sin auto-booking.
- Número de referencia no es credencial de autenticación.

### G. Auditability and Compliance (PHASE 05 / PHASE 07)

- `AuditLog` (PHASE 04) para operaciones de dominio.
- Identidad real de usuario en `AuditLog` (PHASE 05).
- Registros inmutables de acciones sensibles.
- Trazabilidad de consentimientos, autorizaciones, accesos (PHASE 07).
- Matriz de cumplimiento normativo en `docs/PRIVACY-AND-COMPLIANCE.md`.

---

## 5. Preservación de decisiones previas

Se preservan sin modificación:

- OQ-001 a OQ-029 (todas las preguntas abiertas de PHASE 01).
- Decisiones de PHASE 00 (monorepo, pnpm, Turborepo, TypeScript, PostgreSQL, pgvector, Redis, Prisma, Docker Compose, OpenAI inicial, monolito modular, multitenancy desde el inicio, Git obligatorio, RFC no RUC, México, no HIPAA automático).
- PHASE 04 implementado (Organization, Clinic, Branch, User, Membership, Role, Permission, AuditLog con seguridad multitenant y auditoría transaccional).
- Rol de Visitante como sesión anónima (no usuario autenticado).
- El asistente virtual no diagnostica, no prescribe, no confirma citas.
- Confirmación manual de citas en V1.

---

## 6. Estado de implementación

- **PHASE 04:** Implementado (Organization, Clinic, Branch, User, Membership, Role, Permission, AuditLog, seguridad multitenant).
- **PHASE 05:** Implementado (IAM — JWT, RBAC en 39 rutas, bootstrap, rate limiting, audit logging, OpenAPI bearerAuth).
- **PHASE 06:** Implementado (Patient Identity — Patient, PatientIdentifier, PatientContact, PatientRepresentative, RepresentativeAuthorization + CURP hardening).
- **PHASE 07:** Implementado (Privacidad, Consentimientos y Seguridad Clínica — ConsentRecord A-D, ServiceCapability, IntakeSubmission/Response, ClinicalSafetyRule, SafetyAssessment, HumanReview, ReferralRecord, VisitorSession, rule engine).
- **PHASE 08:** Pendiente (Appointment Intake — citas, confirmación manual, reprogramación, cancelación).
- **PHASE 09:** Implementado (Virtual Assistant — conversación, motor de conversación, proveedor de IA, herramientas autorizadas, portal del paciente, widget, gestión administrativa de conversaciones).
- **PHASE 10:** Implementado (Preparación para Producción — headers de seguridad, evaluación clínica anónima, UX/UI portal y admin, pruebas de regresión, documentación).

---

## 7. Estado Git

- Rama: `master`
- HEAD: `fcd838c` (PHASE 04 completo, commit y push a `origin/master` realizados)
- Working tree: sucio (cambios de PHASE 06, PHASE 07 sin commitear — no se commitea sin solicitud explícita del usuario)
