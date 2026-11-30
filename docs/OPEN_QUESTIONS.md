# OPEN QUESTIONS — Healthmex Platform

**Project:** Healthmex Platform  
**Version:** 1.1  
**Date:** 2026-11-30  
**Status:** Draft — Pending Review (Post-Correction)  
**Phase:** 01 — Functional Specification

---

## Clasificación de Prioridad

Se utilizan cuatro categorías:

| Categoría | Descripción | Impacto en el proyecto |
|-----------|-------------|----------------------|
| **BLOQUEANTE DISEÑO TÉCNICO** | Impide definir el diseño técnico o el schema de datos. Debe resolverse antes de crear el schema de Prisma o el scaffold. | Bloquea PHASE 02 (scaffold e implementación) |
| **CONFIGURACIÓN DE CLÍNICA** | Datos que se configuran desde el panel administrativo una vez desplegado. No bloquean el diseño técnico ni el scaffold. | Se resuelven antes de la operación de la clínica, no antes del desarrollo |
| **OPERACIÓN EN PRODUCCIÓN** | Datos, credenciales o decisiones legales necesarias antes de procesar datos reales o enviar notificaciones en producción. | Se resuelven antes del despliegue productivo |
| **MEJORA FUTURA** | Funcionalidades o decisiones que pueden aplazarse a fases posteriores. | No bloquean ninguna fase actual |

---

## Preguntas Abiertas Reclasificadas

### A. Bloqueante Diseño Técnico

| ID | Pregunta | Módulo Relacionado | Razón |
|----|----------|-------------------|-------|
| (ninguna) | — | — | No se identificaron preguntas que bloqueen el diseño técnico. La arquitectura ya contempla proveedor de IA intercambiable, SMTP configurable, y valores por defecto para parámetros de clínica. |

### B. Configuración de Clínica (configurable desde panel administrativo)

| ID | Pregunta | Módulo Relacionado | Razón |
|----|----------|-------------------|-------|
| OQ-001 | ¿Cuál es el nombre legal de la organización/clínica inicial? | Organización / Clínica | Dato de configuración de clínica; se establece en el panel administrativo. |
| OQ-002 | ¿Cuál es el RFC de la clínica inicial? | Organización / Clínica | Dato fiscal de configuración de clínica; México usa RFC, no RUC. |
| OQ-003 | ¿Cuál es la dirección de la clínica inicial? | Organización / Clínica | Dato institucional de configuración de clínica. |
| OQ-004 | ¿Cuál es el horario de atención de la clínica inicial? | Agenda / Citas | Dato de configuración de clínica para citas manuales. |
| OQ-005 | ¿Cuáles son las especialidades médicas iniciales? | Especialidades | Catálogo base configurable desde el panel administrativo. |
| OQ-006 | ¿Quiénes son los médicos iniciales? | Médicos | Directorio médico configurable desde el panel administrativo (sin inventar datos). |
| OQ-017 | ¿Cuál es el tiempo de inactividad antes de marcar conversación como abandonada? | Conversaciones | Parámetro configurable (valor por defecto propuesto: 30 minutos). |
| OQ-018 | ¿Cuál es el tamaño máximo permitido para documentos de conocimiento? | Base de Conocimiento | Parámetro configurable (valor por defecto propuesto: 10 MB). |
| OQ-019 | ¿Qué tipos de archivo se permiten para documentos de conocimiento? | Base de Conocimiento | Parámetro configurable (valor por defecto propuesto: PDF, TXT, DOCX). |

### C. Operación en Producción (antes de desplegar con datos reales)

| ID | Pregunta | Módulo Relacionado | Razón |
|----|----------|-------------------|-------|
| OQ-007 | ¿Cuál es el proveedor de SMTP y las credenciales para notificaciones por correo? | Notificaciones | Se configuran mediante secretos y variables de entorno; necesarias antes de enviar notificaciones reales. |
| OQ-008 | ¿OpenAI es el proveedor de IA definitivo o se prefiere Azure OpenAI / Anthropic? | Asistentes Virtuales / IA | La interfaz es intercambiable; OpenAI es candidato inicial. Se requiere decisión final antes de producción, sujeta a revisión de privacidad. |
| OQ-009 | ¿Cuál es la cuota mensual esperada y presupuesto de tokens para IA? | Asistentes Virtuales / IA | Define límites operativos antes de procesar conversaciones reales en producción. |
| OQ-010 | ¿Qué legislación mexicana de protección de datos personales aplica? | Privacidad / Seguridad | Define requisitos de consentimiento, almacenamiento y transferencia de datos de salud (LFPDPPP). No se asume HIPAA automáticamente. |
| OQ-011 | ¿Requiere consentimiento explícito de pacientes para procesamiento de datos de salud? | Privacidad / Pacientes | Afecta el flujo de registro, notificaciones y base de conocimiento antes de producción. |
| OQ-014 | ¿Cuál es el dominio de despliegue de la plataforma? | Despliegue / Infraestructura | Necesario para CORS, cookies, HTTPS y configuración PWA antes de producción. |
| OQ-015 | ¿Dónde se desplegará (infraestructura propia, nube, servidor local)? | Despliegue / Infraestructura | Define la estrategia de contenedores y variables de entorno antes de producción. |
| OQ-016 | ¿Cuáles son los requisitos de SLA y disponibilidad? | Operación | Define objetivos de uptime y tiempo de respuesta para operación productiva. |
| OQ-022 | ¿Cuál es la política de retención de datos de pacientes y conversaciones? | Privacidad / Auditoría | Define por cuánto tiempo se conservan los datos y cuándo se eliminan, antes de procesar datos reales. |

### D. Mejora Futura (fases posteriores)

| ID | Pregunta | Módulo Relacionado | Razón |
|----|----------|-------------------|-------|
| OQ-012 | ¿Se requiere integración con sistemas de historiales clínicos existentes? | Integraciones | Puede dejarse para fases posteriores. |
| OQ-013 | ¿Se requiere integración con laboratorios o farmacias? | Integraciones | Puede dejarse para fases posteriores. |
| OQ-020 | ¿Cuántos roles de usuario adicionales se necesitan más allá de los 5 definidos? | Usuarios y Permisos | Puede definirse en fases posteriores según crezca la plataforma. |
| OQ-021 | ¿Se requiere autenticación multifactor (MFA) para personal de la clínica? | Seguridad | Mejora de seguridad para fases posteriores. |
| OQ-023 | ¿Cuál es el tiempo de expiración por defecto del token de verificación de un solo uso para envío de información adicional de visitante? | Solicitudes de Citas | Parámetro de seguridad (valor por defecto propuesto: 24 horas). |
| OQ-024 | ¿Cuál es el número máximo de intentos de uso del token de verificación antes de invalidarlo? | Solicitudes de Citas | Parámetro de seguridad (valor por defecto propuesto: 3 intentos). |
| OQ-025 | ¿Cuál es el tiempo de expiración por defecto del `sessionId` de visitante anónimo? | Conversaciones / Seguridad | Parámetro de seguridad (valor por defecto propuesto: 30 minutos de inactividad). |
| OQ-026 | ¿Cuál es la política máxima de reintentos y backoff para notificaciones fallidas en el Outbox? | Notificaciones | Parámetro de configuración (valor por defecto propuesto: 3 reintentos, backoff exponencial iniciando en 60s). |
| OQ-027 | ¿Existe un límite máximo de reprogramaciones por cita antes de requerir intervención de administración? | Solicitudes de Citas / Agenda | Regla de negocio pendiente de definición; no se inventa un límite. |
| OQ-028 | ¿Qué campos se consideran "mínimo necesario" para acceso de recepción a información sensible de citas? | Seguridad / Privacidad | Define qué datos puede ver la recepción en el panel seguro para gestión de citas. |
| OQ-029 | ¿Cómo se inicia la asociación entre perfil de médico y cuenta de usuario (invitación de admin, auto-registro del médico)? | Médicos / Usuarios y Permisos | Flujo de asociación pendiente de definición. |

---

## Resumen por Categoría

| Categoría | Cantidad | IDs |
|-----------|----------|-----|
| Bloqueante Diseño Técnico | 0 | — |
| Configuración de Clínica | 13 | OQ-001, OQ-002, OQ-003, OQ-004, OQ-005, OQ-006, OQ-017, OQ-018, OQ-019, OQ-023, OQ-024, OQ-025, OQ-029 |
| Operación en Producción | 11 | OQ-007, OQ-008, OQ-009, OQ-010, OQ-011, OQ-014, OQ-015, OQ-016, OQ-022, OQ-026, OQ-028 |
| Mejora Futura | 5 | OQ-012, OQ-013, OQ-020, OQ-021, OQ-027 |
| **Total** | **29** | **OQ-001 a OQ-029** |

---

## Notas Importantes

- **No se inventan respuestas** a ninguna pregunta pendiente. Toda información faltante debe ser proporcionada por el responsable del proyecto.
- Los datos de **Configuración de Clínica** (OQ-001 a OQ-006, OQ-017 a OQ-019, OQ-023 a OQ-025, OQ-029) no bloquean el scaffold ni el diseño técnico; se configuran desde el panel administrativo una vez desplegado el sistema.
- Las credenciales de **SMTP y proveedor de IA** (OQ-007, OQ-008) se gestionan mediante secretos y variables de entorno, no se codifican en el scaffold.
- La **legislación mexicana aplicable** y el **consentimiento para tratamiento de datos personales y sensibles** (OQ-010, OQ-011) deben revisarse antes de procesar datos reales en producción. No se asume cumplimiento HIPAA.
- Las preguntas OQ-023 a OQ-029 surgen de las correcciones del PHASE 01 tercer review (H-01 a H-10) y requieren decisión del responsable del proyecto antes de PHASE 02.

---

**PHASE 01 STATUS: READY FOR HUMAN APPROVAL — BLOCKED FOR PHASE 02**
