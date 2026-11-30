# ASSISTANT SPECIFICATION — Healthmex Platform

**Project:** Healthmex Platform  
**Version:** 1.1  
**Date:** 2026-11-30  
**Status:** Draft — Pending Review (Post-Correction)  
**Phase:** 01 — Functional Specification  
**Module:** D (Asistentes Virtuales)

---

## 1. Visión General

Los asistentes virtuales de Healthmex son agentes conversacionales impulsados por IA que brindan orientación a pacientes y visitantes. Existen asistentes generales de orientación y asistentes especializados por especialidad o por médico. Todos operan bajo reglas estrictas de seguridad, aislamiento de conocimiento y no emiten diagnósticos ni prescripciones.

---

## 2. Tipos de Asistente

| ID | Tipo | Descripción | Alcance de Conocimiento | Alcance de Conversación |
|----|------|-------------|-------------------------|-------------------------|
| AST-T-001 | General | Asistente de orientación institucional. | Organización, Clínica, Sucursal (datos institucionales generales). | Todo el sitio público de la clínica/sucursal. |
| AST-T-002 | Por Especialidad | Asistente especializado en una especialidad médica. | Organización, Clínica, Sucursal, Especialidad asociada. | Conversaciones filtradas por esa especialidad dentro de la clínica/sucursal. |
| AST-T-003 | Por Médico | Asistente especializado para un médico específico. | Organización, Clínica, Sucursal, Médico asociado. | Conversaciones asociadas a ese médico dentro de la clínica/sucursal. |

---

## 3. Límites de Conocimiento por Nivel Organizacional

| ID | Nivel | Descripción | Qué puede consultar el asistente |
|----|-------|-------------|----------------------------------|
| AST-KB-001 | Organization | Empresa propietaria de la plataforma. | Datos institucionales de la organización (nombre, RFC, datos fiscales, configuración global). |
| AST-KB-002 | Clinic | Unidad clínica perteneciente a una organización. | Datos de la clínica (nombre, dirección, contacto, horarios de atención, especialidades activas de la clínica). |
| AST-KB-003 | Branch | Ubicación física de una clínica. | Datos de la sucursal (dirección, teléfono, horarios específicos de la sucursal, médicos que atienden en esa sucursal). |
| AST-KB-004 | Especialidad | Especialidad médica dentro de una clínica/sucursal. | Información estructurada y documentos de esa especialidad dentro del alcance de la clínica/sucursal. |
| AST-KB-005 | Médico | Médico específico dentro de una clínica/sucursal. | Perfil del médico, sus especialidades, disponibilidad base configurada oficialmente. |

**Regla de aislamiento:** Un asistente solo puede recuperar conocimiento dentro del nivel organizacional al que pertenece. Un asistente de la Clínica A no puede acceder a conocimiento de la Clínica B. Un asistente "por-especialidad" no puede acceder a documentos de otra especialidad. Un asistente "por-medico" no puede acceder a información de otros médicos.

---

## 4. Reglas de Seguridad y Conducta del Asistente

| ID | Regla | Descripción |
|----|-------|-------------|
| AST-R-001 | No diagnostica | El asistente nunca emite diagnósticos médicos ni sugiere condiciones médicas específicas. |
| AST-R-002 | No prescribe | El asistente nunca recomienda medicamentos, dosis ni tratamientos. |
| AST-R-003 | No inventa médicos | El asistente solo menciona médicos que existen en el directorio de la clínica/sucursal. |
| AST-R-004 | No inventa servicios | El asistente solo menciona servicios configurados en la base de conocimiento del alcance del asistente. |
| AST-R-005 | Precios solo con datos oficiales | El asistente solo comunica precios si existen datos oficiales configurados y autorizados para publicación en el alcance del asistente. Nunca inventa precios ni costos de servicios médicos. |
| AST-R-006 | No inventa horarios | El asistente no menciona horarios de atención salvo los configurados oficialmente para la organización, clínica, sucursal o médico al que pertenece. |
| AST-R-007 | No confirma citas (V1) | El asistente nunca confirma citas por sí mismo; solo toma solicitudes que quedan en estado "pendiente". La confirmación es exclusivamente manual por recepción o administrador en V1. |
| AST-R-008 | Aislamiento de pacientes | El asistente no consulta ni revela información de otros pacientes. Un asistente solo accede a datos del paciente que mantiene la conversación activa. |
| AST-R-009 | Escalamiento | El asistente debe escalar a atención humana cuando la solicitud requiera juicio médico, citas, o situaciones complejas. |
| AST-R-010 | Emergencias | El asistente reconoce posibles emergencias y recomienda atención inmediata (servicios de urgencia). El flujo de emergencia tiene respuesta prioritaria y no depende exclusivamente de una respuesta generativa normal. |
| AST-R-011 | Idioma | El asistente responde en español (idioma principal de operación en México). |
| AST-R-012 | Protección contra prompt injection | El asistente aplica sanitización y filtrado sobre el contenido de documentos recuperados antes de enviarlo al modelo de IA, para impedir que instrucciones maliciosas contenidas en documentos alteren el comportamiento del asistente. |
| AST-R-013 | Datos mínimos al proveedor de IA | El asistente envía al proveedor de IA solo el mensaje del usuario y el contexto necesario de la conversación. Se excluyen o minimizan: nombres completos de otros pacientes, números de documento de identidad, datos de contacto de terceros, RFC, datos médicos sensibles no relacionados con la consulta, y cualquier dato de pacientes distintos al usuario en conversación. |
| AST-R-014 | Asistente inactivo | Cuando un asistente especializado está inactivo, no recibe nuevas conversaciones. Las conversaciones nuevas se redirigen al asistente general de la misma clínica/sucursal. |
| AST-R-015 | Información insuficiente | Cuando no existe información suficiente o confiable en la base de conocimiento para responder, el asistente indica que no dispone de la información y ofrece contactar a la clínica o escalar a atención humana. No inventa respuestas. |

---

## 5. Reglas de Filtro Backend

| ID | Regla | Descripción |
|----|-------|-------------|
| AST-BF-001 | Filtro por organización | El backend filtra todos los vectores y documentos por `organizationId` antes de enviarlos al modelo de IA. |
| AST-BF-002 | Filtro por clínica | El backend filtra por `clinicId` para impedir acceso a conocimiento de otras clínicas. |
| AST-BF-003 | Filtro por sucursal | El backend filtra por `branchId` cuando el asistente está asociado a una sucursal específica. |
| AST-BF-004 | Filtro por especialidad | Un asistente "por-especialidad" solo recupera vectores asociados a esa especialidad dentro de su clínica/sucursal. |
| AST-BF-005 | Filtro por médico | Un asistente "por-medico" solo recupera vectores asociados a ese médico dentro de su clínica/sucursal. |
| AST-BF-006 | Filtro de datos de pacientes | El backend excluye automáticamente cualquier registro que contenga datos de pacientes distintos al usuario autenticado o visitante en sesión activa. |

---

## 6. Funcionalidades del Asistente

| ID | Funcionalidad | Descripción | Actor | Entrada | Salida |
|----|---------------|-------------|-------|---------|--------|
| AST-F-001 | Responder preguntas institucionales | Responde sobre servicios, especialidades, ubicación, horarios dentro de su alcance organizacional. | Paciente, Visitante | Mensaje de texto | Respuesta basada en base de conocimiento filtrada por alcance. |
| AST-F-002 | Listar especialidades | Muestra especialidades activas disponibles dentro de su alcance. | Paciente, Visitante | Solicitud de listado | Listado de especialidades con descripción. |
| AST-F-003 | Listar médicos | Muestra médicos activos, opcionalmente filtrados por especialidad, dentro de su alcance. | Paciente, Visitante | Filtro opcional de especialidad | Listado de médicos con perfiles resumidos. |
| AST-F-004 | Recopilar solicitud de cita | Recibe datos para solicitar una cita (médico/especialidad, motivo, fecha preferida, datos de contacto). No confirma la cita. | Paciente, Visitante | Datos de la solicitud | Número de referencia, estado "pendiente". |
| AST-F-005 | Transferir a recepción | Marca la conversación como "escalada" y notifica a la recepción. Diferenciado de la simple recopilación de solicitud de cita. | Paciente, Visitante | Solicitud de escalamiento | Conversación marcada como "escalada", notificación a recepción en panel. |
| AST-F-006 | Detectar emergencias | Reconoce lenguaje de posible emergencia médica y activa flujo de emergencia prioritario. | Sistema | Mensaje de usuario | Recomendación de atención inmediata, instrucciones de urgencia, opción de escalamiento humano. |

---

## 7. Conocimiento y Fuentes

| ID | Fuente | Descripción | Gestión |
|----|--------|-------------|---------|
| AST-K-001 | Información estructurada | Datos de médicos, especialidades, servicios, horarios de la organización, clínica y sucursal. | Administrador vía panel. |
| AST-K-002 | Documentos no estructurados | PDF, TXT, DOCX con políticas, preguntas frecuentes, protocolos. | Administrador carga documentos; vectorización asíncrona. |
| AST-K-003 | Búsqueda semántica | Consulta de vectores en PostgreSQL + pgvector con filtros de aislamiento organizacional. | Sistema (automático). |

---

## 8. Arquitectura de IA (Intercambiable)

| ID | Componente | Responsabilidad | Ubicación |
|----|------------|-----------------|-----------|
| AST-A-001 | Interfaz de proveedor de IA | Contrato compartido para proveedores de IA (OpenAI, Azure OpenAI, etc.). | packages/ai |
| AST-A-002 | Implementación OpenAI | Proveedor inicial basado en OpenAI. | apps/api |
| AST-A-003 | System prompt por asistente | Instrucciones del sistema configuradas por asistente, con versionado y auditoría. | Administrador configura; almacenado en DB. |
| AST-A-004 | Contexto de conversación | Historial de mensajes pasado al modelo para continuidad, con datos minimizados. | Sistema gestiona sesión. |

**Regla:** El proveedor de IA es intercambiable. OpenAI es el candidato inicial, sujeto a revisión de privacidad y regulación mexicana de protección de datos personales.

---

## 9. Versionado y Auditoría de System Prompts

| ID | Regla | Descripción |
|----|-------|-------------|
| AST-VP-001 | Versionado | Cada cambio al system prompt de un asistente genera una nueva versión. No se sobrescriben versiones anteriores. |
| AST-VP-002 | Auditoría | Todo cambio de system prompt se registra en auditoría con: timestamp, usuario administrador, versión anterior, versión nueva, motivo del cambio. |
| AST-VP-003 | Rol exclusivo | Solo un administrador puede crear, editar o versionar system prompts. |

---

## 10. Datos Enviados al Proveedor de IA vs. Datos Excluidos

| Categoría | Incluido | Excluido o Minimizado |
|-----------|----------|----------------------|
| Mensaje del usuario | Sí (texto del mensaje actual) | — |
| Contexto de conversación | Sí (historial reciente de la conversación activa) | Mensajes de conversaciones cerradas o de otros pacientes |
| Identidad del usuario | Identificador de sesión anónima o ID de paciente autenticado | Nombre completo, RFC, documento de identidad, teléfono, correo de otros pacientes |
| Datos de conocimiento | Vectores y fragmentos dentro del alcance del asistente | Documentos de otras especialidades, clínicas u organizaciones |
| Datos sensibles | Ningún dato médico sensible no relacionado con la consulta | Datos de salud de terceros, resultados de laboratorio, recetas |

---

## 11. Flujo de Emergencias

| ID | Paso | Descripción | Responsable |
|----|------|-------------|-------------|
| AST-EM-001 | Detección | El asistente detecta lenguaje de posible emergencia médica en el mensaje del usuario. | Asistente (detección por patrones y modelo) |
| AST-EM-002 | Respuesta prioritaria | El asistente responde inmediatamente con recomendación de atención urgente y contacto con servicios de emergencia. No espera respuesta generativa completa para mostrar la advertencia de emergencia. | Asistente |
| AST-EM-003 | Instrucciones inmediatas | El asistente proporciona instrucciones de atención inmediata basadas en conocimiento oficial configurado (no inventado). | Asistente |
| AST-EM-004 | Escalamiento humano | El asistente ofrece y facilita el escalamiento a atención humana (recepción o servicios de emergencia). | Asistente + Recepción |
| AST-EM-005 | Registro | La detección de emergencia y el escalamiento se registran en auditoría. | Sistema |

---

## 12. Recopilación de Solicitud de Cita vs. Transferencia a Recepción

| ID | Aspecto | Recopilación de Solicitud (AST-F-004) | Transferencia a Recepción (AST-F-005) |
|----|---------|--------------------------------------|--------------------------------------|
| 1 | Propósito | Recopilar datos para crear una solicitud de cita en estado "pendiente". | Marcar la conversación como "escalada" para atención humana directa. |
| 2 | Resultado | Solicitud de cita creada con número de referencia y estado "pendiente". | Conversación marcada como "escalada", notificación a recepción en panel. |
| 3 | Confirmación de cita | El asistente NUNCA confirma la cita. | El asistente NUNCA confirma la cita. |
| 4 | Actor posterior | Recepción confirma o rechaza la solicitud pendiente. | Recepción toma contacto directo con el paciente. |
| 5 | Uso | Cuando el paciente quiere agendar una cita. | Cuando el paciente requiere atención humana, juicio médico, o situación compleja. |

---

## 13. Validaciones del Asistente

| ID | Validación |
|----|------------|
| AST-V-001 | Cada asistente debe tener un type válido (general, por-especialidad, por-medico). |
| AST-V-002 | Un asistente "por-especialidad" requiere una especialidad activa asociada dentro de su clínica/sucursal. |
| AST-V-003 | Un asistente "por-medico" requiere un médico activo asociado dentro de su clínica/sucursal. |
| AST-V-004 | El system prompt no puede estar vacío. |
| AST-V-005 | La longitud del mensaje de usuario no excede el límite configurado (4000 caracteres). |
| AST-V-006 | El asistente no responde a solicitudes de diagnóstico, prescripción o precios no autorizados. |
| AST-V-007 | El asistente no accede a conocimiento fuera de su alcance organizacional (organizationId, clinicId, branchId, especialidad, médico). |

---

## 14. Excepciones del Asistente

| ID | Excepción | Manejo |
|----|-----------|--------|
| AST-E-001 | Proveedor de IA no disponible | Mostrar mensaje de error y ofrecer contacto alternativo (correo, teléfono). |
| AST-E-002 | Documento no vectorizable | Notificar al administrador; el asistente no usa ese documento para responder. |
| AST-E-003 | Mensaje de emergencia detectada | Activar flujo de emergencia prioritario: recomendación de atención inmediata, instrucciones de urgencia, escalamiento humano. |
| AST-E-004 | Solicitud de diagnóstico/prescripción | Rechazar amablemente y explicar que el asistente no emite diagnósticos ni prescripciones. |
| AST-E-005 | Asistente especializado inactivo | Redirigir conversación nueva al asistente general de la misma clínica/sucursal. |
| AST-E-006 | Información insuficiente o no confiable | Indicar que no se dispone de la información y ofrecer contactar a la clínica o escalar a atención humana. No inventar respuestas. |
| AST-E-007 | Prompt injection detectada en documento recuperado | Bloquear el uso de ese documento para la respuesta, sanitizar el contenido, notificar al administrador. |

---

## 15. Criterios de Aceptación

| ID | Criterio |
|----|----------|
| AST-C-001 | Existe un asistente general configurado por defecto al inicializar la clínica. |
| AST-C-002 | El asistente puede ser creado, editado, versionado y desactivado por un administrador. |
| AST-C-003 | El asistente rechaza solicitudes de diagnóstico, prescripción y precios no autorizados. |
| AST-C-004 | El asistente no confirma citas; solo genera solicitudes con estado "pendiente" en V1. |
| AST-C-005 | El asistente no revela información de pacientes distintos al usuario en conversación. |
| AST-C-006 | El asistente reconoce lenguaje de emergencia y activa flujo de emergencia prioritario con atención inmediata y escalamiento humano. |
| AST-C-007 | El asistente puede escalar una conversación a atención humana (diferenciado de solicitud de cita). |
| AST-C-008 | Un asistente "por-medico" solo puede asociarse a un médico activo dentro de su clínica/sucursal. |
| AST-C-009 | El proveedor de IA es intercambiable mediante la interfaz compartida en packages/ai. |
| AST-C-010 | El backend aplica filtros de aislamiento por organizationId, clinicId, branchId, especialidad y médico. |
| AST-C-011 | Los cambios de system prompt se versionan y auditan. |
| AST-C-012 | Los datos enviados al proveedor de IA excluyen datos privados de otros pacientes y datos sensibles no relacionados con la consulta. |
| AST-C-013 | Un asistente recién creado está activo por defecto y puede recibir conversaciones según su tipo y alcance. |
| AST-C-014 | Un asistente desactivado no recibe nuevas conversaciones; las conversaciones nuevas se redirigen al asistente general de la misma clínica/sucursal. |

---

## 16. Dependencias

- Módulo G (Base de Conocimiento): provee información estructurada y documentos con aislamiento organizacional.
- Módulo E (Conversaciones): gestiona el historial, estado y ciclo de vida de conversaciones incluidas escaladas.
- Módulo B (Médicos): provee datos de médicos para asistentes "por-medico".
- Módulo C (Especialidades): provee datos de especialidades para asistentes "por-especialidad".
- Módulo H (Solicitudes de Citas): recibe solicitudes recopiladas por el asistente sin confirmación.
- Módulo J (Notificaciones): notifica a recepción cuando hay escalamiento o solicitud de cita.
- Módulo M (Auditoría): registra cambios de system prompt, detecciones de emergencia, accesos al asistente.
- Infraestructura: PostgreSQL + pgvector (búsqueda semántica con filtros), Redis + BullMQ (procesamiento asíncrono), proveedor de IA (OpenAI inicial).

---

**PHASE 01 STATUS: READY FOR HUMAN APPROVAL — BLOCKED FOR PHASE 02**
