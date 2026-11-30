import { describe, expect, it, afterAll, beforeAll } from "vitest";
import { buildApp } from "./index.js";
import { prisma } from "./infrastructure/prisma.js";
import { closeRedisClient } from "./infrastructure/redis.js";

let app: ReturnType<typeof buildApp>;

let orgAId: string;
let orgBId: string;
let clinicAId: string;
let clinicBId: string;
let branchClinicId: string;
let branchAId: string;

beforeAll(async () => {
  app = buildApp();
  await app.ready();
});

afterAll(async () => {
  // Cleanup test data
  await prisma.auditLog.deleteMany({ where: { action: { contains: "test" } } });
  await prisma.branch.deleteMany();
  await prisma.clinic.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organizationMembership.deleteMany();
  await prisma.role.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.rolePermission.deleteMany();
  await closeRedisClient();
  await prisma.$disconnect();
});

describe("Domain — Organization CRUD", () => {
  it("should create a valid organization", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/organizations",
      body: { name: "Clínica Salud Total" },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { id: string; name: string; status: string };
    expect(body.name).toBe("Clínica Salud Total");
    expect(body.status).toBe("ACTIVE");
    expect(typeof body.id).toBe("string");
    orgAId = body.id;
  });

  it("should reject duplicate organization name", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/organizations",
      body: { name: "Clínica Salud Total" },
    });
    expect(res.statusCode).toBe(409);
  });

  it("should create a second organization for cross-tenant tests", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/organizations",
      body: { name: "Clínica Santa María" },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { id: string };
    orgBId = body.id;
  });

  it("should list organizations scoped to tenant", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/organizations",
      headers: { "x-organization-id": orgAId },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { organizations: Array<{ id: string }> };
    expect(body.organizations).toBeDefined();
    expect(body.organizations.length).toBe(1);
    expect(body.organizations[0]?.id).toBe(orgAId);
  });

  it("should get organization by id (authorized)", async () => {
    const res = await app.inject({
      method: "GET",
      url: `/api/v1/organizations/${orgAId}`,
      headers: { "x-organization-id": orgAId },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { id: string; name: string };
    expect(body.id).toBe(orgAId);
    expect(body.name).toBe("Clínica Salud Total");
  });

  it("should reject get organization from another tenant", async () => {
    const res = await app.inject({
      method: "GET",
      url: `/api/v1/organizations/${orgBId}`,
      headers: { "x-organization-id": orgAId },
    });
    expect(res.statusCode).toBe(403);
  });

  it("should reject get organization without tenant context", async () => {
    const res = await app.inject({
      method: "GET",
      url: `/api/v1/organizations/${orgAId}`,
    });
    expect(res.statusCode).toBe(401);
  });

  it("should update organization (authorized)", async () => {
    const res = await app.inject({
      method: "PUT",
      url: `/api/v1/organizations/${orgAId}`,
      headers: { "x-organization-id": orgAId },
      body: { name: "Clínica Salud Total S.A. de C.V." },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { name: string };
    expect(body.name).toBe("Clínica Salud Total S.A. de C.V.");
  });

  it("should reject update organization from another tenant", async () => {
    const res = await app.inject({
      method: "PUT",
      url: `/api/v1/organizations/${orgBId}`,
      headers: { "x-organization-id": orgAId },
      body: { name: "Hacked" },
    });
    expect(res.statusCode).toBe(403);
  });

  it("should reject manipulating organizationId in body", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/clinics",
      headers: { "x-organization-id": orgAId },
      body: {
        organizationId: orgBId,
        name: "Cross-tenant Clinic",
      },
    });
    expect(res.statusCode).toBe(403);
  });
});

describe("Domain — Clinic CRUD", () => {
  it("should create a clinic within organization", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/clinics",
      headers: { "x-organization-id": orgAId },
      body: {
        organizationId: orgAId,
        name: "Clínica Centro",
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { id: string; organizationId: string; name: string };
    expect(body.name).toBe("Clínica Centro");
    expect(body.organizationId).toBe(orgAId);
    clinicAId = body.id;
  });

  it("should create a clinic in org B", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/clinics",
      headers: { "x-organization-id": orgBId },
      body: {
        organizationId: orgBId,
        name: "Clínica Norte",
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { id: string; organizationId: string };
    expect(body.organizationId).toBe(orgBId);
    clinicBId = body.id;
  });

  it("should list clinics scoped to tenant", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/clinics",
      headers: { "x-organization-id": orgAId },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { clinics: Array<{ id: string; organizationId: string }> };
    expect(body.clinics).toBeDefined();
    expect(body.clinics.length).toBe(1);
    expect(body.clinics[0]?.organizationId).toBe(orgAId);
  });

  it("should get clinic by id (authorized)", async () => {
    const res = await app.inject({
      method: "GET",
      url: `/api/v1/clinics/${clinicAId}`,
      headers: { "x-organization-id": orgAId },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { id: string; name: string };
    expect(body.id).toBe(clinicAId);
    expect(body.name).toBe("Clínica Centro");
  });

  it("should reject get clinic from another tenant", async () => {
    const res = await app.inject({
      method: "GET",
      url: `/api/v1/clinics/${clinicBId}`,
      headers: { "x-organization-id": orgAId },
    });
    expect(res.statusCode).toBe(403);
  });

  it("should update clinic (authorized)", async () => {
    const res = await app.inject({
      method: "PUT",
      url: `/api/v1/clinics/${clinicAId}`,
      headers: { "x-organization-id": orgAId },
      body: { name: "Clínica Centro Médico" },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { name: string };
    expect(body.name).toBe("Clínica Centro Médico");
  });

  it("should reject update clinic from another tenant", async () => {
    const res = await app.inject({
      method: "PUT",
      url: `/api/v1/clinics/${clinicBId}`,
      headers: { "x-organization-id": orgAId },
      body: { name: "Hacked Clinic" },
    });
    expect(res.statusCode).toBe(403);
  });

  it("should reject clinic with nonexistent organization", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/clinics",
      headers: { "x-organization-id": orgAId },
      body: {
        organizationId: "00000000-0000-0000-0000-000000000000",
        name: "Fake Clinic",
      },
    });
    expect(res.statusCode).toBe(403);
  });

  it("should reject duplicate clinic name within organization", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/clinics",
      headers: { "x-organization-id": orgAId },
      body: {
        organizationId: orgAId,
        name: "Clínica Centro Médico",
      },
    });
    expect(res.statusCode).toBe(409);
  });

  it("should delete clinic (soft delete)", async () => {
    const res = await app.inject({
      method: "DELETE",
      url: `/api/v1/clinics/${clinicAId}`,
      headers: { "x-organization-id": orgAId },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { success: boolean };
    expect(body.success).toBe(true);
  });
});

describe("Domain — Branch CRUD", () => {
  beforeAll(async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/clinics",
      headers: { "x-organization-id": orgAId },
      body: { organizationId: orgAId, name: "Clínica para Sucursales" },
    });
    expect(res.statusCode).toBe(201);
    branchClinicId = (res.json() as { id: string }).id;
  });

  it("should create a branch within clinic", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/branches",
      headers: { "x-organization-id": orgAId },
      body: {
        clinicId: branchClinicId,
        organizationId: orgAId,
        name: "Sucursal Principal",
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { id: string; clinicId: string; organizationId: string; name: string };
    expect(body.name).toBe("Sucursal Principal");
    expect(body.clinicId).toBe(branchClinicId);
    expect(body.organizationId).toBe(orgAId);
    branchAId = body.id;
  });

  it("should reject branch with clinic from another organization", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/branches",
      headers: { "x-organization-id": orgAId },
      body: {
        clinicId: clinicBId,
        organizationId: orgAId,
        name: "Cross-org Branch",
      },
    });
    expect(res.statusCode).toBe(403);
  });

  it("should list branches scoped to tenant", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/branches",
      headers: { "x-organization-id": orgAId },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { branches: Array<{ id: string; organizationId: string }> };
    expect(body.branches).toBeDefined();
    expect(body.branches.length).toBe(1);
    expect(body.branches[0]?.organizationId).toBe(orgAId);
  });

  it("should get branch by id (authorized)", async () => {
    const res = await app.inject({
      method: "GET",
      url: `/api/v1/branches/${branchAId}`,
      headers: { "x-organization-id": orgAId },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { id: string; name: string };
    expect(body.id).toBe(branchAId);
    expect(body.name).toBe("Sucursal Principal");
  });

  it("should reject get branch from another tenant", async () => {
    const res = await app.inject({
      method: "GET",
      url: `/api/v1/branches/${branchAId}`,
      headers: { "x-organization-id": orgBId },
    });
    expect(res.statusCode).toBe(403);
  });

  it("should update branch (authorized)", async () => {
    const res = await app.inject({
      method: "PUT",
      url: `/api/v1/branches/${branchAId}`,
      headers: { "x-organization-id": orgAId },
      body: { name: "Sucursal Principal Sur" },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { name: string };
    expect(body.name).toBe("Sucursal Principal Sur");
  });

  it("should delete branch (soft delete)", async () => {
    const res = await app.inject({
      method: "DELETE",
      url: `/api/v1/branches/${branchAId}`,
      headers: { "x-organization-id": orgAId },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { success: boolean };
    expect(body.success).toBe(true);
  });
});

describe("Security — Multitenant Isolation", () => {
  it("should reject create organization when manipulating organizationId", async () => {
    // POST /organizations doesn't take organizationId in body, but PUT does
    const res = await app.inject({
      method: "PUT",
      url: `/api/v1/organizations/${orgAId}`,
      headers: { "x-organization-id": orgBId },
      body: { name: "Attempted Takeover" },
    });
    expect(res.statusCode).toBe(403);
  });

  it("should not leak other tenant data in error messages", async () => {
    const res = await app.inject({
      method: "GET",
      url: `/api/v1/organizations/${orgBId}`,
      headers: { "x-organization-id": orgAId },
    });
    expect(res.statusCode).toBe(403);
    const body = res.json() as { message: string };
    expect(body.message).not.toContain(orgBId);
    expect(body.message).not.toContain("Santa María");
  });

  it("should reject request with invalid organizationId header", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/organizations",
      headers: {
        "x-organization-id": "00000000-0000-0000-0000-000000000000",
      },
    });
    expect(res.statusCode).toBe(401);
  });

  it("should reject request with malformed organizationId header", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/organizations",
      headers: {
        "x-organization-id": "not-a-uuid",
      },
    });
    expect(res.statusCode).toBe(401);
  });

  it("should not expose tenant data in 404 responses", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/organizations/00000000-0000-0000-0000-000000000000",
      headers: { "x-organization-id": orgAId },
    });
    expect(res.statusCode).toBe(403);
    const body = res.json() as { message: string };
    expect(body.message).not.toContain(orgAId);
  });
});

describe("Domain — Audit Log", () => {
  it("should create audit log entries for delete operations", async () => {
    const orgRes = await app.inject({
      method: "POST",
      url: "/api/v1/organizations",
      body: { name: "Org for Audit Test" },
    });
    expect(orgRes.statusCode).toBe(201);
    const auditOrgId = orgRes.json() as { id: string };

    const delRes = await app.inject({
      method: "DELETE",
      url: `/api/v1/organizations/${auditOrgId.id}`,
      headers: { "x-organization-id": auditOrgId.id },
    });
    expect(delRes.statusCode).toBe(200);

    const auditLogs = await prisma.auditLog.findMany({
      where: {
        organizationId: auditOrgId.id,
        action: "organization.delete",
      },
    });
    expect(auditLogs.length).toBeGreaterThan(0);
  });
});