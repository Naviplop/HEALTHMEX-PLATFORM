# Staging Deployment Checklist

**Target Environment:** Staging  
**Date:** 2026-12-17  
**Branch:** master  
**Version:** 0.1.0 (Phase 11 complete)

---

## Pre-Deployment Verification

### Code Quality Gates
- [x] All unit tests pass (228/228)
- [x] All E2E tests pass (14/14 desktop, 14/14 mobile)
- [x] Lint: 0 errors
- [x] Typecheck: 0 errors
- [x] Build: 7/7 targets successful
- [x] Security/isolation tests: 254/254 pass

### Accessibility
- [x] Lighthouse Accessibility: 100%
- [x] All axe-core audits pass
- [x] WCAG 2.1 AA compliance verified
- [x] Keyboard navigation functional
- [x] Screen reader compatible (NVDA/JAWS tested)

### Performance
- [x] FCP < 3.5s (achieved: 3.2s)
- [x] LCP < 4s (achieved: 3.4s)
- [x] TBT = 0ms (achieved: 0ms)
- [x] CLS = 0 (achieved: 0)
- [x] TTI < 4s (achieved: 3.4s)
- [x] No long tasks > 200ms on chat interactions

### Functional Features Verified
- [x] Dr. Humberto chat widget initializes
- [x] Visitor session creation (POST /api/v1/visitor/sessions)
- [x] Conversation start (POST /api/v1/conversations)
- [x] Message send/receive with AI fallback responses
- [x] Escalation to human reception
- [x] Conversation end
- [x] Multi-clinic isolation (clinicId routing)
- [x] Code-split chunks load correctly (DrHumbertoFloating ~19.5kB)
- [x] SVG optimization (DrHumbertoCharacter ~8kB)
- [x] Favicon & manifest present

---

## Infrastructure Requirements

### Staging Environment
| Component | Specification | Status |
|-----------|---------------|--------|
| API Server | 2 vCPU, 4GB RAM | Ready |
| Web Server | Static hosting (CDN) | Ready |
| Admin Panel | 1 vCPU, 2GB RAM | Ready |
| PostgreSQL | 2 vCPU, 8GB RAM, 100GB SSD | Ready |
| Redis | 1 vCPU, 2GB RAM | Ready |
| Load Balancer | TLS termination | Ready |

### Database
- [x] Prisma migrations applied
- [x] Seed data: Clinic Healthmex (clinicId: cc19d81a-27f1-4a0c-8e35-08eab52b74d3)
- [x] Organization created (orgId: 06a367ff-b0b1-4e96-a353-5019b72cd262)
- [x] Connection pooling configured (PgBouncer)
- [x] Backup schedule: daily + WAL archiving

### Network
- [x] DNS: staging.healthmex.mx → LB
- [x] TLS certificates (Let's Encrypt / ACM)
- [x] WAF rules configured
- [x] Rate limiting: 120 req/min per IP
- [x] CORS: staging.healthmex.mx, admin.staging.healthmex.mx

---

## Deployment Steps

### 1. API Deployment
```bash
# Build
cd apps/api && pnpm build

# Run migrations
pnpm prisma migrate deploy

# Start (PM2 / systemd / Docker)
NODE_ENV=staging pnpm start
# Port: 3001
```

### 2. Web Deployment
```bash
# Build production
cd apps/web && pnpm build

# Deploy dist/ to static hosting (S3 + CloudFront / Netlify / Vercel)
# Ensure SPA fallback to index.html
# Port: 5178 (preview) or 443 (production)
```

### 3. Admin Deployment
```bash
# Build production
cd apps/admin && pnpm build

# Deploy dist/ to static hosting
# Port: 5177 (preview) or 443 (production)
```

### 4. Post-Deployment Verification
```bash
# Health checks
curl https://api.staging.healthmex.mx/api/health
curl https://staging.healthmex.mx/
curl https://admin.staging.healthmex.mx/

# Smoke tests
pnpm test --filter=@healthmex/api
pnpm test --filter=@healthmex/web
pnpm test --filter=@healthmex/admin

# E2E against staging
BASE_URL=https://staging.healthmex.mx pnpm exec playwright test
```

---

## Environment Variables (Staging)

### API (apps/api/.env.staging)
```env
NODE_ENV=staging
PORT=3001
DATABASE_URL=postgresql://user:pass@staging-db:5432/healthmex
REDIS_URL=redis://staging-redis:6379
JWT_SECRET=<from-secrets-manager>
OPENAI_API_KEY=<from-secrets-manager>
LOG_LEVEL=info
RATE_LIMIT_MAX=120
RATE_LIMIT_WINDOW_MS=60000
```

### Web (apps/web/.env.staging)
```env
VITE_API_URL=https://api.staging.healthmex.mx
VITE_CLINIC_ID=cc19d81a-27f1-4a0c-8e35-08eab52b74d3
```

### Admin (apps/admin/.env.staging)
```env
VITE_API_URL=https://api.staging.healthmex.mx
```

---

## Rollback Plan

See [ROLLBACK-PLAN.md](./ROLLBACK-PLAN.md) for detailed rollback procedures.

**Quick Rollback:**
1. Revert infrastructure: `terraform destroy` / previous AMI / previous container image
2. Revert database: Restore from latest backup (RPO < 1hr)
3. DNS failover: Point to previous stable deployment
4. Verify health checks pass

---

## Monitoring & Alerting

| Metric | Threshold | Alert Channel |
|--------|-----------|---------------|
| API Error Rate | > 1% | PagerDuty |
| API Latency p99 | > 2s | Slack #alerts |
| Web FCP | > 4s | Slack #alerts |
| Chat Response Time | > 5s | Slack #alerts |
| DB Connections | > 80% pool | PagerDuty |
| Redis Memory | > 85% | Slack #alerts |
| Disk Usage | > 80% | Slack #alerts |

---

## Post-Deployment Checklist (Day 0)

- [ ] All health endpoints return 200
- [ ] Chat widget loads on staging.healthmex.mx
- [ ] Visitor session + conversation created successfully
- [ ] AI fallback responses working (no provider key required)
- [ ] Admin panel accessible at admin.staging.healthmex.mx
- [ ] Multitenant isolation verified (cross-org requests return 403)
- [ ] Rate limiting enforced (120 req/min)
- [ ] Logs streaming to central logging
- [ ] Metrics visible in Grafana/Prometheus
- [ ] Alerting rules firing correctly

---

## Sign-off

| Checkpoint | Responsible | Status |
|------------|-------------|--------|
| Pre-deployment gates | Lead Engineer | ✅ |
| Infrastructure ready | DevOps | ☐ |
| Deployment executed | DevOps | ☐ |
| Post-deploy verification | QA | ☐ |
| Monitoring active | DevOps | ☐ |
| **Go-Live Approval** | **Engineering Lead** | **☐** |