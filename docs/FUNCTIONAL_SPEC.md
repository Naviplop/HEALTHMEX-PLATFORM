# FUNCTIONAL SPECIFICATION — Healthmex Platform

**Project:** Healthmex Platform  
**Version:** 1.1  
**Date:** 2026-11-30  
**Status:** Draft — Pending Human Approval (Post-Correction)  
**Phase:** 01 — Functional Specification

---

## Index

| Module | Description | ID Range |
|--------|-------------|----------|
| A | Sitio Público | RF-PUB-001 to RF-PUB-010 |
| B | Médicos | RF-DOC-001 to RF-DOC-010 |
| C | Especialidades | RF-SPC-001 to RF-SPC-010 |
| D | Asistentes Virtuales | RF-AST-001 to RF-AST-015 |
| E | Conversaciones | RF-CON-001 to RF-CON-015 |
| F | Pacientes | RF-PAT-001 to RF-PAT-010 |
| G | Base de Conocimiento | RF-KB-001 to RF-KB-010 |
| H | Solicitudes de Citas | RF-APPT-001 to RF-APPT-015 |
| I | Agenda | RF-SCH-001 to RF-SCH-010 |
| J | Notificaciones | RF-NTF-001 to RF-NTF-015 |
| K | Administración | RF-ADM-001 to RF-ADM-015 |
| L | Usuarios y Permisos | RF-USR-001 to RF-USR-015 |
| M | Auditoría | RF-AUD-001 to RF-AUD-010 |
| N | Flujos Transversales y Seguridad de Sesión | RF-TRN-001 to RF-TRN-005 |

---

## A. Sitio Público

**ID:** RF-PUB-001  
**Objetivo:** Proporcionar una presencia institucional accesible al público que presente los servicios de la clínica.  
**Actores:** Paciente (no autenticado), Visitante, Asistente virtual.  
**Entradas:** Navegación por secciones del sitio, búsqueda de información institucional.  
**Salidas:** Páginas de inicio, servicios, especialidades, médicos, contacto.  
**Reglas de negocio:**
- El sitio debe ser accesible sin autenticación.
- Debe incluirse un widget de asistente virtual visible en todas las páginas públicas.
- Toda la información mostrada debe corresponder a datos configurados por el administrador.
**Validaciones:**
- Los enlaces de navegación deben resolver a páginas existentes.
- El widget del asistente no debe bloquear la interacción principal del sitio.
**Excepciones:**
- Si el asistente virtual no está disponible, el sitio debe mostrar un mensaje de contacto alternativo.
**Criterios de aceptación:**
- [ ] El sitio carga sin autenticación.
- [ ] El widget del asistente está visible en al menos el 90% de las páginas públicas.
- [ ] Toda la información institucional es editable desde el panel de administración.
**Dependencias:** Módulo D (Asistentes Virtuales), Módulo G (Base de Conocimiento).

**ID:** RF-PUB-002  
**Objetivo:** Soportar instalación como PWA (Progressive Web App).  
**Actores:** Paciente, Visitante.  
**Entradas:** Solicitud de instalación desde el navegador.  
**Salidas:** Prompt de instalación PWA, icono en pantalla de inicio.  
**Reglas de negocio:**
- El sitio debe cumplir con los requisitos de PWA (manifest, service worker, HTTPS).
- La instalación es opcional; el sitio funciona sin instalarse.
**Validaciones:**
- El manifiesto web debe incluir nombre, iconos y start_url.
- El service worker debe registrar correctamente en navegadores compatibles.
**Excepciones:**
- En navegadores que no soporten PWA, el sitio funciona como sitio web tradicional.
**Criterios de aceptación:**
- [ ] Lighthouse reporta puntuación PWA >= 90.
- [ ] El prompt de instalación aparece en dispositivos móviles compatibles.
**Dependencias:** Módulo A (Sitio Público).

---

## B. Médicos

**ID:** RF-DOC-001  
**Objetivo:** Gestionar el catálogo de médicos de la clínica.  
**Actores:** Administrador, Médico, Paciente.  
**Entradas:** Datos del médico (nombre, especialidad, correo, teléfono, disponibilidad base).  
**Salidas:** Perfil del médico, listado de médicos, tarjeta de médico en directorio.  
**Reglas de negocio:**
- Cada médico pertenece a al menos una especialidad.
- Un médico puede estar activo o inactivo para citas.
- Solo administradores pueden crear, editar o desactivar médicos.
- La información del médico es visible públicamente en el directorio.
**Validaciones:**
- El correo del médico debe ser único dentro de la clínica.
- Al menos una especialidad debe asignarse al crear un médico.
**Excepciones:**
- Si un médico se desactiva, sus citas pendientes no se cancelan automáticamente (requiere acción de recepción).
**Criterios de aceptación:**
- [ ] Un administrador puede crear un médico con nombre, especialidad y contacto.
- [ ] Un administrador puede desactivar un médico sin eliminar su historial.
- [ ] El directorio público muestra solo médicos activos.
**Dependencias:** Módulo C (Especialidades), Módulo L (Usuarios y Permisos).

**ID:** RF-DOC-002  
**Objetivo:** Asignar asistentes virtuales a médicos.  
**Actores:** Administrador, Médico.  
**Entradas:** Selección de asistente para un médico específico.  
**Salidas:** Asociación médico-asistente guardada.  
**Reglas de negocio:**
- Un médico puede tener cero o un asistente virtual especializado asignado.
- El asistente especializado conoce la información del médico al que está asignado.
**Validaciones:**
- No se puede asignar el mismo asistente a dos médicos diferentes si el asistente es de tipo "especializado por médico".
**Criterios de aceptación:**
- [ ] Un administrador puede asociar un asistente especializado a un médico.
- [ ] Un médico sin asistente asignado usa el asistente general.
**Dependencias:** Módulo D (Asistentes Virtuales).

---

## C. Especialidades

**ID:** RF-SPC-001  
**Objetivo:** Gestionar el catálogo de especialidades médicas.  
**Actores:** Administrador, Paciente, Asistente virtual.  
**Entradas:** Nombre de especialidad, descripción, icono opcional.  
**Salidas:** Listado de especialidades, detalle de especialidad, filtro en directorio.  
**Reglas de negocio:**
- Cada especialidad tiene un nombre único dentro de la clínica.
- Las especialidades pueden estar activas o inactivas.
- Solo especialidades activas aparecen en el directorio público y en el asistente.
**Validaciones:**
- El nombre de la especialidad no puede duplicarse.
- No se puede desactivar una especialidad que tenga médicos asignados sin reasignarlos primero.
**Excepciones:**
- Si una especialidad se desactiva, los médicos de esa especialidad permanecen activos pero sin especialidad visible hasta que se les asigne otra.
**Criterios de aceptación:**
- [ ] Un administrador puede crear una especialidad con nombre y descripción.
- [ ] Las especialidades inactivas no aparecen en el directorio público.
- [ ] El asistente virtual puede listar especialidades activas.
**Dependencias:** Ninguna.

---

## D. Asistentes Virtuales

**ID:** RF-AST-001  
**Objetivo:** Proporcionar asistencia conversacional para orientación general y especializada.  
**Actores:** Paciente, Visitante, Administrador.  
**Entradas:** Mensajes de texto del usuario, configuración del asistente, contexto de conversación.  
**Salidas:** Respuestas generadas por IA, sugerencias de especialidades, sugerencias de médicos, escalamiento a humano.  
**Reglas de negocio:**
- Existe al menos un asistente general de orientación.
- Pueden existir asistentes especializados por especialidad o por médico.
- El asistente no diagnostica, no prescribe, no confirma citas sin autorización.
- El asistente no accede a información de otros pacientes.
**Validaciones:**
- Cada asistente debe tener un tipo definido (general, por-especialidad, por-medico).
- Los asistentes especializados requieren una especialidad o médico asociado.
**Excepciones:**
- Si el proveedor de IA no responde, el sistema muestra un mensaje de error y ofrece contacto alternativo.
**Criterios de aceptación:**
- [ ] Existe un asistente general configurado por defecto.
- [ ] El asistente puede ser configurado con instrucciones del sistema (system prompt).
- [ ] El asistente rechaza solicitudes de diagnóstico o prescripción.
**Dependencias:** Módulo G (Base de Conocimiento), Módulo E (Conversaciones), Módulo H (Solicitudes de Citas).

**ID:** RF-AST-002  
**Objetivo:** Permitir al administrador configurar asistentes.  
**Actores:** Administrador.  
**Entradas:** Tipo de asistente, instrucciones del sistema, especialidad/medico asociado, estado activo/inactivo.  
**Salidas:** Asistente creado y disponible para conversaciones.  
**Reglas de negocio:**
- Solo administradores pueden crear o editar asistentes.
- Un asistente inactivo no recibe conversaciones nuevas.
**Validaciones:**
- El system prompt no puede estar vacío.
- Un asistente "por-medico" requiere un médico válido asociado.
**Criterios de aceptación:**
- [ ] Un administrador puede crear un asistente general.
- [ ] Un administrador puede crear un asistente especializado por especialidad.
- [ ] Un administrador puede crear un asistente especializado por médico.
- [ ] Un administrador puede desactivar un asistente.
**Dependencias:** Módulo C (Especialidades), Módulo B (Médicos), Módulo L (Usuarios y Permisos).

---

## E. Conversaciones

**ID:** RF-CON-001  
**Objetivo:** Gestionar conversaciones entre pacientes y asistentes virtuales con contexto persistente.  
**Actores:** Paciente, Visitante, Asistente virtual.  
**Entradas:** Mensajes del usuario, identificador de sesión, identificador de paciente (si autenticado).  
**Salidas:** Respuestas del asistente, historial de conversación, estado de la conversación.  
**Reglas de negocio:**
- Cada conversación tiene un estado: activa, cerrada, escalada.
- El contexto de la conversación se mantiene durante la sesión activa.
- Una conversación cerrada no recibe nuevos mensajes del asistente (solo lectura).
- El asistente puede escalar una conversación a atención humana.
**Validaciones:**
- Un mensaje no puede enviarse a una conversación cerrada.
- La longitud del mensaje no excede el límite configurado (ej. 4000 caracteres).
**Excepciones:**
- Si la sesión expira, el usuario debe iniciar una nueva conversación.
**Criterios de aceptación:**
- [ ] Un paciente puede iniciar una conversación con el asistente general.
- [ ] El historial de la conversación se conserva durante la sesión.
- [ ] Una conversación escalada marca el estado como "escalada".
- [ ] No se pueden enviar mensajes a una conversación cerrada.
**Dependencias:** Módulo D (Asistentes Virtuales), Módulo F (Pacientes).

**ID:** RF-CON-002  
**Objetivo:** Abandonar una conversación.  
**Actores:** Paciente, Visitante.  
**Entradas:** Acción de abandono (cerrar pestaña, clic en "finalizar", inactividad).  
**Salidas:** Conversación marcada como cerrada o abandonada.  
**Reglas de negocio:**
- El abandono por inactividad se detecta tras un tiempo configurable (ej. 30 minutos).
- El paciente puede reabrir una conversación abandonada como nueva sesión.
**Validaciones:**
- El tiempo de inactividad es configurable por clínica.
**Criterios de aceptación:**
- [ ] Una conversación inactiva por X minutos se marca como abandonada.
- [ ] El paciente puede iniciar una nueva conversación tras abandonar una previa.
**Dependencias:** Módulo E (Conversaciones).

---

## F. Pacientes

**ID:** RF-PAT-001  
**Objetivo:** Gestionar registros de pacientes.  
**Actores:** Paciente, Administrador, Recepción.  
**Entradas:** Datos del paciente (nombre, correo, teléfono, fecha de nacimiento, documento de identidad).  
**Salidas:** Perfil del paciente, historial de solicitudes de citas, historial de conversaciones.  
**Reglas de negocio:**
- Un paciente puede autenticarse con correo y contraseña.
- Un paciente puede navegar como visitante sin autenticación (funcionalidad limitada).
- La información del paciente es privada y no es accesible por otros pacientes.
- El correo del paciente debe ser único dentro de la clínica.
**Validaciones:**
- El formato del correo debe ser válido.
- El documento de identidad no puede duplicarse dentro de la clínica.
**Excepciones:**
- Si un paciente olvida su contraseña, puede solicitar restablecimiento por correo.
**Criterios de aceptación:**
- [ ] Un paciente puede registrarse con correo, contraseña y datos básicos.
- [ ] Un paciente puede iniciar sesión.
- [ ] Un paciente no puede ver información de otros pacientes.
**Dependencias:** Módulo L (Usuarios y Permisos), Módulo J (Notificaciones).

**ID:** RF-PAT-002  
**Objetivo:** Vincular conversaciones y solicitudes de citas al paciente autenticado.  
**Actores:** Paciente.  
**Entradas:** Autenticación del paciente, identificador de conversación o solicitud.  
**Salidas:** Conversaciones y citas asociadas al perfil del paciente.  
**Reglas de negocio:**
- Las solicitudes de citas de un paciente autenticado quedan asociadas a su perfil.
- Las conversaciones de un paciente autenticado quedan asociadas a su perfil.
**Validaciones:**
- Solo el propietario del perfil puede acceder a sus citas y conversaciones.
**Criterios de aceptación:**
- [ ] Las citas solicitadas por un paciente autenticado aparecen en su historial.
- [ ] Las conversaciones de un paciente autenticado aparecen en su historial.
**Dependencias:** Módulo E (Conversaciones), Módulo H (Solicitudes de Citas).

---

## G. Base de Conocimiento

**ID:** RF-KB-001  
**Objetivo:** Almacenar información estructurada y documentos que alimentan al asistente virtual.  
**Actores:** Administrador, Asistente virtual.  
**Entradas:** Documentos (PDF, texto), información estructurada (preguntas frecuentes, políticas, horarios).  
**Salidas:** Contexto para el asistente, respuestas fundamentadas en documentos.  
**Reglas de negocio:**
- El conocimiento combina información estructurada y documentos no estructurados.
- Solo administradores pueden cargar o editar documentos de conocimiento.
- Los documentos pueden estar asociados a una especialidad específica o ser generales.
**Validaciones:**
- Los documentos cargados no pueden exceder un tamaño máximo configurable (ej. 10 MB).
- Los tipos de archivo permitidos son configurables (ej. PDF, TXT, DOCX).
**Excepciones:**
- Si un documento no puede ser vectorizado, el sistema notifica al administrador.
**Criterios de aceptación:**
- [ ] Un administrador puede cargar un documento al repositorio de conocimiento.
- [ ] Un administrador puede asociar un documento a una especialidad.
- [ ] El asistente puede responder preguntas basándose en documentos cargados.
**Dependencias:** Módulo D (Asistentes Virtuales), Módulo C (Especialidades).

**ID:** RF-KB-002  
**Objetivo:** Vectorizar documentos para búsqueda semántica.  
**Actores:** Sistema (automático), Administrador.  
**Entradas:** Documentos cargados, embeddings del proveedor de IA.  
**Salidas:** Vectores almacenados en PostgreSQL con pgvector.  
**Reglas de negocio:**
- La vectorización es asíncrona (procesamiento en segundo plano).
- El asistente consulta vectores para responder con contexto relevante.
**Validaciones:**
- Un documento debe estar completamente vectorizado antes de ser consultable por el asistente.
**Criterios de aceptación:**
- [ ] Un documento cargado se vectoriza automáticamente en segundo plano.
- [ ] El asistente utiliza búsqueda semántica sobre vectores para recuperar contexto.
**Dependencias:** Módulo G (Base de Conocimiento), Infraestructura (PostgreSQL + pgvector, Redis + BullMQ).

---

## H. Solicitudes de Citas

**ID:** RF-APPT-001  
**Objetivo:** Permitir a los pacientes solicitar citas médicas.  
**Actores:** Paciente, Visitante, Asistente virtual, Recepción.  
**Entradas:** Médico o especialidad, motivo de la cita, fecha y hora preferida, datos del paciente.  
**Salidas:** Solicitud de cita creada con estado "pendiente", número de referencia.  
**Reglas de negocio:**
- La agenda es manual en la primera versión.
- Las solicitudes quedan en estado "pendiente" hasta que la recepción las confirme o rechace.
- El asistente virtual puede tomar la solicitud pero no confirma la cita.
- El paciente recibe notificación cuando cambia el estado de su solicitud.
**Validaciones:**
- Se debe seleccionar al menos un médico o una especialidad.
- El motivo de la cita no puede estar vacío.
- La fecha preferida debe ser futura.
**Excepciones:**
- Si el médico seleccionado no tiene disponibilidad conocida, la solicitud se crea igual y la recepción la gestiona manualmente.
**Criterios de aceptación:**
- [ ] Un paciente puede solicitar una cita seleccionando médico/especialidad y motivo.
- [ ] La solicitud se crea con estado "pendiente".
- [ ] El asistente virtual no confirma citas por sí mismo.
- [ ] El paciente recibe un número de referencia de la solicitud.
**Dependencias:** Módulo B (Médicos), Módulo C (Especialidades), Módulo D (Asistentes Virtuales), Módulo J (Notificaciones).

**ID:** RF-APPT-002  
**Objetivo:** Gestionar el ciclo de vida de solicitudes de citas.  
**Actores:** Recepción, Administrador.  
**Entradas:** Acción de confirmar/rechazar/cancelar, observaciones.  
**Salidas:** Solicitud actualizada con nuevo estado.  
**Reglas de negocio:**
- Estados posibles: pendiente, confirmada, rechazada, cancelada, completada.
- Solo recepción o administrador pueden cambiar el estado de una solicitud.
- Al confirmar, se registra la fecha y hora definitiva de la cita.
**Validaciones:**
- Una solicitud rechazada no puede reactivarse; se debe crear una nueva.
- Una solicitud completada no puede cambiar de estado.
**Criterios de aceptación:**
- [ ] La recepción puede confirmar una solicitud pendiente.
- [ ] La recepción puede rechazar una solicitud pendiente con motivo.
- [ ] El paciente recibe notificación al cambiar el estado.
**Dependencias:** Módulo H (Solicitudes de Citas), Módulo J (Notificaciones), Módulo M (Auditoría).

---

## I. Agenda

**ID:** RF-SCH-001  
**Objetivo:** Gestionar la agenda de citas (versión manual).  
**Actores:** Recepción, Médico, Administrador.  
**Entradas:** Citas confirmadas, bloques de tiempo, horarios de atención.  
**Salidas:** Vista de agenda, listado de citas del día/semana.  
**Reglas de negocio:**
- La agenda es manual; el sistema no sugiere horarios disponibles automáticamente.
- La recepción asigna horarios basándose en su conocimiento de disponibilidad.
- No hay prevención automática de doble reservación en esta versión.
**Validaciones:**
- Una cita confirmada debe tener fecha y hora asignadas.
**Excepciones:**
- Si se detecta una doble reservación manual, la recepción debe resolverlo por fuera del sistema.
**Criterios de aceptación:**
- [ ] La recepción puede ver las citas confirmadas en una vista de agenda.
- [ ] La recepción puede asignar fecha y hora a una cita confirmada.
**Dependencias:** Módulo H (Solicitudes de Citas).

**ID:** RF-SCH-002  
**Objetivo:** Preparar la arquitectura para agenda automática futura.  
**Actores:** Sistema, Administrador.  
**Entradas:** Configuración de horarios de médicos, reglas de disponibilidad.  
**Salidas:** Estructura de datos preparada para reserva automática.  
**Reglas de negocio:**
- La agenda automática no se implementa hasta contar con una fuente de disponibilidad confiable.
- El schema de datos debe soportar horarios de médicos y bloques de disponibilidad.
**Validaciones:**
- No se activa la reserva automática sin disponibilidad verificada.
**Criterios de aceptación:**
- [ ] El modelo de datos soporta horarios de atención por médico.
- [ ] No existe funcionalidad de reserva automática activada en esta versión.
**Dependencias:** Módulo B (Médicos), Módulo I (Agenda).

---

## J. Notificaciones

**ID:** RF-NTF-001  
**Objetivo:** Enviar notificaciones por correo y panel a pacientes y personal de la clínica.  
**Actores:** Sistema, Paciente, Recepción, Administrador.  
**Entradas:** Evento de notificación, destinatario, plantilla, canal (correo/panel).  
**Salidas:** Correo enviado, notificación en panel, registro de envío.  
**Reglas de negocio:**
- Las notificaciones se disparan por eventos del sistema (cita confirmada, cita rechazada, cambio de estado).
- La clínica recibe notificaciones en el panel administrativo para solicitudes pendientes.
- Los pacientes reciben notificaciones por correo y panel (si autenticados).
**Validaciones:**
- El correo del destinatario debe existir y ser válido.
- La plantilla de notificación debe existir para el tipo de evento.
**Excepciones:**
- Si falla el envío de correo, la notificación se reintentará según política configurable.
- Si falla el correo, la notificación en panel sigue estando disponible.
**Criterios de aceptación:**
- [ ] El paciente recibe correo cuando su cita es confirmada.
- [ ] El paciente recibe correo cuando su cita es rechazada.
- [ ] La recepción ve notificación en panel cuando hay una solicitud pendiente.
- [ ] Se registra el intento de envío de cada notificación.
**Dependencias:** Módulo H (Solicitudes de Citas), Módulo K (Administración), Infraestructura (SMTP, Redis + BullMQ).

**ID:** RF-NTF-002  
**Objetivo:** Procesar notificaciones de forma asíncrona.  
**Actores:** Sistema (automático).  
**Entradas:** Cola de notificaciones pendientes.  
**Salidas:** Notificaciones enviadas.  
**Reglas de negocio:**
- El envío de notificaciones se procesa en segundo plano mediante cola.
- No bloquea el flujo principal del usuario.
**Validaciones:**
- Una notificación fallida se reintegra a la cola para reintento.
**Criterios de aceptación:**
- [ ] Las notificaciones se envían sin bloquear la interacción del usuario.
- [ ] Las notificaciones fallidas se reintentan automáticamente.
**Dependencias:** Módulo J (Notificaciones), Infraestructura (Redis + BullMQ).

---

## K. Administración

**ID:** RF-ADM-001  
**Objetivo:** Proporcionar un panel administrativo para gestión de la clínica.  
**Actores:** Administrador, Recepción.  
**Entradas:** Acciones de gestión (crear/editar/desactivar médicos, especialidades, asistentes, usuarios).  
**Salidas:** Datos actualizados, vistas de gestión, notificaciones de panel.  
**Reglas de negocio:**
- El panel está accesible solo para usuarios autenticados con rol de administrador o recepción.
- Algunas acciones son exclusivas de administradores (gestión de usuarios, configuración de clínica).
**Validaciones:**
- El usuario debe tener sesión activa para acceder al panel.
- Los permisos se verifican en cada acción.
**Excepciones:**
- Un usuario sin permisos recibe error 403 al intentar acceder a acciones restringidas.
**Criterios de aceptación:**
- [ ] El panel muestra solicitudes de citas pendientes.
- [ ] Un administrador puede gestionar médicos, especialidades y asistentes.
- [ ] Un recepcionista puede confirmar y rechazar citas.
**Dependencias:** Módulo L (Usuarios y Permisos), Módulo B (Médicos), Módulo C (Especialidades), Módulo D (Asistentes Virtuales), Módulo H (Solicitudes de Citas).

**ID:** RF-ADM-002  
**Objetivo:** Cargar y gestionar documentos de la base de conocimiento.  
**Actores:** Administrador.  
**Entradas:** Archivos de documentos, metadatos (título, especialidad asociada, tipo).  
**Salidas:** Documento disponible en la base de conocimiento.  
**Reglas de negocio:**
- Solo administradores pueden cargar documentos.
- Los documentos pueden ser públicos (para el asistente) o internos (solo para personal).
**Validaciones:**
- El archivo no puede exceder el tamaño máximo.
- El tipo de archivo debe estar en la lista permitida.
**Criterios de aceptación:**
- [ ] Un administrador puede cargar un documento PDF.
- [ ] Un administrador puede asociar un documento a una especialidad.
**Dependencias:** Módulo G (Base de Conocimiento).

---

## L. Usuarios y Permisos

**ID:** RF-USR-001  
**Objetivo:** Definir roles y permisos de acceso al sistema.  
**Actores:** Administrador, Sistema.  
**Entradas:** Asignación de rol a usuario.  
**Salidas:** Usuario con rol asignado, permisos efectivos.  
**Reglas de negocio:**
- Roles definidos: Administrador, Recepción, Médico, Paciente, Visitante.
- Cada rol tiene un conjunto de permisos asociados.
- Un usuario puede tener un solo rol por clínica (multiempresa preparada).
**Validaciones:**
- Un usuario debe tener al menos un rol para acceder al sistema autenticado.
- Un paciente autenticado solo accede a sus propios datos.
**Excepciones:**
- Intento de acceso sin rol válido resulta en denegación de acceso.
**Criterios de aceptación:**
- [ ] Existen al menos 5 roles definidos: Administrador, Recepción, Médico, Paciente, Visitante.
- [ ] Cada rol tiene permisos explícitamente definidos.
- [ ] Un usuario sin rol no puede acceder a funcionalidades autenticadas.
**Dependencias:** Módulo F (Pacientes), Módulo K (Administración).

**ID:** RF-USR-002  
**Objetivo:** Autenticación y gestión de sesiones.  
**Actores:** Paciente, Médico, Recepción, Administrador.  
**Entradas:** Credenciales (correo, contraseña).  
**Salidas:** Sesión activa, token de autenticación.  
**Reglas de negocio:**
- La autenticación es requerida para acceder a datos personales y panel.
- Las sesiones expiran tras un tiempo de inactividad configurable.
- El cierre de sesión invalida el token.
**Validaciones:**
- Las credenciales incorrectas generan error de autenticación.
- Después de N intentos fallidos, la cuenta se bloquea temporalmente (N configurable).
**Criterios de aceptación:**
- [ ] Un usuario válido puede iniciar sesión.
- [ ] Credenciales incorrectas generan error.
- [ ] La sesión expira tras inactividad.
**Dependencias:** Módulo L (Usuarios y Permisos).

---

## M. Auditoría

**ID:** RF-AUD-001  
**Objetivo:** Registrar acciones relevantes para trazabilidad y cumplimiento.  
**Actores:** Sistema (automático), Administrador (lectura).  
**Entradas:** Eventos del sistema (creación de citas, cambio de estado, acceso a datos, cambios de configuración).  
**Salidas:** Registros de auditoría con timestamp, usuario, acción, entidad afectada.  
**Reglas de negocio:**
- Todas las acciones de cambio de estado de citas se auditan.
- Los accesos a datos de pacientes se auditan.
- Los cambios en configuración de clínica se auditan.
- Los registros de auditoría no pueden ser editados ni eliminados.
**Validaciones:**
- Cada registro debe incluir: timestamp, ID de usuario, tipo de acción, entidad afectada, ID de entidad.
- Los registros son inmutables.
**Excepciones:**
- Si falla la escritura de auditoría, la acción sensible se revierte para mantener consistencia con el registro de auditoría. Los logs técnicos no sustituyen el registro de auditoría.
**Criterios de aceptación:**
- [ ] Cada cambio de estado de cita genera un registro de auditoría.
- [ ] Los registros de auditoría son inmutables.
- [ ] Un administrador puede consultar el historial de auditoría.
**Dependencias:** Módulo H (Solicitudes de Citas), Módulo L (Usuarios y Permisos), Módulo K (Administración).

---

## N. Flujos Transversales y Seguridad de Sesión

### N.1. Flujo de Visitante y Conversión a Paciente Autenticado

**ID:** RF-TRN-001  
**Objetivo:** Definir el flujo de visitante no autenticado y su posible conversión a paciente autenticado.  
**Actores:** Visitante, Paciente, Sistema.  
**Entradas:** Navegación sin autenticación, solicitud de registro, solicitud de cita como visitante.  
**Salidas:** Sesión de visitante con identificador anónimo, opcionalmente cuenta de paciente vinculada.  
**Reglas de negocio:**
- Un visitante puede navegar el sitio público, usar el asistente general y solicitar citas sin autenticación.
- Un visitante que solicita cita recibe un número de referencia y un identificador de sesión anónima (sessionId) para consultar o cancelar su propia solicitud.
- Un visitante puede registrarse como paciente en cualquier momento, creando una cuenta con correo y contraseña.
- Al registrarse, el visitante puede reclamar la propiedad de sus solicitudes previas creadas como visitante mediante verificación por correo electrónico.
- Las conversaciones de un visitante no se vinculan automáticamente a su cuenta de paciente tras el registro; requieren vinculación explícita o permanecen asociadas al sessionId original.
**Validaciones:**
- El sessionId de visitante debe ser generado de forma segura y aleatória.
- Solo el propietario del sessionId puede consultar o cancelar solicitudes asociadas a ese sessionId.
**Excepciones:**
- Si un visitante pierde su sessionId, no puede recuperar sus solicitudes previas sin registrar una cuenta y pasar por el proceso de reclamación de propiedad.
**Criterios de aceptación:**
- [ ] Un visitante puede solicitar una cita sin autenticarse y recibe un número de referencia.
- [ ] Un visitante puede registrar una cuenta de paciente.
- [ ] Un visitante puede reclamar solicitudes previas tras crear su cuenta.
**Dependencias:** Módulo F (Pacientes), Módulo H (Solicitudes de Citas), Módulo L (Usuarios y Permisos).

### N.2. Identificación Segura de Sesiones Anónimas

**ID:** RF-TRN-002  
**Objetivo:** Definir identificación segura de sesiones anónimas para visitantes.  
**Actores:** Visitante, Sistema.  
**Entradas:** Solicitud de interacción sin autenticación.  
**Salidas:** Identificador de sesión anónima (sessionId).  
**Reglas de negocio:**
- Cada sesión de visitante recibe un sessionId generado criptográficamente seguro.
- El sessionId se almacena en el cliente (cookie o almacenamiento local) y se envía en cada solicitud.
- El sessionId expira tras un período de inactividad configurable (valor por defecto: 30 minutos).
- El sessionId no contiene información personal ni identificadores secuenciales predecibles.
**Validaciones:**
- El sessionId debe ser único y no predecible.
- El backend valida el sessionId en cada solicitud de visitante antes de permitir operaciones.
**Excepciones:**
- Si el sessionId expira, el visitante debe iniciar una nueva sesión; las conversaciones y solicitudes de la sesión expirada permanecen asociadas al sessionId original pero no son accesibles sin reclamación de propiedad.
**Criterios de aceptación:**
- [ ] Cada visitante recibe un sessionId único al iniciar una sesión anónima.
- [ ] El sessionId expira tras inactividad configurable.
- [ ] El backend rechaza operaciones con sessionId inválido o expirado.
**Dependencias:** Módulo E (Conversaciones), Módulo H (Solicitudes de Citas).

### N.3. Recuperación y Protección de Conversaciones

**ID:** RF-TRN-003  
**Objetivo:** Definir recuperación y protección de conversaciones para visitantes y pacientes.  
**Actores:** Visitante, Paciente, Asistente virtual, Sistema.  
**Entradas:** Identificador de conversación, sessionId o autenticación de paciente.  
**Salidas:** Historial de conversación o error de acceso denegado.  
**Reglas de negocio:**
- Una conversación de visitante es accesible solo mediante el sessionId de la sesión en la que se creó.
- Una conversación de paciente autenticado es accesible solo por ese paciente mediante autenticación.
- Un paciente autenticado no puede acceder a conversaciones creadas como visitante sin pasar por el proceso de reclamación de propiedad.
- El historial de conversación se protege contra acceso de otros pacientes o visitantes.
- Las conversaciones cerradas o abandonadas se mantienen en solo lectura; no se pueden enviar nuevos mensajes.
**Validaciones:**
- Se verifica la propiedad de la conversación antes de devolver su historial.
- Un visitante no puede acceder a conversaciones de otros visitantes aunque conozca el número de conversación.
**Excepciones:**
- Intento de acceso a conversación ajena genera error 403 (acceso denegado).
**Criterios de aceptación:**
- [ ] Una conversación de visitante solo es accesible con su sessionId.
- [ ] Una conversación de paciente autenticado solo es accesible por ese paciente.
- [ ] Las conversaciones cerradas son solo lectura.
**Dependencias:** Módulo E (Conversaciones), Módulo F (Pacientes), Módulo L (Usuarios y Permisos).

### N.4. Ciclo de Vida de Conversaciones Escaladas

**ID:** RF-TRN-004  
**Objetivo:** Definir el ciclo de vida completo de conversaciones escaladas a atención humana.  
**Actores:** Paciente, Visitante, Asistente virtual, Recepción, Administrador.  
**Entradas:** Solicitud de escalamiento, detección de emergencia, acción de recepción.  
**Salidas:** Conversación en estado "escalada", notificación a recepción, resolución por recepción.  
**Reglas de negocio:**
- Una conversación puede escalar a estado "escalada" por solicitud del paciente o por detección de emergencia por el asistente.
- Una vez escalada, el asistente deja de responder nuevos mensajes en esa conversación (solo lectura para el asistente).
- La recepción recibe notificación en el panel cuando una conversación se escalada.
- La recepción puede tomar contacto con el paciente por los medios disponibles (correo, teléfono) y marcar la conversación como "resuelta" o "cerrada".
- Una conversación escalada y resuelta no se reabre automáticamente; el paciente debe iniciar una nueva conversación si requiere más asistencia.
- Las conversaciones escaladas por emergencia tienen prioridad en la cola de notificaciones a recepción.
**Validaciones:**
- Solo el asistente o el sistema (por detección de emergencia) pueden escalar una conversación.
- Solo recepción o administrador pueden marcar una conversación escalada como resuelta.
**Excepciones:**
- Si la recepción no responde a una conversación escalada dentro de un tiempo configurable, se genera alerta en el panel.
**Criterios de aceptación:**
- [ ] Una conversación escalada marca estado "escalada" y notifica a recepción.
- [ ] El asistente deja de responder en una conversación escalada.
- [ ] La recepción puede marcar una conversación escalada como resuelta.
- [ ] Una conversación escalada por emergencia tiene prioridad en notificaciones.
**Dependencias:** Módulo D (Asistentes Virtuales), Módulo E (Conversaciones), Módulo J (Notificaciones), Módulo K (Administración).

### N.5. Consistencia entre Acciones Sensibles y Auditoría

**ID:** RF-TRN-005  
**Objetivo:** Garantizar consistencia entre acciones sensibles, cambio de estado y registro de auditoría.  
**Actores:** Sistema, Administrador, Recepción.  
**Entradas:** Acción sensible (cambio de estado de cita, escalamiento, cambio de system prompt, acceso a datos de paciente).  
**Salidas:** Registro de auditoría inmutable vinculado a la acción.  
**Reglas de negocio:**
- Cada acción sensible se ejecuta como una unidad de trabajo atómica: cambio de estado + registro de auditoría + (si aplica) intención de notificación en el Outbox, todo dentro de la misma transacción de PostgreSQL.
- Si falla el registro de auditoría o la escritura al Outbox, la acción sensible se revierte (rollback).
- El envío efectivo del correo electrónico es asíncrono y no forma parte de la transacción de negocio.
- Los registros de auditoría incluyen: timestamp, ID de usuario, tipo de acción, entidad afectada, ID de entidad, organización, clínica, sucursal.
- Los registros de auditoría son inmutables: no pueden editarse ni eliminarse tras su creación.
- El acceso a registros de auditoría está restringido a administradores.
- Los logs técnicos no sustituyen el registro de auditoría.
**Validaciones:**
- Ninguna acción sensible se persiste sin su registro de auditoría correspondiente ni sin su intención de notificación en el Outbox (cuando aplique).
- Los registros de auditoría deben incluir contexto organizacional completo (organizationId, clinicId, branchId cuando aplique).
**Excepciones:**
- Si falla la escritura de auditoría o del Outbox por falla del sistema, se registra el fallo en logs del sistema y se alerta al administrador, pero la acción sensible se revierte para mantener consistencia. Los logs técnicos no sustituyen el registro de auditoría.
**Criterios de aceptación:**
- [ ] Cada cambio de estado de cita genera un registro de auditoría inmutable.
- [ ] Cada escalamiento de conversación genera un registro de auditoría.
- [ ] Cada cambio de system prompt genera un registro de auditoría versionado.
- [ ] Los registros de auditoría no pueden editarse ni eliminarse.
**Dependencias:** Módulo M (Auditoría), Módulo H (Solicitudes de Citas), Módulo D (Asistentes Virtuales), Módulo L (Usuarios y Permisos).

---

## Reglas Transversales

**ID:** RF-GBL-001  
**Multiorganización / Multiclinica / Multisucursal:** El sistema debe soportar múltiples organizaciones, cada una con una o varias clínicas, y cada clínica con una o varias sucursales (branches), desde el nivel de datos. Aunque inicialmente exista una sola organización, una sola clínica y una sola sucursal, el modelo de datos debe contemplar los tres niveles:

- **Organization:** Empresa propietaria de la plataforma.
- **Clinic:** Unidad clínica perteneciente a una organización.
- **Branch:** Ubicación física de una clínica.

Los identificadores `organizationId`, `clinicId` y `branchId` se asignan solo a entidades cuya pertenencia real corresponda a ese nivel. No se agregan campos indiscriminadamente a todas las tablas. Por ejemplo:
- Los datos institucionales de nivel plataforma llevan `organizationId`.
- Médicos, especialidades, asistentes y solicitudes de cita llevan `clinicId` (y `organizationId` por herencia de la clínica).
- Datos específicos de una sucursal (horarios de sucursal, dirección de sucursal) llevan `branchId`.
- Datos de pacientes y conversaciones llevan `clinicId` y `organizationId` según la clínica a la que pertenecen.

No se debe usar exclusivamente `clinicId` para resolver todo el aislamiento multiempresa cuando la pertenencia real es a nivel de organización o sucursal.

**ID:** RF-GBL-002  
**Seguridad de datos de salud:** La información de pacientes y citas es considerada sensible. El acceso debe estar restringido según el rol del usuario.

**ID:** RF-GBL-003  
**No diagnóstico:** El sistema y el asistente virtual nunca emiten diagnósticos médicos ni prescripciones.

---

**PHASE 01 STATUS: READY FOR HUMAN APPROVAL — BLOCKED FOR PHASE 02**
