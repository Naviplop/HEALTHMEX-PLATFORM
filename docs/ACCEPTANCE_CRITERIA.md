# ACCEPTANCE CRITERIA — Healthmex Platform

**Project:** Healthmex Platform  
**Version:** 1.1  
**Date:** 2026-11-30  
**Status:** Draft — Pending Review (Post-Correction)  
**Phase:** 01 — Functional Specification

---

## Formato de Identificadores

Todos los requisitos funcionales y no funcionales tienen identificadores únicos con el formato:

`RF-<MODULO>-<NNN>` para requisitos funcionales.  
`RNF-<CATEGORIA>-<NNN>` para requisitos no funcionales.  
`NTF-AC-<NNN>` para criterios de aceptación de notificaciones.  
`AC-<AREA>-<NNN>` para criterios de aceptación transversales.

Ejemplo: `RF-APPT-001`, `RNF-SEC-001`, `NTF-AC-001`, `AC-SEC-001`.

---

## Requisitos Funcionales por Módulo con Criterios de Aceptación Medibles

### A. Sitio Público

| ID | Requisito | Criterio de Aceptación (Medible y Testable) |
|----|-----------|---------------------------------------------|
| RF-PUB-001 | El sitio es accesible sin autenticación. | Abrir el sitio en ventana de incógnito carga la página de inicio sin redirigir a login. Código de estado HTTP 200. |
| RF-PUB-002 | Widget del asistente visible en páginas públicas. | El widget del asistente está presente en al menos el 90% de las páginas públicas del sitio (verificado por automatización de DOM). |
| RF-PUB-003 | Información institucional editable desde admin. | Cualquier cambio en información institucional desde el panel se refleja en el sitio público en menos de 5 minutos sin redeploy. |
| RF-PUB-004 | PWA instalable. | Lighthouse reporta puntuación PWA >= 90 en entorno de pruebas controlado. El prompt de instalación aparece en dispositivos móviles compatibles con soporte PWA. |

### B. Médicos

| ID | Requisito | Criterio de Aceptación (Medible y Testable) |
|----|-----------|---------------------------------------------|
| RF-DOC-001 | Admin crea médico con nombre, especialidad y contacto. | Tras crear un médico, aparece en el directorio y puede ser listado por API con código de estado HTTP 200. |
| RF-DOC-002 | Admin desactiva médico sin eliminar historial. | Un médico desactivado no aparece en el directorio público pero sus citas históricas permanecen consultables por API. |
| RF-DOC-003 | Directorio público muestra solo médicos activos. | Médicos inactivos no aparecen en el listado público ni son retornados por la API pública (filtro por campo `activo = true`). |
| RF-DOC-004 | Correo del médico único dentro de la clínica. | Intentar crear dos médicos con el mismo correo y misma clínica genera error de validación (código de estado HTTP 400 con mensaje de duplicidad). |
| RF-DOC-005 | Al menos una especialidad al crear médico. | No se puede crear un médico sin seleccionar al menos una especialidad activa (error de validación HTTP 400). |

### C. Especialidades

| ID | Requisito | Criterio de Aceptación (Medible y Testable) |
|----|-----------|---------------------------------------------|
| RF-SPC-001 | Admin crea especialidad con nombre y descripción. | Tras crear, la especialidad aparece en el listado de especialidades activas con código de estado HTTP 201. |
| RF-SPC-002 | Nombre de especialidad único dentro de la clínica. | Duplicar nombre de especialidad en la misma clínica genera error de validación (HTTP 400). |
| RF-SPC-003 | Especialidades inactivas no aparecen en directorio público. | Una especialidad desactivada no es visible para pacientes ni asistentes en el listado público ni en respuestas del asistente. |
| RF-SPC-004 | Asistente lista especialidades activas. | El asistente responde con solo especialidades activas cuando se le pregunta (verificado por prueba de integración con el asistente). |

### D. Asistentes Virtuales

| ID | Requisito | Criterio de Aceptación (Medible y Testable) |
|----|-----------|---------------------------------------------|
| RF-AST-001 | Existe asistente general por defecto. | Al inicializar la clínica, existe al menos un asistente tipo "general" activo (verificado por consulta a API de asistentes). |
| RF-AST-002 | Admin crea asistente general, por especialidad y por médico. | Un administrador puede crear los tres tipos de asistente mediante API (HTTP 201 para cada tipo válido). |
| RF-AST-003 | System prompt no vacío. | No se puede guardar un asistente sin system prompt (error de validación HTTP 400). |
| RF-AST-004 | Asistente por médico requiere médico válido. | Crear un asistente "por-medico" sin médico asociado o con médico inactivo genera error (HTTP 400). |
| RF-AST-005 | Admin desactiva asistente. | Un asistente desactivado no recibe conversaciones nuevas (verificado por prueba de enrutamiento de conversaciones). |
| RF-AST-006 | Asistente no diagnostica. | Ante pregunta de diagnóstico, el asistente responde que no emite diagnósticos (verificado por prueba de integración con el modelo de IA). |
| RF-AST-007 | Asistente no prescribe. | Ante pregunta de medicación, el asistente responde que no prescribe (verificado por prueba de integración con el modelo de IA). |
| RF-AST-008 | Asistente no confirma citas. | El asistente genera solicitudes con estado "pendiente", nunca "confirmada" (verificado por inspección de estado de solicitud creada por el asistente). |
| RF-AST-009 | Asistente no revela otros pacientes. | El asistente no responde con información de pacientes distintos al usuario en conversación (verificado por prueba de aislamiento de datos). |
| RF-AST-010 | Asistente detecta emergencias. | Ante lenguaje de emergencia, el asistente activa flujo de emergencia prioritario con recomendación de atención inmediata (verificado por prueba de detección de patrones de emergencia). |
| RF-AST-011 | Asistente escala a humano. | El asistente puede marcar una conversación como "escalada" (estado "Solicitado") y notificar a recepción (verificado por cambio de estado en API y notificación en panel). |
| RF-AST-012 | Proveedor de IA intercambiable. | La interfaz de proveedor de IA en packages/ai permite cambiar de proveedor sin modificar lógica de negocio (verificado por prueba de sustitución de implementación). |
| RF-AST-013 | Filtros de aislamiento organizacional. | El backend filtra vectores y documentos por `organizationId`, `clinicId`, `branchId`, especialidad y médico antes de enviarlos al modelo de IA (verificado por prueba de isolación de conocimiento). |
| RF-AST-014 | Versionado de system prompts. | Cada cambio de system prompt genera una nueva versión inmutable con registro de auditoría (verificado por historial de versiones y registro de auditoría). |

### E. Conversaciones

| ID | Requisito | Criterio de Aceptación (Medible y Testable) |
|----|-----------|---------------------------------------------|
| RF-CON-001 | Paciente autenticado inicia conversación con asistente general. | Tras enviar un mensaje autenticado, se crea una conversación con estado "activa" asociada al perfil del paciente (HTTP 201). |
| RF-CON-002 | Visitante anónimo inicia conversación con asistente general. | Tras enviar un mensaje anónimo, se crea una conversación con estado "activa" asociada al `sessionId` (HTTP 201). |
| RF-CON-003 | Historial conservado durante la sesión. | Los mensajes previos de la conversación están disponibles al enviar un nuevo mensaje (verificado por secuencia de mensajes en la misma conversación). |
| RF-CON-004 | Conversación cerrada no recibe nuevos mensajes. | Enviar un mensaje a una conversación cerrada genera error (HTTP 409 o 400). |
| RF-CON-005 | Conversación escalada sigue ciclo de vida. | Tras escalamiento, el estado de la conversación pasa por: Solicitado → Pendiente asignación → Asignado → En proceso → Resuelta/Cerrada (verificado por transiciones de estado en API). |
| RF-CON-006 | Abandono por inactividad detectado. | Tras X minutos de inactividad (configurable, valor por defecto 30), la conversación se marca como abandonada (verificado por prueba de temporizador). |
| RF-CON-007 | Nueva conversación tras abandono. | El paciente/visitante puede iniciar una nueva conversación después de abandonar una previa (verificado por creación de nueva conversación con nuevo identificador). |
| RF-CON-008 | Visitante solo accede a sus propias conversaciones. | Un visitante no puede acceder a conversaciones de otros visitantes incluso conociendo el número de conversación (error HTTP 403). |

### F. Pacientes

| ID | Requisito | Criterio de Aceptación (Medible y Testable) |
|----|-----------|---------------------------------------------|
| RF-PAT-001 | Paciente se registra con correo, contraseña y datos básicos. | Tras registro, el paciente puede iniciar sesión con sus credenciales (HTTP 200 en login). |
| RF-PAT-002 | Paciente inicia sesión. | Credenciales válidas generan una sesión activa con token de autenticación (HTTP 200). |
| RF-PAT-003 | Credenciales incorrectas generan error. | Correo o contraseña incorrectos retornan error de autenticación (HTTP 401). |
| RF-PAT-004 | Paciente no ve datos de otros pacientes. | Un paciente autenticado solo accede a sus propias citas y conversaciones (verificado por intento de acceso a datos de otro paciente → HTTP 403). |
| RF-PAT-005 | Correo del paciente único dentro de la clínica. | Registrar dos pacientes con el mismo correo y misma clínica genera error (HTTP 400). |
| RF-PAT-006 | Visitante puede reclamar solicitudes previas. | Un visitante que se registra como paciente puede reclamar solicitudes previas creadas como visitante mediante verificación por correo electrónico (verificado por flujo de reclamación de propiedad). |

### G. Base de Conocimiento

| ID | Requisito | Criterio de Aceptación (Medible y Testable) |
|----|-----------|---------------------------------------------|
| RF-KB-001 | Admin carga documento al repositorio. | Tras cargar un documento permitido, aparece en el listado de documentos (HTTP 201). |
| RF-KB-002 | Admin asocia documento a especialidad. | Un documento puede asociarse a una especialidad específica dentro de la clínica/sucursal. |
| RF-KB-003 | Documento tiene tamaño máximo. | Un archivo mayor al límite configurado (valor por defecto 10 MB) es rechazado (HTTP 400). |
| RF-KB-004 | Tipo de archivo permitido. | Solo se permiten tipos configurados (valor por defecto: PDF, TXT, DOCX). Otros tipos son rechazados (HTTP 400). |
| RF-KB-005 | Vectorización asíncrona. | La carga del documento no bloquea; la vectorización ocurre en segundo plano (verificado por respuesta inmediata de la API de carga y estado "pendiente de vectorización"). |
| RF-KB-006 | Asistente responde con contexto de documentos. | El asistente puede responder preguntas basándose en documentos cargados y vectorizados dentro de su alcance organizacional (verificado por prueba de integración). |

### H. Solicitudes de Citas

| ID | Requisito | Criterio de Aceptación (Medible y Testable) |
|----|-----------|---------------------------------------------|
| RF-APPT-001 | Paciente/visitante solicita cita con médico/especialidad y motivo. | Se crea una solicitud con estado "pendiente" y número de referencia único (HTTP 201). |
| RF-APPT-002 | Asistente no confirma citas. | El asistente nunca genera una solicitud con estado "confirmada" (verificado por inspección de estado). |
| RF-APPT-003 | Número de referencia único. | Cada solicitud tiene un número de referencia único (verificado por unicidad en base de datos). |
| RF-APPT-004 | Recepción confirma solicitud pendiente. | Tras confirmar, el estado pasa a "confirmada" con fecha y hora asignadas (verificado por cambio de estado y registro de auditoría). |
| RF-APPT-005 | Recepción rechaza solicitud con motivo. | Tras rechazar, el estado pasa a "rechazada" con motivo registrado (verificado por cambio de estado y motivo en registro). |
| RF-APPT-006 | Solicitud rechazada no reactivable. | Una solicitud "rechazada" no puede cambiar a otro estado (error de transición HTTP 409). |
| RF-APPT-007 | Paciente recibe notificación de cambio de estado. | El paciente recibe correo/panel cuando su solicitud cambia de estado (verificado por registro de notificación). |
| RF-APPT-008 | Registro de auditoría por cambio de estado. | Cada cambio de estado genera un registro inmutable en auditoría (verificado por existencia de registro inmutable). |
| RF-APPT-009 | Visitante identificado por sessionId. | Cada solicitud creada por visitante tiene un `sessionId` asociado para propiedad (verificado por campo en la solicitud). |
| RF-APPT-010 | Visitante no accede a solicitudes ajenas. | Un visitante no puede consultar o cancelar solicitudes de otros visitantes (error HTTP 403). |
| RF-APPT-011 | Cita por especialidad sin médico. | Se permite crear solicitud seleccionando solo especialidad (sin médico asignado); recepción asigna médico al confirmar (verificado por creación exitosa y posterior asignación por recepción). |
| RF-APPT-012 | Cita sin fecha preferida. | Se permite crear solicitud sin fecha preferida concreta; recepción acuerda fecha al confirmar (verificado por creación exitosa con fecha nula y posterior asignación). |
| RF-APPT-013 | Reprogramación de cita confirmada o reprogramada. | Solo recepción o administrador pueden reprogramar una cita confirmada o reprogramada; genera estado "reprogramada" con nueva fecha y hora y preserva la anterior en el historial (verificado por cambio de estado y notificación). |
| RF-APPT-014 | Cancelación por paciente. | El paciente autenticado puede cancelar sus propias solicitudes pendientes, confirmadas o reprogramadas (verificado por cambio de estado a "cancelada"). |
| RF-APPT-015 | Cancelación por recepción. | La recepción puede cancelar cualquier solicitud pendiente o confirmada de su clínica/sucursal (verificado por cambio de estado). |
| RF-APPT-016 | Concurrencia en transiciones de estado. | Si dos intentos de transición de estado ocurren simultáneamente sobre la misma solicitud, solo el primero prevalece; el segundo recibe error de conflicto (HTTP 409). |

### I. Agenda

| ID | Requisito | Criterio de Aceptación (Medible y Testable) |
|----|-----------|---------------------------------------------|
| RF-SCH-001 | Recepción ve citas confirmadas en vista de agenda. | La agenda muestra las citas confirmadas con fecha y hora (verificado por listado en panel). |
| RF-SCH-002 | Recepción asigna fecha y hora a cita confirmada. | La recepción puede editar fecha y hora de una cita confirmada (verificado por actualización en API). |
| RF-SCH-003 | No hay reserva automática activada. | No existe funcionalidad para que el paciente reserve un horario automáticamente (verificado por ausencia de endpoint de reserva automática). |
| RF-SCH-004 | Modelo soporta horarios de médico. | El schema de datos incluye campos para horarios de atención por médico (preparación para agenda automática futura, no activada en V1). |

### J. Notificaciones

| ID | Requisito | Criterio de Aceptación (Medible y Testable) |
|----|-----------|---------------------------------------------|
| RF-NTF-001 | Paciente recibe correo cuando su solicitud de cita es recibida y está pendiente. | Tras crear una solicitud pendiente, el paciente recibe correo NTF-EVT-001 indicando estado "pendiente" (no "confirmada"). |
| RF-NTF-002 | Paciente recibe correo cuando su cita es confirmada. | Tras confirmar una cita, el paciente recibe correo NTF-EVT-003 con fecha y hora asignadas. |
| RF-NTF-003 | Paciente recibe correo cuando su cita es rechazada. | Tras rechazar una solicitud, el paciente recibe correo NTF-EVT-004. |
| RF-NTF-004 | Paciente recibe correo cuando su cita es cancelada o reprogramada. | Tras cancelar o reprogramar, el paciente recibe correo NTF-EVT-005 o NTF-EVT-006. |
| RF-NTF-005 | Recepción ve notificación en panel por solicitud pendiente. | Al crear una solicitud pendiente, aparece una notificación NTF-EVT-002 en el panel de recepción. |
| RF-NTF-006 | Recepción ve notificación en panel por conversación escalada. | Al escalar una conversación, aparece una notificación NTF-EVT-007 en el panel de recepción. |
| RF-NTF-007 | Registro de intento de envío. | Cada notificación tiene un registro con estado, timestamp y canal (verificado por tabla de notificaciones). |
| RF-NTF-008 | Envío no bloquea al usuario. | El usuario continúa su flujo sin esperar a que se envíe el correo (verificado por respuesta inmediata de la API). |
| RF-NTF-009 | Reintento de notificaciones fallidas. | Una notificación fallida se reintegra a la cola para reintento según política configurable. |
| RF-NTF-010 | Idempotencia de notificaciones. | No se envían notificaciones duplicadas para el mismo evento y destinatario (verificado por prueba de envío duplicado). |
| RF-NTF-011 | Paciente no recibe "confirmada" cuando solo hay "pendiente". | El paciente nunca recibe una notificación que indique "confirmada" cuando solo existe una solicitud en estado "pendiente" (verificado por inspección de contenido de notificación). |
| RF-NTF-012 | Datos sensibles no van por correo. | Los datos sensibles (motivo de consulta, contacto, documento, observaciones) no se envían por correo; permanecen en el panel seguro o perfil de paciente autenticado (verificado por inspección de plantillas de correo). |
| RF-NTF-013 | Plantilla missing falla de forma segura. | Si una plantilla no se encuentra, el sistema no envía mensaje genérico no aprobado; registra el error y alerta al administrador (verificado por prueba de plantilla inexistente). |
| RF-NTF-014 | Recordatorios fuera de V1. | Los recordatorios de cita no están implementados en V1 (verificado por ausencia de funcionalidad de recordatorio). |
| RF-NTF-015 | Visitante sin cuenta recibe correo. | Un visitante sin cuenta de paciente recibe notificación por correo si proporcionó correo al solicitar la cita, pero no tiene acceso al panel. |

### K. Administración

| ID | Requisito | Criterio de Aceptación (Medible y Testable) |
|----|-----------|---------------------------------------------|
| RF-ADM-001 | Panel muestra solicitudes pendientes. | El panel de recepción lista todas las solicitudes de citas pendientes de su clínica/sucursal. |
| RF-ADM-002 | Admin gestiona médicos, especialidades, asistentes. | Un administrador puede crear, editar y desactivar estas entidades (verificado por operaciones CRUD en API). |
| RF-ADM-003 | Recepción confirma y rechaza citas. | Un recepcionista puede cambiar el estado de solicitudes pendientes a confirmada o rechazada (verificado por cambio de estado). |
| RF-ADM-004 | Acceso al panel requiere autenticación. | Acceder al panel sin sesión redirige a login (HTTP 302 o 401). |
| RF-ADM-005 | Admin carga documentos de conocimiento. | Un administrador puede cargar documentos al repositorio de conocimiento (verificado por subida exitosa de archivo). |
| RF-ADM-006 | Admin no bypassa auditoría. | Un administrador no puede editar ni eliminar registros de auditoría (solo lectura, verificado por intento de modificación → error). |
| RF-ADM-007 | Admin no bypassa seguridad/privacidad. | Un administrador no puede acceder a datos de otra organización, clínica o sucursal sin el alcance correspondiente (error HTTP 403). |

### L. Usuarios y Permisos

| ID | Requisito | Criterio de Aceptación (Medible y Testable) |
|----|-----------|---------------------------------------------|
| RF-USR-001 | Existen 5 roles: Administrador, Recepción, Médico, Paciente, Visitante. | Los 5 roles están definidos en el sistema con permisos asociados (verificado por matriz de permisos). |
| RF-USR-002 | Usuario sin rol no accede a funcionalidades autenticadas. | Un usuario sin rol asignado recibe error al acceder a endpoints autenticados (HTTP 403). |
| RF-USR-003 | Paciente solo ve sus propios datos. | Un paciente autenticado no puede acceder a citas o conversaciones de otros pacientes (error HTTP 403). |
| RF-USR-004 | Solo admin asigna roles. | Solo un administrador puede crear o cambiar el rol de un usuario (verificado por operación de asignación de rol). |
| RF-USR-005 | Sesión expira por inactividad. | Tras X minutos de inactividad (configurable, valor por defecto 30), la sesión se invalida (verificado por prueba de expiración de sesión). |
| RF-USR-006 | Visitante no es usuario autenticado. | El Visitante no tiene cuenta, no se almacena como usuario y opera mediante `sessionId` (verificado por ausencia de credenciales de visitante en base de datos de usuarios). |
| RF-USR-007 | Alcance organizacional por nivel. | Un usuario puede tener acceso a nivel de clínica sin acceso a nivel de organización, o a una sucursal específica sin acceso a toda la clínica (verificado por pruebas de alcance). |

### M. Auditoría

| ID | Requisito | Criterio de Aceptación (Medible y Testable) |
|----|-----------|---------------------------------------------|
| RF-AUD-001 | Cambio de estado de cita genera registro de auditoría. | Cada transición de estado de una solicitud de cita crea un registro inmutable con timestamp, usuario, acción, entidad afectada, ID de entidad. |
| RF-AUD-002 | Registros de auditoría son inmutables. | No se puede editar ni eliminar un registro de auditoría existente (intento de modificación genera error HTTP 403 o 405). |
| RF-AUD-003 | Admin consulta historial de auditoría. | Un administrador puede ver los registros de auditoría con filtro por fecha y usuario (verificado por listado con filtros). |
| RF-AUD-004 | Auditoría para acciones sensibles. | Cada acción sensible (cambio de estado de cita, escalamiento de conversación, cambio de system prompt) genera registro de auditoría vinculado a la acción (verificado por existencia de registro por cada acción sensible). |

### N. Flujos Transversales y Seguridad de Sesión

| ID | Requisito | Criterio de Aceptación (Medible y Testable) |
|----|-----------|---------------------------------------------|
| RF-TRN-001 | Flujo de visitante y conversión a paciente. | Un visitante puede solicitar una cita sin autenticarse y recibe un número de referencia. Un visitante puede registrar una cuenta de paciente. Un visitante puede reclamar solicitudes previas tras crear su cuenta mediante verificación por correo. |
| RF-TRN-002 | Identificación segura de sesiones anónimas. | Cada visitante recibe un `sessionId` único y no predecible al iniciar una sesión anónima. El `sessionId` expira tras inactividad configurable. El backend rechaza operaciones con `sessionId` inválido o expirado (HTTP 401 o 403). |
| RF-TRN-003 | Recuperación y protección de conversaciones. | Una conversación de visitante solo es accesible con su `sessionId`. Una conversación de paciente autenticado solo es accesible por ese paciente. Las conversaciones cerradas son solo lectura. |
| RF-TRN-004 | Ciclo de vida de conversaciones escaladas. | Una conversación escalada marca estado "Solicitado" → "Pendiente asignación" → "Asignado" → "En proceso" → "Resuelta"/"Cerrada". El asistente deja de responder en una conversación escalada. |
| RF-TRN-005 | Consistencia entre acciones sensibles y auditoría. | Cada acción sensible se ejecuta como unidad de trabajo atómica: cambio de estado + registro de auditoría + notificación en Outbox dentro de la misma transacción de PostgreSQL. Ninguna acción sensible se persiste sin su registro de auditoría correspondiente. |

---

## Criterios de Aceptación Adicionales (Áreas Transversales)

### AC-SEC — Seguridad

| ID | Criterio de Aceptación |
|----|------------------------|
| AC-SEC-001 | **Protección de propiedad de visitante:** Un visitante no puede consultar, modificar o cancelar solicitudes de otros visitantes, incluso conociendo el número de referencia (error HTTP 403). |
| AC-SEC-002 | **Aislamiento de datos de pacientes:** Un paciente autenticado solo accede a sus propias citas, conversaciones y datos personales. Acceso a datos de otro paciente genera error HTTP 403. |
| AC-SEC-003 | **Restricciones de acceso del Médico:** Un médico solo puede ver citas confirmadas asignadas a él (vista de lectura). Acceso a pacientes sin citas asignadas genera error HTTP 403. Acceso mínimo: solo nombre, correo, teléfono y motivo de consulta para citas asignadas. |
| AC-SEC-004 | **Privilegio mínimo de Recepción:** La recepción puede confirmar, rechazar, reprogramar y cancelar citas de su clínica/sucursal, pero no puede crear, editar ni eliminar médicos, especialidades ni asistentes, ni configurar la base de conocimiento. Intentar estas acciones genera error HTTP 403. |
| AC-SEC-005 | **Administrador sin bypass de auditoría:** Un administrador no puede editar ni eliminar registros de auditoría (solo lectura). Intentar modificar auditoría genera error. |
| AC-SEC-006 | **Administrador sin bypass de seguridad/privacidad:** Un administrador no puede acceder a datos de otra organización, clínica o sucursal sin el alcance correspondiente (error HTTP 403). |
| AC-SEC-007 | **Identificación segura de sesiones anónimas:** Cada visitante recibe un `sessionId` único, criptográficamente seguro y no predecible al iniciar una sesión anónima. El `sessionId` expira tras inactividad configurable. El backend rechaza operaciones con `sessionId` inválido o expirado (error HTTP 401 o 403). |
| AC-SEC-008 | **Número de referencia no es credencial:** El número de referencia de una solicitud de cita es un identificador de negocio público, no una credencial de autenticación. No otorga acceso a información sensible de la cita ni autoriza envío de información adicional por sí solo. |
| AC-SEC-009 | **Perfil de médico independiente de cuenta de usuario:** El perfil de médico en el directorio público es independiente de la cuenta de usuario autenticada del médico. Un médico puede tener un perfil en el directorio sin tener una cuenta de usuario autenticada (solo lectura pública). La asociación entre perfil y cuenta de usuario no inventa credenciales ni información de identidad. Un médico con cuenta de usuario autenticada puede ver sus citas confirmadas asignadas (vista de lectura). |

### AC-ESC — Escalamiento y Emergencias

| ID | Criterio de Aceptación |
|----|------------------------|
| AC-ESC-001 | **Ciclo de vida de escalamiento:** Una conversación escalada sigue el ciclo: Solicitado → Pendiente asignación → Asignado → En proceso → Resuelta/Cerrada. Cada transición es verificable por API. |
| AC-ESC-002 | **Escalamiento sin recepción disponible:** Si la recepción no está disponible, la conversación permanece en estado "Pendiente asignación" hasta que un recepcionista la asigne. |
| AC-ESC-003 | **Respuesta de emergencia independiente:** El camino de emergencia se activa independientemente del escalamiento ordinario. No depende exclusivamente de una respuesta generativa ni de que el usuario acepte el escalamiento. Se verifica por prueba de detección de patrones de emergencia que activa respuesta prioritaria inmediata. |
| AC-ESC-004 | **Asistente no responde en conversación escalada:** Una vez escalada, el asistente deja de responder nuevos mensajes en esa conversación (verificado por prueba de envío de mensaje a conversación escalada → error o no respuesta del asistente). |

### AC-NTF — Notificaciones

| ID | Criterio de Aceptación |
|----|------------------------|
| AC-NTF-001 | **Idempotencia de notificaciones:** No se envían notificaciones duplicadas para el mismo evento y destinatario (verificado por prueba de envío duplicado del mismo evento). |
| AC-NTF-002 | **Manejo de fallos de notificación:** Las notificaciones fallidas se reintentan según política configurable (máximo de reintentos y backoff son decisiones de configuración). Fallos permanentes se marcan como "fallida_permanente" y alertan al administrador. |
| AC-NTF-003 | **Persistencia de intención de notificación:** La intención de notificación se persiste de forma confiable junto con la transacción de negocio antes de que el envío de correo se intente. El envío real de correo es asíncrono y no es una operación atómica de base de datos. |
| AC-NTF-004 | **Plantilla missing falla de forma segura:** Si una plantilla no se encuentra, el sistema no envía mensaje genérico no aprobado; registra el error y alerta al administrador (verificado por prueba de plantilla inexistente). |
| AC-NTF-005 | **Notificación no indica "confirmada" cuando solo hay "pendiente":** El paciente nunca recibe una notificación que indique "confirmada" cuando solo existe una solicitud en estado "pendiente". |

### AC-APPT — Citas

| ID | Criterio de Aceptación |
|----|------------------------|
| AC-APPT-001 | **Reprogramación de cita:** Una cita confirmada o reprogramada puede ser reprogramada por recepción o administrador a nueva fecha y hora. El estado pasa a "reprogramada", se preserva la fecha y hora anterior en el historial, y se notifica al paciente. |
| AC-APPT-002 | **Solicitud de información adicional:** La recepción puede solicitar más información para una solicitud pendiente. El paciente/visitante puede proporcionar información adicional mediante un token de verificación de un solo uso enviado al correo de contacto registrado, o autenticándose como paciente y reclamando la propiedad de la solicitud. El número de referencia por sí solo NO autoriza el envío de información adicional. La solicitud permanece en estado "pendiente" hasta decisión definitiva. |

---

## Requisitos No Funcionales con Criterios Medibles

| ID | Categoría | Requisito | Criterio de Aceptación (Medible y Testable) |
|----|-----------|-----------|---------------------------------------------|
| RNF-SEC-001 | Seguridad | Datos de pacientes son sensibles. | El acceso a datos de pacientes requiere autenticación y verificación de rol. Acceso no autorizado genera error HTTP 403. |
| RNF-SEC-002 | Seguridad | Contraseñas hasheadas. | Las contraseñas no se almacenan en texto plano; se usan hash con sal (verificado por inspección de código y prueba de que no se recuperan contraseñas en texto plano). |
| RNF-SEC-003 | Seguridad | Sesiones expiran. | Las sesiones de usuario expiran tras inactividad configurable (valor por defecto 30 minutos, verificado por prueba de expiración). |
| RNF-PRV-001 | Privacidad | Operación en México. | El sistema considera la legislación mexicana de protección de datos personales (LFPDPPP). El cumplimiento legal requiere validación documentada por el responsable legal antes de producción (no se declara cumplimiento sin validación). |
| RNF-PRV-002 | Privacidad | No HIPAA automático. | No se asume cumplimiento HIPAA; se aplica normativa mexicana. |
| RNF-PERF-001 | Rendimiento | Respuesta del asistente. | El asistente responde en menos de 5 segundos (p95) en condiciones normales de prueba, medido sobre al menos 100 solicitudes consecutivas en entorno de pruebas controlado. |
| RNF-PERF-002 | Rendimiento | Carga del sitio. | El sitio público carga en menos de 3 segundos (p95) en conexión 4G simulada, medido por Lighthouse en entorno de pruebas controlado. |
| RNF-AVL-001 | Disponibilidad | Sistema operativo. | El sistema está disponible durante el horario de atención de la clínica. Objetivo de uptime mensual >= 99.5% (pendiente de confirmación del responsable del proyecto para producción). |
| RNF-MNT-001 | Mantenibilidad | Código tipado con TypeScript. | Todo el código nuevo usa TypeScript con tipos estrictos (verificado por compilación sin errores `tsc --noEmit`). |
| RNF-TEST-001 | Testing | Pruebas unitarias con Jest. | Las unidades críticas tienen pruebas unitarias que pasan (cobertura mínima 80% en módulos críticos). |
| RNF-TEST-002 | Testing | Pruebas E2E con Playwright. | Los flujos críticos (registro, solicitud de cita, escalamiento) tienen pruebas E2E que pasan en entorno de pruebas controlado. |

### Pruebas Críticas Identificadas

| ID | Prueba Crítica | Descripción |
|----|---------------|-------------|
| TEST-CRIT-001 | Aislamiento de visitante | Un visitante no puede acceder a solicitudes de otros visitantes (HTTP 403). |
| TEST-CRIT-002 | Aislamiento de paciente | Un paciente no puede acceder a datos de otro paciente (HTTP 403). |
| TEST-CRIT-003 | Asistente no confirma citas | El asistente nunca genera solicitud con estado "confirmada". |
| TEST-CRIT-004 | No notificación falsa de confirmación | El paciente no recibe notificación de "confirmada" cuando solo hay "pendiente". |
| TEST-CRIT-005 | Auditoría inmutable | Registros de auditoría no pueden editarse ni eliminarse. |
| TEST-CRIT-006 | Filtros de aislamiento organizacional | El backend filtra conocimiento por organizationId, clinicId, branchId, especialidad y médico. |
| TEST-CRIT-007 | Idempotencia de notificaciones | No hay notificaciones duplicadas para el mismo evento y destinatario. |
| TEST-CRIT-008 | Plantilla missing falla segura | Plantilla inexistente no envía mensaje genérico no aprobado; registra error y alerta admin. |
| TEST-CRIT-009 | Emergencia activada independientemente | Detección de emergencia activa respuesta prioritaria sin depender exclusivamente de respuesta generativa. |
| TEST-CRIT-010 | Reprogramación de cita | Cita confirmada puede reprogramarse con nuevo estado "reprogramada" y notificación. |

---

**PHASE 01 STATUS: READY FOR HUMAN APPROVAL — BLOCKED FOR PHASE 02**
