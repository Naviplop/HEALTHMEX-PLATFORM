# NOTIFICATIONS SPECIFICATION — Healthmex Platform

**Project:** Healthmex Platform  
**Version:** 1.1  
**Date:** 2026-11-30  
**Status:** Draft — Pending Review (Post-Correction)  
**Phase:** 01 — Functional Specification  
**Module:** J (Notificaciones)

---

## 1. Visión General

Healthmex envía notificaciones transaccionales por correo electrónico y panel administrativo. Los pacientes reciben notificaciones sobre el estado de sus solicitudes de citas. La recepción y los administradores reciben notificaciones en el panel cuando hay solicitudes pendientes o conversaciones escaladas. El envío se procesa de forma asíncrona: la intención de notificación se persiste de forma confiable junto con la transacción de negocio; el envío real de correo electrónico no es una operación atómica de base de datos y no bloquea la interacción del usuario.

---

## 2. Canales de Notificación (NTF-CH)

| ID | Canal | Descripción | Destinatarios típicos |
|----|-------|-------------|----------------------|
| NTF-CH-001 | Correo electrónico | Envío de correo mediante proveedor SMTP configurado mediante variables de entorno/secretos. | Pacientes, recepción, administradores. |
| NTF-CH-002 | Panel administrativo | Notificación persistida en el panel web para usuarios autenticados autorizados. | Recepción, administradores. |

---

## 3. Eventos y Tipos de Notificación (NTF-EVT)

| ID | Tipo de notificación | Evento disparador | Canal | Destinatario | Plantilla requerida | Transaccional |
|----|---------------------|-------------------|-------|--------------|-------------------|---------------|
| NTF-EVT-001 | Solicitud de cita recibida (paciente) | Nueva solicitud de cita creada (estado Pendiente) — notifica al paciente que su solicitud fue recibida y está pendiente. | Correo + Panel | Paciente | NTF-TPL-001 | Sí |
| NTF-EVT-002 | Solicitud de cita pendiente (recepción) | Nueva solicitud de cita creada (estado Pendiente) — notifica a la recepción para su gestión. | Panel | Recepción | NTF-TPL-002 | Sí |
| NTF-EVT-003 | Cita confirmada | Solicitud pasada a estado Confirmada con fecha y hora asignadas. | Correo + Panel | Paciente | NTF-TPL-003 | Sí |
| NTF-EVT-004 | Cita rechazada | Solicitud pasada a estado Rechazada con motivo registrado. | Correo + Panel | Paciente | NTF-TPL-004 | Sí |
| NTF-EVT-005 | Cita cancelada | Solicitud pasada a estado Cancelada. | Correo + Panel | Paciente | NTF-TPL-005 | Sí |
| NTF-EVT-006 | Cita reprogramada | Cita confirmada reprogramada a nueva fecha y hora. | Correo + Panel | Paciente | NTF-TPL-006 | Sí |
| NTF-EVT-007 | Conversación escalada | Paciente solicita atención humana o se detecta emergencia. | Panel | Recepción | NTF-TPL-007 | Sí |
| NTF-EVT-008 | Recordatorio de cita | Cita próxima (futuro, agenda automática). | Correo + Panel | Paciente | NTF-TPL-008 | Sí |

**Regla crítica:** El paciente nunca recibe una notificación que indique que su cita está "confirmada" cuando solo existe una solicitud en estado "pendiente". La notificación NTF-EVT-001 informa que la solicitud fue recibida y está pendiente de confirmación por la recepción.

**Nota sobre NTF-EVT-008:** Los recordatorios de cita están explícitamente fuera de V1 a menos que exista un requisito aprobado por el responsable del proyecto.

---

## 4. Plantillas de Notificación (NTF-TPL)

| ID | Nombre | Asunto ejemplo | Contenido base (datos no sensibles) | Variables | Canal |
|----|--------|----------------|-------------------------------------|-----------|-------|
| NTF-TPL-001 | Solicitud de cita recibida | Su solicitud de cita ha sido recibida | Hemos recibido su solicitud de cita para el Dr. {medico}. Su solicitud está pendiente de confirmación por la recepción. Número de referencia: {numero_referencia}. | {paciente_nombre}, {medico}, {numero_referencia}, {fecha_solicitud} | Correo |
| NTF-TPL-002 | Nueva solicitud pendiente | Nueva solicitud de cita pendiente | Se ha recibido una solicitud de cita para {paciente_nombre} con el médico {medico}. Número de referencia: {numero_referencia}. | {paciente_nombre}, {medico}, {numero_referencia}, {fecha_solicitud} | Panel |
| NTF-TPL-003 | Cita confirmada | Su cita ha sido confirmada | Su cita con el Dr. {medico} ha sido confirmada para el {fecha} a las {hora}. Número de referencia: {numero_referencia}. | {paciente_nombre}, {medico}, {fecha}, {hora}, {numero_referencia} | Correo + Panel |
| NTF-TPL-004 | Cita rechazada | Su solicitud de cita ha sido rechazada | Su solicitud de cita para el Dr. {medico} ha sido rechazada. Puede solicitar una nueva cita. Número de referencia: {numero_referencia}. | {paciente_nombre}, {medico}, {numero_referencia} | Correo + Panel |
| NTF-TPL-005 | Cita cancelada | Su cita ha sido cancelada | Su cita programada para el {fecha} ha sido cancelada. Número de referencia: {numero_referencia}. | {paciente_nombre}, {medico}, {fecha}, {numero_referencia} | Correo + Panel |
| NTF-TPL-006 | Cita reprogramada | Su cita ha sido reprogramada | Su cita con el Dr. {medico} ha sido reprogramada para el {nueva_fecha} a las {nueva_hora}. Número de referencia: {numero_referencia}. | {paciente_nombre}, {medico}, {nueva_fecha}, {nueva_hora}, {numero_referencia} | Correo + Panel |
| NTF-TPL-007 | Conversación escalada | Paciente requiere atención humana | Un paciente ha solicitado atención humana en una conversación con el asistente. Número de conversación: {numero_conversacion}. | {paciente_nombre}, {numero_conversacion}, {asistente} | Panel |

**Regla de datos sensibles:** Las plantillas de correo electrónico **no** incluyen motivos de consulta, datos de contacto del paciente, documentos de identidad, información clínica sensible ni observaciones de recepción. Estos datos permanecen exclusivamente en interfaces autenticadas y autorizadas (panel administrativo o perfil de paciente).

**Nota:** El contenido exacto y las variables se definen con el responsable del proyecto. No se inventan plantillas.

---

## 5. Reglas de Negocio (NTF-R)

| ID | Regla |
|----|-------|
| NTF-R-001 | Las notificaciones son transaccionales. No se envían comunicaciones promocionales mediante este canal. |
| NTF-R-002 | Las notificaciones se disparan automáticamente por eventos del sistema. |
| NTF-R-003 | La intención de notificación se persiste de forma confiable junto con la transacción de negocio antes de que el envío de correo se intente. |
| NTF-R-004 | El envío real de correo electrónico es asíncrono y no es una operación atómica de base de datos. El fallo del envío de correo no revierte la transacción de negocio. |
| NTF-R-005 | El envío de notificaciones no bloquea el flujo principal del usuario. |
| NTF-R-006 | La clínica recibe notificaciones en el panel para solicitudes pendientes y conversaciones escaladas. |
| NTF-R-007 | Los pacientes reciben notificaciones por correo y panel (si autenticados). |
| NTF-R-008 | El paciente nunca recibe una notificación que indique que su cita está "confirmada" cuando solo existe una solicitud en estado "pendiente". |
| NTF-R-009 | Las notificaciones para visitantes sin cuenta de paciente se limitan al correo electrónico (si proporciona correo al solicitar la cita) y no incluyen acceso al panel. |
| NTF-R-010 | No se hacen suposiciones legales no documentadas sobre consentimiento para comunicaciones. El consentimiento para notificaciones transaccionales se define según la legislación aplicable (México, LFPDPPP) y se confirma antes de producción. |

---

## 6. Procesamiento Asíncrono (NTF-A)

| ID | Componente | Descripción |
|----|------------|-------------|
| NTF-A-001 | Cola de notificaciones | Las notificaciones se encolan para envío en segundo plano (Redis + BullMQ). |
| NTF-A-002 | Procesador de cola | Worker consume la cola y envía notificaciones por el canal correspondiente. |
| NTF-A-003 | Persistencia de intención | La intención de notificación se persiste en la base de datos junto con la transacción de negocio antes de encolar el envío. |

---

## 7. Idempotencia y Prevención de Duplicados (NTF-V)

| ID | Validación |
|----|------------|
| NTF-V-001 | Cada notificación tiene un identificador único basado en el evento y la entidad afectada (ej. cita ID + tipo de evento + timestamp). |
| NTF-V-002 | El sistema verifica si una notificación idéntica ya fue enviada para el mismo evento y destinatario antes de duplicar el envío. |
| NTF-V-003 | No se envía una notificación de "cita confirmada" si la solicitud está en estado "pendiente". |
| NTF-V-004 | El correo del destinatario debe existir y ser válido (para canal de correo). |
| NTF-V-005 | La plantilla de notificación debe existir para el tipo de evento. |

---

## 8. Reintentos, Fallos Permanentes y Manejo de Mensajes Fallidos (NTF-Retry)

| ID | Regla | Valor | Tipo |
|----|-------|-------|------|
| NTF-RT-001 | Número máximo de reintentos para notificaciones fallidas | Configurable (valor por defecto propuesto: 3) | Decisión de configuración |
| NTF-RT-002 | Política de backoff entre reintentos | Configurable (valor por defecto propuesto: exponencial, inicio 60s) | Decisión de configuración |
| NTF-RT-003 | Notificación con fallo permanente | Se marca como "fallida_permanente", se alerta al administrador, no se reintenta automáticamente | — |
| NTF-RT-004 | Notificación en panel tras fallo de correo | La notificación en panel sigue disponible aunque falle el envío por correo | — |
| NTF-RT-005 | Registro de intento de envío | Cada intento se registra con estado, timestamp, canal y mensaje de error si aplica | — |

**Nota:** Los valores exactos de reintentos y backoff son decisiones de configuración que requieren aprobación del responsable del proyecto antes de producción.

---

## 9. Estados de Notificación en Panel (NTF-Panel)

| ID | Estado | Descripción | Timestamp de lectura | Destinatario autorizado |
|----|--------|-------------|---------------------|------------------------|
| NTF-PS-001 | No leída | Notificación persistida en el panel, aún no abierta por el destinatario. | Nulo | Usuario autenticado autorizado (recepción o administrador) |
| NTF-PS-002 | Leída | Notificación abierta por el destinatario autorizado. | Timestamp de lectura registrado | Usuario autenticado autorizado |
| NTF-PS-003 | Archivada | Notificación movida a historial por el destinatario autorizado. | Timestamp de archivo | Usuario autenticado autorizado |

---

## 10. Excepciones (NTF-E)

| ID | Excepción | Manejo |
|----|-----------|--------|
| NTF-E-001 | Proveedor SMTP no disponible | La notificación se reintenta según política configurable; la notificación en panel sigue disponible. |
| NTF-E-002 | Correo del destinatario inválido | Se omite el envío por correo; se registra el fallo. La notificación en panel sigue disponible si aplica. |
| NTF-E-003 | Plantilla no encontrada | Falla de forma segura: no se envía ningún mensaje genérico no aprobado. Se registra el error y se alerta al administrador. |
| NTF-E-004 | Fallo permanente de envío | La notificación se marca como fallida permanente, se alerta al administrador y no se reintenta automáticamente. |
| NTF-E-005 | Destinatario sin autorización | La notificación no se envía. Se registra el intento bloqueado en auditoría. |

---

## 11. Criterios de Aceptación (NTF-AC)

| ID | Criterio |
|----|----------|
| NTF-AC-001 | El paciente recibe correo cuando su solicitud de cita es recibida y queda pendiente (no se indica como confirmada). |
| NTF-AC-002 | El paciente recibe correo cuando su cita es confirmada con fecha y hora asignadas. |
| NTF-AC-003 | El paciente recibe correo cuando su cita es rechazada. |
| NTF-AC-004 | El paciente recibe correo cuando su cita es cancelada o reprogramada. |
| NTF-AC-005 | La recepción ve notificación en panel cuando hay una solicitud pendiente. |
| NTF-AC-006 | La recepción ve notificación en panel cuando hay una conversación escalada. |
| NTF-AC-007 | Se registra el intento de envío de cada notificación (estado, timestamp, canal). |
| NTF-AC-008 | Las notificaciones se envían sin bloquear la interacción del usuario. |
| NTF-AC-009 | Las notificaciones fallidas se reintentan según política configurable. |
| NTF-AC-010 | No se envían notificaciones duplicadas para el mismo evento y destinatario (idempotencia). |
| NTF-AC-011 | El paciente nunca recibe una notificación que indique "confirmada" cuando solo existe una solicitud "pendiente". |
| NTF-AC-012 | Los datos sensibles (motivo de consulta, contacto, documento, observaciones) no se envían por correo; permanecen en el panel seguro o perfil de paciente autenticado. |
| NTF-AC-013 | Si una plantilla no se encuentra, el sistema falla de forma segura, registra el error y alerta al administrador. No se envía un mensaje genérico no aprobado. |
| NTF-AC-014 | Los recordatorios de cita no están implementados en V1. |
| NTF-AC-015 | Un visitante sin cuenta de paciente recibe notificación por correo si proporcionó correo al solicitar la cita, pero no tiene acceso al panel. |

---

## 12. Dependencias

- Módulo H (Solicitudes de Citas): dispara notificaciones por cambios de estado.
- Módulo D (Asistentes Virtuales): dispara notificación de escalamiento.
- Módulo K (Administración): contexto de la clínica para notificaciones de panel.
- Infraestructura: SMTP (proveedor de correo), Redis + BullMQ (cola de notificaciones), PostgreSQL (registro de intención de notificación y estados de panel).

---

**PHASE 01 STATUS: READY FOR HUMAN APPROVAL — BLOCKED FOR PHASE 02**
