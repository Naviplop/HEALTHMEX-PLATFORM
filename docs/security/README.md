# Security Documentation

## Overview

Security is designed into the platform from the foundation.

### Security Principles

- No secrets in source code or Docker images
- Secrets managed via environment variables and GitHub Secrets
- TypeBox validation for all API inputs
- CORS configured explicitly for development origins
- Non-root Docker containers
- Dependency auditing with pnpm audit
- CodeQL static analysis
- Dependabot for dependency updates

### Data Protection

- No real patient data stored in development
- Multitenancy isolation by organization/clinic/branch (prepared)
- RBAC prepared (not implemented in PHASE 02)
- Audit trail prepared (not implemented in PHASE 02)

### Compliance

- Mexico LFPDPPP considerations documented in PHASE 01
- No HIPAA assumed
- Consent management for data processing (open question OQ-011)
