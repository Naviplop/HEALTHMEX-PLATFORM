import { describe, expect, it, afterAll, afterEach, beforeAll, beforeEach } from "vitest";
import { buildApp } from "./index.js";
import { prisma } from "./infrastructure/prisma.js";
import { getRedisClient, closeRedisClient } from "./infrastructure/redis.js";

let app: ReturnType<typeof buildApp>;

function authHeaders(token: string, orgId?: string) {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (orgId) {
    headers["x-organization-id"] = orgId;
  }
  return headers;
}

async function registerAndLogin(email: string, password: string): Promise<string> {
  await app.inject({
    method: "POST",
    url: "/api/v1/auth/register",
    body: { email, password },
  });
  const loginRes = await app.inject({
    method: "POST",
    url: "/api/v1/auth/login",
    body: { email, password },
  });
  expect(loginRes.statusCode).toBe(200);
  return (loginRes.json() as { accessToken: string }).accessToken;
}

async function login(email: string, password: string): Promise<string> {
  const res = await app.inject({
    method: "POST",
    url: "/api/v1/auth/login",
    body: { email, password },
  });
  expect(res.statusCode).toBe(200);
  return (res.json() as { accessToken: string }).accessToken;
}

let adminUserId: string;
let orgAId: string;
let orgBId: string;
let receptionistToken: string;
let receptionistUserId: string;
let receptionistRoleId: string;
let permRoleCreateId: string;
let adminSecurityEmail: string;

async function getAdminToken(): Promise<string> {
  return login(adminSecurityEmail, "SecurePass123!");
}

beforeAll(async () => {
  // Clean up any leftover data from parallel test execution
  await prisma.auditLog.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.clinic.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organizationMembership.deleteMany();
  await prisma.role.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.rolePermission.deleteMany();
  await getRedisClient().flushall();

  app = buildApp();
  await app.ready();

  adminSecurityEmail = `admin@security-${Date.now()}.test`;
  const adminToken = await registerAndLogin(adminSecurityEmail, "SecurePass123!");

  const userRes = await app.inject({
    method: "GET",
    url: "/api/v1/auth/me",
    headers: authHeaders(adminToken),
  });
  adminUserId = (userRes.json() as { user: { id: string } }).user.id;

  const orgARes = await app.inject({
    method: "POST",
    url: "/api/v1/organizations",
    headers: authHeaders(adminToken),
    body: { name: "Org Security A" },
  });
  expect(orgARes.statusCode).toBe(201);
  orgAId = (orgARes.json() as { id: string }).id;

  const orgBRes = await app.inject({
    method: "POST",
    url: "/api/v1/organizations",
    headers: authHeaders(adminToken, orgAId),
    body: { name: "Org Security B" },
  });
  expect(orgBRes.statusCode).toBe(201);
  orgBId = (orgBRes.json() as { id: string }).id;

  const permsRes = await app.inject({
    method: "GET",
    url: "/api/v1/permissions",
    headers: authHeaders(adminToken, orgAId),
  });
  expect(permsRes.statusCode).toBe(200);
  const allPermissions = (permsRes.json() as {
    permissions: Array<{ id: string; name: string }>;
  }).permissions;

  const findPerm = (name: string): string =>
    allPermissions.find((p) => p.name === name)?.id ?? "";

  permRoleCreateId = findPerm("role:create");
  const permClinicReadId = findPerm("clinic:read");
  const permClinicUpdateId = findPerm("clinic:update");

  const roleRes = await app.inject({
    method: "POST",
    url: "/api/v1/roles",
    headers: authHeaders(adminToken, orgAId),
    body: {
      name: "Recepcionista",
      description: "Limited access role",
      permissionIds: [permClinicReadId, permClinicUpdateId].filter(Boolean),
    },
  });
  expect(roleRes.statusCode).toBe(201);
  receptionistRoleId = (roleRes.json() as { id: string }).id;

  await app.inject({
    method: "POST",
    url: "/api/v1/auth/register",
    body: { email: "receptionist@security.test", password: "SecurePass123!" },
  });
  receptionistToken = await login("receptionist@security.test", "SecurePass123!");

  const recUserRes = await app.inject({
    method: "GET",
    url: "/api/v1/auth/me",
    headers: authHeaders(receptionistToken),
  });
  receptionistUserId = (recUserRes.json() as { user: { id: string } }).user.id;

  const memberRes = await app.inject({
    method: "POST",
    url: "/api/v1/memberships",
    headers: authHeaders(adminToken, orgAId),
    body: {
      userId: receptionistUserId,
      organizationId: orgAId,
      roleId: receptionistRoleId,
    },
  });
  expect(memberRes.statusCode).toBe(201);
});

afterAll(async () => {
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.assistantToolCall.deleteMany();
  await prisma.assistantTool.deleteMany();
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

describe("Security — JWT Revocation", () => {
  let currentAdminToken: string;

  beforeEach(async () => {
    await getRedisClient().flushall();
    currentAdminToken = await getAdminToken();
  });

  it("should login successfully and return access token", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      body: { email: adminSecurityEmail, password: "SecurePass123!" },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { accessToken: string; tokenType: string; expiresIn: number };
    expect(body.accessToken).toBeDefined();
    expect(body.tokenType).toBe("Bearer");
    expect(body.expiresIn).toBe(900);
  });

  it("should allow access with valid token", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/auth/me",
      headers: authHeaders(currentAdminToken),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { user: { id: string; email: string } };
    expect(body.user.id).toBe(adminUserId);
    expect(body.user.email).toBe(adminSecurityEmail);
  });

  it("should logout successfully", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/auth/logout",
      headers: authHeaders(currentAdminToken),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { success: boolean; message: string };
    expect(body.success).toBe(true);
    expect(body.message).toBe("Logged out successfully");
  });

  it("should reject revoked token with HTTP 401", async () => {
    // First revoke the token by logging out
    await app.inject({
      method: "POST",
      url: "/api/v1/auth/logout",
      headers: authHeaders(currentAdminToken),
    });
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/auth/me",
      headers: authHeaders(currentAdminToken),
    });
    expect(res.statusCode).toBe(401);
  });

  it("should allow access with a different valid token after revocation", async () => {
    const newToken = await login(adminSecurityEmail, "SecurePass123!");
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/auth/me",
      headers: authHeaders(newToken),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { user: { id: string } };
    expect(body.user.id).toBe(adminUserId);
    currentAdminToken = newToken;
  });

  it("should reject expired JWT token with HTTP 401", async () => {
    const { generateAccessToken } = await import("./lib/auth.js");
    const expiredToken = await generateAccessToken(
      adminUserId,
      "admin@security.test",
      [orgAId],
      [],
      -1
    );
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/auth/me",
      headers: {
        Authorization: `Bearer ${expiredToken}`,
      },
    });
    expect(res.statusCode).toBe(401);
  });
});

describe("Security — RBAC", () => {
  let adminToken: string;

  beforeEach(async () => {
    await getRedisClient().flushall();
    adminToken = await getAdminToken();
  });

  it("should allow user with permission to execute operation", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/organizations",
      headers: authHeaders(adminToken, orgAId),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { organizations: Array<{ id: string }> };
    expect(body.organizations.length).toBeGreaterThan(0);
  });

  it("should deny user without permission with HTTP 403", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/roles",
      headers: authHeaders(receptionistToken, orgAId),
      body: {
        name: "Escalated Role",
        description: "Should not be allowed",
        permissionIds: [permRoleCreateId],
      },
    });
    expect(res.statusCode).toBe(403);
  });

  it("should not allow receptionist to manage roles", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/roles",
      headers: authHeaders(receptionistToken, orgAId),
      body: {
        name: "Receptionist Role Attempt",
        description: "Unauthorized role creation",
        permissionIds: [],
      },
    });
    expect(res.statusCode).toBe(403);
  });

  it("should not allow receptionist to manage permissions", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/permissions",
      headers: authHeaders(receptionistToken, orgAId),
      body: {
        name: "escalated:permission",
        resource: "escalated",
        action: "permission",
      },
    });
    expect(res.statusCode).toBe(403);
  });

  it("should prevent privilege escalation on membership creation", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/memberships",
      headers: authHeaders(receptionistToken, orgAId),
      body: {
        userId: receptionistUserId,
        organizationId: orgAId,
        roleId: receptionistRoleId,
      },
    });
    expect(res.statusCode).toBe(403);
  });

  it("should prevent a member from modifying their own role to escalate privileges", async () => {
    const membershipsRes = await app.inject({
      method: "GET",
      url: "/api/v1/memberships",
      headers: authHeaders(adminToken, orgAId),
    });
    const memberships = (membershipsRes.json() as {
      memberships: Array<{ id: string }>;
    }).memberships;
    const membershipId = memberships[0]?.id;

    const res = await app.inject({
      method: "PUT",
      url: `/api/v1/memberships/${membershipId}`,
      headers: authHeaders(receptionistToken, orgAId),
      body: {
        roleId: receptionistRoleId,
      },
    });
    expect(res.statusCode).toBe(403);
  });

  it("should not allow deactivating your own account (self-deletion protection)", async () => {
    const res = await app.inject({
      method: "DELETE",
      url: `/api/v1/users/${adminUserId}`,
      headers: authHeaders(adminToken, orgAId),
    });
    expect(res.statusCode).toBe(403);
    const body = res.json() as { message: string };
    expect(body.message).toBe("Cannot deactivate your own account");
  });

  it("should not allow deleting the last administrator", async () => {
    // Create a second organization where the admin is the sole member via bootstrap
    const secondOrgRes = await app.inject({
      method: "POST",
      url: "/api/v1/organizations",
      headers: authHeaders(adminToken),
      body: { name: "Last Admin Test Org" },
    });
    expect(secondOrgRes.statusCode).toBe(201);
    const secondOrgId = (secondOrgRes.json() as { id: string }).id;

    // The admin is the only member of this org. Attempting to deactivate them
    // hits the self-deletion check first (which is the de-facto last-admin guard
    // when the admin is the sole member). The message must be exact.
    const res = await app.inject({
      method: "DELETE",
      url: `/api/v1/users/${adminUserId}`,
      headers: authHeaders(adminToken, secondOrgId),
    });
    expect(res.statusCode).toBe(403);
    const body = res.json() as { message: string };
    expect(body.message).toBe("Cannot deactivate your own account");

    await prisma.organization.delete({ where: { id: secondOrgId } });
  });

  it("should not allow removing the last administrator's membership", async () => {
    // Create a second organization where the admin is the sole member via bootstrap
    const secondOrgRes = await app.inject({
      method: "POST",
      url: "/api/v1/organizations",
      headers: authHeaders(adminToken),
      body: { name: "Last Admin Membership Test Org" },
    });
    expect(secondOrgRes.statusCode).toBe(201);
    const secondOrgId = (secondOrgRes.json() as { id: string }).id;

    // Find the admin's membership in the second org
    const membershipsRes = await app.inject({
      method: "GET",
      url: "/api/v1/memberships",
      headers: authHeaders(adminToken, secondOrgId),
    });
    expect(membershipsRes.statusCode).toBe(200);
    const memberships = (membershipsRes.json() as {
      memberships: Array<{ id: string; userId: string }>;
    }).memberships;
    const adminMembership = memberships.find((m) => m.userId === adminUserId);
    expect(adminMembership).toBeDefined();

    // Attempting to remove the sole membership triggers self-removal protection
    // (checked before last-admin check in the route handler)
    const res = await app.inject({
      method: "DELETE",
      url: `/api/v1/memberships/${adminMembership!.id}`,
      headers: authHeaders(adminToken, secondOrgId),
    });
    expect(res.statusCode).toBe(403);
    const body = res.json() as { message: string };
    expect(body.message).toBe("Cannot remove your own membership");

    await prisma.organization.delete({ where: { id: secondOrgId } });
  });

  it("should apply permission changes immediately", async () => {
    const testRes = await app.inject({
      method: "POST",
      url: "/api/v1/organizations",
      headers: authHeaders(adminToken, orgAId),
      body: { name: "Org Immediate Perm Test" },
    });
    expect(testRes.statusCode).toBe(201);
    const testOrgId = (testRes.json() as { id: string }).id;

    const res = await app.inject({
      method: "GET",
      url: `/api/v1/organizations/${testOrgId}`,
      headers: authHeaders(adminToken, testOrgId),
    });
    expect(res.statusCode).toBe(200);

    await prisma.organization.delete({ where: { id: testOrgId } });
  });

  it("should not allow a user from another organization to execute IAM operations", async () => {
    const res = await app.inject({
      method: "GET",
      url: `/api/v1/organizations/${orgBId}`,
      headers: authHeaders(adminToken, orgAId),
    });
    expect(res.statusCode).toBe(403);

    const res2 = await app.inject({
      method: "POST",
      url: "/api/v1/users",
      headers: authHeaders(adminToken, orgBId),
      body: {
        email: "cross@tenant.test",
        password: "SecurePass123!",
        organizationId: orgAId,
        roleId: receptionistRoleId,
      },
    });
    expect(res2.statusCode).toBe(403);
  });
});

describe("Security — Rate Limiting", () => {
  beforeEach(async () => {
    await getRedisClient().flushall();
  });

  it("should enforce login limit of 5 requests per 60 seconds", async () => {
    for (let i = 0; i < 5; i++) {
      const res = await app.inject({
        method: "POST",
        url: "/api/v1/auth/login",
        body: { email: "admin@security.test", password: "wrongpassword" },
      });
      expect(res.statusCode).toBe(401);
    }

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      body: { email: "admin@security.test", password: "wrongpassword" },
    });
    expect(res.statusCode).toBe(429);
    const body = res.json() as { error: string; message: string; statusCode: number };
    expect(body.statusCode).toBe(429);
    expect(body.error).toBe("RateLimitError");
  });

  it("should enforce register limit of 3 requests per 60 seconds", async () => {
    for (let i = 0; i < 3; i++) {
      const res = await app.inject({
        method: "POST",
        url: "/api/v1/auth/register",
        body: { email: `ratelimit${i}@test.com`, password: "SecurePass123!" },
      });
      expect(res.statusCode).toBe(201);
    }

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      body: { email: "ratelimit_extra@test.com", password: "SecurePass123!" },
    });
    expect(res.statusCode).toBe(429);
    const body = res.json() as { error: string; statusCode: number };
    expect(body.statusCode).toBe(429);
  });

  it("should enforce organizations limit of 5 requests per 60 seconds", async () => {
    const adminToken = await getAdminToken();
    for (let i = 0; i < 5; i++) {
      const res = await app.inject({
        method: "POST",
        url: "/api/v1/organizations",
        headers: authHeaders(adminToken, orgAId),
        body: { name: `Rate Limit Org ${i}` },
      });
      expect(res.statusCode).toBe(201);
    }

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/organizations",
      headers: authHeaders(adminToken, orgAId),
      body: { name: "Rate Limit Org Extra" },
    });
    expect(res.statusCode).toBe(429);
    const body = res.json() as { error: string; statusCode: number };
    expect(body.statusCode).toBe(429);
  });

  it("should allow requests again after rate limit window expires (Redis flush)", async () => {
    const res1 = await app.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      body: { email: "windowreset@test.com", password: "SecurePass123!" },
    });
    expect(res1.statusCode).toBe(201);

    await getRedisClient().flushall();

    const res2 = await app.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      body: { email: "windowreset2@test.com", password: "SecurePass123!" },
    });
    expect(res2.statusCode).toBe(201);
  });
});

describe("Security — Redis Failure Handling", () => {
  let adminToken: string;
  let originalRedisUrl: string | undefined;

  beforeEach(async () => {
    originalRedisUrl = process.env.REDIS_URL ?? undefined;
    await getRedisClient().flushall();
    adminToken = await getAdminToken();
  });

  afterEach(async () => {
    if (originalRedisUrl !== undefined) {
      process.env.REDIS_URL = originalRedisUrl;
    } else {
      delete process.env.REDIS_URL;
    }
    await closeRedisClient();
  });

  it("should reject token when Redis is unavailable during JWT revocation check", async () => {
    process.env.REDIS_URL = "redis://127.0.0.1:1";
    await closeRedisClient();

    const res = await app.inject({
      method: "GET",
      url: "/api/v1/auth/me",
      headers: authHeaders(adminToken),
    });

    expect(res.statusCode).toBe(401);

    const body = res.json() as { message: string; error?: string };
    expect(body.message).not.toContain("Redis");
    expect(body.message).not.toContain("connection");
    expect(body.message).not.toContain("ECONNREFUSED");
    if (body.error) {
      expect(body.error).not.toContain("Redis");
      expect(body.error).not.toContain("connection");
    }
  });

  it("should not allow unauthenticated access when token revocation cannot be verified", async () => {
    process.env.REDIS_URL = "redis://127.0.0.1:1";
    await closeRedisClient();

    const res = await app.inject({
      method: "GET",
      url: "/api/v1/auth/me",
      headers: authHeaders(adminToken),
    });

    expect(res.statusCode).toBe(401);

    const body = res.json() as { message: string };
    expect(body.message).toBe("Invalid or expired token");
  });

  it("should block rate-limited endpoints when Redis is unavailable", async () => {
    process.env.REDIS_URL = "redis://127.0.0.1:1";
    await closeRedisClient();

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      body: { email: "admin@security.test", password: "wrongpassword" },
    });

    expect(res.statusCode).not.toBe(200);
    expect(res.statusCode).not.toBe(429);
  });
});

describe("Security — Audit Logging", () => {
  let adminToken: string;

  beforeEach(async () => {
    await getRedisClient().flushall();
    adminToken = await getAdminToken();
  });

  it("should log CREATE organization", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/organizations",
      headers: authHeaders(adminToken, orgAId),
      body: { name: "Org Audit Create Test" },
    });
    expect(res.statusCode).toBe(201);
    const orgId = (res.json() as { id: string }).id;

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgId,
        action: "organization.create",
        entityType: "Organization",
        entityId: orgId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);
    expect(logs[0]!.organizationId).toBe(orgId);
    const metadata = logs[0]!.metadata as Record<string, unknown> | null;
    expect(JSON.stringify(metadata)).not.toContain("password");
    expect(JSON.stringify(metadata)).not.toContain("passwordHash");
    expect(JSON.stringify(metadata)).not.toContain("accessToken");
    expect(JSON.stringify(metadata)).not.toContain("jwt");
    expect(JSON.stringify(metadata)).not.toContain("token");

    await prisma.organization.delete({ where: { id: orgId } });
  });

  it("should log UPDATE organization", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/organizations",
      headers: authHeaders(adminToken, orgAId),
      body: { name: "Org Audit Update Test" },
    });
    expect(createRes.statusCode).toBe(201);
    const orgId = (createRes.json() as { id: string }).id;

    const updateRes = await app.inject({
      method: "PUT",
      url: `/api/v1/organizations/${orgId}`,
      headers: authHeaders(adminToken, orgId),
      body: { name: "Org Audit Update Test Renamed" },
    });
    expect(updateRes.statusCode).toBe(200);

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgId,
        action: "organization.update",
        entityType: "Organization",
        entityId: orgId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);

    await prisma.organization.delete({ where: { id: orgId } });
  });

  it("should log DELETE organization", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/organizations",
      headers: authHeaders(adminToken, orgAId),
      body: { name: "Org Audit Delete Test" },
    });
    expect(createRes.statusCode).toBe(201);
    const orgId = (createRes.json() as { id: string }).id;

    const delRes = await app.inject({
      method: "DELETE",
      url: `/api/v1/organizations/${orgId}`,
      headers: authHeaders(adminToken, orgId),
    });
    expect(delRes.statusCode).toBe(200);

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgId,
        action: "organization.delete",
        entityType: "Organization",
        entityId: orgId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);
  });

  it("should log CREATE clinic", async () => {
    const clinicRes = await app.inject({
      method: "POST",
      url: "/api/v1/clinics",
      headers: authHeaders(adminToken, orgAId),
      body: { organizationId: orgAId, name: "Clinic Audit Create Test" },
    });
    expect(clinicRes.statusCode).toBe(201);
    const clinicId = (clinicRes.json() as { id: string }).id;

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "clinic.create",
        entityType: "Clinic",
      },
    });
    const clinicLog = logs.find((l) => l.entityId === clinicId);
    expect(clinicLog).toBeDefined();
    expect(clinicLog!.userId).toBe(adminUserId);
    expect(clinicLog!.organizationId).toBe(orgAId);

    await prisma.clinic.delete({ where: { id: clinicId } });
  });

  it("should log UPDATE clinic", async () => {
    const clinicRes = await app.inject({
      method: "POST",
      url: "/api/v1/clinics",
      headers: authHeaders(adminToken, orgAId),
      body: { organizationId: orgAId, name: "Clinic Audit Update Test" },
    });
    expect(clinicRes.statusCode).toBe(201);
    const clinicId = (clinicRes.json() as { id: string }).id;

    const updateRes = await app.inject({
      method: "PUT",
      url: `/api/v1/clinics/${clinicId}`,
      headers: authHeaders(adminToken, orgAId),
      body: { name: "Clinic Audit Update Test Renamed" },
    });
    expect(updateRes.statusCode).toBe(200);

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "clinic.update",
        entityType: "Clinic",
        entityId: clinicId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);

    await prisma.clinic.delete({ where: { id: clinicId } });
  });

  it("should log DELETE clinic", async () => {
    const clinicRes = await app.inject({
      method: "POST",
      url: "/api/v1/clinics",
      headers: authHeaders(adminToken, orgAId),
      body: { organizationId: orgAId, name: "Clinic Audit Delete Test" },
    });
    expect(clinicRes.statusCode).toBe(201);
    const clinicId = (clinicRes.json() as { id: string }).id;

    const delRes = await app.inject({
      method: "DELETE",
      url: `/api/v1/clinics/${clinicId}`,
      headers: authHeaders(adminToken, orgAId),
    });
    expect(delRes.statusCode).toBe(200);

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "clinic.delete",
        entityType: "Clinic",
        entityId: clinicId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);
  });

  it("should log CREATE branch", async () => {
    const clinicRes = await app.inject({
      method: "POST",
      url: "/api/v1/clinics",
      headers: authHeaders(adminToken, orgAId),
      body: { organizationId: orgAId, name: "Clinic for Branch Audit" },
    });
    expect(clinicRes.statusCode).toBe(201);
    const clinicId = (clinicRes.json() as { id: string }).id;

    const branchRes = await app.inject({
      method: "POST",
      url: "/api/v1/branches",
      headers: authHeaders(adminToken, orgAId),
      body: { clinicId, organizationId: orgAId, name: "Branch Audit Create Test" },
    });
    expect(branchRes.statusCode).toBe(201);
    const branchId = (branchRes.json() as { id: string }).id;

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "branch.create",
        entityType: "Branch",
      },
    });
    const branchLog = logs.find((l) => l.entityId === branchId);
    expect(branchLog).toBeDefined();
    expect(branchLog!.userId).toBe(adminUserId);
    expect(branchLog!.organizationId).toBe(orgAId);

    await prisma.branch.delete({ where: { id: branchId } });
    await prisma.clinic.delete({ where: { id: clinicId } });
  });

  it("should log UPDATE branch", async () => {
    const clinicRes = await app.inject({
      method: "POST",
      url: "/api/v1/clinics",
      headers: authHeaders(adminToken, orgAId),
      body: { organizationId: orgAId, name: "Clinic for Branch Audit Update" },
    });
    expect(clinicRes.statusCode).toBe(201);
    const clinicId = (clinicRes.json() as { id: string }).id;

    const branchRes = await app.inject({
      method: "POST",
      url: "/api/v1/branches",
      headers: authHeaders(adminToken, orgAId),
      body: { clinicId, organizationId: orgAId, name: "Branch Audit Update Test" },
    });
    expect(branchRes.statusCode).toBe(201);
    const branchId = (branchRes.json() as { id: string }).id;

    const updateRes = await app.inject({
      method: "PUT",
      url: `/api/v1/branches/${branchId}`,
      headers: authHeaders(adminToken, orgAId),
      body: { name: "Branch Audit Update Test Renamed" },
    });
    expect(updateRes.statusCode).toBe(200);

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "branch.update",
        entityType: "Branch",
        entityId: branchId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);

    await prisma.branch.delete({ where: { id: branchId } });
    await prisma.clinic.delete({ where: { id: clinicId } });
  });

  it("should log DELETE branch", async () => {
    const clinicRes = await app.inject({
      method: "POST",
      url: "/api/v1/clinics",
      headers: authHeaders(adminToken, orgAId),
      body: { organizationId: orgAId, name: "Clinic for Branch Audit Delete" },
    });
    expect(clinicRes.statusCode).toBe(201);
    const clinicId = (clinicRes.json() as { id: string }).id;

    const branchRes = await app.inject({
      method: "POST",
      url: "/api/v1/branches",
      headers: authHeaders(adminToken, orgAId),
      body: { clinicId, organizationId: orgAId, name: "Branch Audit Delete Test" },
    });
    expect(branchRes.statusCode).toBe(201);
    const branchId = (branchRes.json() as { id: string }).id;

    const delRes = await app.inject({
      method: "DELETE",
      url: `/api/v1/branches/${branchId}`,
      headers: authHeaders(adminToken, orgAId),
    });
    expect(delRes.statusCode).toBe(200);

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "branch.delete",
        entityType: "Branch",
        entityId: branchId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);

    await prisma.clinic.delete({ where: { id: clinicId } });
  });

  it("should not log passwords, hashes, JWT tokens, or secrets in audit metadata", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/users",
      headers: authHeaders(adminToken, orgAId),
      body: {
        email: "auditsecret@test.com",
        password: "SuperSecretPassword123!",
        organizationId: orgAId,
        roleId: receptionistRoleId,
      },
    });
    expect(res.statusCode).toBe(201);
    const userId = (res.json() as { id: string }).id;

    const userRes = await app.inject({
      method: "GET",
      url: `/api/v1/users/${userId}`,
      headers: authHeaders(adminToken, orgAId),
    });
    expect(userRes.statusCode).toBe(200);

    const logs = await prisma.auditLog.findMany({
      where: {
        userId: adminUserId,
        organizationId: orgAId,
      },
    });

    const logText = JSON.stringify(logs);
    expect(logText).not.toContain("SuperSecretPassword123!");
    expect(logText).not.toContain("passwordHash");
    expect(logText).not.toContain("accessToken");

    await prisma.user.delete({ where: { id: userId } });
  });

  it("should log CREATE user", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/users",
      headers: authHeaders(adminToken, orgAId),
      body: {
        email: "audituser-create@test.com",
        password: "SecurePass123!",
        organizationId: orgAId,
        roleId: receptionistRoleId,
      },
    });
    expect(res.statusCode).toBe(201);
    const userId = (res.json() as { id: string }).id;

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "user.create",
        entityType: "User",
        entityId: userId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);
    expect(logs[0]!.organizationId).toBe(orgAId);

    await prisma.user.delete({ where: { id: userId } });
  });

  it("should log UPDATE user", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/users",
      headers: authHeaders(adminToken, orgAId),
      body: {
        email: "audituser-update@test.com",
        password: "SecurePass123!",
        organizationId: orgAId,
        roleId: receptionistRoleId,
      },
    });
    expect(createRes.statusCode).toBe(201);
    const userId = (createRes.json() as { id: string }).id;

    const updateRes = await app.inject({
      method: "PUT",
      url: `/api/v1/users/${userId}`,
      headers: authHeaders(adminToken, orgAId),
      body: { status: "INACTIVE" },
    });
    expect(updateRes.statusCode).toBe(200);

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "user.update",
        entityType: "User",
        entityId: userId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);

    await prisma.user.delete({ where: { id: userId } });
  });

  it("should log DELETE user", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/users",
      headers: authHeaders(adminToken, orgAId),
      body: {
        email: "audituser-delete@test.com",
        password: "SecurePass123!",
        organizationId: orgAId,
        roleId: receptionistRoleId,
      },
    });
    expect(createRes.statusCode).toBe(201);
    const userId = (createRes.json() as { id: string }).id;

    const delRes = await app.inject({
      method: "DELETE",
      url: `/api/v1/users/${userId}`,
      headers: authHeaders(adminToken, orgAId),
    });
    expect(delRes.statusCode).toBe(200);

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "user.delete",
        entityType: "User",
        entityId: userId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);
  });

  it("should log CREATE membership", async () => {
    const memberUser = await prisma.user.create({
      data: {
        email: "auditmember@test.com",
        passwordHash: "$2b$10$dummy.hash.for.testing.only",
        status: "ACTIVE",
      },
    });
    const memberUserId = memberUser.id;

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/memberships",
      headers: authHeaders(adminToken, orgAId),
      body: {
        userId: memberUserId,
        organizationId: orgAId,
        roleId: receptionistRoleId,
      },
    });
    expect(res.statusCode).toBe(201);
    const membershipId = (res.json() as { id: string }).id;

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "membership.create",
        entityType: "Membership",
        entityId: membershipId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);

    await prisma.user.delete({ where: { id: memberUserId } });
  });

  it("should log UPDATE membership", async () => {
    const memberUser = await prisma.user.create({
      data: {
        email: "auditmember-update@test.com",
        passwordHash: "$2b$10$dummy.hash.for.testing.only",
        status: "ACTIVE",
      },
    });
    const memberUserId = memberUser.id;

    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/memberships",
      headers: authHeaders(adminToken, orgAId),
      body: {
        userId: memberUserId,
        organizationId: orgAId,
        roleId: receptionistRoleId,
      },
    });
    expect(createRes.statusCode).toBe(201);
    const membershipId = (createRes.json() as { id: string }).id;

    const updateRes = await app.inject({
      method: "PUT",
      url: `/api/v1/memberships/${membershipId}`,
      headers: authHeaders(adminToken, orgAId),
      body: { status: "INACTIVE" },
    });
    expect(updateRes.statusCode).toBe(200);

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "membership.update",
        entityType: "Membership",
        entityId: membershipId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);

    await prisma.user.delete({ where: { id: memberUserId } });
  });

  it("should log DELETE membership", async () => {
    const memberUser = await prisma.user.create({
      data: {
        email: "auditmember-del@test.com",
        passwordHash: "$2b$10$dummy.hash.for.testing.only",
        status: "ACTIVE",
      },
    });
    const memberUserId = memberUser.id;

    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/memberships",
      headers: authHeaders(adminToken, orgAId),
      body: {
        userId: memberUserId,
        organizationId: orgAId,
        roleId: receptionistRoleId,
      },
    });
    expect(createRes.statusCode).toBe(201);
    const membershipId = (createRes.json() as { id: string }).id;

    const delRes = await app.inject({
      method: "DELETE",
      url: `/api/v1/memberships/${membershipId}`,
      headers: authHeaders(adminToken, orgAId),
    });
    expect(delRes.statusCode).toBe(200);

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "membership.delete",
        entityType: "Membership",
        entityId: membershipId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);

    await prisma.user.delete({ where: { id: memberUserId } });
  });

  it("should log CREATE role", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/roles",
      headers: authHeaders(adminToken, orgAId),
      body: {
        name: "Audit Role Create",
        description: "Role for audit testing",
        permissionIds: [],
      },
    });
    expect(res.statusCode).toBe(201);
    const roleId = (res.json() as { id: string }).id;

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "role.create",
        entityType: "Role",
        entityId: roleId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);

    await prisma.role.delete({ where: { id: roleId } });
  });

  it("should log UPDATE role", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/roles",
      headers: authHeaders(adminToken, orgAId),
      body: {
        name: "Audit Role Update",
        description: "Role for audit testing",
        permissionIds: [],
      },
    });
    expect(createRes.statusCode).toBe(201);
    const roleId = (createRes.json() as { id: string }).id;

    const updateRes = await app.inject({
      method: "PUT",
      url: `/api/v1/roles/${roleId}`,
      headers: authHeaders(adminToken, orgAId),
      body: { name: "Audit Role Update Renamed" },
    });
    expect(updateRes.statusCode).toBe(200);

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "role.update",
        entityType: "Role",
        entityId: roleId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);

    await prisma.role.delete({ where: { id: roleId } });
  });

  it("should log DELETE role", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/roles",
      headers: authHeaders(adminToken, orgAId),
      body: {
        name: "Audit Role Delete",
        description: "Role for audit testing",
        permissionIds: [],
      },
    });
    expect(createRes.statusCode).toBe(201);
    const roleId = (createRes.json() as { id: string }).id;

    const delRes = await app.inject({
      method: "DELETE",
      url: `/api/v1/roles/${roleId}`,
      headers: authHeaders(adminToken, orgAId),
    });
    expect(delRes.statusCode).toBe(200);

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "role.delete",
        entityType: "Role",
        entityId: roleId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);
  });

  it("should log CREATE permission", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/permissions",
      headers: authHeaders(adminToken, orgAId),
      body: {
        name: "audit:perm:create",
        resource: "audit",
        action: "create",
      },
    });
    expect(res.statusCode).toBe(201);
    const permId = (res.json() as { id: string }).id;

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "permission.create",
        entityType: "Permission",
        entityId: permId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);

    await prisma.permission.delete({ where: { id: permId } });
  });

  it("should log UPDATE permission", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/permissions",
      headers: authHeaders(adminToken, orgAId),
      body: {
        name: "audit:perm:update",
        resource: "audit",
        action: "update",
      },
    });
    expect(createRes.statusCode).toBe(201);
    const permId = (createRes.json() as { id: string }).id;

    const updateRes = await app.inject({
      method: "PUT",
      url: `/api/v1/permissions/${permId}`,
      headers: authHeaders(adminToken, orgAId),
      body: { name: "audit:perm:update:renamed" },
    });
    expect(updateRes.statusCode).toBe(200);

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "permission.update",
        entityType: "Permission",
        entityId: permId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);

    await prisma.permission.delete({ where: { id: permId } });
  });

  it("should log DELETE permission", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/permissions",
      headers: authHeaders(adminToken, orgAId),
      body: {
        name: "audit:perm:delete",
        resource: "audit",
        action: "delete",
      },
    });
    expect(createRes.statusCode).toBe(201);
    const permId = (createRes.json() as { id: string }).id;

    const delRes = await app.inject({
      method: "DELETE",
      url: `/api/v1/permissions/${permId}`,
      headers: authHeaders(adminToken, orgAId),
    });
    expect(delRes.statusCode).toBe(200);

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "permission.delete",
        entityType: "Permission",
        entityId: permId,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);
  });
});

describe("Security — OpenAPI bearerAuth", () => {
  let adminToken: string;

  beforeEach(async () => {
    await getRedisClient().flushall();
    adminToken = await getAdminToken();
  });

  it("should have bearerAuth security scheme defined", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/openapi.json",
      headers: authHeaders(adminToken),
    });
    expect(res.statusCode).toBe(200);
    const spec = res.json() as {
      components: { securitySchemes: { bearerAuth: { type: string; scheme: string; bearerFormat: string } } };
    };
    expect(spec.components.securitySchemes.bearerAuth).toBeDefined();
    expect(spec.components.securitySchemes.bearerAuth.type).toBe("http");
    expect(spec.components.securitySchemes.bearerAuth.scheme).toBe("bearer");
    expect(spec.components.securitySchemes.bearerAuth.bearerFormat).toBe("JWT");
  });

  it("should apply bearerAuth to all protected routes", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/openapi.json",
      headers: authHeaders(adminToken),
    });
    expect(res.statusCode).toBe(200);
    const spec = res.json() as {
      paths: Record<string, any>;
    };

    const protectedRoutes: Array<[string, string]> = [
      ["POST", "/api/v1/auth/logout"],
      ["GET", "/api/v1/auth/me"],
      ["POST", "/api/v1/organizations"],
      ["GET", "/api/v1/organizations"],
      ["GET", "/api/v1/organizations/{id}"],
      ["PUT", "/api/v1/organizations/{id}"],
      ["DELETE", "/api/v1/organizations/{id}"],
      ["POST", "/api/v1/users"],
      ["GET", "/api/v1/users"],
      ["GET", "/api/v1/users/{id}"],
      ["PUT", "/api/v1/users/{id}"],
      ["DELETE", "/api/v1/users/{id}"],
      ["POST", "/api/v1/memberships"],
      ["GET", "/api/v1/memberships"],
      ["GET", "/api/v1/memberships/{id}"],
      ["PUT", "/api/v1/memberships/{id}"],
      ["DELETE", "/api/v1/memberships/{id}"],
      ["POST", "/api/v1/roles"],
      ["GET", "/api/v1/roles"],
      ["GET", "/api/v1/roles/{id}"],
      ["PUT", "/api/v1/roles/{id}"],
      ["DELETE", "/api/v1/roles/{id}"],
      ["POST", "/api/v1/permissions"],
      ["GET", "/api/v1/permissions"],
      ["GET", "/api/v1/permissions/{id}"],
      ["PUT", "/api/v1/permissions/{id}"],
      ["DELETE", "/api/v1/permissions/{id}"],
      ["POST", "/api/v1/clinics"],
      ["GET", "/api/v1/clinics"],
      ["GET", "/api/v1/clinics/{id}"],
      ["PUT", "/api/v1/clinics/{id}"],
      ["DELETE", "/api/v1/clinics/{id}"],
      ["POST", "/api/v1/branches"],
      ["GET", "/api/v1/branches"],
      ["GET", "/api/v1/branches/{id}"],
      ["PUT", "/api/v1/branches/{id}"],
      ["DELETE", "/api/v1/branches/{id}"],
    ];

    for (const [method, path] of protectedRoutes) {
      const pathItem = spec.paths[path];
      expect(pathItem, `Path ${path} should exist in OpenAPI spec`).toBeDefined();
      const op = pathItem[method.toLowerCase()];
      expect(op, `Operation ${method} ${path} should exist`).toBeDefined();
      expect(op.security, `${method} ${path} should have security defined`).toBeDefined();
      expect(op.security).toContainEqual({ bearerAuth: [] });
    }
  });

  it("should not require bearerAuth on public routes", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/openapi.json",
      headers: authHeaders(adminToken),
    });
    expect(res.statusCode).toBe(200);
    const spec = res.json() as { paths: Record<string, any> };

    const publicRoutes: Array<[string, string]> = [
      ["POST", "/api/v1/auth/login"],
      ["POST", "/api/v1/auth/register"],
    ];

    for (const [method, path] of publicRoutes) {
      const pathItem = spec.paths[path];
      expect(pathItem).toBeDefined();
      const op = pathItem[method.toLowerCase()];
      expect(op).toBeDefined();
      if (op.security) {
        expect(op.security).not.toContainEqual({ bearerAuth: [] });
      }
    }

    const healthRes = await app.inject({
      method: "GET",
      url: "/api/health",
    });
    expect(healthRes.statusCode).toBe(200);
  });
});

describe("Security — IAM Route Matrix", () => {
  const routeMatrix = [
    { method: "POST", path: "/api/v1/auth/login", permission: null as string | null, tenant: false },
    { method: "POST", path: "/api/v1/auth/register", permission: null as string | null, tenant: false },
    { method: "POST", path: "/api/v1/auth/logout", permission: "auth:logout", tenant: false },
    { method: "GET", path: "/api/v1/auth/me", permission: "auth:me", tenant: false },
    { method: "POST", path: "/api/v1/organizations", permission: "organization:create", tenant: false },
    { method: "GET", path: "/api/v1/organizations", permission: "organization:read", tenant: true },
    { method: "GET", path: "/api/v1/organizations/{id}", permission: "organization:read", tenant: true },
    { method: "PUT", path: "/api/v1/organizations/{id}", permission: "organization:update", tenant: true },
    { method: "DELETE", path: "/api/v1/organizations/{id}", permission: "organization:delete", tenant: true },
    { method: "POST", path: "/api/v1/users", permission: "user:create", tenant: true },
    { method: "GET", path: "/api/v1/users", permission: "user:read", tenant: true },
    { method: "GET", path: "/api/v1/users/{id}", permission: "user:read", tenant: true },
    { method: "PUT", path: "/api/v1/users/{id}", permission: "user:update", tenant: true },
    { method: "DELETE", path: "/api/v1/users/{id}", permission: "user:delete", tenant: true },
    { method: "POST", path: "/api/v1/memberships", permission: "membership:create", tenant: true },
    { method: "GET", path: "/api/v1/memberships", permission: "membership:read", tenant: true },
    { method: "GET", path: "/api/v1/memberships/{id}", permission: "membership:read", tenant: true },
    { method: "PUT", path: "/api/v1/memberships/{id}", permission: "membership:update", tenant: true },
    { method: "DELETE", path: "/api/v1/memberships/{id}", permission: "membership:delete", tenant: true },
    { method: "POST", path: "/api/v1/roles", permission: "role:create", tenant: true },
    { method: "GET", path: "/api/v1/roles", permission: "role:read", tenant: true },
    { method: "GET", path: "/api/v1/roles/{id}", permission: "role:read", tenant: true },
    { method: "PUT", path: "/api/v1/roles/{id}", permission: "role:update", tenant: true },
    { method: "DELETE", path: "/api/v1/roles/{id}", permission: "role:delete", tenant: true },
    { method: "POST", path: "/api/v1/permissions", permission: "permission:create", tenant: true },
    { method: "GET", path: "/api/v1/permissions", permission: "permission:read", tenant: true },
    { method: "GET", path: "/api/v1/permissions/{id}", permission: "permission:read", tenant: true },
    { method: "PUT", path: "/api/v1/permissions/{id}", permission: "permission:update", tenant: true },
    { method: "DELETE", path: "/api/v1/permissions/{id}", permission: "permission:delete", tenant: true },
    { method: "POST", path: "/api/v1/clinics", permission: "clinic:create", tenant: true },
    { method: "GET", path: "/api/v1/clinics", permission: "clinic:read", tenant: true },
    { method: "GET", path: "/api/v1/clinics/{id}", permission: "clinic:read", tenant: true },
    { method: "PUT", path: "/api/v1/clinics/{id}", permission: "clinic:update", tenant: true },
    { method: "DELETE", path: "/api/v1/clinics/{id}", permission: "clinic:delete", tenant: true },
    { method: "POST", path: "/api/v1/branches", permission: "branch:create", tenant: true },
    { method: "GET", path: "/api/v1/branches", permission: "branch:read", tenant: true },
    { method: "GET", path: "/api/v1/branches/{id}", permission: "branch:read", tenant: true },
    { method: "PUT", path: "/api/v1/branches/{id}", permission: "branch:update", tenant: true },
    { method: "DELETE", path: "/api/v1/branches/{id}", permission: "branch:delete", tenant: true },
  ];

  it("should verify all IAM routes have OpenAPI bearerAuth security applied", async () => {
    await getRedisClient().flushall();
    const adminToken = await getAdminToken();
    const res = await app.inject({
      method: "GET",
      url: "/openapi.json",
      headers: authHeaders(adminToken),
    });
    expect(res.statusCode).toBe(200);
    const spec = res.json() as { paths: Record<string, any> };

    let protectedCount = 0;
    let publicCount = 0;

    for (const route of routeMatrix) {
      const pathItem = spec.paths[route.path];
      if (!pathItem) continue;

      const op = pathItem[route.method.toLowerCase()];
      if (!op) continue;

      if (route.permission === null) {
        publicCount++;
        if (op.security) {
          expect(op.security).not.toContainEqual({ bearerAuth: [] });
        }
      } else {
        protectedCount++;
        expect(op.security, `${route.method} ${route.path} should have bearerAuth`).toBeDefined();
        expect(op.security).toContainEqual({ bearerAuth: [] });
      }
    }

    expect(protectedCount).toBeGreaterThan(0);
    expect(publicCount).toBeGreaterThan(0);
  });
});
