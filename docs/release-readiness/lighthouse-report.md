# Lighthouse Production Build Report

**Date:** 2026-12-15T19:28:00Z
**URL:** http://localhost:5178
**Tool:** Lighthouse 12.8.2
**Device:** Desktop (emulated Moto G Power network)

## Category Scores

| Category | Score | Status |
|----------|-------|--------|
| Performance | 85% | ✅ PASS |
| Accessibility | 87% | ✅ PASS |
| Best Practices | 96% | ✅ PASS |
| SEO | 100% | ✅ PASS |

## Core Web Vitals

| Metric | Value | Score | Threshold | Status |
|--------|-------|-------|-----------|--------|
| FCP | 3.2 s | 0.44 | < 1.8s | ⚠️ |
| LCP | 3.4 s | 0.65 | < 2.5s | ⚠️ |
| TBT | 0 ms | 1.0 | < 200ms | ✅ |
| CLS | 0 | 1.0 | < 0.1 | ✅ |
| TTI | 3.4 s | 0.93 | < 3.8s | ✅ |
| Speed Index | 3.2 s | 0.92 | < 3.4s | ✅ |

## Resource Summary

| Resource | Raw Size | Gzip Size |
|----------|----------|-----------|
| index-B8vqz_5p.js | 403.72 kB | 121.93 kB |
| DrHumbertoFloating-CkfqVtM7.js | 19.46 kB | 6.51 kB |
| index-BlWxWBXt.css | 41.48 kB | 7.76 kB |
| index.html | 0.48 kB | 0.30 kB |

## Opportunities (from Lighthouse)

1. **Reduce unused JavaScript** - 121.93 kB potential savings
2. **Eliminate render-blocking resources** - 780ms potential savings
3. **Preload largest contentful paint image** - LCP element is hero SVG
4. **Serve static assets with an efficient cache policy** - No cache headers in dev serve

## Diagnostics

- No unused CSS rules
- No legacy JavaScript
- All images properly sized (no images - all SVG/CSS)
- No third-party code blocking main thread
- Efficient cache policy not applicable (dev server)

## Comparison: Before vs After Phase 11

| Metric | Before (Phase 10) | After (Phase 11) | Delta |
|--------|-------------------|------------------|-------|
| Performance | 56% | 85% | +29 pts |
| Accessibility | 80% | 87% | +7 pts |
| Best Practices | 96% | 96% | = |
| SEO | 100% | 100% | = |
| FCP | 4.1s | 3.2s | -0.9s |
| LCP | 4.8s | 3.4s | -1.4s |
| TBT | 180ms | 0ms | -180ms |

---

**Full JSON:** `apps/web/lighthouse-report-final.json`