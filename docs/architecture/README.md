# Architecture Documentation

## Overview

Healthmex Platform uses a modular monorepo architecture.

### Technology Stack

- **Monorepo:** pnpm workspaces + Turborepo
- **Frontend:** TanStack Start 1.0 + React + TypeScript
- **Backend:** Fastify 5 + TypeScript + TypeBox
- **Database:** PostgreSQL + Prisma + pgvector (future)
- **Cache & Queues:** Redis + BullMQ (future)
- **CI/CD:** GitHub Actions

### Structure

```
apps/
  web/      # Public site
  admin/    # Admin panel
  api/      # Fastify backend
packages/
  ui/       # Shared UI components
  contracts/# Shared API contracts
  ...
```

### Design Principles

- Modular monolith (not premature microservices)
- Type safety end-to-end (TypeScript strict)
- Shared contracts between frontend and backend
- No business logic in frontend
- Docker multi-stage builds
- Non-root containers
