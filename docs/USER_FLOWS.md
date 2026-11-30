# USER FLOWS — Healthmex Platform

**Project:** Healthmex Platform  
**Version:** 1.1  
**Date:** 2026-11-30  
**Status:** Draft — Pending Review (Post-Correction)  
**Phase:** 01 — Functional Specification

---

## Índice de Flujos

| ID | Flujo | Actor Principal |
|----|-------|-----------------|
| UF-001 | Visitante solicita información al asistente general | Visitante |
| UF-002 | Visitante busca una especialidad | Visitante |
| UF-003 | Visitante busca un médico | Visitante |
| UF-004 | Visitante solicita una cita (anonima) | Visitante |
| UF-005 | Paciente autenticado solicita una cita | Paciente |
| UF-006 | Visitante requiere atención humana (escalamiento) | Visitante |
| UF-007 | Paciente autenticado requiere atención humana (escalamiento) | Paciente |
| UF-008 | Visitante abandona una conversación | Visitante |
| UF-009 | Recepción recibe una solicitud de cita | Recepción |
| UF-010 | Recepción confirma una cita | Recepción |
| UF-011 | Recepción reprograma una cita confirmada | Recepción |
| UF-012 | Recepción solicita más información al paciente | Recepción / Paciente |
| UF-013 | Administrador crea un asistente | Administrador |
| UF-014 | Administrador carga documentos | Administrador |
| UF-015 | Administrador incorpora un médico (perfil) | Administrador |
| UF-016 | Relación entre perfil de médico y cuenta de usuario | Administrador |

---

## UF-001 — Visitante solicita información al asistente general

**Actor:** Visitante (anónimo, no autenticado)  
**Módulos involucrados:** A (Sitio Público), D (Asistentes Virtuales), G (Base de Conocimiento)  
**Precondiciones:** El sitio público está disponible. El asistente general está activo.  
**Postcondiciones:** El visitante recibe información institucional o es dirigido a una acción concreta. Se registra una conversación anónima asociada a un `sessionId`.  
**Escenarios de fallo:** El asistente general no está disponible → se muestra mensaje de contacto alternativo. El proveedor de IA no responde → mensaje de error y contacto alternativo.

| Paso | Actor | Acción | Sistema | Salida esperada |
|------|-------|--------|---------|-----------------|
| 1 | Visitante | Accede al sitio público. | Muestra la página de inicio con widget del asistente. | Página cargada. |
| 2 | Visitante | Escribe una pregunta al asistente (ej. "¿Qué servicios ofrecen?"). | Procesa la consulta con el asistente general usando la base de conocimiento con filtros de aislamiento organizacional. | Respuesta del asistente con información institucional. |
| 3 | Visitante | (Opcional) Pide ser dirigido a especialidades o médicos. | Muestra enlaces o sugerencias. | Navegación a directorio. |
| 4 | Sistema | Registra la conversación anónima asociada al `sessionId` del visitante. | Conversación almacenada con estado "activa". | Registro guardado. |

**Criterios de aceptación:**
- [ ] El asistente responde usando información de la base de conocimiento dentro de su alcance organizacional.
- [ ] El asistente no inventa servicios que no existan en la base de conocimiento.
- [ ] La conversación anónima queda registrada asociada al `sessionId`.
- [ ] El visitante no necesita autenticación para este flujo.

---

## UF-002 — Visitante busca una especialidad

**Actor:** Visitante (anónimo, no autenticado)  
**Módulos involucrados:** A (Sitio Público), C (Especialidades), D (Asistentes Virtuales)  
**Precondiciones:** Existe al menos una especialidad activa en la clínica/sucursal.  
**Postcondiciones:** El visitante conoce las especialidades disponibles y puede ver los médicos de una especialidad.  
**Escenarios de fallo:** No hay especialidades activas → se muestra mensaje de que no hay especialidades disponibles.

| Paso | Actor | Acción | Sistema | Salida esperada |
|------|-------|--------|---------|-----------------|
| 1 | Visitante | Navega a la sección de especialidades o pregunta al asistente. | Muestra listado de especialidades activas o responde con el listado. | Listado de especialidades. |
| 2 | Visitante | Selecciona una especialidad. | Muestra detalle de la especialidad y médicos asociados activos. | Detalle de especialidad. |
| 3 | Visitante | (Opcional) Selecciona un médico de la lista. | Muestra perfil público del médico. | Perfil público del médico. |

**Criterios de aceptación:**
- [ ] Solo aparecen especialidades activas.
- [ ] Se muestran los médicos asociados a cada especialidad que están activos.
- [ ] El asistente puede listar especialidades activas dentro de su alcance.

---

## UF-003 — Visitante busca un médico

**Actor:** Visitante (anónimo, no autenticado)  
**Módulos involucrados:** A (Sitio Público), B (Médicos), C (Especialidades)  
**Precondiciones:** Existe al menos un médico activo.  
**Postcondiciones:** El visitante conoce los médicos disponibles y sus detalles públicos.  
**Escenarios de fallo:** No hay médicos activos → se muestra mensaje de que no hay médicos disponibles.

| Paso | Actor | Acción | Sistema | Salida esperada |
|------|-------|--------|---------|-----------------|
| 1 | Visitante | Navega al directorio de médicos o filtra por especialidad. | Muestra listado de médicos activos, opcionalmente filtrados. | Listado de médicos. |
| 2 | Visitante | Selecciona un médico. | Muestra perfil público del médico: nombre, especialidades, foto opcional, consultorio. | Perfil público del médico. |
| 3 | Visitante | (Opcional) Inicia conversación con el asistente especializado de ese médico (si existe y está activo). | Asocia la conversación con el asistente del médico. | Conversación iniciada. |

**Criterios de aceptación:**
- [ ] Solo aparecen médicos activos en el directorio público.
- [ ] El perfil público del médico muestra sus especialidades.
- [ ] Se puede filtrar médicos por especialidad.
- [ ] La diferencia entre perfil público (datos de directorio) y cuenta de usuario autenticada del médico está clara: el perfil público no requiere autenticación y muestra datos de directorio; la cuenta autenticada del médico permite ver citas asignadas y requiere credenciales.

---

## UF-004 — Visitante solicita una cita (anonima)

**Actor:** Visitante (anónimo, no autenticado)  
**Módulos involucrados:** D (Asistentes Virtuales), E (Conversaciones), H (Solicitudes de Citas), J (Notificaciones)  
**Precondiciones:** Existe al menos un médico o especialidad disponible.  
**Postcondiciones:** Se crea una solicitud de cita con estado "pendiente", un número de referencia único y un `sessionId` asociado para propiedad del visitante.  
**Escenarios de fallo:** Datos incompletos → el asistente solicita los datos faltantes. Proveedor de IA no disponible → mensaje de error y contacto alternativo.

| Paso | Actor | Acción | Sistema | Salida esperada |
|------|-------|--------|---------|-----------------|
| 1 | Visitante | Indica al asistente que desea solicitar una cita. | El asistente solicita: médico o especialidad, motivo de consulta, fecha preferida (opcional), correo para contacto. | Preguntas del asistente. |
| 2 | Visitante | Proporciona los datos requeridos. | Valida los datos ingresados. | Datos validados. |
| 3 | Sistema | Crea la solicitud de cita con estado "pendiente", número de referencia único y `sessionId` criptográficamente seguro asociado para propiedad del visitante. | Almacena la solicitud y dispara notificación NTF-EVT-002 a recepción (panel) y NTF-EVT-001 al visitante (correo si proporcionó correo). | Solicitud creada con referencia y sessionId. |
| 4 | Sistema | Notifica al visitante que su solicitud fue recibida y está pendiente de confirmación. | Envía correo NTF-EVT-001 (si proporcionó correo). El visitante no tiene panel seguro; el número de referencia no es una credencial y no autoriza acceso a datos sensibles de la cita. | Visitante informado de que la solicitud está pendiente, no confirmada. |
| 5 | Visitante | Recibe el número de referencia y espera confirmación. | — | Visitante informado. |

**Criterios de aceptación:**
- [ ] La solicitud se crea con estado "pendiente" y número de referencia único.
- [ ] El asistente no confirma la cita por sí mismo.
- [ ] Se genera un `sessionId` criptográficamente seguro para propiedad del visitante sobre la solicitud.
- [ ] La recepción recibe notificación en el panel.
- [ ] El visitante recibe confirmación de recepción de la solicitud (pendiente, no confirmada).
- [ ] El visitante nunca recibe una notificación que indique "confirmada" cuando solo existe una solicitud "pendiente".
- [ ] El número de referencia no es una credencial de autenticación; no autoriza acceso a datos sensibles de la cita.

**Regla de negocio crítica:** El asistente virtual nunca confirma una cita sin autorización del sistema/recepción.

---

## UF-005 — Paciente autenticado solicita una cita

**Actor:** Paciente (autenticado)  
**Módulos involucrados:** D (Asistentes Virtuales), E (Conversaciones), F (Pacientes), H (Solicitudes de Citas), J (Notificaciones)  
**Precondiciones:** El paciente tiene sesión activa autenticada. Existe al menos un médico o especialidad disponible.  
**Postcondiciones:** Se crea una solicitud de cita asociada al perfil del paciente autenticado, con estado "pendiente" y número de referencia único.  
**Escenarios de fallo:** Datos incompletos → el asistente solicita los datos faltantes. Sesión expirada → se solicita reinicio de sesión.

| Paso | Actor | Acción | Sistema | Salida esperada |
|------|-------|--------|---------|-----------------|
| 1 | Paciente | Indica al asistente que desea solicitar una cita o usa el formulario web. | El asistente o formulario solicita: médico o especialidad, motivo de consulta, fecha preferida (opcional). | Preguntas del asistente o campos del formulario. |
| 2 | Paciente | Proporciona los datos requeridos. | Valida los datos ingresados. | Datos validados. |
| 3 | Sistema | Crea la solicitud de cita asociada al perfil del paciente autenticado, con estado "pendiente" y número de referencia único. | Almacena la solicitud y dispara notificación NTF-EVT-002 a recepción (panel) y NTF-EVT-001 al paciente (correo + panel). | Solicitud creada con referencia asociada al paciente. |
| 4 | Sistema | Notifica al paciente que su solicitud fue recibida y está pendiente de confirmación. | Envía correo NTF-EVT-001 y notificación en panel. | Paciente informado de que la solicitud está pendiente, no confirmada. |
| 5 | Paciente | Recibe el número de referencia y espera confirmación. | — | Paciente informado. |

**Criterios de aceptación:**
- [ ] La solicitud se crea con estado "pendiente" y número de referencia único.
- [ ] La solicitud queda asociada al perfil del paciente autenticado.
- [ ] El asistente no confirma la cita por sí mismo.
- [ ] La recepción recibe notificación en el panel.
- [ ] El paciente recibe confirmación de recepción de la solicitud (pendiente, no confirmada).

---

## UF-006 — Visitante requiere atención humana (escalamiento)

**Actor:** Visitante (anónimo, no autenticado)  
**Módulos involucrados:** D (Asistentes Virtuales), E (Conversaciones), J (Notificaciones)  
**Precondiciones:** Existe una conversación activa asociada al `sessionId` del visitante.  
**Postcondiciones:** La conversación pasa al ciclo de escalamiento humano.  
**Escenarios de fallo:** Recepción no disponible → la conversación queda en estado "Pendiente asignación" y se alerta cuando un recepcionista esté disponible.

| Paso | Actor | Acción | Sistema | Salida esperada |
|------|-------|--------|---------|-----------------|
| 1 | Visitante | Pide hablar con una persona o el asistente detecta una situación que requiere escalamiento. | El asistente ofrece escalar o lo hace automáticamente según reglas. | Conversación en estado "Solicitado" (escalamiento solicitado). |
| 2 | Sistema | Marca la conversación como "Pendiente asignación" y notifica a la recepción en el panel. | Notificación NTF-EVT-007 en panel de recepción. | Conversación en "Pendiente asignación", recepción alertada. |
| 3 | Recepción | Asigna la conversación a un recepcionista disponible. | Cambia estado a "Asignado". | Conversación en "Asignado". |
| 4 | Recepción | Toma contacto con el visitante por los medios disponibles (correo proporcionado, teléfono). | Cambia estado a "En proceso". | Conversación en "En proceso". |
| 5 | Recepción | Resuelve o cierra la conversación. | Cambia estado a "Resuelta" o "Cerrada". | Conversación resuelta o cerrada. |

**Criterios de aceptación:**
- [ ] El visitante puede solicitar atención humana en cualquier momento durante una conversación activa.
- [ ] La conversación sigue el ciclo de vida: Solicitado → Pendiente asignación → Asignado → En proceso → Resuelta/Cerrada.
- [ ] La conversación escalada es visible para la recepción en el panel.
- [ ] Si la recepción no está disponible, la conversación permanece en "Pendiente asignación" hasta que un recepcionista la asigne.

---

## UF-007 — Paciente autenticado requiere atención humana (escalamiento)

**Actor:** Paciente (autenticado)  
**Módulos involucrados:** D (Asistentes Virtuales), E (Conversaciones), J (Notificaciones)  
**Precondiciones:** Existe una conversación activa asociada al perfil del paciente autenticado.  
**Postcondiciones:** La conversación pasa al ciclo de escalamiento humano.  
**Escenarios de fallo:** Recepción no disponible → la conversación queda en estado "Pendiente asignación".

| Paso | Actor | Acción | Sistema | Salida esperada |
|------|-------|--------|---------|-----------------|
| 1 | Paciente | Pide hablar con una persona o el asistente detecta una situación que requiere escalamiento. | El asistente ofrece escalar o lo hace automáticamente según reglas. | Conversación en estado "Solicitado". |
| 2 | Sistema | Marca la conversación como "Pendiente asignación" y notifica a la recepción en el panel. | Notificación NTF-EVT-007 en panel de recepción. | Conversación en "Pendiente asignación", recepción alertada. |
| 3 | Recepción | Asigna la conversación a un recepcionista disponible. | Cambia estado a "Asignado". | Conversación en "Asignado". |
| 4 | Recepción | Toma contacto con el paciente por los medios disponibles. | Cambia estado a "En proceso". | Conversación en "En proceso". |
| 5 | Recepción | Resuelve o cierra la conversación. | Cambia estado a "Resuelta" o "Cerrada". | Conversación resuelta o cerrada. |

**Criterios de aceptación:**
- [ ] El paciente autenticado puede solicitar atención humana en cualquier momento durante una conversación activa.
- [ ] La conversación sigue el ciclo de vida: Solicitado → Pendiente asignación → Asignado → En proceso → Resuelta/Cerrada.
- [ ] La conversación escalada queda asociada al perfil del paciente autenticado.
- [ ] Si la recepción no está disponible, la conversación permanece en "Pendiente asignación".

---

## UF-008 — Visitante abandona una conversación

**Actor:** Visitante (anónimo, no autenticado)  
**Módulos involucrados:** E (Conversaciones)  
**Precondiciones:** Existe una conversación activa asociada al `sessionId` del visitante.  
**Postcondiciones:** La conversación se marca como cerrada o abandonada. El historial se conserva asociado al `sessionId`.  
**Escenarios de fallo:** El visitante cierra la pestaña sin acción explícita → se detecta abandono por inactividad tras el tiempo configurado.

| Paso | Actor | Acción | Sistema | Salida esperada |
|------|-------|--------|---------|-----------------|
| 1 | Visitante | Cierra la pestaña, hace clic en "finalizar conversación", o deja de interactuar. | Detecta el abandono (acción explícita o inactividad). | Conversación marcada como cerrada o abandonada. |
| 2 | Sistema | Si es inactividad, espera el tiempo configurado (ej. 30 minutos) antes de marcar como abandonada. | Temporizador de inactividad. | Conversación abandonada tras tiempo límite. |
| 3 | Sistema | Guarda el historial de la conversación para consulta futura asociado al `sessionId`. | Historial persistido. | Historial disponible para el `sessionId`. |
| 4 | Visitante | (Opcional) Inicia una nueva conversación. | Crea una nueva sesión de conversación con nuevo `sessionId`. | Nueva conversación activa. |

**Criterios de aceptación:**
- [ ] El abandono por inactividad se detecta tras el tiempo configurado.
- [ ] El historial de la conversación abandonada se conserva asociado al `sessionId`.
- [ ] El visitante puede iniciar una nueva conversación tras abandonar una previa.
- [ ] No se pueden enviar nuevos mensajes a una conversación cerrada/abandonada.
- [ ] El visitante solo puede acceder a sus propias conversaciones mediante su `sessionId`.

---

## UF-009 — Recepción recibe una solicitud de cita

**Actor:** Recepción (autenticado)  
**Módulos involucrados:** H (Solicitudes de Citas), J (Notificaciones), K (Administración)  
**Precondiciones:** Existe al menos una solicitud de cita con estado "pendiente" en la clínica/sucursal de la recepción.  
**Postcondiciones:** La recepción está al tanto de la solicitud y puede gestionarla.  
**Escenarios de fallo:** No hay solicitudes pendientes → el panel muestra lista vacía.

| Paso | Actor | Acción | Sistema | Salida esperada |
|------|-------|--------|---------|-----------------|
| 1 | Sistema | Una solicitud de cita pasa a estado "pendiente". | Dispara notificación NTF-EVT-002 en el panel de recepción. | Notificación visible en panel. |
| 2 | Recepción | Abre el panel administrativo y va a la sección de solicitudes de citas. | Muestra listado de solicitudes pendientes de la clínica/sucursal. | Listado de solicitudes. |
| 3 | Recepción | Selecciona una solicitud para revisar detalles. | Muestra datos del paciente, médico/especialidad, motivo, fecha preferida, número de referencia, `sessionId` si es visitante. | Detalle de la solicitud. |
| 4 | Recepción | Decide confirmar, rechazar, solicitar más información o reprogramar. | — | Acción pendiente. |

**Criterios de aceptación:**
- [ ] La recepción recibe notificación en el panel cuando llega una solicitud pendiente.
- [ ] La recepción puede ver todos los detalles de cada solicitud de su clínica/sucursal.
- [ ] Las solicitudes están ordenadas (por fecha de creación, por defecto).
- [ ] La recepción no puede ver solicitudes de otras clínicas o sucursales.

---

## UF-010 — Recepción confirma una cita

**Actor:** Recepción (autenticado)  
**Módulos involucrados:** H (Solicitudes de Citas), I (Agenda), J (Notificaciones), M (Auditoría)  
**Precondiciones:** Existe una solicitud de cita con estado "pendiente". La recepción ha revisado la disponibilidad del médico.  
**Postcondiciones:** La solicitud pasa a estado "confirmada" con fecha y hora asignadas. El paciente/visitante es notificado.  
**Escenarios de fallo:** La solicitud ya no está en estado "pendiente" → error de validación.

| Paso | Actor | Acción | Sistema | Salida esperada |
|------|-------|--------|---------|-----------------|
| 1 | Recepción | Selecciona una solicitud pendiente y elige "confirmar". | Valida que la solicitud esté en estado "pendiente". | Validación aprobada. |
| 2 | Recepción | Asigna fecha y hora definitiva de la cita. | Registra la fecha y hora en la solicitud. | Fecha y hora asignadas. |
| 3 | Sistema | Cambia el estado de "pendiente" a "confirmada" como parte de una transacción atómica que incluye el registro de auditoría y la encolación de notificación. | Genera registro de auditoría inmutable y encola notificación NTF-EVT-003. | Estado actualizado + registro de auditoría + notificación encolada. |
| 4 | Sistema | Notifica al paciente/visitante por correo y panel (si autenticado) que su cita fue confirmada. | Envía notificación asíncrona NTF-EVT-003. | Notificación enviada (confirmada, no pendiente). |
| 5 | Recepción | (Opcional) Agrega observaciones a la cita. | Almacena observaciones en el panel seguro (no se envían por correo). | Observaciones guardadas. |

**Criterios de aceptación:**
- [ ] Solo se puede confirmar una solicitud en estado "pendiente".
- [ ] La cita confirmada tiene fecha y hora asignadas.
- [ ] Se genera un registro de auditoría inmutable por el cambio de estado.
- [ ] El paciente recibe notificación de confirmación (no de pendiente).
- [ ] La recepción puede agregar observaciones (datos sensibles, solo en panel seguro).
- [ ] La confirmación, el registro de auditoría y la notificación se tratan como una unidad de trabajo atómica.

---

## UF-011 — Recepción reprograma una cita confirmada

**Actor:** Recepción (autenticado)  
**Módulos involucrados:** H (Solicitudes de Citas), I (Agenda), J (Notificaciones), M (Auditoría)  
**Precondiciones:** Existe una cita con estado "confirmada".  
**Postcondiciones:** La cita pasa a estado "reprogramada" con nueva fecha y hora. El paciente es notificado.  
**Escenarios de fallo:** La cita no está en estado "confirmada" → error de validación.

| Paso | Actor | Acción | Sistema | Salida esperada |
|------|-------|--------|---------|-----------------|
| 1 | Recepción | Selecciona una cita confirmada o reprogramada y elige "reprogramar". | Valida que la cita esté en estado "confirmada" o "reprogramada". | Validación aprobada. |
| 2 | Recepción | Asigna nueva fecha y hora de la cita. | Registra la nueva fecha y hora en la solicitud. Preserva la fecha y hora anterior en el historial. | Nueva fecha y hora asignadas. |
| 3 | Sistema | Cambia el estado de "confirmada" o "reprogramada" a "reprogramada" como parte de una transacción atómica que incluye el registro de auditoría y la encolación de notificación. | Genera registro de auditoría inmutable y encola notificación NTF-EVT-006. | Estado actualizado + registro de auditoría + notificación encolada. |
| 4 | Sistema | Notifica al paciente/visitante por correo y panel (si autenticado) que su cita fue reprogramada. | Envía notificación asíncrona NTF-EVT-006. | Notificación enviada. |

**Criterios de aceptación:**
- [ ] Solo se puede reprogramar una cita en estado "confirmada" o "reprogramada".
- [ ] La cita reprogramada tiene nueva fecha y hora asignadas.
- [ ] La fecha y hora anterior se preserva en el historial; no se sobrescribe.
- [ ] Se genera un registro de auditoría inmutable por el cambio de estado.
- [ ] El paciente recibe notificación de reprogramación.
- [ ] La reprogramación, el registro de auditoría y la notificación se tratan como una unidad de trabajo atómica.

---

## UF-012 — Recepción solicita más información al paciente

**Actor:** Recepción y Paciente/Visitante  
**Módulos involucrados:** H (Solicitudes de Citas), J (Notificaciones)  
**Precondiciones:** Existe una solicitud de cita con estado "pendiente" que requiere información adicional.  
**Postcondiciones:** La recepción ha solicitado más información y el paciente/visitante puede proporcionarla.  
**Escenarios de fallo:** El paciente no responde → la solicitud permanece en estado "pendiente".

| Paso | Actor | Acción | Sistema | Salida esperada |
|------|-------|--------|---------|-----------------|
| 1 | Recepción | Selecciona una solicitud pendiente y elige "solicitar más información", especificando qué información se necesita. | Almacena la solicitud de información adicional asociada a la cita. | Solicitud de información registrada. |
| 2 | Sistema | Notifica al paciente/visitante que se requiere más información para su solicitud de cita. | Envía notificación por correo (datos no sensibles) y panel (si autenticado). | Paciente/visitante informado de que se necesita más información. |
| 3 | Paciente/Visitante | Proporciona la información solicitada mediante un token de verificación de un solo uso enviado al correo de contacto registrado en la solicitud, o autenticándose como paciente y reclamando la propiedad de la solicitud. | Almacena la información proporcionada y actualiza la solicitud. El número de referencia por sí solo no autoriza el envío de información adicional. | Información adicional almacenada. |
| 4 | Recepción | Revisa la información proporcionada y decide confirmar, rechazar o continuar con el proceso. | — | Acción pendiente. |

**Criterios de aceptación:**
- [ ] La recepción puede solicitar más información para una solicitud pendiente.
- [ ] El paciente/visitante recibe notificación de que se necesita más información.
- [ ] El paciente/visitante puede proporcionar información adicional mediante un token de verificación de un solo uso (o autenticándose como paciente y reclamando la propiedad).
- [ ] El número de referencia por sí solo no autoriza el envío de información adicional.
- [ ] La solicitud permanece en estado "pendiente" hasta que la recepción tome una decisión definitiva.

---

## UF-013 — Administrador crea un asistente

**Actor:** Administrador (autenticado)  
**Módulos involucrados:** D (Asistentes Virtuales), K (Administración), L (Usuarios y Permisos)  
**Precondiciones:** El administrador tiene sesión activa.  
**Postcondiciones:** Existe un nuevo asistente virtual configurado y disponible para conversaciones según su tipo.  
**Escenarios de fallo:** System prompt vacío → error de validación. Médico inexistente para asistente "por-medico" → error de validación.

| Paso | Actor | Acción | Sistema | Salida esperada |
|------|-------|--------|---------|-----------------|
| 1 | Administrador | Accede al panel de administración, sección de asistentes virtuales. | Muestra listado de asistentes existentes. | Listado de asistentes. |
| 2 | Administrador | Selecciona "crear asistente" y completa el formulario: tipo, nombre, instrucciones del sistema (system prompt), especialidad/médico asociado (si aplica), alcance organizacional. | Valida los datos ingresados. | Datos validados. |
| 3 | Sistema | Crea el asistente con estado "activo" y versión 1 del system prompt. | Almacena la configuración del asistente y genera registro de auditoría del system prompt. | Asistente creado. |
| 4 | Sistema | El asistente está disponible para conversaciones según su tipo y alcance. | El asistente aparece en las opciones de conversación. | Asistente disponible. |

**Criterios de aceptación:**
- [ ] El administrador puede crear un asistente general.
- [ ] El administrador puede crear un asistente especializado por especialidad.
- [ ] El administrador puede crear un asistente especializado por médico.
- [ ] El system prompt no puede estar vacío.
- [ ] Un asistente "por-medico" requiere un médico válido asociado dentro de su clínica/sucursal.
- [ ] La creación del system prompt genera un registro de auditoría versionado.

---

## UF-014 — Administrador carga documentos

**Actor:** Administrador (autenticado)  
**Módulos involucrados:** G (Base de Conocimiento), K (Administración)  
**Precondiciones:** El administrador tiene sesión activa.  
**Postcondiciones:** El documento está disponible en la base de conocimiento y listo para ser vectorizado.  
**Escenarios de fallo:** Tipo de archivo no permitido → error de validación. Tamaño excedido → error de validación.

| Paso | Actor | Acción | Sistema | Salida esperada |
|------|-------|--------|---------|-----------------|
| 1 | Administrador | Accede al panel de administración, sección de base de conocimiento. | Muestra listado de documentos existentes. | Listado de documentos. |
| 2 | Administrador | Selecciona "cargar documento", elige un archivo y completa metadatos (título, especialidad asociada, tipo, alcance organizacional). | Valida tipo y tamaño del archivo. | Archivo validado. |
| 3 | Sistema | Almacena el documento y lo marca como "pendiente de vectorización". | Guarda el archivo y metadata. | Documento almacenado. |
| 4 | Sistema | Procesa la vectorización asíncronamente (BullMQ + pgvector). | Genera embeddings y los almacena con filtros de aislamiento organizacional. | Documento vectorizado. |
| 5 | Sistema | El asistente puede consultar el documento para responder preguntas dentro de su alcance. | El documento es parte del contexto de búsqueda semántica. | Documento disponible para el asistente. |

**Criterios de aceptación:**
- [ ] El administrador puede cargar un documento PDF.
- [ ] El administrador puede asociar un documento a una especialidad.
- [ ] La vectorización es asíncrona (no bloquea la carga).
- [ ] El asistente puede responder preguntas basándose en el documento cargado dentro de su alcance organizacional.

---

## UF-015 — Administrador incorpora un médico (perfil de directorio)

**Actor:** Administrador (autenticado)  
**Módulos involucrados:** B (Médicos), C (Especialidades), K (Administración), L (Usuarios y Permisos)  
**Precondiciones:** El administrador tiene sesión activa. Existe al menos una especialidad activa.  
**Postcondiciones:** Existe un nuevo perfil de médico en el directorio público, visible para pacientes y asistentes.  
**Escenarios de fallo:** Correo duplicado → error de validación. No hay especialidad seleccionada → error de validación.

| Paso | Actor | Acción | Sistema | Salida esperada |
|------|-------|--------|---------|-----------------|
| 1 | Administrador | Accede al panel de administración, sección de médicos. | Muestra listado de médicos existentes. | Listado de médicos. |
| 2 | Administrador | Selecciona "crear médico" y completa: nombre, correo, teléfono, especialidades asociadas, estado activo, clínica/sucursal. | Valida unicidad de correo y que al menos una especialidad esté seleccionada. | Datos validados. |
| 3 | Sistema | Crea el perfil de médico con estado "activo". | Almacena el médico en el directorio. | Médico creado. |
| 4 | Sistema | El médico aparece en el directorio público. | El médico es visible para pacientes y asistentes. | Médico visible públicamente. |
| 5 | Administrador | (Opcional) Asigna un asistente virtual especializado a este médico. | Asocia el asistente con el médico. | Asistente asignado. |

**Criterios de aceptación:**
- [ ] El administrador puede crear un médico con nombre, correo y especialidades.
- [ ] El correo del médico debe ser único dentro de la clínica.
- [ ] Al menos una especialidad debe asignarse al crear el médico.
- [ ] El médico aparece en el directorio público si está activo.
- [ ] Un asistente especializado puede asignarse al médico.

---

## UF-016 — Relación entre perfil de médico y cuenta de usuario

**Actor:** Administrador (autenticado)  
**Módulos involucrados:** B (Médicos), L (Usuarios y Permisos)  
**Precondiciones:** Existe un perfil de médico creado en el directorio.  
**Postcondiciones:** Queda documentada la relación entre el perfil de médico (directorio público) y una posible cuenta de usuario autenticada del médico.  
**Escenarios de fallo:** El médico ya tiene una cuenta de usuario asociada → error de validación.

| Paso | Actor | Acción | Sistema | Salida esperada |
|------|-------|--------|---------|-----------------|
| 1 | Administrador | Asocia una cuenta de usuario existente al perfil de médico, o invita a crear una cuenta de usuario para el médico. | Valida que el médico no tenga ya una cuenta de usuario asociada. | Asociación registrada o invitación generada. |
| 2 | Sistema | Vincula el perfil de médico con la cuenta de usuario autenticada (sin inventar credenciales ni identidad). | Almacena la relación médico-usuario. | Médico puede iniciar sesión con su cuenta y ver citas asignadas. |

**Criterios de aceptación:**
- [ ] El perfil de médico en el directorio público es independiente de la cuenta de usuario autenticada del médico.
- [ ] Un médico puede tener un perfil en el directorio sin tener una cuenta de usuario autenticada (solo lectura pública).
- [ ] La asociación entre perfil y cuenta de usuario no inventa credenciales ni información de identidad.
- [ ] Un médico con cuenta de usuario autenticada puede ver sus citas confirmadas asignadas (vista de lectura).

---

## Reglas Comunes de los Flujos

| ID | Regla |
|----|-------|
| UFR-001 | Los flujos de visitante operan de forma anónima mediante `sessionId` generado de forma criptográficamente segura y no requieren autenticación. Los flujos de paciente autenticado requieren cuenta de usuario y credenciales válidas. Los datos del visitante (sesión anónima) se distinguen de los datos del paciente autenticado (perfil de usuario). Un visitante que se registra como paciente puede reclamar sus solicitudes previas mediante verificación por correo electrónico. El número de referencia no es una credencial de autenticación y no otorga acceso a datos sensibles de la cita por sí solo. |
| UFR-002 | El asistente virtual nunca confirma citas por sí mismo en ningún flujo. |
| UFR-003 | Todo cambio de estado de una solicitud de cita genera notificación al paciente/visitante y registro de auditoría inmutable. |
| UFR-004 | Las conversaciones abandonadas por inactividad conservan su historial asociado al `sessionId` o al perfil del paciente autenticado. |
| UFR-005 | La recepción es el único rol (además del administrador) que puede confirmar, rechazar, reprogramar o cancelar solicitudes de citas de su clínica/sucursal. |
| UFR-006 | El paciente nunca recibe una notificación que indique "confirmada" cuando solo existe una solicitud en estado "pendiente". |
| UFR-007 | El ciclo de vida de escalamiento humano es: Solicitado → Pendiente asignación → Asignado → En proceso → Resuelta/Cerrada. |
| UFR-008 | El camino de emergencia es independiente del escalamiento ordinario y no depende exclusivamente de una respuesta generativa ni de que el usuario acepte el escalamiento. |
| UFR-009 | Si la recepción no está disponible, una conversación escalada permanece en estado "Pendiente asignación" hasta que un recepcionista la asigne. |

---

**PHASE 01 STATUS: READY FOR HUMAN APPROVAL — BLOCKED FOR PHASE 02**
