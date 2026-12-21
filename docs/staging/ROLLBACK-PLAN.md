# Rollback Plan

**Environment:** Staging  
**Date:** 2026-12-17  
**Version:** 0.1.0 (Phase 11 complete)  
**RTO Target:** < 15 minutes  
**RPO Target:** < 1 hour

---

## Rollback Triggers

| Trigger | Severity | Action |
|---------|----------|--------|
| API error rate > 5% for 5 min | Critical | Auto-rollback |
| Chat widget fails to load | Critical | Manual rollback |
| Database migration failure | Critical | Auto-rollback |
| Security incident (data leak) | Critical | Immediate rollback |
| Performance degradation > 50% | High | Manual rollback |
| Accessibility regression | Medium | Scheduled rollback |

---

## Rollback Strategies

### Strategy 1: Blue/Green Deployment (Preferred)
**Infrastructure:** Two identical environments (Blue=current, Green=new)

```bash
# 1. Deploy to Green (staging-green)
terraform apply -var="environment=staging-green"

# 2. Run smoke tests against Green
BASE_URL=https://staging-green.healthmex.mx pnpm test

# 3. Switch traffic (DNS/Load Balancer)
aws route53 change-resource-record-sets --hosted-zone-id ZXXX --change-batch '{
  "Changes": [{"Action": "UPSERT", "ResourceRecordSet": {
    "Name": "staging.healthmex.mx", "Type": "CNAME", "TTL": 60,
    "ResourceRecords": [{"Value": "staging-green-lb-xxx.elb.amazonaws.com"}]
  }}]
}'

# 4. Monitor for 10 minutes
# 5. If issues: switch back to Blue (instant)
# 6. If stable: decommission Blue after 1 hour
```

**RTO:** < 2 minutes (DNS TTL 60s)

---

### Strategy 2: Container Image Rollback (ECS/Fargate)
**Infrastructure:** ECS services with versioned task definitions

```bash
# 1. List task definition revisions
aws ecs list-task-definitions --family-prefix healthmex-api --status ACTIVE --sort DESC

# 2. Get previous stable revision ARN
PREV_ARN=$(aws ecs list-task-definitions --family-prefix healthmex-api --status ACTIVE --sort DESC --query 'taskDefinitionArns[1]' --output text)

# 3. Update service to previous revision
aws ecs update-service --cluster staging --service healthmex-api --task-definition $PREV_ARN --force-new-deployment

# 4. Wait for deployment
aws ecs wait services-stable --cluster staging --services healthmex-api

# 5. Repeat for web, admin services
```

**RTO:** < 5 minutes (ECS deployment)

---

### Strategy 3: Database Rollback (If Migration Applied)
**Prerequisites:** Point-in-time recovery enabled, WAL archiving

```bash
# 1. Identify restore point (before migration)
RESTORE_TIME="2026-12-17T14:00:00Z"  # Pre-deployment

# 2. Create restore cluster
aws rds restore-db-cluster-to-point-in-time \
  --db-cluster-identifier healthmex-staging-restored \
  --source-db-cluster-identifier healthmex-staging \
  --restore-to-time $RESTORE_TIME \
  --use-latest-restorable-time false

# 3. Wait for restore (5-10 min)
aws rds wait db-cluster-available --db-cluster-identifier healthmex-staging-restored

# 4. Update application connection string
# 5. Verify data integrity
pnpm test --filter=@healthmex/api

# 6. Switch DNS to restored cluster
```

**RTO:** < 15 minutes  
**RPO:** < 1 hour (continuous WAL archiving)

---

### Strategy 4: Full Infrastructure Rollback (Terraform)
**Use Case:** Infrastructure changes causing issues

```bash
# 1. Get previous state version
terraform state list

# 2. Rollback to previous state
terraform apply -state=terraform.tfstate.backup

# OR: Destroy and redeploy from known-good commit
git checkout <last-known-good-commit>
terraform apply
```

**RTO:** < 20 minutes

---

## Component-Specific Rollback Procedures

### API Service
```bash
# Quick rollback (Docker)
docker tag healthmex/api:previous healthmex/api:staging
docker push registry/healthmex/api:staging
kubectl rollout restart deployment/api -n staging

# Verify
curl https://api.staging.healthmex.mx/api/health
pnpm test --filter=@healthmex/api
```

### Web Application
```bash
# Static hosting rollback (S3 + CloudFront)
# 1. Copy previous build to S3
aws s3 sync s3://healthmex-web-staging-previous/ s3://healthmex-web-staging/ --delete

# 2. Invalidate CloudFront cache
aws cloudfront create-invalidation --distribution-id EXXX --paths "/*"

# 3. Verify
curl -I https://staging.healthmex.mx/
```

### Admin Panel
```bash
# Same as Web
aws s3 sync s3://healthmex-admin-staging-previous/ s3://healthmex-admin-staging/ --delete
aws cloudfront create-invalidation --distribution-id EYYY --paths "/*"
```

### Database (Schema Only - No Data Loss)
```bash
# If only schema migration failed, revert migration
cd apps/api
pnpm prisma migrate resolve --rolled-back <failed-migration-name>
pnpm prisma migrate deploy
```

---

## Verification Checklist (Post-Rollback)

| Check | Command | Expected |
|-------|---------|----------|
| API Health | `curl https://api.staging.healthmex.mx/api/health` | 200 OK |
| Web Load | `curl -I https://staging.healthmex.mx/` | 200 OK |
| Admin Load | `curl -I https://admin.staging.healthmex.mx/` | 200 OK |
| Chat Widget | Manual test | Opens, sends message |
| Database | `pnpm test --filter=@healthmex/api` | 204/204 pass |
| Isolation | `pnpm test --filter=@healthmex/api -- domain.test.ts` | 204/204 pass |
| Logs | Check CloudWatch/DataDog | No errors |
| Metrics | Grafana dashboard | Normal ranges |

---

## Communication Plan

### During Rollback
1. **Slack #incidents** - Post rollback initiation
2. **PagerDuty** - Acknowledge alert
3. **StatusPage** - Update "Degraded Performance" → "Under Maintenance"

### After Rollback
1. **Slack #incidents** - Post resolution with root cause
2. **StatusPage** - Update to "Operational"
3. **Postmortem** - Schedule within 48 hours
4. **Jira/Linear** - Create ticket for fix

---

## Runbook: Common Scenarios

### Scenario 1: Chat Widget Not Loading
**Symptoms:** 404 on `/assets/DrHumbertoFloating-*.js`, chat button non-functional
**Cause:** Build artifact mismatch / CDN cache
**Fix:** 
```bash
# Invalidate CDN, verify build output
aws cloudfront create-invalidation --distribution-id EXXX --paths "/assets/DrHumbertoFloating*"
```
**Rollback:** Revert Web deployment (Strategy 2)

### Scenario 2: API Returns 500 on Conversation Start
**Symptoms:** `POST /api/v1/conversations` → 500
**Cause:** Database migration issue / Prisma client mismatch
**Fix:** 
```bash
# Check logs, rollback migration if needed
pnpm prisma migrate resolve --rolled-back <migration>
```
**Rollback:** API container rollback (Strategy 2) + DB if needed (Strategy 3)

### Scenario 3: Multitenant Isolation Failure
**Symptoms:** Cross-org data visible in tests
**Cause:** Tenant context middleware regression
**Fix:** 
```bash
# Immediate rollback - security critical
aws ecs update-service --cluster staging --service healthmex-api --task-definition <prev-arn>
```
**Rollback:** Strategy 2 (immediate)

### Scenario 4: Performance Regression
**Symptoms:** LCP > 5s, chat response > 10s
**Cause:** Bundle size increase / unoptimized query
**Fix:** 
```bash
# Analyze bundle, check query plans
# Rollback if not quickly fixable
```
**Rollback:** Strategy 1 or 2

---

## Backup & Recovery Validation

### Monthly Drill
- [ ] Restore database from backup to test cluster
- [ ] Verify data integrity (row counts, constraints)
- [ ] Run full test suite against restored data
- [ ] Document RTO/RPO actuals

### Quarterly Review
- [ ] Test full blue/green switch
- [ ] Test container image rollback
- [ ] Test Terraform state rollback
- [ ] Update runbooks based on findings

---

## Contacts

| Role | Name | Contact | Escalation |
|------|------|---------|------------|
| Incident Commander | Lead Engineer | Slack @lead | Immediate |
| DevOps On-Call | DevOps Team | PagerDuty | 5 min |
| Database Admin | DBA Team | Slack @dba | 10 min |
| Security Lead | Security Team | Slack @security | 5 min |
| Engineering Manager | EM | Slack @em | 15 min |

---

## Approval

| Role | Name | Signature | Date |
|------|------|-----------|------|
| Lead Engineer | Kilo | ✅ | 2026-12-17 |
| DevOps Lead | | ☐ | |
| Security Lead | | ☐ | |
| Engineering Manager | | ☐ | |

---

**Document Version:** 1.0  
**Next Review:** 2027-03-17