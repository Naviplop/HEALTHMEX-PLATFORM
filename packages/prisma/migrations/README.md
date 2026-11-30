# Prisma Migrations

## 20261130220412_init — PHASE 04 Domain Models

Creates all domain tables for Organization, Clinic, Branch,
User, OrganizationMembership, Role, Permission, RolePermission, and AuditLog.

Tables:
- HealthCheck (existing from PHASE 03)
- Organization — tenant root, soft-delete via deletedAt
- Clinic — belongs to Organization, soft-delete via deletedAt
- Branch — belongs to Clinic + Organization, soft-delete via deletedAt
- User — identity, independent of organizations
- OrganizationMembership — user ↔ organization link with role
- Role — named roles
- Permission — resource + action permissions
- RolePermission — role ↔ permission junction
- AuditLog — audit trail for tenant-scoped operations

All tenant-scoped tables include `organizationId` for direct tenant-indexed queries.
UUID primary keys. Foreign keys with ON DELETE CASCADE.
Soft delete via `deletedAt` on Organization, Clinic, Branch.
Unique constraints prevent duplicate names within scope.