# PHASE 00 — Environment Audit

**Project:** Healthmex Platform  
**Date:** 2026-11-30  
**Auditor:** Kilo (Senior Software Architect)  
**Working directory:** `C:\Users\fijuarez\heatlhmex`

---

## 1. Resumen del entorno

El directorio de trabajo `C:\Users\fijuarez\heatlhmex` está vacío. No existe ningún proyecto previo, no hay archivo de configuración, no hay dependencias instaladas y no es un repositorio Git.

El entorno local dispone de las herramientas base necesarias para inicializar el proyecto:

- **Node.js:** v22.14.0
- **npm:** 11.4.2
- **pnpm:** 12.16.1
- **Docker:** 29.9.2 (incluye docker-compose)
- **npx:** disponible

No están instalados globalmente: TypeScript (`tsc`), NestJS CLI, Next.js CLI, Prisma CLI, Playwright CLI ni Jest CLI. Estos se esperan como dependencias del proyecto, no como herramientas globales.

## 2. Estado del repositorio

| Ítem | Estado |
|------|--------|
| Repositorio Git | No inicializado |
| Rama actual | N/A |
| Cambios pendientes | N/A (directorio vacío) |
| Commit pendiente | N/A |
| Remoto configurado | N/A |

**Conclusión:** No hay proyecto existente que conservar ni adaptar. Se parte de cero.

## 3. Tecnologías detectadas

| Categoría | Herramienta | Versión | Observación |
|-----------|-------------|---------|-------------|
| Runtime | Node.js | v22.14.0 | Compatible con Next.js y NestJS |
| Package manager | npm | 11.4.2 | Disponible globalmente |
| Package manager | pnpm | 12.16.1 | Disponible globalmente, necesario para workspaces |
| Contenedores | Docker | 29.9.2 | Incluye docker-compose |
| TypeScript | tsc | No instalado globalmente | Se instalará como dependencia del proyecto |
| NestJS CLI | nest | No instalado globalmente | Se instalará como dependencia del proyecto |
| Next.js CLI | next | No instalado globalmente | Se instalará como dependencia del proyecto |
| Prisma CLI | prisma | No instalado globalmente | Se instalará como dependencia del proyecto |
| Testing | jest / playwright | No instalados globalmente | Se instalarán como dependencias del proyecto |

No se detectaron instalaciones de PostgreSQL, Redis ni pgvector en el entorno local. Se asume que se provisionarán mediante Docker o infraestructura externa.

## 4. Estructura actual

```
C:\Users\fijuarez\heatlhmex\
├── (directorio vacío)
```

No hay archivos, carpetas ni configuraciones presentes.

## 5. Dependencias existentes

Ninguna. El directorio está vacío y no existe `package.json`, `pnpm-workspace.yaml`, `turbo.json` ni ningún archivo de bloqueo de dependencias.

## 6. Versiones

| Herramienta | Versión detectada | Nota |
|-------------|-------------------|------|
| Node.js | 22.14.0 | LTS, compatible con el stack propuesto |
| npm | 11.4.2 | Acompaña a Node.js 22 |
| pnpm | 12.16.1 | Requerido para workspaces monorepo |
| Docker | 29.9.2 | Disponible para contenedores |
| TypeScript | No detectado | Pendiente de instalación |
| PostgreSQL | No detectado | Pendiente de provisión (Docker o externo) |
| Redis | No detectado | Pendiente de provisión (Docker o externo) |

## 7. Riesgos

| Riesgo | Descripción | Severidad | Mitigación |
|--------|-------------|-----------|------------|
| Sin Git inicializado | No hay control de versiones ni historial | Alta | Inicializar `git init` y crear el primer commit con la estructura base |
| Sin PostgreSQL local | No se detectó instalación de PostgreSQL ni pgvector | Alta | Usar Docker Compose para bases de datos locales o confirmar infraestructura externa |
| Sin Redis local | No se detectó instalación de Redis | Media | Usar Docker Compose para Redis o confirmar infraestructura externa |
| Node.js v22 | Versión reciente; algunas dependencias podrían no tener soporte completo | Baja | Verificar compatibilidad de dependencias críticas antes de instalar |
| Directorio vacío sin scaffold | No existe punto de partida para desarrollo | Media | Crear estructura de monorepo desde cero con pnpm workspaces + Turborepo |
| pnpm-workspace.yaml ausente | Requerido para monorepo | Alta | Crear archivo de configuración de workspaces |
| turbo.json ausente | Requerido para orquestación de builds | Media | Crear configuración de Turborepo |

## 8. Decisión: monorepo desde cero vs adaptar existente

**Decisión recomendada: crear monorepositorio desde cero.**

Justificación:
- El directorio de trabajo está vacío, no hay proyecto existente que adaptar.
- No hay conflictos de dependencias ni configuraciones heredadas.
- Las decisiones tecnológicas ya están definidas (Next.js + NestJS + Prisma + Tailwind + pnpm workspaces + Turborepo).
- Crear desde cero permite definir la estructura multiempresa desde el inicio, alineada con el requisito de arquitectura preparada para múltiples clínicas.

## 9. Información del negocio que falta

La siguiente información no está disponible y es necesaria antes de avanzar a la implementación:

1. **Dominio y entorno de despliegue:** ¿dónde se desplegará la plataforma (infraestructura propia, nube, servidor local)?
2. **Datos de la clínica inicial:** nombre legal, RUC/RFC, dirección, contacto, horario de atención (no inventar datos de médicos).
3. **Especialidades médicas iniciales:** catálogo base de especialidades para el directorio médico.
4. **Configuración de correo:** proveedor SMTP, credenciales, plantillas de notificación (no inventar credenciales).
5. **Proveedor de IA:** confirmación definitiva de OpenAI como proveedor inicial o alternativa (Azure OpenAI, Anthropic, etc.).
6. **Límites de uso de IA:** cuota mensual esperada, presupuesto asignado a tokens.
7. **Política de datos de salud:** requisitos de cumplimiento normativo (HIPAA análogo local, protección de datos personales de salud).
8. **Roles y permisos:** definición precisa de roles (administrador clínica, médico, asistente virtual, paciente) y permisos por rol.
9. **Integraciones externas:** ¿se requiere integración con sistemas de historiales clínicos existentes, laboratorios o farmacias?
10. **SLA y disponibilidad:** requisitos de uptime y tiempo de respuesta esperados.

## 10. Estructura de directorios propuesta

```
heatlhmex/
├── apps/
│   ├── web/                 # Next.js + React + Tailwind (sitio institucional + PWA)
│   ├── admin/               # Next.js + React + Tailwind (panel administrativo)
│   └── api/                 # NestJS + TypeScript (backend)
├── packages/
│   ├── ui/                  # Componentes compartidos de UI (React + Tailwind)
│   ├── config/              # Configuraciones compartidas (ESLint, TypeScript, Tailwind)
│   ├── prisma/              # Schema Prisma y migraciones compartidas
│   ├── ai/                  # Clases de proveedores de IA intercambiables
│   └── types/               # Tipos TypeScript compartidos
├── docker/
│   ├── postgres/
│   ├── redis/
│   └── docker-compose.yml
├── docs/
│   └── PHASE-00-ENVIRONMENT-AUDIT.md
├── tests/
│   ├── e2e/                 # Playwright
│   └── unit/                # Jest
├── pnpm-workspace.yaml
├── turbo.json
├── package.json
└── .gitignore
```

## 11. Recomendaciones

1. **Inicializar Git** inmediatamente con `git init` y crear un primer commit vacío o con la estructura base para establecer historial.
2. **Crear `pnpm-workspace.yaml`** definiendo los workspaces de `apps/*` y `packages/*`.
3. **Crear `turbo.json`** con pipelines de build, dev, test y lint para cada workspace.
4. **Provisionar PostgreSQL + pgvector y Redis mediante Docker Compose** en `docker/docker-compose.yml` para desarrollo local.
5. **Validar compatibilidad de Node.js v22** con las versiones específicas de Next.js y NestJS antes de instalar dependencias.
6. **No instalar dependencias aún** hasta que se apruebe la estructura propuesta y se resuelva la información faltante del negocio.
7. **Definir el proveedor de IA inicial** y crear una interfaz de abstracción en `packages/ai` para permitir intercambio futuro.
8. **Diseñar el schema Prisma con multiempresa desde el inicio** (campo `clinicId` en tablas relevantes), aunque inicialmente exista una sola sucursal.

## 12. Decisiones que requieren aprobación

| # | Decisión | Opciones | Impacto |
|---|----------|----------|---------|
| 1 | Crear monorepo desde cero | Sí / No | Define todo el scaffolding inicial |
| 2 | Gestor de paquetes | pnpm (recomendado) / npm / yarn | Afecta workspaces y lockfile |
| 3 | Orquestador de builds | Turborepo (recomendado) / npm workspaces / ninguno | Afecta CI/CD y velocidad de build |
| 4 | Infraestructura local de bases de datos | Docker Compose / Instalación local / Externa | Afecta entorno de desarrollo |
| 5 | Proveedor de IA inicial | OpenAI / Azure OpenAI / Anthropic / Otro | Afecta configuración y costos |
| 6 | Estructura de carpetas propuesta | Aprobar / Modificar | Define organización del código |
| 7 | Multiempresa desde el inicio | Sí / No | Afecta schema de Prisma y modelos de datos |

---

**PHASE 00 STATUS: READY FOR REVIEW**

No continuar a la siguiente fase automáticamente. Esperar instrucciones del usuario.