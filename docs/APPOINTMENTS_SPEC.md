# APPOINTMENTS SPECIFICATION — Healthmex Platform

**Project:** Healthmex Platform  
**Version:** 1.2  
**Date:** 2026-11-30  
**Status:** Draft — Pending Review (Post-Correction)  
**Phase:** 01 — Functional Specification  
**Module:** H (Solicitudes de Citas) e I (Agenda)

---

## 1. Visión General

Healthmex gestiona solicitudes de citas médicas. En la primera versión, la agenda es manual: las solicitudes quedan pendientes hasta que la recepción confirma disponibilidad y asigna fecha y hora. La confirmación de citas es exclusivamente manual en V1. La agenda automática se prepara arquitectónicamente pero no se implementa hasta contar con una fuente de disponibilidad confiable.

El número de referencia de una cita es un identificador de negocio, **no** una credencial de autenticación. Nunca se permite acceso a información sensible de una cita utilizando únicamente el número de referencia.

---

## 2. Modelo de Estados de Solicitud de Cita

| ID | Estado | Descripción | Transición Permitida Desde | Transición Permitida Hacia | Terminal |
|----|--------|-------------|---------------------------|---------------------------|----------|
| APPT-S-001 | Pendiente | Solicitud recibida, esperando confirmación de la recepción. | — (creación) | Confirmada, Rechazada, Cancelada | No |
| APPT-S-002 | Confirmada | La recepción confirmó la cita y asignó fecha y hora. | Pendiente | Reprogramada, Completada, Cancelada | No |
| APPT-S-003 | Rechazada | La recepción rechazó la solicitud (motivo registrado). | Pendiente | — (no reactivable) | Sí |
| APPT-S-004 | Cancelada | La cita fue cancelada (por paciente o clínica). | Pendiente, Confirmada, Reprogramada | — | Sí |
| APPT-S-005 | Completada | La cita se realizó. | Confirmada, Reprogramada | — | Sí |
| APPT-S-006 | Reprogramada | La cita confirmada/reprogramada fue reprogramada a nueva fecha y hora. | Confirmada, Reprogramada | Reprogramada, Completada, Cancelada | No |

**Reglas:**
- Una solicitud rechazada no puede reactivarse; se debe crear una nueva solicitud.
- Una cita completada no puede cambiar de estado.
- Una cita confirmada o reprogramada puede ser reprogramada nuevamente mientras permanezca activa (no terminal).
- Las fechas y horas históricas se preservan en cada reprogramación (no se sobrescriben).
- Un estado terminal (Rechazada, Cancelada, Completada) no permite más transiciones.

---

## 3. Identificación y Propiedad de Solicitudes

| ID | Regla | Descripción |
|----|-------|-------------|
| APPT-OWN-001 | Identificación de visitante | Cada solicitud creada por un visitante no autenticado se asocia a un `sessionId` generado de forma criptográficamente segura. |
| APPT-OWN-002 | Número de referencia no es credencial | El número de referencia es un identificador de negocio público, **no** una credencial de autenticación. Nunca otorga acceso a información sensible de la cita por sí solo. |
| APPT-OWN-003 | Verificación de propiedad por sessionId | Solo el propietario de una solicitud (visitante con `sessionId` válido y no expirado, o paciente autenticado por ID de cuenta) puede consultar o cancelar esa solicitud. |
| APPT-OWN-004 | Verificación de propiedad por cuenta autenticada | Un paciente autenticado solo puede consultar o cancelar sus propias solicitudes asociadas a su cuenta de usuario. |
| APPT-OWN-005 | Envío de información adicional (visitante) | Un visitante que necesita enviar información adicional para una solicitud pendiente debe hacerlo mediante un mecanismo de verificación de un solo uso (token/tiempo limitado) enviado al correo de contacto proporcionado en la solicitud original, o mediante autenticación como paciente y reclamación de propiedad. El número de referencia por sí solo no autoriza el envío de información adicional. |
| APPT-OWN-006 | Aislamiento de visitantes | Un visitante no puede consultar, modificar o cancelar solicitudes creadas por otros visitantes, incluso si conoce el número de referencia. |
| APPT-OWN-007 | Vinculación visitante-paciente | Cuando un visitante posteriormente crea una cuenta de paciente, sus solicitudes previas creadas como visitante pueden vincularse a su nuevo perfil mediante un proceso de reclamación de propiedad (claim) verificado por correo electrónico. |

### H-01 — Mecanismo de envío de información adicional para visitantes

| ID | Requisito | Descripción |
|----|-----------|-------------|
| APPT-OWN-M-001 | Token de un solo uso | Cuando un visitante necesita enviar información adicional, el sistema genera un token de verificación de un solo uso enviado al correo de contacto registrado en la solicitud. |
| APPT-OWN-M-002 | Expiración del token | El token expira tras un período configurable (valor por defecto: 24 horas). |
| APPT-OWN-M-003 | Un solo uso | El token puede utilizarse una sola vez; tras usarse o expirar, se invalida permanentemente. |
| APPT-OWN-M-004 | Límites de intentos | Máximo 3 intentos de uso del token; tras exceder el límite, el token se invalida y se requiere uno nuevo. |
| APPT-OWN-M-005 | Almacenamiento seguro | El token se almacena como hash en la base de datos; nunca se envía en texto plano excepto en el correo de verificación. |
| APPT-OWN-M-006 | Revocación | El token puede ser revocado por la recepción o administrador en cualquier momento. |
| APPT-OWN-M-007 | Número de referencia insuficiente | El número de referencia por sí solo nunca autoriza acceso a información sensible ni envío de información adicional. |

---

## 4. Funcionalidades de Solicitudes de Citas

| ID | Funcionalidad | Descripción | Actor | Entrada | Salida |
|----|---------------|-------------|-------|---------|--------|
| APPT-F-001 | Solicitar cita (asistente) | Paciente solicita cita mediante el asistente virtual. El asistente recopila datos pero no confirma. | Paciente, Visitante | Médico o especialidad, motivo, fecha preferida (opcional), datos de contacto | Solicitud creada (estado Pendiente), número de referencia, sessionId si visitante. |
| APPT-F-002 | Solicitar cita (formulario web) | Paciente solicita cita mediante formulario del sitio. | Paciente, Visitante | Médico o especialidad, motivo, fecha preferida (opcional), datos de contacto | Solicitud creada (estado Pendiente), número de referencia, sessionId si visitante. |
| APPT-F-003 | Listar solicitudes pendientes | Recepción ve todas las solicitudes pendientes de la clínica/sucursal. | Recepción, Administrador | Filtros opcionales (fecha, médico, especialidad, sucursal) | Listado de solicitudes pendientes. |
| APPT-F-004 | Confirmar cita | Recepción confirma una solicitud y asigna fecha y hora. | Recepción, Administrador | ID de solicitud, fecha, hora, observaciones administrativas opcionales | Solicitud estado Confirmada, notificación al paciente, registro de auditoría, Outbox intent. |
| APPT-F-005 | Rechazar cita | Recepción rechaza una solicitud con motivo. | Recepción, Administrador | ID de solicitud, motivo de rechazo | Solicitud estado Rechazada, notificación al paciente, registro de auditoría, Outbox intent. |
| APPT-F-006 | Cancelar cita | Cancela una solicitud pendiente o una cita confirmada/reprogramada. | Paciente (propia), Recepción, Administrador | ID de solicitud, motivo opcional, origen de cancelación | Solicitud estado Cancelada, notificación al paciente, registro de auditoría, Outbox intent. |
| APPT-F-007 | Reprogramar cita | Reprograma una cita confirmada o reprogramada a nueva fecha y hora. | Recepción, Administrador | ID de solicitud, nueva fecha, nueva hora | Solicitud estado Reprogramada, notificación al paciente, registro de auditoría, Outbox intent. |
| APPT-F-008 | Ver historial de citas | Paciente ve el estado de sus propias solicitudes. | Paciente | Autenticación | Listado de citas del paciente con estados. |
| APPT-F-009 | Ver citas asignadas | Médico ve las citas confirmadas asignadas a él. | Médico | Autenticación | Listado de citas del médico (solo lectura, datos mínimos). |
| APPT-F-010 | Reclamar solicitud como visitante | Visitante vincula solicitudes previas creadas como visitante a su nueva cuenta de paciente. | Visitante (ahora paciente) | sessionId válido, credenciales de nueva cuenta | Solicitudes vinculadas al perfil del paciente. |
| APPT-F-011 | Enviar información adicional (visitante) | Visitante envía información adicional para una solicitud pendiente mediante token de verificación de un solo uso. | Visitante | Token de un solo uso válido, información adicional | Información almacenada asociada a la solicitud. |

---

## 5. Reglas de Negocio — Primera Versión (Agenda Manual)

| ID | Regla |
|----|-------|
| APPT-R-001 | La agenda es manual; el sistema no sugiere horarios disponibles automáticamente. |
| APPT-R-002 | Las solicitudes quedan en estado "pendiente" hasta que la recepción las confirme o rechace. |
| APPT-R-003 | La recepción confirma disponibilidad basándose en su conocimiento externo del horario del médico. |
| APPT-R-004 | El sistema registra el cambio de estado de cada solicitud. |
| APPT-R-005 | El paciente recibe notificación cuando cambia el estado de su solicitud. |
| APPT-R-006 | El asistente virtual no confirma citas por sí mismo en V1. |
| APPT-R-007 | Una solicitud rechazada no puede reactivarse; se debe crear una nueva. |
| APPT-R-008 | Una cita completada no puede cambiar de estado. |
| APPT-R-009 | Una cita reprogramada genera un nuevo registro de auditoría y notificación. |
| APPT-R-010 | Solo el propietario de una solicitud puede cancelarla (paciente autenticado o visitante con sessionId válido y no expirado). |
| APPT-R-011 | Una cita confirmada o reprogramada puede ser reprogramada nuevamente mientras permanezca activa. |
| APPT-R-012 | Las fechas y horas históricas se preservan en cada reprogramación; no se sobrescriben. |
| APPT-R-013 | El número de referencia no es una credencial de autenticación. |

---

## 6. Reglas de Negocio — Futuro (Agenda Automática, No Implementar Todavía)

| ID | Regla | Nota |
|----|-------|------|
| APPT-R-014 | Consultar disponibilidad real del médico en tiempo real. | Requiere fuente de disponibilidad confiable. |
| APPT-R-015 | Mostrar horarios disponibles para reserva. | No implementar hasta APPT-R-014. |
| APPT-R-016 | Reservar mediante transacción (atómica). | Prevenir doble reservación. |
| APPT-R-017 | Prevenir doble reservación de un mismo horario. | — |
| APPT-R-018 | Confirmar automáticamente la cita tras reserva. | — |

**Regla crítica:** No implementar la agenda automática hasta contar con una fuente de disponibilidad confiable. No implementar disponibilidad automática ni reservas automáticas en V1.

---

## 7. Validaciones

| ID | Validación |
|----|------------|
| APPT-V-001 | Se debe seleccionar al menos un médico o una especialidad. |
| APPT-V-002 | El motivo de la cita no puede estar vacío. |
| APPT-V-003 | Si se proporciona fecha preferida, debe ser futura. |
| APPT-V-004 | Solo se puede confirmar una solicitud en estado "pendiente". |
| APPT-V-005 | Una cita confirmada debe tener fecha y hora asignadas. |
| APPT-V-006 | Una solicitud rechazada no puede cambiar a otro estado. |
| APPT-V-007 | Una cita completada no puede cambiar de estado. |
| APPT-V-008 | Una cita en estado terminal (Rechazada, Cancelada, Completada) no puede cambiar de estado. |
| APPT-V-009 | Solo se puede reprogramar una cita en estado "confirmada" o "reprogramada". |
| APPT-V-010 | El correo de contacto del visitante no autenticado debe ser válido (requerido para notificaciones y tokens de verificación). |
| APPT-V-011 | Un visitante no puede consultar o cancelar solicitudes de otros visitantes. |
| APPT-V-012 | Solo recepción o administrador pueden cambiar el estado de una solicitud (excepto cancelación por el propio paciente). |
| APPT-V-013 | Concurrencia: si dos intentos de transición de estado ocurren simultáneamente sobre la misma solicitud, solo el primero prevalece; el segundo recibe error de conflicto. |
| APPT-V-014 | Un token de verificación de un solo uso no puede reutilizarse tras su uso o expiración. |

---

## 8. Reglas Específicas por Caso

| ID | Caso | Regla |
|----|------|-------|
| APPT-CASE-001 | Cita por especialidad sin elegir médico | La solicitud se crea con estado "pendiente" sin médico asignado. La recepción asigna un médico disponible al confirmar. |
| APPT-CASE-002 | Cita sin fecha preferida concreta | Se permite solicitar cita sin fecha preferida. La recepción contacta al paciente para acordar fecha y hora al confirmar. |
| APPT-CASE-003 | Reprogramación repetida de cita | Una cita confirmada o reprogramada puede ser reprogramada nuevamente mientras permanezca activa. Cada reprogramación preserva las fechas y horas anteriores en el historial. |
| APPT-CASE-004 | Cancelación por paciente | El paciente autenticado puede cancelar sus propias solicitudes pendientes, confirmadas o reprogramadas. Un visitante puede cancelar solo si posee el sessionId válido y no expirado. |
| APPT-CASE-005 | Cancelación por recepción | Recepción y administrador pueden cancelar cualquier solicitud pendiente, confirmada o reprogramada de la clínica/sucursal. |
| APPT-CASE-006 | Origen de cancelación | Cada cancelación registra el actor que la realizó (paciente, recepción, administrador) y el motivo opcional. |

---

## 9. Consistencia Transaccional (Outbox Pattern)

| ID | Regla | Descripción |
|----|-------|-------------|
| APPT-CONS-001 | Transacción atómica PostgreSQL | El cambio de estado de una solicitud, el registro de auditoría inmutable y la intención de notificación en el Outbox se persisten en una sola transacción de PostgreSQL. Si cualquiera falla, se revierte toda la transacción. |
| APPT-CONS-002 | Envío de correo no es atómico | El envío real de correo electrónico es asíncrono y **no** forma parte de la transacción de PostgreSQL. El fallo del envío de correo no revierte la transacción de negocio. |
| APPT-CONS-003 | Intención de notificación persistida | La intención de notificación se escribe en la tabla Outbox dentro de la misma transacción que el cambio de estado y el registro de auditoría. |
| APPT-CONS-004 | Orden de ejecución | 1) Validar transición, 2) Cambiar estado + preservar histórico, 3) Escribir registro de auditoría inmutable, 4) Escribir intención de notificación en Outbox, 5) Confirmar transacción PostgreSQL, 6) Procesar Outbox de forma asíncrona (Redis + BullMQ). |
| APPT-CONS-005 | Recuperación ante fallo de cola | Si Redis/BullMQ no está disponible, las intenciones de notificación permanecen en la tabla Outbox con estado "pendiente" y se reintentan cuando la cola esté disponible. |
| APPT-CONS-006 | Procesamiento duplicado | El procesador de Outbox verifica si una notificación para el mismo evento y destinatario ya fue enviada antes de duplicar el envío (idempotencia por clave de idempotencia). |
| APPT-CONS-007 | Fallo permanente | Una notificación que falla tras el máximo de reintentos configurables se marca como "fallida_permanente" en el Outbox y alerta al administrador. No se asume entrega exactamente-una-vez de correo externo. |
| APPT-CONS-008 | Notificación no revierte negocio | Si el envío de notificación falla, el cambio de estado de la cita y el registro de auditoría permanecen persistidos. La notificación se reencola para reintento. |

---

## 10. Permisos a Nivel de Campo (H-04)

| ID | Campo | Correo Electrónico | Panel Seguro (Recepción) | Panel Seguro (Médico asignado) | Panel Seguro (Paciente propio) | Administrador |
|----|-------|-------------------|-------------------------|-------------------------------|-------------------------------|---------------|
| APPT-FIELD-001 | Número de referencia | Sí | Sí | Sí | Sí | Sí |
| APPT-FIELD-002 | Estado de la solicitud | Sí | Sí | Sí | Sí | Sí |
| APPT-FIELD-003 | Nombre del médico | Sí | Sí | Sí | Sí | Sí |
| APPT-FIELD-004 | Fecha y hora de la cita | Sí | Sí | Sí | Sí | Sí |
| APPT-FIELD-005 | Fecha/hora histórica (reprogramaciones) | No | Sí | Sí | Sí | Sí |
| APPT-FIELD-006 | Motivo de consulta | No (sensible) | Sí (mínimo necesario) | Sí (mínimo necesario) | Sí (propio) | Sí |
| APPT-FIELD-007 | Datos de contacto del paciente | No (sensible) | Sí (mínimo necesario) | Sí (mínimo necesario) | Sí (propio) | Sí |
| APPT-FIELD-008 | Documento de identidad | No (sensible) | No | No | Sí (propio) | Sí |
| APPT-FIELD-009 | Observaciones administrativas de recepción | No (sensible) | Sí | No | No | Sí |
| APPT-FIELD-010 | Notas clínicas | No (sensible) | No | No | No | No (solo sistema clínico externo) |
| APPT-FIELD-011 | Historial médico | No (sensible) | No | No | No | No (solo sistema clínico externo) |
| APPT-FIELD-012 | Origen y motivo de cancelación | No | Sí | Sí | Sí | Sí |

**Regla de separación (H-04):**
- Las observaciones administrativas de recepción (APPT-FIELD-009) se separan de las notas clínicas (APPT-FIELD-010). La recepción puede escribir observaciones administrativas pero no puede leer ni escribir notas clínicas.
- El historial médico (APPT-FIELD-011) no es accesible desde el panel de Healthmex; pertenece a sistemas clínicos externos.
- La visibilidad en el panel no implica automáticamente autorización; se verifica el alcance organizacional y el rol en cada operación.

---

## 11. Excepciones

| ID | Excepción | Manejo |
|----|-----------|--------|
| APPT-E-001 | Médico sin disponibilidad conocida | La solicitud se crea igual con estado "pendiente"; la recepción gestiona manualmente. |
| APPT-E-002 | Doble reservación detectada manualmente | La recepción lo resuelve por fuera del sistema en esta versión. |
| APPT-E-003 | Paciente intenta cancelar una cita ya completada | Error: la cita no es cancelable (estado terminal). |
| APPT-E-004 | Recepción intenta confirmar una solicitud ya confirmada | Error: la solicitud no está en estado "pendiente". |
| APPT-E-005 | Visitante intenta consultar solicitud ajena | Error: acceso denegado. El visitante solo puede consultar sus propias solicitudes mediante sessionId válido y no expirado. |
| APPT-E-006 | Conflicto de concurrencia en transición de estado | Error: la solicitud fue modificada por otra operación simultánea. Reintentar con el estado actual. |
| APPT-E-007 | Fallo en notificación tras cambio de estado | El cambio de estado y auditoría se persisten. La notificación se reencola para reintento. |
| APPT-E-008 | Token de verificación inválido, expirado, revocado o reutilizado | Error: acceso denegado. Se requiere un nuevo token. |
| APPT-E-009 | Número de referencia utilizado como única credencial | Error: acceso denegado. El número de referencia no es una credencial de autenticación. |

---

## 12. Criterios de Aceptación

| ID | Criterio |
|----|----------|
| APPT-C-001 | Un paciente puede solicitar una cita seleccionando médico/especialidad y motivo. |
| APPT-C-002 | Un paciente puede solicitar cita por especialidad sin elegir médico; la recepción asigna el médico al confirmar. |
| APPT-C-003 | Un paciente puede solicitar cita sin fecha preferida concreta; la recepción acuerda fecha al confirmar. |
| APPT-C-004 | La solicitud se crea con estado "pendiente" y un número de referencia único. |
| APPT-C-005 | El asistente virtual no confirma citas por sí mismo en V1. |
| APPT-C-006 | La recepción puede confirmar una solicitud pendiente asignando fecha y hora. |
| APPT-C-007 | La recepción puede rechazar una solicitud pendiente con motivo registrado. |
| APPT-C-008 | La recepción puede reprogramar una cita confirmada a nueva fecha y hora. |
| APPT-C-009 | Una cita reprogramada puede ser reprogramada nuevamente mientras permanezca activa. |
| APPT-C-010 | El paciente autenticado puede cancelar sus propias solicitudes pendientes, confirmadas o reprogramadas. |
| APPT-C-011 | La recepción puede cancelar cualquier solicitud pendiente, confirmada o reprogramada de la clínica/sucursal. |
| APPT-C-012 | El paciente recibe notificación al cambiar el estado de su solicitud. |
| APPT-C-013 | Cada cambio de estado genera un registro de auditoría inmutable. |
| APPT-C-014 | Una solicitud rechazada no puede reactivarse. |
| APPT-C-015 | No existe funcionalidad de reserva automática ni disponibilidad automática activada en V1. |
| APPT-C-016 | Los datos sensibles (motivo, contacto, documento, observaciones clínicas) no se envían por correo; permanecen en el panel seguro o perfil de paciente autenticado. |
| APPT-C-017 | Un visitante no puede consultar o cancelar solicitudes de otros visitantes. |
| APPT-C-018 | Las transiciones de estado concurrentes sobre la misma solicitud se resuelven con control de concurrencia (solo la primera prevalece). |
| APPT-C-019 | El número de referencia por sí solo no autoriza acceso a información sensible de la cita. |
| APPT-C-020 | Un visitante debe usar un token de verificación de un solo uso (o autenticarse como paciente) para enviar información adicional a una solicitud pendiente. |
| APPT-C-021 | Las fechas y horas históricas se preservan en cada reprogramación; no se sobrescriben. |
| APPT-C-022 | El cambio de estado, el registro de auditoría y la intención de notificación en Outbox se persisten atómicamente en una transacción de PostgreSQL. |
| APPT-C-023 | El envío de correo electrónico es asíncrono y no forma parte de la transacción de PostgreSQL. |
| APPT-C-024 | Las notificaciones duplicadas para el mismo evento y destinatario no se envían (idempotencia del Outbox). |

---

## 13. Dependencias

- Módulo B (Médicos): provee datos de médicos para selección en solicitudes.
- Módulo C (Especialidades): provee datos de especialidades para selección en solicitudes.
- Módulo D (Asistentes Virtuales): recopila solicitudes de citas sin confirmarlas.
- Módulo E (Conversaciones): asocia solicitudes a conversaciones cuando aplica.
- Módulo F (Pacientes): vincula solicitudes al perfil del paciente autenticado; gestiona reclamación de propiedad de visitantes.
- Módulo J (Notificaciones): notifica al paciente y a la recepción de cambios de estado (datos no sensibles por correo, datos sensibles solo en panel).
- Módulo M (Auditoría): registra cambios de estado de solicitudes de forma inmutable y atómica con el cambio.
- Infraestructura: PostgreSQL (ORM Prisma, transacciones atómicas, tabla Outbox), Redis + BullMQ (procesamiento asíncrono de Outbox).

---

**PHASE 01 STATUS: READY FOR HUMAN APPROVAL — BLOCKED FOR PHASE 02**
