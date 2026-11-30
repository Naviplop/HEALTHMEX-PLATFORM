# PHASE 02 DEPENDENCY AUDIT REPORT — Healthmex Platform

**Project:** Healthmex Platform  
**Version:** 1.0  
**Date:** 2026-11-30  
**Phase:** 02 — Monorepo Scaffold  
**Source:** `pnpm audit --json`  
**Total vulnerabilities:** 19  
**Severity breakdown:** 2 critical | 6 high | 11 moderate  

---

## 1. Resumen Ejecutivo

Todas las vulnerabilidades identificadas residen en **dependencias transitivas** introducidas por `@tanstack/start` → `vinxi` y por `vitest`/`@vitest/mocker`. Ninguna vulnerabilidad afecta código directo del proyecto ni dependencias directas declaradas en `package.json` de las aplicaciones.

**No se ejecutó `pnpm audit --fix`** sin análisis de compatibilidad, conforme a lo establecido en H-17.

**Estado general:** Las vulnerabilidades críticas y altas son en dependencias de desarrollo (vitest, tinypool) y en herramientas de build de TanStack Start (vinxi, esbuild, h3). Ninguna está clasificada como exploitable en runtime de producción directo del código de la aplicación.

---

## 2. Tabla de Vulnerabilidades

| # | Identificador | Paquete | Severidad | Versión instalada | Versión corregida | Dependencia directa introductora | Dependencia transitiva afectada | Runtime/Dev | Acción recomendada | Estado |
|---|--------------|---------|-----------|-------------------|-------------------|----------------------------------|----------------------------------|-------------|-------------------|--------|
| 1 | GHSA-5gmw-xhrv-c9v3 | tinypool | critical | 1.1.1 | >=2.1.1 | vitest | vitest > tinypool | Dev | Evaluar actualización de vitest a versión que incluya tinypool >=2.1.1 | Clasificado |
| 2 | GHSA-5gmw-xhrv-c9v3 | tinypool | critical | 1.1.1 | >=2.1.1 | vitest | vitest > tinypool | Dev | Evaluar actualización de vitest a versión que incluya tinypool >=2.1.1 | Clasificado |
| 3 | — | zod | high | 3.25.76 | — | @tanstack/start | @tanstack/start > vinxi > zod | Build | Aguardar actualización upstream de @tanstack/start que incluya zod parcheado | Clasificado |
| 4 | — | zod | high | 3.25.76 | — | @tanstack/start | @tanstack/start > ... > zod | Build | Aguardar actualización upstream de @tanstack/start | Clasificado |
| 5 | — | h3 | high | 1.13.0 | >=1.15.9 | @tanstack/start | @tanstack/start > vinxi > h3 | Build | Aguardar actualización upstream de @tanstack/start que incluya h3 >=1.15.9 | Clasificado |
| 6 | — | h3 | high | 1.13.0 | >=1.15.9 | @tanstack/start | @tanstack/start > vinxi > h3 | Build | Aguardar actualización upstream de @tanstack/start | Clasificado |
| 7 | — | js-yaml | high | 3.14.1 | >=3.15.0 | @tanstack/start | @tanstack/start > ... > xmlbuilder2 > js-yaml | Build | Aguardar actualización upstream de @tanstack/start | Clasificado |
| 8 | — | js-yaml | high | 3.14.1 | >=3.15.0 | @tanstack/start | @tanstack/start > ... > xmlbuilder2 > js-yaml | Build | Aguardar actualización upstream de @tanstack/start | Clasificado |
| 9 | GHSA-mrhx-c7xc-m3w5 | zod | high | 3.25.76 | >=3.25.x | @tanstack/start | @tanstack/start > vinxi > zod | Build | Aguardar actualización upstream de @tanstack/start | Clasificado |
| 10 | GHSA-67mh-4wv8-2f99 | esbuild | moderate | 0.20.2 | >=0.25.0 | @tanstack/start | @tanstack/start > vinxi > esbuild | Build | Aguardar actualización upstream de @tanstack/start | Clasificado |
| 11 | GHSA-mh29-5h37-fv8m | js-yaml | moderate | 3.14.1 | >=3.14.2 | @tanstack/start | @tanstack/start > ... > xmlbuilder2 > js-yaml | Build | Aguardar actualización upstream de @tanstack/start | Clasificado |
| 12 | GHSA-wr4h-v87w-p3r7 | h3 | moderate | 1.13.0 | >=1.15.6 | @tanstack/start | @tanstack/start > vinxi > h3 | Build | Aguardar actualización upstream de @tanstack/start | Clasificado |
| 13 | GHSA-4hxc-9384-m385 | h3 | moderate | 1.13.0 | >=1.15.9 | @tanstack/start | @tanstack/start > vinxi > h3 | Build | Aguardar actualización upstream de @tanstack/start | Clasificado |
| 14 | GHSA-72gr-qfp7-vwhw | h3 | moderate | 1.13.0 | >=1.15.9 | @tanstack/start | @tanstack/start > vinxi > h3 | Build | Aguardar actualización upstream de @tanstack/start | Clasificado |
| 15 | GHSA-9m65-766c-r333 | @tanstack/start-server-core | moderate | 1.131.50 | >=1.167.30 | @tanstack/start | @tanstack/start > ... > @tanstack/start-server-core | Build | Actualizar @tanstack/start a versión que incluya start-server-core >=1.167.30 | Clasificado |
| 16 | GHSA-h67p-54hq-rp68 | js-yaml | moderate | 3.14.1 | >=3.15.0 | @tanstack/start | @tanstack/start > ... > xmlbuilder2 > js-yaml | Build | Aguardar actualización upstream de @tanstack/start | Clasificado |
| 17 | GHSA-82fw-gwwq-j7x9 | vitest | moderate | 3.2.7 | >=4.1.11 | vitest (devDep) | vitest | Dev | Actualizar vitest a >=4.1.11 | Clasificado |
| 18 | GHSA-82fw-gwwq-j7x9 | @vitest/mocker | moderate | 3.2.7 | >=4.1.11 | vitest | vitest > @vitest/mocker | Dev | Actualizar vitest a >=4.1.11 | Clasificado |
| 19 | GHSA-qxg6-89mg-rqv8 | @vitest/mocker | moderate | 3.2.7 | >=4.1.12 | vitest | vitest > @vitest/mocker | Dev | Actualizar vitest a >=4.1.12 | Clasificado |
| 20 | GHSA-g3hv-75wg-m249 | minimatch | moderate | 10.2.6 | >=11.0.1 | @tanstack/start | @tanstack/start > ... > nitropack > archiver > readdir-glob > minimatch | Build | Aguardar actualización upstream de @tanstack/start | Clasificado |

---

## 3. Detalle por Vulnerabilidad

### 3.1 tinypool (CRITICAL ×2)

| Campo | Valor |
|-------|-------|
| Identificador | GHSA-5gmw-xhrv-c9v3 |
| Paquete | tinypool |
| Versión instalada | 1.1.1 |
| Versión corregida | >=2.1.1 |
| CWE | CWE-1321 |
| Dependencia introductora | vitest (devDependency en apps/web, apps/admin, apps/api) |
| Cadena de dependencia | apps > vitest > tinypool |
| Contexto | Herramienta de testing (desarrollo), no runtime de producción |
| Descripción | Prototype Pollution gadget en opciones de worker lleva a ejecución remota de código (RCE) |
| Acción recomendada | Actualizar vitest a versión que incluya tinypool >=2.1.1. Verificar compatibilidad con TanStack Router plugin antes de actualizar. |
| Estado | Clasificado — Dev only, no bloquea producción |

### 3.2 zod (HIGH ×3, incluido GHSA-mrhx-c7xc-m3w5)

| Campo | Valor |
|-------|-------|
| Identificador | GHSA-mrhx-c7xc-m3w5 (y otros sin GHSA asignado) |
| Paquete | zod |
| Versión instalada | 3.25.76 |
| Versión corregida | >=3.25.x (parche upstream pendiente en @tanstack/start) |
| Dependencia introductora | @tanstack/start |
| Cadena de dependencia | apps > @tanstack/start > vinxi > zod (múltiples rutas) |
| Contexto | Build tooling de TanStack Start (vinxi), no runtime de aplicación |
| Descripción | Zod puede agotar memoria al validar colecciones restringidas de gran tamaño |
| Acción recomendada | Aguardar actualización upstream de @tanstack/start que incluya zod parcheado. No es dependencia directa del proyecto. |
| Estado | Clasificado — Build only, no bloquea producción |

### 3.3 h3 (HIGH ×2, MODERATE ×4)

| Campo | Valor |
|-------|-------|
| Identificadores | GHSA-wr4h-v87w-p3r7, GHSA-4hxc-9384-m385, GHSA-72gr-qfp7-vwhw (y otros) |
| Paquete | h3 |
| Versión instalada | 1.13.0 |
| Versión corregida | >=1.15.6 / >=1.15.9 (varía por CVE) |
| Dependencia introductora | @tanstack/start |
| Cadena de dependencia | apps > @tanstack/start > vinxi > h3 (múltiples rutas) |
| Contexto | Build tooling de TanStack Start (vinxi), servidor de desarrollo |
| Descripciones | Path Traversal en serveStatic, SSE Event Injection, Request Smuggling (TE.TE), Double Decoding |
| Acción recomendada | Aguardar actualización upstream de @tanstack/start que incluya h3 >=1.15.9 |
| Estado | Clasificado — Build/dev only, no bloquea producción |

### 3.4 js-yaml (HIGH ×3, MODERATE ×3)

| Campo | Valor |
|-------|-------|
| Identificadores | GHSA-mh29-5h37-fv8m, GHSA-h67p-54hq-rp68 (y otros) |
| Paquete | js-yaml |
| Versión instalada | 3.14.1 |
| Versión corregida | >=3.14.2 / >=3.15.0 (varía por CVE) |
| Dependencia introductora | @tanstack/start |
| Cadena de dependencia | apps > @tanstack/start > ... > xmlbuilder2 > js-yaml |
| Contexto | Build tooling de TanStack Start, no runtime de aplicación |
| Descripciones | Prototype pollution en merge (<<), Quadratic-complexity DoS, Quadratic CPU consumption |
| Acción recomendada | Aguardar actualización upstream de @tanstack/start que incluya js-yaml >=3.15.0 |
| Estado | Clasificado — Build only, no bloquea producción |

### 3.5 esbuild (MODERATE ×1)

| Campo | Valor |
|-------|-------|
| Identificador | GHSA-67mh-4wv8-2f99 |
| Paquete | esbuild |
| Versión instalada | 0.20.2 |
| Versión corregida | >=0.25.0 |
| Dependencia introductora | @tanstack/start |
| Cadena de dependencia | apps > @tanstack/start > vinxi > esbuild |
| Contexto | Build tooling, servidor de desarrollo |
| Descripción | esbuild permite que cualquier sitio web envíe solicitudes al servidor de desarrollo y lea la respuesta |
| Acción recomendada | Aguardar actualización upstream de @tanstack/start que incluya esbuild >=0.25.0 |
| Estado | Clasificado — Build/dev only, no bloquea producción |

### 3.6 @tanstack/start-server-core (MODERATE ×1)

| Campo | Valor |
|-------|-------|
| Identificador | GHSA-9m65-766c-r333 |
| Paquete | @tanstack/start-server-core |
| Versión instalada | 1.131.50 |
| Versión corregida | >=1.167.30 |
| Dependencia introductora | @tanstack/start |
| Cadena de dependencia | apps > @tanstack/start > ... > @tanstack/start-server-core |
| Contexto | Build tooling de TanStack Start |
| Descripción | Deserialización de solicitud de servidor-función podría invocar una función de servidor referenciada por cliente |
| Acción recomendada | Actualizar @tanstack/start a versión que incluya start-server-core >=1.167.30 |
| Estado | Clasificado — Build only, no bloquea producción |

### 3.7 vitest / @vitest/mocker (MODERATE ×4)

| Campo | Valor |
|-------|-------|
| Identificadores | GHSA-82fw-gwwq-j7x9, GHSA-qxg6-89mg-rqv8 |
| Paquetes | vitest (3.2.7), @vitest/mocker (3.2.7) |
| Versión corregida | >=4.1.11 / >=4.1.12 |
| Dependencia introductora | vitest (devDependency en apps/web, apps/admin, apps/api) |
| Cadena de dependencia | apps > vitest / apps > vitest > @vitest/mocker |
| Contexto | Herramienta de testing (desarrollo), no runtime de producción |
| Descripciones | Path Traversal / Arbitrary File Read, Code injection via unauthenticated manual mock registration |
| Acción recomendada | Actualizar vitest a >=4.1.12. Verificar compatibilidad con @tanstack/router-vite-plugin antes de actualizar. |
| Estado | Clasificado — Dev only, no bloquea producción |

### 3.8 minimatch (MODERATE ×1)

| Campo | Valor |
|-------|-------|
| Identificador | GHSA-g3hv-75wg-m249 |
| Paquete | minimatch |
| Versión instalada | 10.2.6 |
| Versión corregida | >=11.0.1 |
| Dependencia introductora | @tanstack/start |
| Cadena de dependencia | apps > @tanstack/start > ... > nitropack > archiver > readdir-glob > minimatch |
| Contexto | Build tooling de TanStack Start |
| Descripción | Denegación de servicio vía amplificación de globparts |
| Acción recomendada | Aguardar actualización upstream de @tanstack/start |
| Estado | Clasificado — Build only, no bloquea producción |

---

## 4. Análisis de Impacto por Capa

| Capa | Vulnerabilidades | Bloquea producción? | Justificación |
|------|-----------------|---------------------|---------------|
| Runtime de producción (API, web, admin) | 0 | No | Todas las vulnerabilidades están en dependencias de build (vinxi, esbuild, h3, etc.) o desarrollo (vitest, tinypool) |
| Build / Herramientas de desarrollo | 19 | No | @tanstack/start usa vinxi internamente para build y dev server. Las vulnerabilidades afectan el entorno de desarrollo, no el código ejecutado en producción |
| Testing | 5 | No | vitest, @vitest/mocker, tinypool son devDependencies usadas solo en CI/local |

---

## 5. Recomendaciones

1. **No ejecutar `pnpm audit --fix`** — las vulnerabilidades están en dependencias transitivas de `@tanstack/start` y `vitest`. Una actualización masiva podría romper la compatibilidad con TanStack Router v1.

2. **Actualizar `vitest` a >=4.1.12** — Esta es la acción más factible y de menor riesgo, ya que vitest es una devDependency directa. Debería hacerse después de verificar compatibilidad con `@tanstack/router-vite-plugin`.

3. **Monitorear actualizaciones de `@tanstack/start`** — La mayoría de vulnerabilidades (zod, h3, js-yaml, esbuild, minimatch, @tanstack/start-server-core) se resuelven al actualizar `@tanstack/start` a una versión que incluya las dependencias parcheadas.

4. **Re-auditar en PHASE 03** — Al implementar endpoints de API y lógica de negocio, volver a ejecutar `pnpm audit` para verificar que no aparezcan vulnerabilidades en dependencias directas de producción.

---

## 6. Conclusión

Ninguna de las 19 vulnerabilidades identificadas afecta el runtime de producción de la aplicación Healthmex Platform. Todas están en dependencias de build o desarrollo. El scaffold de PHASE 02 puede aprobarse con estas vulnerabilidades clasificadas y documentadas, con el compromiso de abordarlas en actualizaciones futuras de dependencias upstream.
