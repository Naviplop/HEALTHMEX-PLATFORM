# PHASE 03 — INFRASTRUCTURE — Healthmex Platform

**Project:** Healthmex Platform  
**Version:** 1.0  
**Date:** 2026-11-30  
**Phase:** 03 — Local Infrastructure & Persistence Foundation  
**Status:** READY FOR HUMAN APPROVAL  

---

## 1. Arquitectura Implementada

PHASE 03 establece la infraestructura local reproducible y funcional para Healthmex Platform. No implementa módulos funcionales (pacientes, citas, médicos, etc.) — solo la base de persistencia y mensajería.

```
┌─────────────────────────────────────────────────────────────────┐
│                    Healthmex Platform (PHASE 03)                │
├─────────────────────────────────────────────────────────────────┤
│  Apps (frontend)                                                │
│  ┌─────────────┐  ┌─────────────┐                              │
│  │   web       │  │   admin     │                              │
│  │ TanStack    │  │ TanStack    │                              │
│  │ Start 1.0   │  │ Start 1.0   │                              │
│  └──────┬──────┘  └──────┬──────┘                              │
│         │                │                                       │
│         └────────────────┴─────────────┐                        │
│                                        │                        │
│  Apps (backend)                        │                        │
│  ┌─────────────┐                       │                        │
│  │   api       │                       │                        │
│  │ Fastify 5   │                       │                        │
│  │             │                       │                        │
│  │ ┌─────────┐ │                       │                        │
│  │ │Prisma   │ │                       │                        │
│  │ │Client   │ │                       │                        │
│  │ └────┬────┘ │                       │                        │
│  │ ┌────┴────┐ │                       │                        │
│  │ │Redis    │ │                       │                        │
│  │ │+BullMQ  │ │                       │                        │
│  │ └────┬────┘ │                       │                        │
│  └──────┴──────┘                       │                        │
│         │                              │                        │
│         └──────────────────────────────┘                        │
│                                        │                        │
│  Docker Compose (localhost only)     │                        │
│  ┌──────────────┐  ┌──────────────┐ │                        │
│  │  PostgreSQL  │  │    Redis     │ │                        │
│  │   :5433      │  │    :6380     │ │                        │
│  │  (pgvector   │  │  (appendonly │ │                        │
│  │   ready)     │  │   enabled)   │ │                        │
│  └──────────────┘  └──────────────┘ │                        │
└─────────────────────────────────────────────────────────────────┘
```

### Separación de Responsabilidades

| Paquete/App | Responsabilidad |
|-------------|-----------------|
| `packages/prisma` | Owner del schema Prisma, migraciones y cliente Prisma compartido |
| `packages/ai` | Únicamente contratos e interfaces de IA (sin proveedores implementados) |
| `apps/api` | Integración de infraestructura: Prisma client, Redis, BullMQ, health checks |
| `apps/web` | No accede directamente a PostgreSQL o Redis |
| `apps/admin` | No accede directamente a PostgreSQL o Redis |

El frontend nunca recibe credenciales de infraestructura.

---

## 2. Servicios

### PostgreSQL

| Propiedad | Valor |
|-----------|-------|
| Imagen | `postgres:16-alpine` |
| Contenedor | `healthmex-postgres` |
| Puerto host | `127.0.0.1:5433` (configurable vía `POSTGRES_PORT`) |
| Puerto contenedor | `5432` |
| Volumen | `postgres_data` |
| Healthcheck | `pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}` |
| Reinicio | `unless-stopped` |
| Interfaz | Solo localhost (127.0.0.1) |

### Redis

| Propiedad | Valor |
|-----------|-------|
| Imagen | `redis:7-alpine` |
| Contenedor | `healthmex-redis` |
| Puerto host | `127.0.0.1:6380` (configurable vía `REDIS_PORT`) |
| Puerto contenedor | `6379` |
| Volumen | `redis_data` |
| Persistencia | `--appendonly yes` (AOF habilitado) |
| Healthcheck | `redis-cli ping` |
| Reinicio | `unless-stopped` |
| Interfaz | Solo localhost (127.0.0.1) |
| Autenticación | Configurable vía `REDIS_PASSWORD` (deshabilitada por defecto en desarrollo) |

---

## 3. Volúmenes

| Volumen | Propósito |
|---------|-----------|
| `postgres_data` | Datos persistentes de PostgreSQL |
| `redis_data` | Datos persistentes de Redis (AOF) |

---

## 4. Puertos

| Servicio | Puerto Host | Puerto Contenedor | Acceso |
|----------|-------------|-------------------|--------|
| PostgreSQL | `127.0.0.1:5433` | `5432` | Solo localhost |
| Redis | `127.0.0.1:6380` | `6379` | Solo localhost |
| API (dev) | `localhost:3001` | — | Localhost |

---

## 5. Variables de Entorno

### Archivos

- `.env.example` — Plantilla de variables de entorno (no commitear)
- `.env.docker.example` — Plantilla para Docker Compose (no commitear)
- `.env` — Archivo local de desarrollo (gitignorado, no commitear)
- `.env.docker` — Archivo local para Docker (gitignorado, no commitear)

### Variables

| Variable | Descripción | Ejemplo | Obligatoria |
|----------|-------------|---------|-------------|
| `NODE_ENV` | Entorno de ejecución | `development` | No |
| `PORT` | Puerto de la API | `3001` | No |
| `HOST` | Host de la API | `0.0.0.0` | No |
| `LOG_LEVEL` | Nivel de logs | `info` | No |
| `DATABASE_URL` | URL de conexión PostgreSQL | `postgresql://user:pass@localhost:5433/db?sslmode=disable` | Sí |
| `POSTGRES_DB` | Nombre de la base de datos | `healthmex` | No (default: `healthmex`) |
| `POSTGRES_USER` | Usuario de PostgreSQL | `healthmex` | No (default: `healthmex`) |
| `POSTGRES_PASSWORD` | Contraseña de PostgreSQL | `change-me-in-production` | Sí |
| `POSTGRES_PORT` | Puerto host de PostgreSQL | `5433` | No |
| `REDIS_URL` | URL de conexión Redis | `redis://localhost:6380` | Sí |
| `REDIS_PASSWORD` | Contraseña de Redis | `change-me-in-production` | No (opcional en desarrollo) |
| `REDIS_PORT` | Puerto host de Redis | `6380` | No |
| `REDIS_HOST` | Host de Redis | `localhost` | No |

### Reglas de Seguridad

- Nunca subir archivos `.env` o `.env.docker` reales al repositorio
- No usar secretos hardcodeados en el código
- No imprimir contraseñas en logs
- Validar variables obligatorias al iniciar servicios (`validateEnv()` en `apps/api/src/infrastructure/env.ts`)
- Fallar de forma clara cuando falten variables obligatorias

---

## 6. Cómo Iniciar el Entorno

### Prerrequisitos

- Docker Engine instalado y en ejecución
- Docker Compose instalado
- pnpm 12.x instalado
- Node.js 22 LTS instalado

### Pasos

```powershell
# 1. Copiar plantillas de entorno
Copy-Item .env.example .env
Copy-Item .env.docker.example .env.docker
# Editar .env y .env.docker con valores apropiados

# 2. Instalar dependencias
pnpm install --frozen-lockfile

# 3. Generar cliente Prisma (requiere DATABASE_URL)
$env:DATABASE_URL="postgresql://healthmex:password@localhost:5433/healthmex?sslmode=disable"
pnpm --filter @repo/prisma prisma:generate

# 4. Levantar infraestructura con Docker Compose
docker compose -f infrastructure/docker/docker-compose.yml --env-file .env.docker up -d

# 5. Verificar que los servicios estén saludables
docker compose -f infrastructure/docker/docker-compose.yml --env-file .env.docker ps

# 6. Ejecutar pruebas de infraestructura
pnpm --filter @healthmex/api test

# 7. Ejecutar quality gates completos
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

---

## 7. Cómo Detener el Entorno

```powershell
docker compose -f infrastructure/docker/docker-compose.yml --env-file .env.docker down
```

Esto detiene y elimina los contenedores pero conserva los volúmenes persistentes (`postgres_data`, `redis_data`).

---

## 8. Cómo Reiniciar el Entorno

```powershell
docker compose -f infrastructure/docker/docker-compose.yml --env-file .env.docker restart
```

Los volúmenes persisten los datos entre reinicios.

---

## 9. Migraciones de Prisma

```powershell
# Validar el schema
pnpm --filter @repo/prisma prisma:validate

# Generar el cliente Prisma
pnpm --filter @repo/prisma prisma:generate

# Ejecutar migraciones de desarrollo (crea migraciones y las aplica)
pnpm --filter @repo/prisma prisma:migrate:dev

# Aplicar migraciones pendientes (producción)
pnpm --filter @repo/prisma prisma:migrate:deploy

# Verificar estado de migraciones
pnpm --filter @repo/prisma prisma:migrate:status

# Abrir Prisma Studio (interfaz web para gestionar datos)
pnpm --filter @repo/prisma prisma:studio
```

**Nota:** En PHASE 03 no hay modelos clínicos definidos. El schema contiene solo un modelo `HealthCheck` para pruebas de conectividad. Los modelos de dominio (Organization, Clinic, Branch, etc.) se agregarán en fases posteriores.

---

## 10. Cómo Verificar Conexiones

### PostgreSQL

```powershell
# Health endpoint de la API
curl http://localhost:3001/api/health/db

# Respuesta esperada: {"database":"postgresql","connected":true,"timestamp":"..."}
```

### Redis

```powershell
# Health endpoint de la API
curl http://localhost:3001/api/health/redis

# Respuesta esperada: {"redis":"redis","connected":true,"timestamp":"..."}
```

### Health general

```powershell
curl http://localhost:3001/api/health

# Respuesta esperada: {"status":"ok","timestamp":"...","version":"0.1.0"}
```

---

## 11. Persistencia

### PostgreSQL

Los datos se persisten en el volumen Docker `postgres_data`. Después de reiniciar los contenedores, los datos se conservan.

### Redis

Los datos se persisten en el volumen Docker `redis_data` con AOF (Append Only File) habilitado mediante `--appendonly yes`. Después de reiniciar los contenedores, los datos se conservan.

### Prueba de persistencia tras reinicio

```powershell
# 1. Insertar datos de prueba
# 2. Reiniciar contenedores
docker compose -f infrastructure/docker/docker-compose.yml --env-file .env.docker restart
# 3. Verificar que los datos persisten
```

---

## 12. Pruebas de Infraestructura

Las pruebas están en `apps/api/src/infrastructure.test.ts`:

| Prueba | Descripción |
|--------|-------------|
| `SELECT 1` | Ejecuta consulta real contra PostgreSQL vía Prisma |
| Health DB | Verifica `/api/health/db` reporta `connected: true` |
| Redis PING | Verifica conexión a Redis vía `redis-cli ping` |
| Health Redis | Verifica `/api/health/redis` reporta `connected: true` |
| BullMQ job | Crea cola, envía job, lo procesa con worker, verifica completado |
| Cierre de conexiones | Verifica cierre ordenado de Redis y Prisma |

Ejecutar: `pnpm --filter @healthmex/api test`

---

## 13. Solución de Errores Frecuentes

| Error | Causa | Solución |
|-------|-------|----------|
| `Missing required environment variable: DATABASE_URL` | `.env` no configurado | Copiar `.env.example` a `.env` y completar valores |
| `Missing required environment variable: REDIS_URL` | `.env` no configurado | Copiar `.env.example` a `.env` y completar valores |
| Puerto 5433/6380 en uso | Otro servicio usando el puerto | Cambiar `POSTGRES_PORT` o `REDIS_PORT` en `.env.docker` |
| Contenedores no están healthy | Servicios aún iniciando | Esperar y verificar con `docker compose ps` |
| BullMQ no procesa jobs | Redis no accesible o worker no listo | Verificar `REDIS_HOST`/`REDIS_PORT`, usar `worker.waitUntilReady()` |
| Prisma generate falla | `DATABASE_URL` no configurado | Establecer `DATABASE_URL` antes de ejecutar `prisma generate` |

---

## 14. Consideraciones de Seguridad

- PostgreSQL y Redis están vinculados solo a `127.0.0.1` (no expuestos a interfaces públicas)
- Las credenciales se gestionan vía variables de entorno, nunca hardcodeadas
- No se usa el usuario `postgres` (admin) para la conexión de la aplicación; se usa `healthmex`
- No se registran credenciales en logs (Pino con nivel configurado)
- Cierre ordenado de conexiones (Prisma `$disconnect()`, Redis `quit()`)
- Docker Compose sin privilegios innecesarios (usuario no root en Dockerfiles de apps)
- `.env` y `.env.docker` están en `.gitignore`
- Las 19 vulnerabilidades de PHASE 02 están en dependencias transitivas; ninguna afecta runtime de producción

---

## 15. Próximos Pasos (PHASE 04+)

1. Definir modelos de dominio en `packages/prisma/schema.prisma` (Organization, Clinic, Branch)
2. Crear migraciones de Prisma para los modelos de dominio
3. Implementar endpoints de API en `apps/api`
4. Implementar páginas y componentes en `apps/web` y `apps/admin`
5. Configurar colas BullMQ para notificaciones, procesamiento de documentos, etc.
