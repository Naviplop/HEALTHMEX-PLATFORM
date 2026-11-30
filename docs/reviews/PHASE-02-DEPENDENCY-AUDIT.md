# PHASE 02 DEPENDENCY AUDIT REPORT — Healthmex Platform

**Project:** Healthmex Platform  
**Version:** 1.0  
**Date:** 2026-11-30  
**Phase:** 02 — Monorepo Scaffold  
**Source:** `pnpm audit --json`  
**Audit metadata:** 684 dependencies, 212 devDependencies, 134 optionalDependencies, 1024 total dependencies  

---

## 1. Resumen Ejecutivo

`pnpm audit --json` identificó **19 avisos de seguridad únicos** (advisories). Ningún aviso fue eliminado ni consolidado sin justificación. El conteo se reconcilia con los metadatos de pnpm: `moderate=11, high=6, critical=2`.

**Clasificación de exposición a producción:**

| Categoría | Cantidad de avisos | Justificación |
|-----------|-------------------|---------------|
| Solo desarrollo | 5 | `dev=True` en pnpm audit: vitest (1), @vitest/mocker (2), tinypool (2) |
| Exposición pendiente de confirmar | 14 | `dev=False` en pnpm audit; alcanzables vía @tanstack/start (prod dependency) pero no se verificó inclusión en bundle desplegado |
| Exposición a producción confirmada | 0 | No existe evidencia técnica de inclusión en bundle de producción para ningún paquete dev=False |

**Estado general:** READY FOR HUMAN APPROVAL con condiciones — las 14 vulnerabilidades pendiente de confirmar requieren revisión del bundle de producción antes de desplegar.

---

## 2. Comandos Ejecutados

| Comando | Propósito | Resultado clave |
|---------|-----------|-----------------|
| `pnpm audit --json` | Ejecutar auditoría de dependencias | 19 advisories únicos; metadata: moderate=11, high=6, critical=2 |
| Inspección manual de `package.json` | Verificar dependencias directas de producción | `@tanstack/start` es prod dependency de web y admin |

Salida completa guardada en: `audit-h17.json` (archivo temporal, no versionado).

---

## 3. Conteo Reconciliado de Avisos Únicos

Cada advisory tiene un ID numérico único de pnpm. Algunos comparten el mismo ID de GitHub Advisory (GHSA) porque afectan al mismo paquete con diferentes vectores o CVEs. La tabla a continuación lista los 19 advisories únicos sin consolidar.

| # | ID pnpm | Paquete | Severidad | Versión instalada | Versión corregida | GHSA ID | dev (pnpm) | Clasificación de exposición | Rutas de dependencia afectadas |
|---|---------|---------|-----------|-------------------|-------------------|---------|------------|-------------------------------|-------------------------------|
| 1 | 1102341 | esbuild | moderate | 0.20.2 | >=0.25.0 | GHSA-67mh-4wv8-2f99 | False | Pendiente de confirmar | 6 rutas vía @tanstack/start > vinxi > esbuild |
| 2 | 1112714 | js-yaml | moderate | 3.14.1 | >=3.14.2 | GHSA-mh29-5h37-fv8m | False | Pendiente de confirmar | 2 rutas vía @tanstack/start > ... > xmlbuilder2 > js-yaml |
| 3 | 1114875 | h3 | moderate | 1.13.0 | >=1.15.6 | GHSA-wr4h-v87w-p3r7 | False | Pendiente de confirmar | 16 rutas vía @tanstack/start > vinxi > h3 |
| 4 | 1115114 | h3 | moderate | 1.13.0 | >=1.15.9 | GHSA-4hxc-9384-m385 | False | Pendiente de confirmar | 16 rutas vía @tanstack/start > vinxi > h3 |
| 5 | 1115117 | h3 | moderate | 1.13.0 | >=1.15.9 | GHSA-72gr-qfp7-vwhw | False | Pendiente de confirmar | 16 rutas vía @tanstack/start > vinxi > h3 |
| 6 | 1115161 | h3 | high | 1.13.0 | >=1.15.9 | GHSA-22cc-p3c6-wpvm | False | Pendiente de confirmar | 16 rutas vía @tanstack/start > vinxi > h3 |
| 7 | 1116543 | h3 | high | 1.13.0 | >=1.15.9 | GHSA-mp2g-9vg9-f4cg | False | Pendiente de confirmar | 16 rutas vía @tanstack/start > vinxi > h3 |
| 8 | 1118887 | @tanstack/start-server-core | moderate | 1.131.50 | >=1.167.30 | GHSA-9m65-766c-r333 | False | Pendiente de confirmar | 2 rutas vía @tanstack/start > ... > start-server-core |
| 9 | 1121859 | js-yaml | moderate | 3.14.1 | >=3.15.0 | GHSA-h67p-54hq-rp68 | False | Pendiente de confirmar | 2 rutas vía @tanstack/start > ... > xmlbuilder2 > js-yaml |
| 10 | 1123912 | js-yaml | high | 3.14.1 | >=3.15.0 | GHSA-52cp-r559-cp3m | False | Pendiente de confirmar | 2 rutas vía @tanstack/start > ... > xmlbuilder2 > js-yaml |
| 11 | 1138114 | js-yaml | high | 3.14.1 | >=3.15.0 | GHSA-5p4m-2wfm-xmqj | False | Pendiente de confirmar | 2 rutas vía @tanstack/start > ... > xmlbuilder2 > js-yaml |
| 12 | 1193683 | vitest | moderate | 3.2.7 | >=4.1.11 | GHSA-82fw-gwwq-j7x9 | True | Solo desarrollo | 3 rutas: apps > vitest |
| 13 | 1193684 | @vitest/mocker | moderate | 3.2.7 | >=4.1.11 | GHSA-82fw-gwwq-j7x9 | True | Solo desarrollo | 3 rutas: apps > vitest > @vitest/mocker |
| 14 | 1193726 | js-yaml | high | 3.14.1 | >=3.15.0 | GHSA-2883-xcg3-v3hh | False | Pendiente de confirmar | 2 rutas vía @tanstack/start > ... > xmlbuilder2 > js-yaml |
| 15 | 1241260 | tinypool | critical | 1.1.1 | >=2.1.1 | GHSA-5gmw-xhrv-c9v3 | True | Solo desarrollo | 3 rutas: apps > vitest > tinypool |
| 16 | 1241261 | tinypool | critical | 1.1.1 | >=2.1.1 | GHSA-85c8-ppgw-ccpr | True | Solo desarrollo | 3 rutas: apps > vitest > tinypool |
| 17 | 1242767 | @vitest/mocker | moderate | 3.2.7 | >=4.1.12 | GHSA-qxg6-89mg-rqv8 | True | Solo desarrollo | 3 rutas: apps > vitest > @vitest/mocker |
| 18 | 1243066 | zod | high | 3.25.76 | — | GHSA-mrhx-c7xc-m3w5 | False | Pendiente de confirmar | 18 rutas vía @tanstack/start > vinxi > zod |
| 19 | 1244623 | minimatch | moderate | 10.2.6 | >=11.0.1 | GHSA-g3hv-75wg-m249 | False | Pendiente de confirmar | 10 rutas vía @tanstack/start > ... > nitropack > archiver > readdir-glob > minimatch |

**Resumen por severidad:** critical=2, high=6, moderate=11, total=19  
**Resumen por campo `dev` de pnpm audit:** dev=True=5, dev=False=14  
**Resumen por clasificación de exposición:** Solo desarrollo=5, Pendiente de confirmar=14, Confirmada producción=0  

---

## 4. Análisis de Exposición a Producción

El campo `dev` en la salida de `pnpm audit --json` indica si el paquete vulnerable es alcanzable únicamente a través de `devDependencies`:

- `dev=True`: El paquete está solo en dependencias de desarrollo. **No llega a producción.**
- `dev=False`: El paquete es alcanzable a través de dependencias de producción. pnpm **no puede determinar** que es exclusivamente de desarrollo, ni puede demostrar que está incluido en el bundle desplegado.

`@tanstack/start` es una **dependencia directa de producción** de `@healthmex/web` y `@healthmex/admin` (verificada en `package.json` de ambas aplicaciones). Por lo tanto, cualquier paquete con `dev=False` que llegue a través de `@tanstack/start` es alcanzable desde producción, pero eso **no demuestra** que esté incluido y ejecutándose en el bundle desplegado.

### 4.1 Solo Desarrollo (dev=True — confirmado no exposible a producción)

| Paquete | Avisos | Severidad | Cadena de dependencia | Contexto de ejecución | Posible exposición | Limitaciones |
|---------|--------|-----------|----------------------|----------------------|-------------------|--------------|
| vitest | 1 | moderate | apps > vitest | Herramienta de testing (devDependency directa) | Ninguna en producción | Se ejecuta solo en CI/local |
| @vitest/mocker | 2 | moderate ×2 | apps > vitest > @vitest/mocker | Herramienta de testing | Ninguna en producción | Se ejecuta solo en CI/local |
| tinypool | 2 | critical ×2 | apps > vitest > tinypool | Herramienta de testing (worker pool de vitest) | Ninguna en producción | Se ejecuta solo en CI/local |

**Total: 5 avisos confirmados como solo desarrollo.**

### 4.2 Exposición Pendiente de Confirmar (dev=False)

| Paquete | Avisos | Severidad | Cadena de dependencia | Contexto de ejecución | Posible exposición | Limitaciones |
|---------|--------|-----------|----------------------|----------------------|-------------------|--------------|
| esbuild | 1 | moderate | apps > @tanstack/start > vinxi > esbuild | Herramienta de build de vinxi | No determinada | No se inspeccionó bundle de producción |
| h3 | 5 | moderate ×3, high ×2 | apps > @tanstack/start > vinxi > h3 | Servidor web usado por nitro/vinxi | No determinada | No se inspeccionó bundle de producción |
| js-yaml | 5 | moderate ×2, high ×3 | apps > @tanstack/start > ... > xmlbuilder2 > js-yaml | Parsing de YAML | No determinada | No se inspeccionó bundle de producción |
| zod | 1 | high | apps > @tanstack/start > vinxi > zod | Validación de esquemas | No determinada | No se inspeccionó bundle de producción |
| minimatch | 1 | moderate | apps > @tanstack/start > ... > nitropack > archiver > readdir-glob > minimatch | Matching de globs | No determinada | No se inspeccionó bundle de producción |
| @tanstack/start-server-core | 1 | moderate | apps > @tanstack/start > ... > @tanstack/start-server-core | Core del servidor de TanStack Start | No determinada | No se inspeccionó bundle de producción |

**Total: 14 avisos pendiente de confirmar.**

### 4.3 Clasificación de @tanstack/start-server-core

**Clasificación final: Exposición pendiente de confirmar.**

**Justificación:** `@tanstack/start-server-core` es alcanzable a través de `@tanstack/start` (dependencia de producción de web y admin). Sin embargo, no se inspeccionó el bundle de producción para verificar que esté incluido y ejecutándose en el runtime desplegado. Per la regla de precisión de este reporte: un paquete alcanzable desde una dependencia de producción no es evidencia suficiente de exposición en producción. Por lo tanto, se clasifica como **pendiente de confirmar**, no como confirmado.

No se inventó evidencia de inspección del bundle.

---

## 5. Conclusiones

| Clasificación | Avisos | Porcentaje | Estado |
|---------------|--------|------------|--------|
| Solo desarrollo | 5 | 26.3% | Confirmado no exposible |
| Exposición pendiente de confirmar | 14 | 73.7% | Requiere revisión de bundle |
| Exposición a producción confirmada | 0 | 0% | Sin evidencia suficiente |

**Por severidad:**
- Critical: 2 (tinypool ×2) — ambos solo desarrollo
- High: 6 (h3 ×2, js-yaml ×3, zod ×1) — todos pendiente de confirmar
- Moderate: 11 (esbuild ×1, h3 ×3, js-yaml ×2, start-server-core ×1, vitest ×1, @vitest/mocker ×2, minimatch ×1) — 1 solo desarrollo, 10 pendiente de confirmar

**Ninguna vulnerabilidad fue declarada segura sin evidencia.**

---

## 6. Acciones Recomendadas

| Prioridad | Paquete | Acción | Fase recomendada |
|-----------|---------|--------|------------------|
| Alta | h3 (5 avisos, 2 high) | Revisar bundle de producción; actualizar @tanstack/start a versión con h3 >=1.15.9 | PHASE 03 o antes de desplegar |
| Alta | @tanstack/start-server-core | Revisar bundle de producción; actualizar @tanstack/start a versión con start-server-core >=1.167.30 | PHASE 03 o antes de desplegar |
| Media | zod (1 high) | Revisar bundle de producción; actualizar @tanstack/start | PHASE 03 |
| Media | js-yaml (5 avisos, 3 high) | Revisar bundle de producción; actualizar @tanstack/start | PHASE 03 |
| Media | esbuild (1 moderate) | Revisar bundle de producción; actualizar @tanstack/start | PHASE 03 |
| Media | minimatch (1 moderate) | Revisar bundle de producción; actualizar @tanstack/start | PHASE 03 |
| Baja | vitest, @vitest/mocker, tinypool | Actualizar vitest a >=4.1.12 (dev-only, bajo riesgo) | Cualquier fase, bajo riesgo |

**No se ejecutó `pnpm audit --fix`.** No se actualizaron dependencias. No se hicieron cambios funcionales.

---

## 7. Limitaciones de la Comprobación

1. No se inspeccionó el bundle de producción (output de `vite build` o equivalente de TanStack Start) para verificar qué paquetes de `@tanstack/start` están incluidos en el código ejecutado en runtime.

2. El campo `dev=False` de pnpm audit indica que el paquete es alcanzable a través de dependencias de producción, pero **no garantiza** que esté presente en el bundle final desplegado.

3. No se ejecutó `pnpm audit --fix` ni se actualizó ninguna dependencia, por lo que las versiones instaladas no cambiaron.

4. El reporte se basa exclusivamente en la salida de `pnpm audit --json` y en la inspección manual de `package.json`.

---

## 8. Riesgos Pendientes y Fase Recomendada

- **Riesgo:** Las 14 vulnerabilidades clasificadas como "pendiente de confirmar" podrían ser expuestas en el runtime de producción si `@tanstack/start` las incluye en su bundle de servidor.
- **Fase recomendada para resolver:** PHASE 03 (implementación de API y lógica de negocio) o una fase de hardening previa al despliegue a producción.
- **Acción inmediata recomendada:** Revisar el output de build de producción para determinar qué paquetes de `@tanstack/start` están incluidos, y priorizar la actualización de `@tanstack/start` para corregir @tanstack/start-server-core y h3.

---

## 9. Evidencia

- Comando ejecutado: `pnpm audit --json` → salida guardada en `audit-h17.json` (archivo temporal)
- Metadata de pnpm audit: `vulnerabilities: @{info=0; low=0; moderate=11; high=6; critical=2}`, `dependencies: 684`, `devDependencies: 212`, `totalDependencies: 1024`
- `@tanstack/start` verificado como dependencia de producción en `apps/web/package.json` y `apps/admin/package.json`
- `vitest`, `@vitest/mocker`, `tinypool` verificados como `dev=True` en la salida de `pnpm audit --json`
- No se realizó inspección del bundle de producción
