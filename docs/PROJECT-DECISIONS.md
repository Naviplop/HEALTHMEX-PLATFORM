# PROJECT DECISIONS — Healthmex Platform

**Project:** Healthmex Platform  
**Version:** 1.0  
**Date:** 2026-11-30  
**Status:** Approved  
**Source:** PHASE 00 — Environment Audit (Approved by Project Owner)

---

## 1. Decisiones Aprobadas (PHASE 00)

| Elemento | Decisión |
|----------|----------|
| Arquitectura | Monorepositorio |
| Package manager | pnpm |
| Build orchestration | Turborepo |
| Backend | NestJS |
| Frontend | Next.js |
| Lenguaje | TypeScript |
| Base de datos | PostgreSQL |
| Extensión vectorial | pgvector |
| Cache y colas | Redis |
| ORM | Prisma |
| Infraestructura local | Docker Compose |
| IA inicial | OpenAI, sujeto a revisión de privacidad |
| Estilo de arquitectura | Monolito modular |
| Multitenancy | Desde el inicio |
| Control de versiones | Git obligatorio desde el primer scaffold |

---

## 2. Correcciones Obligatorias Incorporadas

### 2.1 Modelo Organizacional (Organization / Clinic / Branch)

No se usa exclusivamente `clinicId` para el aislamiento multiempresa. El modelo contempla tres niveles:

- **Organization:** Empresa propietaria de la plataforma.
- **Clinic:** Unidad clínica perteneciente a una organización.
- **Branch:** Ubicación física de una clínica.

Una organización administra una o varias clínicas; cada clínica tiene una o varias sucursales. Cada entidad principal de datos incluye `organizationId`, `clinicId` y `branchId`.

### 2.2 Organización de Paquetes

| Paquete | Responsabilidad |
|---------|-----------------|
| `packages/prisma` | Propietario del schema Prisma y migraciones. |
| `packages/ai` | Contratos e interfaces compartidas de IA (proveedor intercambiable). |
| `apps/api` | Implementación de proveedores de IA e infraestructura de backend. |
| `packages/types` | Contratos TypeScript compartidos entre aplicaciones. |

Evitar duplicar responsabilidades entre estos paquetes.

### 2.3 Infraestructura Local

PostgreSQL con pgvector y Redis se provisionan mediante Docker Compose para desarrollo local. No es necesario instalar PostgreSQL ni Redis globalmente.

### 2.4 Control de Versiones

Git es obligatorio desde el primer scaffold. No sobrescribir archivos existentes sin inspeccionar su estado. No eliminar cambios pendientes.

### 2.5 Datos Fiscales y Legales

- Healthmex opera inicialmente en **México**.
- Usar **RFC** (no RUC) para datos fiscales.
- No asumir HIPAA como obligación aplicable automáticamente.
- Considerar la legislación mexicana vigente de protección de datos personales (LFPDPPP).

---

## 3. Información Pendiente (No Inventar)

Los siguientes datos no se asumen ni se inventan; deben ser proporcionados por el responsable del proyecto:

- Médicos iniciales.
- Especialidades iniciales.
- Dirección de la clínica.
- RFC.
- Horarios de atención.
- Costos y servicios.
- Credenciales de SMTP y otros proveedores.
- Dominio de despliegue.
- Infraestructura productiva.

Ver `docs/OPEN_QUESTIONS.md` para el listado completo clasificado por prioridad.

---

## 4. Estructura de Directorios Aprobada

```
heatlhmex/
├── apps/
│   ├── web/                 # Next.js + React + Tailwind (sitio institucional + PWA)
│   ├── admin/               # Next.js + React + Tailwind (panel administrativo)
│   └── api/                 # NestJS + TypeScript (backend)
├── packages/
│   ├── ui/                  # Componentes compartidos de UI (React + Tailwind)
│   ├── config/              # Configuraciones compartidas (ESLint, TypeScript, Tailwind)
│   ├── prisma/              # Schema Prisma y migraciones compartidas (propietario del schema)
│   ├── ai/                  # Contratos e interfaces compartidas de IA
│   └── types/               # Contratos TypeScript compartidos
├── docker/
│   ├── postgres/
│   ├── redis/
│   └── docker-compose.yml
├── docs/
│   ├── PHASE-00-ENVIRONMENT-AUDIT.md
│   ├── PROJECT-DECISIONS.md
│   ├── FUNCTIONAL_SPEC.md
│   ├── USER_ROLES.md
│   ├── USER_FLOWS.md
│   ├── ASSISTANT_SPEC.md
│   ├── APPOINTMENTS_SPEC.md
│   ├── NOTIFICATIONS_SPEC.md
│   ├── ACCEPTANCE_CRITERIA.md
│   └── OPEN_QUESTIONS.md
├── tests/
│   ├── e2e/                 # Playwright
│   └── unit/                # Jest
├── pnpm-workspace.yaml
├── turbo.json
├── package.json
└── .gitignore
```

---

## 5. Próximos Pasos (No Ejecutar Aún)

1. Obtener respuestas a las preguntas BLOQUEANTE de `docs/OPEN_QUESTIONS.md`.
2. Inicializar Git (`git init`).
3. Crear `pnpm-workspace.yaml` y `turbo.json`.
4. Crear scaffold de aplicaciones y paquetes.
5. Configurar Docker Compose para PostgreSQL + pgvector y Redis.
6. Inicializar schema de Prisma con modelo Organization/Clinic/Branch.

**No ejecutar el scaffold ni instalar dependencias hasta obtener las respuestas bloqueantes.**

---

**PHASE 01 STATUS: READY FOR HUMAN APPROVAL — BLOCKED FOR PHASE 02**
