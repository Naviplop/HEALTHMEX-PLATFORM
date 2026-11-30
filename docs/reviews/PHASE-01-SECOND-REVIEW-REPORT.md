# PHASE-01 SECOND FUNCTIONAL REVIEW REPORT — Healthmex Platform

**Project:** Healthmex Platform  
**Version:** 1.1  
**Date:** 2026-11-30  
**Status:** Draft — Pending Human Approval  
**Phase:** 01 — Functional Specification (Second Review and Corrections)

---

## 1. Findings (Hallazgos Originales)

### 1.1 USER_ROLES.md

| ID | Hallazgo | Descripción | Severidad |
|----|----------|-------------|-----------|
| H-UR-001 | Falta principio de privilegio mínimo para Recepción | Recepción tenía CRUD sobre pacientes y citas sin restricción de datos sensibles. | Alta |
| H-UR-002 | No se distinguía datos administrativos de datos clínicos sensibles | Todos los datos de paciente se trataban igual sin separación. | Alta |
| H-UR-003 | No se definía información mínima del médico para citas asignadas | El médico podía acceder a más datos de los necesarios. | Alta |
| H-UR-004 | Administrador podía bypassar restricciones | No se aclaraba que el admin no puede bypassar auditoría, seguridad ni privacidad. | Alta |
| H-UR-005 | Visitante no diferenciado de roles autenticados | No se aclaraba que el visitante es anónimo, sin cuenta, con sessionId. | Alta |
| H-UR-006 | Alcance organizacional no definido por nivel | No se definía acceso diferenciado por Organization/Clinic/Branch. | Alta |
| H-UR-007 | No se preservaba explícitamente múltiples clínicas/sucursales futuras | El diseño no afirmaba soporte para crecimiento multiempresa. | Media |

### 1.2 NOTIFICATIONS_SPEC.md

| ID | Hallazgo | Descripción | Severidad |
|----|----------|-------------|-----------|
| H-NTF-001 | Identificadores duplicados y prefijos inconsistentes | Se usaban NTF-C, NTF-T, NTP, NTF-R, NTF-V, NTF-A, NTF-E sin separación clara. | Alta |
| H-NTF-002 | Falta notificación de solicitud recibida al paciente | No existía evento para notificar al paciente que su solicitud está pendiente. | Alta |
| H-NTF-003 | Riesgo de notificación falsa de "confirmada" | El paciente podría recibir "confirmada" cuando solo hay "pendiente". | Alta |
| H-NTF-004 | Datos sensibles en plantillas de correo | Motivos de consulta y datos de contacto podían ir en correo. | Alta |
| H-NTF-005 | No se definía idempotencia ni prevención de duplicados | Las notificaciones podían enviarse duplicadas. | Media |
| H-NTF-006 | No se definía política de reintentos, fallos permanentes | No había manejo de fallos de envío. | Media |
| H-NTF-007 | No se definía estados de notificación en panel | No había estados no leída/leída/archivada con timestamp. | Media |
| H-NTF-008 | Plantilla missing podía enviar genérico no aprobado | No se definía fallo seguro para plantillas faltantes. | Alta |
| H-NTF-009 | No se distinguía transaccional de promocional | No se aclaraba que solo se envían notificaciones transaccionales. | Media |
| H-NTF-010 | Notificaciones para visitantes sin cuenta no definidas | No se aclaraba cómo se notifica a visitantes anónimos. | Media |
| H-NTF-011 | Recordatorios de cita no marcados como fuera de V1 | Podían interpretarse como parte de V1. | Media |
| H-NTF-012 | Envío de correo descrito como atómico | El envío de correo no debía describirse como operación atómica de BD. | Alta |

### 1.3 USER_FLOWS.md

| ID | Hallazgo | Descripción | Severidad |
|----|----------|-------------|-----------|
| H-UF-001 | Contradicción en UFR-001 | Decía que flujos de paciente requieren autenticación excepto cita de visitante, pero no distinguía datos de visitante vs paciente autenticado. | Alta |
| H-UF-002 | No se distinguía datos de visitante de datos de paciente autenticado | Los datos anónimos y autenticados se mezclaban sin distinción. | Alta |
| H-UF-003 | Ciclo de vida de escalamiento incompleto | Solo existía "escalada" sin estados intermedios (Pendiente asignación, Asignado, En proceso, Resuelta). | Alta |
| H-UF-004 | No se definía comportamiento cuando recepción no disponible | Las conversaciones escaladas podían quedar huérfanas. | Media |
| H-UF-005 | Camino de emergencia dependía de IA generativa | La emergencia no tenía respuesta prioritaria independiente. | Alta |
| H-UF-006 | Falta flujo de reprogramación de cita | No existía flujo completo para reprogramar citas confirmadas. | Alta |
| H-UF-007 | Falta flujo de solicitud de más información | Recepción no podía solicitar más información al paciente. | Media |
| H-UF-008 | Perfil público médico vs cuenta autenticada no diferenciados | No se aclaraba la diferencia entre perfil de directorio y cuenta de usuario. | Media |
| H-UF-009 | Relación perfil médico y cuenta de usuario no definida | No se aclaraba si crear perfil médico implica crear cuenta de usuario. | Media |
| H-UF-010 | Flujos sin todos los elementos requeridos | Algunos flujos faltaban precondiciones, postcondiciones, escenarios de fallo o criterios de aceptación. | Media |

### 1.4 ACCEPTANCE_CRITERIA.md

| ID | Hallazgo | Descripción | Severidad |
|----|----------|-------------|-----------|
| H-AC-001 | Criterios no siempre medibles | Algunos criterios eran subjetivos o difíciles de verificar automáticamente. | Alta |
| H-AC-002 | Criterios de carga de archivo no alineados | No se referenciaban formatos aprobados (PDF, TXT, DOCX) ni tamaño (10 MB). | Media |
| H-AC-003 | Edición de horario no alineada con reprogramación | No se referenciaba el contrato de reprogramación de citas. | Media |
| H-AC-004 | Visitante no distinguido de roles autenticados | Los criterios no diferenciaban visitor de paciente autenticado. | Alta |
| H-AC-005 | Cumplimiento legal declarado sin validación | Se declaraba cumplimiento LFPDPPP sin validación legal documentada. | Alta |
| H-AC-006 | Métricas de rendimiento imprecisas | "Menos de 5 segundos" sin percentil ni condiciones de prueba. | Media |
| H-AC-007 | Disponibilidad sin términos medibles | "Disponible en horario de clínica" sin SLA medible. | Media |
| H-AC-008 | Pruebas críticas no identificadas explícitamente | No se listaban pruebas críticas explícitamente. | Media |
| H-AC-009 | Faltan criterios de aceptación transversales | Faltaban criterios para propiedad de visitante, aislamiento de paciente, restricciones de médico, privilegio mínimo de recepción, ciclo de escalamiento, emergencia, idempotencia, fallos de notificación, consistencia de auditoría, reprogramación, solicitud de más información. | Alta |

### 1.4 Hallazgos transversales (cross-document)

| ID | Hallazgo | Descripción | Severidad |
|----|----------|-------------|-----------|
| H-XD-001 | Identificadores de notificación inconsistentes entre documentos | NOTIFICATIONS_SPEC.md usaba prefijos antiguos (NTF-C, NTF-T, NTP) mientras otros documentos podían referenciarlos. | Alta |

---

## 2. Correcciones Aplicadas

### 2.1 USER_ROLES.md — 8 correcciones aplicadas

| Corrección | ID(s) | Descripción |
|------------|-------|-------------|
| C-UR-001 | ROLE-004, matriz de permisos, detalle de rol | Aplicado privilegio mínimo a Recepción: CRUD solo sobre solicitudes y citas de su clínica/sucursal, no puede acceder a información clínica sensible (DAT-002), no puede crear/editar/eliminar médicos, especialidades, asistentes, ni configurar base de conocimiento. |
| C-UR-002 | Nueva sección 2 (DAT-001, DAT-002, DAT-003) | Definida clasificación de datos: DAT-001 (administrativos de paciente), DAT-002 (información clínica sensible), DAT-003 (datos de auditoría). Regla de separación: correo solo con datos no sensibles; información clínica solo en interfaces autenticadas. |
| C-UR-003 | ROLE-003 detalle | Definido acceso mínimo del médico: solo nombre, correo, teléfono y motivo de consulta para citas confirmadas asignadas. No historial clínico completo ni pacientes sin citas asignadas. |
| C-UR-004 | ROLE-005 detalle, RUR-006 | Clarificado: Administrador no puede bypassar inmutabilidad de auditoría, restricciones de seguridad ni restricciones de privacidad. |
| C-UR-005 | ROLE-001, RUS-006, RUS-007, nota sobre Visitor | Clarificado: Visitante no es usuario autenticado, no tiene cuenta, opera con `sessionId`, no puede acceder a solicitudes ajenas, no tiene credenciales. |
| C-UR-006 | Sección 1 (perfil de acceso), RUM-007 | Distinguidos roles autenticados del perfil de acceso anónimo del Visitante. |
| C-UR-007 | RUM-001 a RUM-008 | Definido alcance por Organization/Clinic/Branch sin requerir acceso idéntico en todos los niveles. RUM-007 permite acceso diferenciado por nivel. |
| C-UR-008 | RUM-005, RUM-008 | Preservada posibilidad de múltiples clínicas y sucursales futuras sin cambios mayores al schema. |

### 2.2 NOTIFICATIONS_SPEC.md — 13 correcciones aplicadas

| Corrección | ID(s) | Descripción |
|------------|-------|-------------|
| C-NTF-001 | Toda la sección de identificadores | Adoptados prefijos separados: NTF-CH (canales), NTF-EVT (eventos), NTF-TPL (plantillas), NTF-R (reglas), NTF-V (validaciones), NTF-RT (reintentos), NTF-PS (estados panel), NTF-E (excepciones), NTF-AC (criterios), NTF-A (async). Eliminados prefijos duplicados anteriores. |
| C-NTF-002 | NTF-EVT-001 | Agregada notificación "Solicitud de cita recibida (paciente)" para notificar al paciente que su solicitud está pendiente (no confirmada). |
| C-NTF-003 | NTF-R-008, NTF-AC-011 | Establecido: el paciente nunca recibe notificación de "confirmada" cuando solo existe una solicitud "pendiente". |
| C-NTF-004 | NTF-TPL tabla | Eliminados motivos de consulta, datos de contacto, documentos de identidad y observaciones de recepción de plantillas de correo. Solo datos no sensibles en correo. |
| C-NTF-005 | NTF-R-004, NTF-R-009, NTF-AC-012 | Información sensible permanece exclusivamente en panel seguro o perfil de paciente autenticado. |
| C-NTF-006 | NTF-V-001 a NTF-V-005 | Definida idempotencia: identificador único por evento+destinatario, verificación de duplicados antes de enviar, no se envía "confirmada" si hay "pendiente". |
| C-NTF-007 | NTF-RT-001 a NTF-RT-005 | Definidos: max reintentos (configurable, default 3), backoff (configurable, default exponencial 60s), fallos permanentes (marcados y alertan al admin), valores marcados como decisión de configuración pendiente. |
| C-NTF-008 | NTF-PS-001 a NTF-PS-003 | Definidos estados de panel: No leída, Leída (con timestamp de lectura), Archivada, con destinatario autorizado. |
| C-NTF-009 | NTF-E-003 | Para plantilla missing: falla de forma segura, no envía genérico no aprobado, registra error y alerta al administrador. |
| C-NTF-010 | NTF-R-001, NTF-R-010 | Distinguido transaccional de promocional. No se hacen suposiciones legales no documentadas sobre consentimiento (LFPDPPP pendiente de validación). |
| C-NTF-011 | NTF-R-009, NTF-AC-015 | Visitantes sin cuenta reciben correo si proporcionaron correo al solicitar, pero no tienen acceso al panel. |
| C-NTF-012 | NTF-EVT-008, NTF-AC-014 | Recordatorios de cita explícitamente fuera de V1 a menos que exista requisito aprobado. |
| C-NTF-013 | NTF-R-003, NTF-R-004, NTF-A-003, NTF-AC-008 | Notificación delivery asíncrono. Intención de notificación persistida con transacción de negocio. Envío de correo no es operación atómica de BD. |

### 2.3 USER_FLOWS.md — 10 correcciones aplicadas

| Corrección | ID(s) | Descripción |
|------------|-------|-------------|
| C-UF-001 | UFR-001 | Resuelta contradicción: visitante opera anónimamente con `sessionId` sin autenticación; paciente autenticado requiere cuenta y credenciales. Datos de visitante y paciente autenticado claramente distinguidos. Reclamación de propiedad por correo verificada. |
| C-UF-002 | UF-001 a UF-008 | Distinguidos datos de visitante (sesión anónima, sessionId) de datos de paciente autenticado (perfil de usuario). Cada flujo especifica si es visitante o paciente autenticado. |
| C-UF-003 | UF-006, UF-007, UFR-007 | Ciclo de vida de escalamiento completo: Solicitado → Pendiente asignación → Asignado → En proceso → Resuelta/Cerrada. Ajustado a contrato de conversación existente. |
| C-UF-004 | UF-006, UF-007, UFR-008 | Si recepción no disponible, conversación permanece en "Pendiente asignación" hasta que un recepcionista la asigne. |
| C-UF-005 | UF-006, UF-007, UFR-008, ASSISTANT_SPEC.md AST-EM | Camino de emergencia independiente: respuesta prioritaria inmediata, no depende exclusivamente de IA generativa ni de aceptación del usuario. Incluye instrucciones de atención inmediata y escalamiento humano. |
| C-UF-006 | UF-011 | Agregado flujo completo de reprogramación de cita confirmada: recepción/administrador selecciona cita confirmada, asigna nueva fecha y hora, estado pasa a "reprogramada", notificación al paciente, registro de auditoría atómico. |
| C-UF-007 | UF-012 | Agregado flujo de solicitud de más información: recepción solicita info adicional, paciente/visitante la proporciona asociando número de referencia, solicitud permanece en "pendiente" hasta decisión definitiva. |
| C-UF-008 | UF-003 | Clarificado: perfil público del médico (directorio, sin autenticación) vs cuenta de usuario autenticada del médico (ver citas asignadas, requiere credenciales). |
| C-UF-009 | UF-016 | Definida relación: perfil de médico en directorio es independiente de cuenta de usuario. Asociación no inventa credenciales ni identidad. |
| C-UF-010 | Todos los flujos UF-001 a UF-016 | Cada flujo tiene: actor, precondiciones, pasos, postcondiciones, escenarios de fallo y criterios de aceptación testables. |

### 2.4 ACCEPTANCE_CRITERIA.md — 9 correcciones aplicadas

| Corrección | ID(s) | Descripción |
|------------|-------|-------------|
| C-AC-001 | Todos los criterios | Hechos medibles y testables (códigos HTTP, tiempos, porcentajes, condiciones de prueba específicas). |
| C-AC-002 | RF-KB-003, RF-KB-004 | Alineados con formatos aprobados: PDF, TXT, DOCX (valor por defecto), tamaño máximo 10 MB (valor por defecto). |
| C-AC-003 | RF-SCH-002, AC-APPT-001 | Alineada edición de horario con contrato de reprogramación: estado "reprogramada", nueva fecha y hora, notificación. |
| C-AC-004 | RF-CON-002, RF-CON-008, RF-USR-006, RF-APPT-009, RF-APPT-010 | Visitante distinguido de roles autenticados en criterios específicos. |
| C-AC-005 | RNF-PRV-001 | Declaración de cumplimiento LFPDPPP marcada como pendiente de validación legal documentada antes de producción. No se declara cumplimiento sin validación. |
| C-AC-006 | RNF-PERF-001, RNF-PERF-002 | Métricas precisas: p95, 100 solicitudes consecutivas, entorno de pruebas controlado, Lighthouse para carga del sitio. |
| C-AC-007 | RNF-AVL-001 | Disponibilidad en términos medibles: uptime mensual >= 99.5% (pendiente de confirmación del responsable para producción). |
| C-AC-008 | TEST-CRIT-001 a TEST-CRIT-010 | Pruebas críticas identificadas explícitamente: aislamiento visitante, aislamiento paciente, asistente no confirma, no notificación falsa de confirmación, auditoría inmutable, filtros de aislamiento, idempotencia, plantilla missing, emergencia, reprogramación. |
| C-AC-009 | AC-SEC-001 a AC-SEC-006, AC-ESC-001 a AC-ESC-004, AC-NTF-001 a AC-NTF-005, AC-APPT-001, AC-APPT-002 | Agregados criterios para: protección de propiedad de visitante, aislamiento de datos de pacientes, restricciones de acceso del médico, privilegio mínimo de recepción, ciclo de vida de escalamiento, respuesta de emergencia, idempotencia de notificaciones, manejo de fallos de notificación, consistencia de auditoría, reprogramación de citas, solicitud de información adicional. |

---

## 3. Identificadores Modificados

### NOTIFICATIONS_SPEC.md (cambio de prefijos)

| Prefijo Anterior | Nuevo Prefijo | Uso |
|-----------------|---------------|-----|
| NTF-C-001, NTF-C-002 | NTF-CH-001, NTF-CH-002 | Canales de notificación |
| NTF-T-001 a NTF-T-006 | NTF-EVT-001 a NTF-EVT-008 | Eventos y tipos de notificación |
| NTP-001 a NTP-006 | NTF-TPL-001 a NTF-TPL-007 | Plantillas de notificación |
| NTF-R-001 a NTF-R-007 | NTF-R-001 a NTF-R-010 | Reglas de negocio |
| NTF-V-001 a NTF-V-003 | NTF-V-001 a NTF-V-005 | Validaciones |
| NTF-A-001 a NTF-A-003 | NTF-A-001 a NTF-A-003 | Procesamiento asíncrono (mismo, contenido actualizado) |
| NTF-E-001 a NTF-E-003 | NTF-E-001 a NTF-E-005 | Excepciones |
| NTF-C-001 a NTF-C-006 | NTF-AC-001 a NTF-AC-015 | Criterios de aceptación |

### Nuevos identificadores en USER_ROLES.md

| ID | Descripción |
|----|-------------|
| DAT-001, DAT-002, DAT-003 | Clasificación de datos (administrativos, clínicos sensibles, auditoría) |
| RUR-006 | Administrador no bypassa auditoría/seguridad/privacidad |
| RUM-007 | Alcance diferenciado por nivel organizacional |
| RUM-008 | Soporte futuro múltiples clínicas/sucursales |
| RUS-006, RUS-007 | Sesiones anónimas de visitante |

### Nuevos identificadores en USER_FLOWS.md

| ID | Descripción |
|----|-------------|
| UF-006 a UF-016 | Nuevos flujos (escalamiento visitante, escalamiento paciente, abandono, recepción recibe, confirma, reprograma, solicita más info, asistente, documentos, médico, relación médico-cuenta) |
| UFR-006 a UFR-009 | Nuevas reglas comunes (notificación falsa de confirmación, ciclo de vida escalamiento, emergencia independiente, recepción no disponible) |

### Nuevos identificadores en ACCEPTANCE_CRITERIA.md

| ID | Descripción |
|----|-------------|
| RF-AST-013, RF-AST-014 | Filtros de aislamiento, versionado de system prompts |
| RF-CON-002, RF-CON-003, RF-CON-004, RF-CON-005, RF-CON-006, RF-CON-007, RF-CON-008 | Conversaciones (visitante anónimo, sessionId, ciclo de vida, abandono) |
| RF-APPT-009 a RF-APPT-016 | Citas (sessionId, propiedad, especialidad sin médico, sin fecha, reprogramación, cancelación, concurrencia) |
| RF-NTF-001 a RF-NTF-015 | Notificaciones con nuevos prefijos de evento |
| RF-ADM-006, RF-ADM-007 | Admin no bypassa auditoría, admin no bypassa seguridad/privacidad |
| RF-USR-006, RF-USR-007 | Visitante no autenticado, alcance organizacional por nivel |
| RF-AUD-004 | Auditoría para acciones sensibles |
| AC-SEC-001 a AC-SEC-006 | Seguridad transversal |
| AC-ESC-001 a AC-ESC-004 | Escalamiento y emergencias |
| AC-NTF-001 a AC-NTF-005 | Notificaciones |
| AC-APPT-001, AC-APPT-002 | Citas (reprogramación, solicitud de info) |
| TEST-CRIT-001 a TEST-CRIT-010 | Pruebas críticas |

---

## 4. Matriz de Validación Cruzada

| Validación | Resultado | Evidencia |
|------------|-----------|-----------|
| V1 confirmación manual de citas por Recepción/Administrador | PASADO | APPOINTMENTS_SPEC.md APPT-R-006, APPT-R-014; ACCEPTANCE_CRITERIA.md RF-APPT-002, AC-SEC-003, AC-SEC-004; USER_FLOWS.md UFR-002, UFR-005; ASSISTANT_SPEC.md AST-R-007, AST-C-004; FUNCTIONAL_SPEC.md RF-AST-001, RF-APPT-001 |
| El asistente no confirma citas | PASADO | AST-R-007, AST-F-004, AST-C-004; RF-AST-008, RF-APPT-002; TEST-CRIT-003 |
| No reserva automática ni disponibilidad automática en V1 | PASADO | APPT-R-001, APPT-R-014; RF-SCH-003, RF-SCH-004; APPT-C-014; TEST-CRIT (implícito) |
| Solicitud por especialidad sin médico permitida | PASADO | APPT-CASE-001; RF-APPT-011; AC-APPT (implícito en rescheduling) |
| Reprogramamiento coincide con APPOINTMENTS_SPEC | PASADO | APPT-F-007; UF-011; RF-APPT-013; AC-APPT-001 |
| Datos sensibles no expuestos por correo | PASADO | APPT-DATA-005 a APPT-DATA-008; NTF-TPL (sin datos sensibles); NTF-R-008; RF-NTF-012; AC-NTF |
| Anónimos/visitantes con propiedad segura (sessionId) | PASADO | APPT-OWN-001 a APPT-OWN-004; RF-CON-002, RF-CON-003, RF-CON-004; sessionId en 6 documentos |
| Aislamiento Organization/Clinic/Branch consistente | PASADO | RF-GBL-001; RUM-001 a RUM-008; AST-BF-001 a AST-BF-003; RF-AST-013; TEST-CRIT-006 |
| Notificaciones async, intención persistida, correo no atómico | PASADO | NTF-R-003, NTF-R-004, NTF-A-003; RF-NTF-008 |
| Registros de auditoría inmutables | PASADO | RF-AUD-001, RF-AUD-002, RF-AUD-004; AC-SEC-005; TEST-CRIT-005 |
| No funcionalidad no documentada introducida | PASADO | Revisión completa de todos los documentos |
| Identificadores únicos sin duplicados | PASADO | Revisión de todos los prefijos (RF-, AST-, APPT-, CON-, DATA-, CASE-, OWN-, KB-, BF-, VP-, EM-, NTF-CH, NTF-EVT, NTF-TPL, NTF-R, NTF-V, NTF-RT, NTF-PS, NTF-E, NTF-AC, NTF-A, AC-, TEST-CRIT-, RNF-, RUR-, RUM-, RUS-, UFR-) |
| Ningún dato de Healthmex inventado | PASADO | No hay nombres de médicos, especialidades, direcciones, RFC, horarios, costos, credenciales |
| Decisiones PHASE 00 respetadas | PASADO | Monorepo, pnpm, Turborepo, NestJS, Next.js, TypeScript, PostgreSQL, pgvector, Redis, Prisma, Docker Compose, OpenAI inicial, monolito modular, multitenancy desde inicio, Git obligatorio, RFC no RUC, México, no HIPAA automático |

---

## 5. Decisiones que Siguen Pendientes

Todas las 22 preguntas de `docs/OPEN_QUESTIONS.md` siguen pendientes de respuesta por el responsable del proyecto. Ninguna se ha resuelto.

**Por categoría:**

| Categoría | Cantidad | IDs |
|-----------|----------|-----|
| Bloqueante Diseño Técnico | 0 | — |
| Configuración de Clínica | 9 | OQ-001 a OQ-006, OQ-017 a OQ-019 |
| Operación en Producción | 9 | OQ-007 a OQ-011, OQ-014 a OQ-016, OQ-022 |
| Mejora Futura | 4 | OQ-012, OQ-013, OQ-020, OQ-021 |

**Decisiones de configuración pendientes (valores por defecto propuestos, requieren aprobación):**
- Tiempo de inactividad para abandono de conversación: 30 minutos (propuesto)
- Tamaño máximo de documento: 10 MB (propuesto)
- Tipos de archivo permitidos: PDF, TXT, DOCX (propuesto)
- Máximo reintentos de notificación: 3 (propuesto)
- Backoff de notificación: exponencial, inicio 60s (propuesto)
- Uptime mensual objetivo: 99.5% (propuesto)

---

## 6. Riesgos Restantes antes de Phase 02

| Riesgo | Descripción | Severidad | Mitigación |
|--------|-------------|-----------|------------|
| Datos de clínica no definidos | Nombre, RFC, dirección, horarios, especialidades, médicos no provistos | Alta | Configurar desde panel administrativo una vez desplegado (no bloquea diseño) |
| Credenciales SMTP no definidas | Proveedor y credenciales de correo no configurados | Alta | Configurar mediante secretos y variables de entorno antes de producción |
| Proveedor de IA no confirmado | OpenAI es candidato inicial, sujeto a revisión de privacidad | Alta | Interfaz intercambiable en packages/ai permite cambiar proveedor |
| Legislación mexicana no validada | LFPDPPP y consentimiento de datos sensibles requieren revisión legal | Alta | Validar antes de procesar datos reales en producción |
| Valores de configuración no aprobados | Tiempos de inactividad, reintentos, SLA son propuestos, no aprobados | Media | Obtener aprobación del responsable antes de producción |

---

## 7. Archivos Modificados

| Archivo | Acción |
|---------|--------|
| `docs/USER_ROLES.md` | Reescrito completamente (versión 1.1) — 8 correcciones aplicadas |
| `docs/NOTIFICATIONS_SPEC.md` | Reescrito completamente (versión 1.1) — 13 correcciones aplicadas |
| `docs/USER_FLOWS.md` | Reescrito completamente (versión 1.1) — 10 correcciones aplicadas |
| `docs/ACCEPTANCE_CRITERIA.md` | Reescrito completamente (versión 1.1) — 9 correcciones aplicadas |
| `docs/reviews/PHASE-01-SECOND-REVIEW-REPORT.md` | Creado (este documento) |

**Archivos no modificados (revisados para consistencia):**
- `docs/FUNCTIONAL_SPEC.md`
- `docs/ASSISTANT_SPEC.md`
- `docs/APPOINTMENTS_SPEC.md`
- `docs/OPEN_QUESTIONS.md`
- `docs/PROJECT-DECISIONS.md`
- `docs/PHASE-00-ENVIRONMENT-AUDIT.md`
- `docs/reviews/PHASE-01-FUNCTIONAL-REVIEW-REPORT.md`

---

## 8. Declaración de Alcance

**No se ha creado código de aplicación.**  
**No se han creado esquemas de base de datos ni modelos Prisma.**  
**No se han instalado dependencias.**  
**No se ha ejecutado el scaffold del monorepo.**  
**No se han implementado APIs.**  
**No se ha comenzado Phase 02.**  
**No se ha inventado información de Healthmex (médicos, especialidades, precios, credenciales, horarios, direcciones).**  
**No se han eliminado requisitos existentes sin justificación documentada.**

Todas las correcciones se limitan exclusivamente a documentación de especificación funcional en Phase 01.

---

**PHASE 01 SECOND REVIEW: READY FOR HUMAN APPROVAL**

Esperando aprobación humana explícita. No continuar automáticamente a Phase 02.
