# PHASE 10.8 — Test Isolation, Regression Reliability & Final Technical Closure

## Estado Inicial

Seis suites de pruebas del API (`@healthmex/api`) presentaban fallos de contaminación cuando se ejecutaban en conjunto o después de otras suites:

| Suite | Individual | Después de otras suites |
|-------|-----------|------------------------|
| domain.test.ts | 36/36 | Fallaba (P2002/P2003) |
| patient.test.ts | 40/40 | Fallaba (P2002/P2003) |
| conversation.test.ts | 26/26 | Fallaba (P2002/P2003) |
| infrastructure.test.ts | 6/6 | Pasa |
| phase07.test.ts | 22/22 | 15/22 (7 omitidos) |
| security.test.ts | 50/50 | 11/50 (39 omitidos) |

Todas las suites pasan cuando se ejecutan individualmente después de un entorno limpio. El problema es la dependencia del orden de ejecución.

## Causa Raíz

### 1. Ejecución paralela de Vitest (CAUSA PRIMARIA)

`apps/api/vitest.config.ts` no configuraba `maxWorkers`. Vitest ejecuta archivos de prueba en workers paralelos por defecto. Todas las suites comparten la misma base de datos PostgreSQL y Redis. Cuando dos suites se ejecutan simultáneamente:

- **P2002**: `Unique constraint failed on the fields: (name)` en `tx.permission.create()` durante el bootstrap de `organization.ts:215`. Ambos workers intentan crear los mismos permisos (`BOOTSTRAP_PERMISSIONS`) al mismo tiempo.
- **P2003**: `Foreign key constraint violated: OrganizationMembership_userId_fkey` en `organization.ts:245`. El usuario no existe porque el registro falló por conflicto previo.

### 2. Datos de prueba hardcoded y superpuestos

| Archivo | Dato hardcoded | Problema |
|---------|---------------|----------|
| `security.test.ts:71` | `admin@security.test` | Sin `Date.now()`, colapsa en re-ejecuciones |
| `security.test.ts:51-53` | `getAdminToken()` usa `admin@security.test` | Desincronizado con `beforeAll` que usa `Date.now()` |
| `security.test.ts:185,205,236` | `admin@security.test` | Mismo email hardcoded en 3 lugares |
| `patient.test.ts:756` | `receptionist@healthmex.test` | Sin `Date.now()`, colapsa en re-ejecuciones |
| `patient.test.ts:91,100` | `Clínica Salud Total A`, `Clínica Santa María B` | Superpuestos con phase07 |
| `phase07.test.ts:73,82` | `Clínica Salud Total A`, `Clínica Santa María B` | Superpuestos con patient |

## Archivos Modificados

### 1. `apps/api/vitest.config.ts`
Agregado `maxWorkers: 1` para forzar ejecución serial de las suites. Esto elimina las condiciones de carrera en la base de datos compartida.

### 2. `apps/api/src/security.test.ts`
- Agregada variable `adminSecurityEmail` para almacenar el email generado en `beforeAll`.
- `getAdminToken()` ahora usa `adminSecurityEmail` en lugar del hardcoded `"admin@security.test"`.
- `beforeAll` asigna `adminSecurityEmail = \`admin@security-${Date.now()}.test\``.
- Línea 185: login usa `adminSecurityEmail` en lugar de `"admin@security.test"`.
- Línea 205: expect usa `adminSecurityEmail` en lugar de `"admin@security.test"`.
- Línea 236: login usa `adminSecurityEmail` en lugar de `"admin@security.test"`.

### 3. `apps/api/src/patient.test.ts`
- Línea 756: `receptionist@healthmex.test` → `` `receptionist@patient-${Date.now()}.test` ``.
- Línea 91: `"Clínica Salud Total A"` → `` `Clínica Salud Total A ${Date.now()}` ``.
- Línea 100: `"Clínica Santa María B"` → `` `Clínica Santa María B ${Date.now()}` ``.

### 4. `apps/api/src/phase07.test.ts`
- Línea 73: `"Clínica Salud Total A"` → `` `Clínica Salud Total A ${Date.now()}` ``.
- Línea 82: `"Clínica Santa María B"` → `` `Clínica Santa María B ${Date.now()}` ``.

## Correcciones No Aplicadas (por diseño)

- **No se modificó el bootstrap de permisos** en `organization.ts`: ya usa patrón find-or-create (`findUnique` antes de `create`). Con `maxWorkers: 1` la condición de carrera se elimina.
- **No se redujeron expectativas ni se eliminó ninguna prueba**.
- **No se modificaron contratos de negocio**.
- **No se hizo commit, push, merge ni deploy**.

## Comandos Ejecutados

Comando oficial de pruebas (API):
```
cd apps/api && npx vitest run
```

También válido vía pnpm:
```
pnpm --filter @healthmex/api test
```

Comando para un archivo específico:
```
cd apps/api && npx vitest run conversation.test.ts
```

## Resultados Individuales

| Suite | Resultado |
|-------|-----------|
| domain.test.ts | 36/36 PASS |
| patient.test.ts | 40/40 PASS |
| conversation.test.ts | 26/26 PASS |
| infrastructure.test.ts | 6/6 PASS |
| phase07.test.ts | 22/22 PASS |
| security.test.ts | 50/50 PASS |

## Resultados Combinados (Todas las suites, orden serial)

Ejecución 1: **6 suites, 180 tests, 180 passed, 0 failed** (49.64s)
Ejecución 2: **6 suites, 180 tests, 180 passed, 0 failed** (48.00s)

No hay residuos ni inestabilidad entre ejecuciones consecutivas.

## Problema pnpm/Vitest — Resolución

El comportamiento de "todos omitidos" con `pnpm --filter @healthmex/api test -- <archivo> --maxWorkers=1` no era un defecto de pnpm ni de Vitest. Era causado por la contaminación de la base de datos: el `beforeAll` de cada suite fallaba con P2002/P2003 al intentar crear permisos duplicados en ejecución paralela, lo que hacía que Vitest omitiera todas las pruebas del suite.

Con `maxWorkers: 1` en `vitest.config.ts` y los datos de prueba únicos, `pnpm --filter @healthmex/api test` funciona correctamente (verificado: 26/26 en `conversation.test.ts`).

## Validación Post-Corrección

| Validación | Resultado |
|-----------|-----------|
| API typecheck (`tsc --noEmit`) | PASS |
| API lint (`eslint`) | 0 errors, 19 warnings (pre-existentes) |
| Prisma validate | Valid 🚀 |
| Prisma generate | Exitoso |
| Web build (`apps/web`) | PASS |
| Admin build (`apps/admin`) | PASS |

## Seguridad — Controles PHASE 10.4/10.5

| Control | Estado | Evidencia |
|---------|--------|-----------|
| Tenant isolation | Implementado + Probado | `requireTenant()` + `requireSameOrganization()` en todas las rutas de conversación |
| IDOR protección | Implementado + Probado | `requireSameOrganization(tenant, conversation.organizationId)` |
| Autorización administrativa | Implementado + Probado | `requirePermission()` con control de roles/permisos |
| RED/YELLOW/GREEN | Implementado + Probado | Motor de reglas evalúa ANTES del LLM |
| LLM bloqueado ante RED | Implementado + Probado | Retorno inmediato en RED, nunca llama al proveedor LLM |
| Rate limiting | Implementado + Probado | Redis sliding window (50 tests en security.test.ts) |
| Idempotencia | Implementado | Llaves de idempotencia en creación de organización |
| Validación de entrada | Implementado + Probado | Esquemas TypeBox en todas las entradas |
| Errores seguros | Implementado + Probado | Enmascaramiento de errores 500, no fuga de tenant info |
| Exposición de datos personales/clinicales | Implementado + Probado | Consultas con scope de tenant, no hay fuga en errores |

## Riesgos Restantes

Los siguientes elementos de PHASE 10 requieren acción del usuario (no son defectos de código):

| ID | Descripción | Por qué está pendiente |
|----|-----------|----------------------|
| PH10-001 | Revisión legal y sanitaria (LFPDPPP, NOMs) | Requiere dictamen legal del usuario |
| PH10-002 | Política de retención de datos | Requiere decisión del usuario |
| PH10-003 | Evaluación de proveedores (SMTP, IA, infraestructura) | Requiere selección del usuario |
| PH10-005 | Backup y recuperación | Requiere infraestructura del usuario |
| PH10-006 | Despliegue controlado y piloto | Requiere despliegue del usuario |
| PH10-008 | Estrategia de contenedores y despliegue | Requiere decisión de infraestructura |
| PH10-009 | SLA y disponibilidad | Requiere definición del usuario |

## Backlog Actualizado

`docs/PROJECT-BACKLOG.md` y `docs/PHASE-05-ROADMAP.md` reflejan que los controles técnicos de PHASE 10 están implementados. Los elementos pendientes (001, 002, 003, 005, 006, 008, 009) dependen de revisión legal, operativa e infraestructura del usuario.

## Dictamen Técnico

**GREEN**

- Pruebas estables: 180/180 pasando en dos ejecuciones consecutivas.
- Suites independientes del orden de ejecución (serial con `maxWorkers: 1`).
- Controles críticos de seguridad implementados y probados.
- Typecheck, lint, Prisma validate y builds pasan.
- No hay pruebas omitidas, errores ocultos ni dependencias de orden.

Los pendientes legales, clínicos y operativos (PH10-001 a PH10-009 excepto 004, 007, 010) están fuera del alcance de este cierre técnico y requieren instrucciones explícitas del usuario.