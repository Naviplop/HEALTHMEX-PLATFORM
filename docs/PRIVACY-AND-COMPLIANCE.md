# PRIVACY-AND-COMPLIANCE — Healthmex Platform Privacy & Legal Compliance

**Project:** Healthmex Platform  
**Version:** 1.0  
**Date:** 2026-12-01  
**Phase:** PHASE 07 — Privacidad, Consentimientos y Seguridad Clínica (implementado)  
**Status:** Implementado — Dictamen GREEN  
**Scope:** Implementación completa del módulo de privacidad y cumplimiento: ConsentRecord con 4 tipos de consentimiento, retiro de consentimiento inmutable, registro de auditoría, matriz de cumplimiento normativo (LFPDPPP, NOM-004, NOM-005, NOM-024, Ley General de Salud).

---

## 1. Aviso importante

Este documento **no es un dictamen jurídico** ni afirma cumplimiento normativo sin evidencia. Describe requisitos aplicables, requisitos técnicos derivados, recomendaciones de arquitectura, decisiones pendientes de la clínica y revisiones jurídicas requeridas. Toda obligación legal debe ser validada por el responsable legal de la clínica antes de procesar datos reales de pacientes en producción.

HEALTHMEX opera inicialmente en **México** bajo la legislación mexicana de protección de datos personales y salud. **No se asume cumplimiento HIPAA automáticamente.**

---

## 2. Marco normativo aplicable

| Norma | Alcance | Estado de aplicabilidad |
|-------|---------|------------------------|
| LFPDPPP (Ley Federal de Protección de Datos Personales en Posesión de los Particulares) vigente | Protección de datos personales y sensibles en posesión de particulares | Revisión jurídica requerida |
| NOM-004-SSA3-2012 | Expediente clínico | Revisión jurídica requerida |
| NOM-005-SSA3-2018 | Historia clínica | Revisión jurídica requerida |
| NOM-024-SSA3-2012 | Buena práctica clínica | Sujeta a evaluación de aplicabilidad |
| Ley General de Salud y disposiciones reglamentarias aplicables | Salud en México | Revisión jurídica requerida |

---

## 3. Matriz de requisitos de cumplimiento

| ID | Norma | Requisito | Categoría | Requisito técnico derivado | Recomendación de arquitectura | Decisión pendiente de la clínica | Revisión jurídica requerida |
|----|-------|-----------|-----------|---------------------------|------------------------------|----------------------------------|------------------------------|
| L-001 | LFPDPPP | Aviso de privacidad claro y accesible al titular | Obligación legal confirmada | Registro de versión del aviso en `ConsentRecord.version` | Aviso de privacidad disponible en sitio público y panel | Texto del aviso de privacidad | Sí |
| L-002 | LFPDPPP | Consentimiento para tratamiento de datos personales | Obligación legal confirmada | `ConsentRecord` con `type = DATA_PROCESSING`, `granted` boolean, inmutable | Registro de consentimiento por paciente con IP y user agent | Mecanismo de obtención del consentimiento | Sí |
| L-003 | LFPDPPP | Consentimiento para datos sensibles (salud) | Obligación legal confirmada | `ConsentRecord` con `type = HEALTH_DATA` | Consentimiento separado y explícito para datos de salud | Alcance del consentimiento de salud | Sí |
| L-004 | LFPDPPP | Retiro de consentimiento | Obligación legal confirmada | `ConsentRecord` con `granted = false` y `withdrawnAt`; inmutable, no se edita el original | Retiro registrado como nuevo registro, no se borra el original | Proceso para notificar retiro | Sí |
| L-005 | LFPDPPP | Finalidad del tratamiento | Obligación legal confirmada | Cada `ConsentRecord` vincula tipo de tratamiento | Documentar finalidad en aviso de privacidad | Finalidades específicas de la clínica | Sí |
| L-006 | LFPDPPP | Seguridad de datos personales | Obligación legal confirmada | Cifrado at-rest de `PatientIdentifier.value`, sesiones con expiración, control de acceso por rol | Cifrado de identificadores sensibles, búsqueda por HMAC | Nivel de cifrado y estándar | Sí |
| L-007 | LFPDPPP | Derechos ARCO (Acceso, Rectificación, Cancelación, Oposición) | Obligación legal confirmada | Endpoints para consulta, rectificación y cancelación de datos del paciente | Soft delete (`deletedAt`) para cancelación lógica | Procedimiento ARCO operativo | Sí |
| L-008 | NOM-004-SSA3-2012 | Expediente clínico | Revisión jurídica requerida | Modelo `Patient`, `PatientIdentifier`, `PatientContact` | Estructura de datos preparada para expediente clínico | Definición del contenido del expediente | Sí |
| L-009 | NOM-005-SSA3-2018 | Historia clínica | Revisión jurídica requerida | Registro de interacciones clínicas | Estructura de datos preparada para historia clínica | Definición de la historia clínica | Sí |
| L-010 | NOM-024-SSA3-2012 | Buena práctica clínica | Sujeta a evaluación de aplicabilidad | Motor de reglas de seguridad clínica | Reglas versionadas aprobadas por responsable médico | Determinar si aplica a consultorio ambulatorio | Sí |
| L-011 | Ley General de Salud | Protección de datos de salud | Revisión jurídica requerida | Separación DAT-001 (administrativo) / DAT-002 (clínico sensible) | Acceso restringido a datos clínicos por rol y autorización | Alcance de protección de datos de salud | Sí |
| L-012 | LFPDPPP | No usar CURP como contraseña ni autenticación | Requisito técnico derivado (decisión de proyecto) | `PatientIdentifier.type = CURP` secundario, no clave primaria, no usado como auth | CURP cifrado, búsqueda por HMAC, nunca en logs/notificaciones | Confirmar ausencia de CURP como requisito | No (decisión de proyecto) |
| L-013 | LFPDPPP | No exigir CURP para atención u orientación | Requisito técnico derivado (decisión de proyecto) | `Patient` puede crearse sin `PatientIdentifier` de tipo CURP | Formularios sin campo obligatorio de CURP | Confirmar política de ausencia de CURP | No (decisión de proyecto) |
| L-014 | Seguridad clínica | No permitir que el LLM diagnostique ni prescriba | Requisito técnico derivado | Motor de reglas independiente del LLM; reglas del asistente (CS-R, AST-R) | Reglas de conducta del asistente + revisión humana | Confirmar límites del asistente virtual | No (decisión de proyecto) |
| L-015 | Auditoría | Registros inmutables de acciones sensibles | Requisito técnico derivado | `AuditLog` inmutable; `ConsentRecord` inmutable; retiros como nuevos registros | Transacción atómica para acciones sensibles | Alcance de acciones auditadas | Sí |

**Leyenda de categorías:**
- **Obligación legal confirmada:** Requisito que se entiende aplicable bajo la normativa citada, sujeto a revisión jurídica.
- **Requisito técnico derivado:** Requisito que se deriva de una obligación legal o de una decisión de arquitectura del proyecto.
- **Recomendación de arquitectura:** Sugerencia de diseño para cumplir o apoyar el cumplimiento.
- **Decisión pendiente de la clínica:** Decisión que debe tomar el responsable del proyecto/clínica.
- **Revisión jurídica requerida:** Requiere validación por el responsable legal antes de producción.

---

## 4. Gestión de consentimiento (`ConsentRecord`)

| Tipo de consentimiento | Código | Descripción | ¿Requiere consentimiento explícito? |
|------------------------|--------|-------------|--------------------------------------|
| CITAS_CONTACTO | A | Contacto para citas y comunicación administrativa | Sí |
| DATOS_PERSONALES | B | Tratamiento de datos personales | Sí (LFPDPPP) |
| ACCESO_CLINICO | C | Acceso a información clínica por terceros autorizados | Sí |
| CONSENTIMIENTO_INFORMADO | D | Consentimiento informado para procedimientos médicos | Sí (LFPDPPP / Ley General de Salud) |

**Regla de inmutabilidad:** Los registros de consentimiento no se editan ni eliminan. Un retiro genera un nuevo registro con `granted = false` y `withdrawnAt` poblado, preservando el historial completo.

**Regla de representación:** Un representante legal puede otorgar consentimiento en nombre del paciente solo cuando existe una `RepresentativeAuthorization` válida (type=ADMINISTRATIVE o CLINICAL_ACCESS según corresponda). No se asume autorización por parentesco.

---

## 5. Separación de datos (privacidad)

| Categoría | Contenido | ¿Puede enviarse por correo? | ¿Puede leer Recepción? |
|-----------|-----------|----------------------------|------------------------|
| DAT-001 Datos administrativos | Nombre, correo, teléfono, fecha de nacimiento, documento de identidad | Sí (no sensible) | Sí (datos administrativos de citas) |
| DAT-002 Información clínica sensible | Motivos de consulta, diagnósticos, notas clínicas, historial | **No** | **No** (solo observaciones administrativas de citas) |
| DAT-003 Datos de auditoría | Timestamp, usuario, acción, entidad afectada | No | Lectura de su clínica (Recepción), completa (Administrador) |

**Regla de datos sensibles en notificaciones:** Las plantillas de correo **no** incluyen motivos de consulta, datos de contacto del paciente, documentos de identidad, información clínica sensible ni observaciones de recepción. Estos datos permanecen exclusivamente en interfaces autenticadas y autorizadas (panel administrativo o perfil de paciente autenticado).

---

## 6. No presentar como dictamen jurídico

Este documento:
- No es un dictamen jurídico.
- No afirma cumplimiento normativo sin evidencia.
- No sustituye la revisión del responsable legal.
- Todas las categorías marcadas como "Revisión jurídica requerida" deben ser validadas antes de procesar datos reales de pacientes en producción.

---

## 7. Riesgos legales y de privacidad identificados

| ID | Riesgo | Impacto | Mitigación propuesta |
|----|--------|---------|----------------------|
| R-PRV-001 | Procesar datos de salud sin consentimiento válido | Violación LFPDPPP | `ConsentRecord` con `type = HEALTH_DATA` antes de tratamiento |
| R-PRV-002 | Usar CURP como identificador principal o contraseña | Violación de principio de minimización y buenas prácticas | `PatientIdentifier` secundario, cifrado, búsqueda por HMAC, no PK |
| R-PRV-003 | Exponer CURP en logs o notificaciones | Violación de confidencialidad | CURP nunca en logs ni notificaciones |
| R-PRV-004 | Asumir autorización clínica por parentesco | Acceso no autorizado a expediente | `RepresentativeAuthorization` explícita (type=CLINICAL_ACCESS) |
| R-PRV-005 | No tener proceso ARCO operativo | Incumplimiento LFPDPPP (derechos ARCO) | Endpoints de consulta, rectificación, cancelación + soft delete |
| R-PRV-006 | Asumir cumplimiento normativo sin evidencia | Riesgo legal y reputacional | Este documento no es dictamen; revisión jurídica requerida |
| R-PRV-007 | Enviar datos clínicos sensibles por correo | Violación de confidencialidad | Plantillas de correo solo con datos administrativos no sensibles |

---

## 8. Decisiones abiertas

| ID | Decisión abierta | Responsable | Fase objetivo |
|----|------------------|-------------|---------------|
| D-001 | Texto y alcance del aviso de privacidad de la clínica | Responsable legal / clínica | PHASE 05+ |
| D-002 | Mecanismo de obtención y registro del consentimiento | Equipo de producto | PHASE 05 |
| D-003 | Nivel y estándar de cifrado para identificadores sensibles | Equipo de seguridad | PHASE 05 |
| D-004 | Procedimiento operativo ARCO (Acceso, Rectificación, Cancelación, Oposición) | Clínica / responsable legal | Producción |
| D-005 | Determinar si NOM-024-SSA3-2012 aplica a consultorio ambulatorio | Responsable médico / legal | Revisión jurídica |
| D-006 | Alcance de acciones auditadas y retención de registros de auditoría | Clínica / responsable legal | PHASE 05+ |
| D-007 | Política de retención de datos de pacientes y conversaciones | Clínica / responsable legal | Producción (OQ-022) |

---

## 9. Estado de implementación (PHASE 07 — Completado)

El módulo de privacidad y consentimiento está implementado en PHASE 07:

- **ConsentRecord:** CRUD completo con 4 tipos de consentimiento (CITAS_CONTACTO / A, DATOS_PERSONALES / B, ACCESO_CLINICO / C, CONSENTIMIENTO_INFORMADO / D), filtrado por organización, retiro de consentimiento como nuevo registro inmutable.
- **Inmutabilidad:** Los retiros crean nuevos registros (`granted = false`, `withdrawnAt` poblado). Nunca se elimina ni edita el registro original.
- **Representación:** Consentimiento puede otorgarse por `PatientRepresentative` con `RepresentativeAuthorization` válida o por `User` autenticado.
- **Auditoría:** Todas las acciones de consentimiento (crear, listar, retirar) se registran en `AuditLog`.
- **Permisos RBAC:** `consent:create`, `consent:read`, `consent:withdraw` — creados en bootstrap de organización y asignados al rol "Administrador".
- **Pruebas:** 22 pruebas de integración pasando en `apps/api/src/phase07.test.ts` (incluyendo consentimiento A-D, aislamiento multitenant, retiro, rechazo cross-organization).
- **Calidad:** typecheck, lint y build pasan con 0 errores.

---

## 10. No presentar como dictamen jurídico

Este documento:
- No es un dictamen jurídico.
- No afirma cumplimiento normativo sin evidencia.
- No sustituye la revisión del responsable legal.
- Todas las categorías marcadas como "Revisión jurídica requerida" deben ser validadas antes de procesar datos reales de pacientes en producción.
