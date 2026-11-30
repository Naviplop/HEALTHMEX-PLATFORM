# USER ROLES — Healthmex Platform

**Project:** Healthmex Platform  
**Version:** 1.1  
**Date:** 2026-11-30  
**Status:** Draft — Pending Review (Post-Correction)  
**Phase:** 01 — Functional Specification

---

## 1. Roles Definidos

| ID | Rol | Descripción | Perfil de acceso | Puede autenticarse |
|----|-----|-------------|------------------|-------------------|
| ROLE-001 | Visitante | Usuario no autenticado que navega el sitio público y usa el asistente de forma anónima mediante sesión anónima. | Público, anónimo | No |
| ROLE-002 | Paciente | Usuario registrado y autenticado. Puede solicitar citas, ver sus propias solicitudes y mantener conversaciones con el asistente. | Propios datos personales | Sí |
| ROLE-003 | Médico | Profesional de la salud con perfil en el directorio y cuenta de usuario autenticada. Puede ver citas confirmadas asignadas (vista de lectura limitada). | Propio perfil y citas asignadas | Sí |
| ROLE-004 | Recepción | Personal de la clínica que gestiona solicitudes de citas, confirma, rechaza y asigna horarios. Acceso con privilegio mínimo a datos de la clínica. | Solicitudes y citas de la clínica/sucursal | Sí |
| ROLE-005 | Administrador | Usuario con permisos administrativos amplios. Gestiona médicos, especialidades, asistentes, usuarios, documentos de conocimiento y configuración de la clínica. No puede bypassar inmutabilidad de auditoría, restricciones de seguridad ni restricciones de privacidad. | Toda la organización/clínica/sucursal asignada | Sí |

**Nota sobre Visitor vs roles autenticados:** El Visitante no es un rol de usuario autenticado. No tiene cuenta, no se almacena como usuario en el sistema y no puede acceder a funcionalidades que requieran autenticación. El Visitante opera bajo una sesión anónima identificada por `sessionId`. Los roles autenticados (Paciente, Médico, Recepción, Administrador) requieren cuenta de usuario y credenciales válidas.

---

## 2. Clasificación de Datos

| ID | Categoría de datos | Descripción | Ejemplos | Quién puede acceder |
|----|-------------------|-------------|----------|-------------------|
| DAT-001 | Datos administrativos de paciente | Información de registro y contacto necesaria para operar la cita. | Nombre, correo, teléfono, fecha de nacimiento, documento de identidad. | Paciente (propio), Recepción (clínica), Administrador (clínica) |
| DAT-002 | Información clínica sensible | Motivos de consulta, diagnósticos, notas clínicas, historial clínico asociado a citas. | Paciente (propio), Médico (citas asignadas, mínimo necesario), Sistema clínico externo (solo lectura) | Recepción NO puede leer ni escribir notas clínicas ni historial médico; solo gestiona observaciones administrativas de citas (ver DAT-001 y APPT-FIELD-009/APPT-FIELD-010). |
| DAT-003 | Datos de auditoría | Registros inmutables de acciones sensibles. | Timestamp, usuario, acción, entidad afectada. | Administrador (lectura completa), Recepción (lectura de su clínica) |

**Regla de separación:** Los datos administrativos (DAT-001) se distinguen de la información clínica sensible (DAT-002). Las observaciones administrativas de recepción (gestionar la cita: confirmar, rechazar, reprogramar, cancelar) son diferentes de las notas clínicas (diagnósticos, historial médico). El correo electrónico de notificación solo puede contener datos administrativos no sensibles. La información clínica sensible permanece exclusivamente en interfaces autenticadas y autorizadas. La recepción puede escribir observaciones administrativas de citas pero no puede leer ni escribir notas clínicas ni historial médico.

---

## 3. Matriz de Permisos por Módulo

| Módulo | Visitante | Paciente | Médico | Recepción | Administrador |
|--------|-----------|----------|--------|-----------|---------------|
| **A. Sitio Público** | Leer | Leer | Leer | Leer | Leer |
| **B. Médicos** | Leer (directorio público) | Leer (directorio público) | Leer (propio perfil) | Leer (todos de la clínica) | CRUD completo |
| **C. Especialidades** | Leer | Leer | Leer | Leer | CRUD completo |
| **D. Asistentes Virtuales** | Usar (general, anónimo) | Usar (general + propio) | Usar (general + asignado) | Usar (general) | CRUD completo |
| **E. Conversaciones** | Usar (anonima, sessionId) | Usar (autenticada + historial propio) | No aplica | No aplica | Lectura de todas (su alcance organizacional) |
| **F. Pacientes** | No aplica | CRUD (propio, datos administrativos) | Lectura (mínimo necesario para citas asignadas) | CRUD (datos administrativos de la clínica) | CRUD completo |
| **G. Base de Conocimiento** | No aplica | No aplica | No aplica | Lectura | CRUD completo |
| **H. Solicitudes de Citas** | Crear (anonima, sessionId) | Crear y leer (propio) | Leer (asignadas, vista de lectura) | CRUD (todos de la clínica/sucursal) | CRUD completo |
| **I. Agenda** | No aplica | No aplica | Leer (propia, solo lectura) | CRUD (todos de la clínica/sucursal) | Lectura |
| **J. Notificaciones** | Recibir (panel, si deja correo) | Recibir (propio, correo + panel) | Recibir (propio, correo + panel) | Recibir (alertas de clínica, panel) | Recibir (alertas de clínica, panel) |
| **K. Administración** | No aplica | No aplica | No aplica | Gestión de citas (confirmar, rechazar, reprogramar, cancelar) | Gestión completa (excluye bypass de auditoría) |
| **L. Usuarios y Permisos** | No aplica | Gestión (propio perfil) | Gestión (propio perfil) | No aplica | CRUD completo (no puede bypassar auditoría) |
| **M. Auditoría** | No aplica | No aplica | No aplica | Lectura (su clínica/sucursal) | Lectura completa (sin modificación ni eliminación) |

**Leyenda:**
- CRUD: Crear, Leer, Actualizar, Eliminar
- Lectura: Solo ver
- Usar: Interactuar sin modificar configuración
- Mínimo necesario: Solo los datos estrictamente requeridos para la función asignada

---

## 4. Detalle de Permisos por Rol

### ROLE-001 — Visitante (perfil anónimo, no autenticado)
- Navegar el sitio institucional público sin autenticación.
- Ver directorio público de médicos y especialidades.
- Usar el asistente virtual general de forma anónima mediante `sessionId`.
- Solicitar citas como visitante (debe proporcionar correo para contacto; recibe `sessionId` para propiedad de la solicitud).
- **No tiene acceso a panel ni a datos personales almacenados.**
- **No puede consultar, modificar o cancelar solicitudes de otros visitantes.**
- **No tiene cuenta de usuario ni credenciales.**

### ROLE-002 — Paciente (autenticado)
- Registrarse e iniciar sesión con credenciales.
- Ver y editar su propio perfil (datos administrativos DAT-001).
- Solicitar citas y ver el estado de sus propias solicitudes.
- Iniciar conversaciones con el asistente (historial asociado a su perfil de usuario autenticado).
- Recibir notificaciones por correo y panel sobre sus citas.
- **No puede ver información de otros pacientes.**
- **No puede acceder al panel administrativo.**
- **No puede ver información clínica sensible de citas no asignadas a él.**

### ROLE-003 — Médico (autenticado)
- Iniciar sesión con credenciales de cuenta de usuario.
- Ver su propio perfil en el directorio público.
- Ver las citas confirmadas asignadas a él (vista de lectura).
- **Acceso mínimo a datos del paciente:** solo nombre, correo, teléfono y motivo de consulta para citas confirmadas asignadas a él. No puede acceder a historial clínico completo ni a datos de pacientes sin citas asignadas.
- No puede crear, editar ni eliminar citas.
- No puede acceder al panel de administración completo.
- No puede ver información de pacientes que no tengan citas confirmadas con él.

### ROLE-004 — Recepción (autenticado, privilegio mínimo)
- Iniciar sesión con credenciales de cuenta de usuario.
- Ver todas las solicitudes de citas de la clínica/sucursal asignada.
- Confirmar y rechazar solicitudes de citas.
- Asignar fecha y hora a citas confirmadas (agenda manual).
- Reprogramar y cancelar citas confirmadas.
- Ver la agenda de citas de la clínica/sucursal.
- Gestionar datos administrativos de perfiles de pacientes (crear, editar DAT-001). **No puede acceder a información clínica sensible (DAT-002) salvo lo estrictamente necesario para gestionar la cita.**
- **No puede crear, editar ni eliminar médicos, especialidades ni asistentes.**
- **No puede configurar la base de conocimiento ni la configuración de la clínica.**
- **No puede bypassar inmutabilidad de auditoría, restricciones de seguridad ni restricciones de privacidad.**

### ROLE-005 — Administrador (autenticado, permisos amplios con restricciones)
- Iniciar sesión con credenciales de cuenta de usuario.
- Acceso al panel de administración.
- Crear, editar y desactivar médicos, especialidades y asistentes virtuales.
- Gestionar usuarios y roles (incluyendo recepcionistas).
- Cargar y gestionar documentos de la base de conocimiento.
- Configurar la clínica (horarios, información institucional, proveedor de IA).
- Consultar registros de auditoría completos (solo lectura).
- Ver todas las solicitudes de citas y conversaciones de su alcance organizacional.
- **No puede eliminar registros de auditoría (solo lectura).**
- **No puede bypassar inmutabilidad de auditoría, restricciones de seguridad ni restricciones de privacidad.**
- **No puede acceder a datos de otra organización, clínica o sucursal sin el alcance correspondiente.**

---

## 5. Reglas de Asignación de Roles

| ID | Regla |
|----|-------|
| RUR-001 | Un usuario autenticado tiene exactamente un rol activo por organización y clínica. |
| RUR-002 | El rol de Visitante no requiere autenticación y no se almacena como usuario. |
| RUR-003 | Solo un Administrador puede asignar o cambiar el rol de otro usuario. |
| RUR-004 | Un Paciente que también trabaja en la clínica (ej. como recepción) requiere dos cuentas separadas o un rol elevado explícito. |
| RUR-005 | Un Médico no puede tener rol de Recepción simultáneamente en la misma clínica. |
| RUR-006 | Un Administrador no puede usar sus permisos para bypassar la inmutabilidad de auditoría, restricciones de seguridad o restricciones de privacidad. |
| RUR-007 | La asignación de rol se realiza por nivel organizacional (organizationId, clinicId, branchId). Un Administrador puede asignar un rol de Recepción a nivel de clínica sin otorgar acceso a nivel de organización, o a una sucursal específica sin acceso a toda la clínica. El alcance se verifica en cada acción. |

---

## 6. Alcance por Nivel Organizacional (Organization / Clinic / Branch)

| ID | Regla |
|----|-------|
| RUM-001 | Cada usuario autenticado pertenece a una organización identificada por `organizationId`. |
| RUM-002 | Cada clínica pertenece a una organización identificada por `clinicId` y `organizationId`. |
| RUM-003 | Cada sucursal pertenece a una clínica identificada por `branchId`, `clinicId` y `organizationId`. |
| RUM-004 | Un usuario no puede acceder a datos de otra organización, clínica o sucursal. El alcance se verifica en cada acción. |
| RUM-005 | Inicialmente existe una sola organización, una sola clínica y una sola sucursal; la estructura debe soportar múltiples sin cambios de schema mayores. |
| RUM-006 | No se usa exclusivamente `clinicId` para el aislamiento; se deben considerar los tres niveles (organization, clinic, branch) según la pertenencia real de cada entidad. |
| RUM-007 | El alcance de un usuario puede variar por nivel: un usuario puede tener acceso a nivel de clínica pero no a nivel de organización, o a una sucursal específica pero no a toda la clínica. No se requiere acceso idéntico en todos los niveles. |
| RUM-008 | El diseño preserva la posibilidad de múltiples clínicas y sucursales en el futuro sin cambios mayores al modelo de datos. |

---

## 7. Reglas de Sesión y Acceso

| ID | Regla |
|----|-------|
| RUS-001 | La sesión de usuario autenticado expira tras un período de inactividad configurable (valor por defecto: 30 minutos). |
| RUS-002 | Tras N intentos fallidos de inicio de sesión (valor por defecto: 5), la cuenta se bloquea temporalmente (valor por defecto: 15 minutos). |
| RUS-003 | El cierre de sesión invalida el token de autenticación inmediatamente. |
| RUS-004 | Los endpoints del panel administrativo requieren rol de Administrador o Recepción autenticado. |
| RUS-005 | Los endpoints de datos de pacientes requieren autenticación y verificación de propiedad (el paciente solo ve sus propios datos). |
| RUS-006 | Las sesiones anónimas de Visitante se identifican mediante `sessionId` generado de forma segura. El `sessionId` expira tras inactividad configurable. |
| RUS-007 | Un visitante no puede acceder a solicitudes o conversaciones de otros visitantes, incluso conociendo el número de referencia. |

---

**PHASE 01 STATUS: READY FOR HUMAN APPROVAL — BLOCKED FOR PHASE 02**
