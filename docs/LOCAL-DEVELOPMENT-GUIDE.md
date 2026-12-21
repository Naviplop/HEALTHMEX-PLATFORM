# Healthmex — Guía de Desarrollo Local

**Proyecto:** Healthmex Platform  
**Fecha:** 2026-12-02  
**Rama:** master  
**Plataforma:** Windows PowerShell

---

## 1. Requisitos Previos

| Herramienta | Versión mínima | Propósito |
|-------------|---------------|-----------|
| Node.js | >= 22.0.0 | Runtime de aplicaciones |
| pnpm | >= 12.0.0 | Gestor de paquetes (workspace) |
| Docker | Cualquier versión reciente | PostgreSQL + Redis en contenedores |
| Docker Compose | Incluido en Docker Desktop | Orquestación de infraestructura |

---

## 2. Estructura del Proyecto

```
heatlhmex/
├── apps/
│   ├── api/           # Backend Fastify (puerto 3001)
│   ├── web/           # Portal del Paciente TanStack Start (puerto 5174)
│   └── admin/         # Panel Administrativo TanStack Start (puerto 5175)
├── packages/
│   ├── ai/            # Proveedores de IA (OpenAI, Stub)
│   ├── contracts/     # Contratos compartidos (TypeBox)
│   ├── config-eslint/ # Config ESLint compartida
│   ├── config-typescript/ # Config TypeScript compartida
│   ├── prisma/        # Esquema Prisma + cliente
│   └── ui/            # Componentes UI compartidos (Radix + Tailwind)
├── infrastructure/
│   └── docker/
│       └── docker-compose.yml  # PostgreSQL (5433) + Redis (6380)
├── scripts/
│   ├── start-healthmex.ps1  # Arranque completo del sistema
│   └── stop-healthmex.ps1   # Apagado completo del sistema
├── .env                   # Variables de entorno (gitignored)
├── package.json           # Scripts raíz (turbo + scripts personalizados)
├── pnpm-workspace.yaml    # Definición de workspaces
└── turbo.json             # Configuración de Turborepo
```

---

## 3. Puertos Utilizados

| Puerto | Servicio |
|--------|----------|
| 3001   | API REST (Fastify) |
| 5174   | Portal del Paciente (Vite dev server) |
| 5175   | Panel Administrativo (Vite dev server) |
| 5433   | PostgreSQL (Docker) |
| 6380   | Redis (Docker) |

---

## 4. Inicio Rápido (Recomendado)

Desde la raíz del proyecto, ejecutar en PowerShell:

```powershell
# Opción A: Script de arranque completo (levanta todo)
.\scripts\start-healthmex.ps1

# Opción B: Usando scripts de package.json
pnpm dev:all
```

El script `start-healthmex.ps1` hace lo siguiente:
1. Verifica que se ejecuta desde la raíz del proyecto
2. Valida herramientas requeridas (Node.js, pnpm, Docker, Docker Compose)
3. Verifica existencia del archivo `.env`
4. Verifica que los puertos 3001, 5174, 5175, 5433, 6380 estén libres
5. Levanta PostgreSQL y Redis vía Docker Compose
6. Espera a que los servicios de infraestructura estén listos
7. Instala dependencias con `pnpm install --frozen-lockfile`
8. Genera el cliente Prisma (`prisma generate`)
9. Inicia API, Portal del Paciente y Panel Administrativo en modo desarrollo
10. Muestra URLs de acceso y permanece activo hasta Ctrl+C

### URLs después del arranque

| Servicio | URL |
|----------|-----|
| Portal del Paciente | http://localhost:5174 |
| Panel Administrativo | http://localhost:5175 |
| API REST | http://localhost:3001 |
| Documentación API (OpenAPI) | http://localhost:3001/docs |
| Health check API | http://localhost:3001/api/health |
| Health check DB | http://localhost:3001/api/health/db |
| Health check Redis | http://localhost:3001/api/health/redis |

---

## 5. Apagado del Sistema

```powershell
# Opción A: Script de apagado
.\scripts\stop-healthmex.ps1

# Opción B: Usando scripts de package.json
pnpm stop:all
```

El script `stop-healthmex.ps1` detiene todos los procesos de Node.js relacionados con Healthmex y los contenedores de Docker Compose.

---

## 6. Comandos de Desarrollo Individuales

### Typecheck (todos los paquetes)
```powershell
pnpm typecheck
```

### Lint (todos los paquetes)
```powershell
pnpm lint
```

### Pruebas de API
```powershell
# Desde la raíz
cd apps/api && npx vitest run

# Archivo específico
cd apps/api && npx vitest run conversation.test.ts
```

> **Nota:** `pnpm --filter @healthmex/api test` puede omitir pruebas en ciertas configuraciones. Usar `npx vitest run` directamente para mayor confiabilidad.

### Validación de Prisma
```powershell
$env:DATABASE_URL = "postgresql://healthmex:healthmex-dev-password@localhost:5433/healthmex?sslmode=disable"
pnpm --filter @repo/prisma exec prisma validate
```

### Generar cliente Prisma
```powershell
pnpm --filter @repo/prisma exec prisma generate
```

### Build de frontend
```powershell
pnpm --filter @healthmex/web run build
pnpm --filter @healthmex/admin run build
```

### Verificación de salud de puertos
```powershell
pnpm health:check
```

---

## 7. Variables de Entorno (.env)

El archivo `.env` en la raíz del proyecto contiene:

| Variable | Valor de desarrollo | Descripción |
|----------|-------------------|-------------|
| `NODE_ENV` | `development` | Entorno de ejecución |
| `PORT` | `3001` | Puerto de la API |
| `HOST` | `0.0.0.0` | Host de la API |
| `LOG_LEVEL` | `info` | Nivel de logging Pino |
| `VITE_API_URL` | `http://localhost:3001` | URL de la API para frontend |
| `CORS_ORIGIN` | `http://localhost:5174` | Origen CORS permitido |
| `DATABASE_URL` | `postgresql://healthmex:healthmex-dev-password@localhost:5433/healthmex?sslmode=disable` | Conexión PostgreSQL |
| `POSTGRES_DB` | `healthmex` | Nombre de la base de datos |
| `POSTGRES_USER` | `healthmex` | Usuario de PostgreSQL |
| `POSTGRES_PASSWORD` | `healthmex-dev-password` | Contraseña de PostgreSQL |
| `REDIS_URL` | `redis://localhost:6380` | Conexión Redis |
| `REDIS_PASSWORD` | `` (vacío) | Contraseña de Redis (vacío en dev) |
| `REDIS_PORT` | `6380` | Puerto de Redis |
| `JWT_SECRET` | `HEALTHMEX_DEV_RANDOM_JWT_SECRET_2026_12_01_CHANGE_IN_PRODUCTION_ABC123XYZ` | Secreto JWT (cambiar en producción) |
| `CURP_ENCRYPTION_KEY` | Clave base64 (32 bytes) | AES-256-GCM para cifrado CURP |
| `CURP_HMAC_KEY` | Clave base64 (32 bytes) | HMAC-SHA256 para búsqueda de CURP |

> **Importante:** Nunca commitear el archivo `.env`. Está en `.gitignore`.

---

## 8. Solución de Problemas Comunes

### Puerto en uso
Si un puerto ya está en uso, liberarlo o usar otro puerto modificando `.env` y `docker-compose.yml`.

### Docker no está corriendo
Iniciar Docker Desktop y verificar que el demonio de Docker responde:
```powershell
docker info
```

### Pruebas fallan con P2002/P2003
Estos errores de restricción única o clave foránea ocurren cuando las suites de prueba se ejecutan en paralelo. La configuración actual usa `maxWorkers: 1` en `vitest.config.ts` para forzar ejecución serial. Usar `npx vitest run` directamente.

### `pnpm --filter` omite pruebas
Este es un comportamiento conocido del filtro de pnpm con vitest. Usar `cd apps/api && npx vitest run` para ejecutar las pruebas de API.

### Prisma Client no generado
Ejecutar:
```powershell
$env:DATABASE_URL = "postgresql://healthmex:healthmex-dev-password@localhost:5433/healthmex?sslmode=disable"
pnpm --filter @repo/prisma exec prisma generate
```

---

## 9. Calidad de Código

Antes de considerar una tarea completa, ejecutar:

```powershell
pnpm typecheck   # Debe pasar sin errores
pnpm lint        # 0 errores (warnings pre-existentes son aceptables)
```

Y para las pruebas de API:
```powershell
cd apps/api && npx vitest run  # 182/182 pruebas pasando
```

---

## 10. Archivos Clave Modificados en PHASE 10

| Archivo | Cambio | Propósito |
|---------|--------|-----------|
| `apps/web/src/lib/api.ts` | URL base `localhost:80` → `localhost:3001` | Conectar frontend con API correcta |
| `apps/api/src/routes/conversation.ts` | Agregado `adminConversationRoutes` (4 endpoints) | Endpoints de conversación para admin |
| `apps/api/src/routes/conversation.ts` | Exportación de `adminConversationRoutes` | Registrable desde `routes/index.ts` |
| `apps/api/src/routes/index.ts` | Import y registro de `adminConversationRoutes` | Registrar rutas de conversación admin |
| `apps/api/src/routes/index.tsx` (web) | Removido `useState` no usado, fix `ind` possibly undefined | Corregir typecheck y lint |
| `apps/admin/src/components/layout/sidebar.tsx` | Removido `Settings` import no usado y enlaces muertos | Limpiar UI del admin |
| `apps/api/vitest.config.ts` | Agregado `maxWorkers: 1` | Ejecución serial de pruebas |
| `apps/api/src/security.test.ts` | Emails únicos con `Date.now()` | Evitar colisiones entre suites |
| `apps/api/src/patient.test.ts` | Emails y nombres de org únicos | Evitar colisiones entre suites |
| `apps/api/src/phase07.test.ts` | Nombres de org únicos | Evitar colisiones entre suites |
| `scripts/start-healthmex.ps1` | Nuevo | Arranque completo del sistema |
| `scripts/stop-healthmex.ps1` | Nuevo | Apagado completo del sistema |
| `package.json` (raíz) | Scripts `dev:all`, `stop:all`, `health:check` | Comandos de conveniencia |
