# Healthmex Platform

Enterprise clinical SaaS platform foundation built with:

- **Monorepo:** pnpm workspaces + Turborepo
- **Frontend:** TanStack Start 1.0 + React + TypeScript (TanStack Router, TanStack Query, Vite, Tailwind CSS, shadcn/ui)
- **Backend:** Fastify 5 + TypeScript + TypeBox
- **Database:** PostgreSQL + Prisma + pgvector (future)
- **Cache & Queues:** Redis + BullMQ (future)
- **CI/CD:** GitHub Actions

## Structure

```
apps/
  web/          # Public site (TanStack Start)
  admin/        # Admin panel (TanStack Start)
  api/          # Backend API (Fastify)
packages/
  ui/           # Shared UI components
  contracts/    # Shared API contracts (TypeBox)
  config-typescript/  # Shared TypeScript config
  config-eslint/      # Shared ESLint config
  prisma/         # Prisma schema owner (future)
  ai/             # AI interfaces/contracts (future)
infrastructure/
  docker/       # Dockerfiles
  scripts/      # Infrastructure scripts
docs/           # Documentation
.github/        # GitHub Actions workflows
```

## Getting Started

```bash
# Install dependencies
pnpm install

# Run all apps in dev mode
pnpm dev

# Build all packages and apps
pnpm build

# Typecheck all packages and apps
pnpm typecheck

# Lint all packages and apps
pnpm lint

# Run tests
pnpm test

# Run security audit
pnpm audit
```

## Phases

- **PHASE 00:** Environment audit (complete)
- **PHASE 01:** Functional specification (complete, approved)
- **PHASE 02:** Enterprise foundation & scaffold (in progress)
- **PHASE 03:** Infrastructure (PostgreSQL, Redis, Docker Compose)

## Open Questions

See `docs/PROJECT-BACKLOG.md` for open questions OQ-001 to OQ-029 carried from PHASE 01.
