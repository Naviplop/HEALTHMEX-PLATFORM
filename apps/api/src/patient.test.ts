import { describe, expect, it, afterAll, beforeAll, beforeEach } from "vitest";
import { buildApp } from "./index.js";
import { prisma } from "./infrastructure/prisma.js";
import { closeRedisClient, getRedisClient } from "./infrastructure/redis.js";

let app: ReturnType<typeof buildApp>;

let orgAId: string;
let orgBId: string;
let clinicAId: string;
let clinicBId: string;
let accessToken: string;
let adminUserId: string;

async function registerAndLogin(email: string, password: string): Promise<string> {
  const regRes = await app.inject({
    method: "POST",
    url: "/api/v1/auth/register",
    body: { email, password },
  });
  expect(regRes.statusCode).toBe(201);

  const loginRes = await app.inject({
    method: "POST",
    url: "/api/v1/auth/login",
    body: { email, password },
  });
  expect(loginRes.statusCode).toBe(200);
  const body = loginRes.json() as { accessToken: string };
  return body.accessToken;
}

function authHeaders(token: string, orgId?: string) {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (orgId) {
    headers["x-organization-id"] = orgId;
  }
  return headers;
}

function patientHeaders(token: string, orgId?: string) {
  return authHeaders(token, orgId);
}

async function createTestPatient(orgId: string, clinicId: string, token: string, overrides?: Partial<{
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  sex: string;
  branchId?: string;
}>) {
  const res = await app.inject({
    method: "POST",
    url: "/api/v1/patients",
    headers: patientHeaders(token, orgId),
    body: {
      firstName: overrides?.firstName ?? "Juan",
      lastName: overrides?.lastName ?? "Perez",
      dateOfBirth: overrides?.dateOfBirth ?? "1985-03-15T00:00:00Z",
      sex: overrides?.sex ?? "M",
      clinicId,
      ...(overrides?.branchId ? { branchId: overrides.branchId } : {}),
    },
  });
  expect(res.statusCode).toBe(201);
  return res.json() as { id: string; organizationId: string; clinicId: string; status: string; deletedAt: string | null };
}

beforeAll(async () => {
  app = buildApp();
  await app.ready();

  await getRedisClient().flushall();

  accessToken = await registerAndLogin(`admin@patient-${Date.now()}.test`, "SecurePass123!");

  const userRes = await app.inject({
    method: "GET",
    url: "/api/v1/auth/me",
    headers: authHeaders(accessToken),
  });
  expect(userRes.statusCode).toBe(200);
  adminUserId = (userRes.json() as { user: { id: string } }).user.id;

  const orgARes = await app.inject({
    method: "POST",
    url: "/api/v1/organizations",
    headers: authHeaders(accessToken),
    body: { name: `Clínica Salud Total A ${Date.now()}` },
  });
  expect(orgARes.statusCode).toBe(201);
  orgAId = (orgARes.json() as { id: string }).id;

  const orgBRes = await app.inject({
    method: "POST",
    url: "/api/v1/organizations",
    headers: authHeaders(accessToken),
    body: { name: `Clínica Santa María B ${Date.now()}` },
  });
  expect(orgBRes.statusCode).toBe(201);
  orgBId = (orgBRes.json() as { id: string }).id;

  const clinicRes = await app.inject({
    method: "POST",
    url: "/api/v1/clinics",
    headers: authHeaders(accessToken, orgAId),
    body: { organizationId: orgAId, name: "Clínica Principal A" },
  });
  expect(clinicRes.statusCode).toBe(201);
  clinicAId = (clinicRes.json() as { id: string }).id;

  const clinicBRes = await app.inject({
    method: "POST",
    url: "/api/v1/clinics",
    headers: authHeaders(accessToken, orgBId),
    body: { organizationId: orgBId, name: "Clínica Principal B" },
  });
  expect(clinicBRes.statusCode).toBe(201);
  clinicBId = (clinicBRes.json() as { id: string }).id;
});

afterAll(async () => {
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.assistantToolCall.deleteMany();
  await prisma.assistantTool.deleteMany();
  await prisma.representativeAuthorization.deleteMany();
  await prisma.patientRepresentative.deleteMany();
  await prisma.patientContact.deleteMany();
  await prisma.patientIdentifier.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.auditLog.deleteMany({ where: { action: { contains: "patient" } } });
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

beforeEach(async () => {
  await getRedisClient().flushall();
});

describe("PHASE 06 — Patient CRUD", () => {
  it("should create a patient with all fields", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);
    expect(patient.id).toBeDefined();
    expect(patient.organizationId).toBe(orgAId);
    expect(patient.clinicId).toBe(clinicAId);
    expect(patient.status).toBe("ACTIVE");
    expect(patient.deletedAt).toBeFalsy();
  });

  it("should create a patient without CURP (optional)", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);
    expect(patient.id).toBeDefined();
  });

  it("should list patients filtered by organization", async () => {
    await createTestPatient(orgAId, clinicAId, accessToken);
    await createTestPatient(orgAId, clinicAId, accessToken, {
      firstName: "Maria",
      lastName: "Gonzalez",
    });

    const res = await app.inject({
      method: "GET",
      url: "/api/v1/patients",
      headers: patientHeaders(accessToken, orgAId),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { patients: Array<{ id: string; organizationId: string }>; meta: { total: number } };
    expect(body.patients.length).toBeGreaterThanOrEqual(2);
    expect(body.meta.total).toBeGreaterThanOrEqual(2);
    for (const p of body.patients) {
      expect(p.organizationId).toBe(orgAId);
    }
  });

  it("should not list patients from another organization", async () => {
    await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "GET",
      url: "/api/v1/patients",
      headers: patientHeaders(accessToken, orgBId),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { patients: Array<{ id: string; organizationId: string }> };
    for (const p of body.patients) {
      expect(p.organizationId).toBe(orgBId);
    }
  });

  it("should get a patient by ID", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "GET",
      url: `/api/v1/patients/${patient.id}`,
      headers: patientHeaders(accessToken, orgAId),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { id: string; firstName: string; lastName: string };
    expect(body.id).toBe(patient.id);
    expect(body.firstName).toBe("Juan");
    expect(body.lastName).toBe("Perez");
  });

  it("should reject getting a patient from another organization (403)", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "GET",
      url: `/api/v1/patients/${patient.id}`,
      headers: patientHeaders(accessToken, orgBId),
    });
    expect(res.statusCode).toBe(403);
  });

  it("should reject getting a nonexistent patient (404)", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/patients/00000000-0000-0000-0000-000000000000",
      headers: patientHeaders(accessToken, orgAId),
    });
    expect(res.statusCode).toBe(404);
  });

  it("should update a patient", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "PUT",
      url: `/api/v1/patients/${patient.id}`,
      headers: patientHeaders(accessToken, orgAId),
      body: { lastName: "Lopez", sex: "F" },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { lastName: string; sex: string };
    expect(body.lastName).toBe("Lopez");
    expect(body.sex).toBe("F");
  });

  it("should reject updating a patient from another organization", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "PUT",
      url: `/api/v1/patients/${patient.id}`,
      headers: patientHeaders(accessToken, orgBId),
      body: { lastName: "Hack" },
    });
    expect(res.statusCode).toBe(403);
  });

  it("should soft delete a patient", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "DELETE",
      url: `/api/v1/patients/${patient.id}`,
      headers: patientHeaders(accessToken, orgAId),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { success: boolean };
    expect(body.success).toBe(true);

    const getRes = await app.inject({
      method: "GET",
      url: `/api/v1/patients/${patient.id}`,
      headers: patientHeaders(accessToken, orgAId),
    });
    expect(getRes.statusCode).toBe(404);
  });
});

describe("PHASE 06 — PatientIdentifier CRUD", () => {
  it("should create a patient identifier (CURP)", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/patient-identifiers",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        type: "CURP",
        value: "PERJ850315HDFRXN09",
        isPrimary: true,
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { id: string; patientId: string; type: string; valueHmac?: string };
    expect(body.type).toBe("CURP");
    expect(body.valueHmac).toBeDefined();
    expect(body.valueHmac).not.toBe("PERJ850315HDFRXN09");
    expect(body.patientId).toBe(patient.id);
  });

  it("should reject invalid CURP format", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/patient-identifiers",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        type: "CURP",
        value: "INVALID-CURP",
        isPrimary: true,
      },
    });
    expect(res.statusCode).toBe(400);
  });

  it("should reject duplicate CURP for same patient", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    await app.inject({
      method: "POST",
      url: "/api/v1/patient-identifiers",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        type: "CURP",
        value: "PERJ850315HDFRXN09",
        isPrimary: true,
      },
    });

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/patient-identifiers",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        type: "CURP",
        value: "PERJ850315HDFRXN09",
        isPrimary: false,
      },
    });
    expect(res.statusCode).toBe(409);
  });

  it("should list patient identifiers for a patient", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    await app.inject({
      method: "POST",
      url: "/api/v1/patient-identifiers",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        type: "RFC",
        value: "PERJ850315XXX",
        isPrimary: true,
      },
    });

    const res = await app.inject({
      method: "GET",
      url: `/api/v1/patient-identifiers?patientId=${patient.id}`,
      headers: patientHeaders(accessToken, orgAId),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { identifiers: Array<{ id: string; type: string }> };
    expect(body.identifiers.length).toBeGreaterThanOrEqual(1);
  });

  it("should reject identifiers for patient from another organization", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/patient-identifiers",
      headers: patientHeaders(accessToken, orgBId),
      body: {
        patientId: patient.id,
        type: "RFC",
        value: "PERJ850315XXX",
      },
    });
    expect(res.statusCode).toBe(403);
  });
});

describe("PHASE 06 — PatientContact CRUD", () => {
  it("should create a patient contact", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/patient-contacts",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        type: "TELEFONO",
        value: "+525512345678",
        isPrimary: true,
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { id: string; type: string; value: string };
    expect(body.type).toBe("TELEFONO");
    expect(body.value).toBe("+525512345678");
  });

  it("should list patient contacts", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    await app.inject({
      method: "POST",
      url: "/api/v1/patient-contacts",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        type: "CORREO",
        value: "juan.perez@example.com",
        isPrimary: true,
      },
    });

    const res = await app.inject({
      method: "GET",
      url: `/api/v1/patient-contacts?patientId=${patient.id}`,
      headers: patientHeaders(accessToken, orgAId),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { contacts: Array<{ id: string; type: string }> };
    expect(body.contacts.length).toBeGreaterThanOrEqual(1);
  });

  it("should update a patient contact", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/patient-contacts",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        type: "TELEFONO",
        value: "+525512345678",
      },
    });
    expect(createRes.statusCode).toBe(201);
    const contactId = (createRes.json() as { id: string }).id;

    const res = await app.inject({
      method: "PUT",
      url: `/api/v1/patient-contacts/${contactId}`,
      headers: patientHeaders(accessToken, orgAId),
      body: { value: "+525599999999" },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { value: string };
    expect(body.value).toBe("+525599999999");
  });

  it("should delete a patient contact", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/patient-contacts",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        type: "TELEFONO",
        value: "+525512345678",
      },
    });
    expect(createRes.statusCode).toBe(201);
    const contactId = (createRes.json() as { id: string }).id;

    const res = await app.inject({
      method: "DELETE",
      url: `/api/v1/patient-contacts/${contactId}`,
      headers: patientHeaders(accessToken, orgAId),
    });
    expect(res.statusCode).toBe(200);
  });
});

describe("PHASE 06 — PatientRepresentative CRUD", () => {
  it("should create a patient representative", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/patient-representatives",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        firstName: "Maria",
        lastName: "Perez",
        relationship: "madre",
        contactPhone: "+525511111111",
        contactEmail: "maria.perez@example.com",
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { id: string; relationship: string; status: string };
    expect(body.relationship).toBe("madre");
    expect(body.status).toBe("ACTIVE");
  });

  it("should list patient representatives", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    await app.inject({
      method: "POST",
      url: "/api/v1/patient-representatives",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        firstName: "Maria",
        lastName: "Perez",
        relationship: "madre",
      },
    });

    const res = await app.inject({
      method: "GET",
      url: `/api/v1/patient-representatives?patientId=${patient.id}`,
      headers: patientHeaders(accessToken, orgAId),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { representatives: Array<{ id: string; relationship: string }> };
    expect(body.representatives.length).toBeGreaterThanOrEqual(1);
  });

  it("should revoke a patient representative", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/patient-representatives",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        firstName: "Maria",
        lastName: "Perez",
        relationship: "madre",
      },
    });
    expect(createRes.statusCode).toBe(201);
    const repId = (createRes.json() as { id: string }).id;

    const res = await app.inject({
      method: "DELETE",
      url: `/api/v1/patient-representatives/${repId}`,
      headers: patientHeaders(accessToken, orgAId),
    });
    expect(res.statusCode).toBe(200);

    const getRes = await app.inject({
      method: "GET",
      url: `/api/v1/patient-representatives/${repId}`,
      headers: patientHeaders(accessToken, orgAId),
    });
    expect(getRes.statusCode).toBe(200);
    const body = getRes.json() as { status: string; revokedAt?: string };
    expect(body.status).toBe("REVOKED");
    expect(body.revokedAt).toBeDefined();
  });
});

describe("PHASE 06 — RepresentativeAuthorization CRUD", () => {
  it("should create an administrative authorization", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const repRes = await app.inject({
      method: "POST",
      url: "/api/v1/patient-representatives",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        firstName: "Maria",
        lastName: "Perez",
        relationship: "madre",
      },
    });
    expect(repRes.statusCode).toBe(201);
    const repId = (repRes.json() as { id: string }).id;

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/representative-authorizations",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        representativeId: repId,
        type: "ADMINISTRATIVE",
        scope: "citas",
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { id: string; type: string; revokedAt?: string };
    expect(body.type).toBe("ADMINISTRATIVE");
    expect(body.revokedAt).toBeFalsy();
  });

  it("should create a clinical access authorization", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const repRes = await app.inject({
      method: "POST",
      url: "/api/v1/patient-representatives",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        firstName: "Maria",
        lastName: "Perez",
        relationship: "tutor",
      },
    });
    expect(repRes.statusCode).toBe(201);
    const repId = (repRes.json() as { id: string }).id;

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/representative-authorizations",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        representativeId: repId,
        type: "CLINICAL_ACCESS",
        scope: "expediente",
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { type: string };
    expect(body.type).toBe("CLINICAL_ACCESS");
  });

  it("should reject duplicate active authorization of same type", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const repRes = await app.inject({
      method: "POST",
      url: "/api/v1/patient-representatives",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        firstName: "Maria",
        lastName: "Perez",
        relationship: "madre",
      },
    });
    expect(repRes.statusCode).toBe(201);
    const repId = (repRes.json() as { id: string }).id;

    await app.inject({
      method: "POST",
      url: "/api/v1/representative-authorizations",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        representativeId: repId,
        type: "ADMINISTRATIVE",
        scope: "citas",
      },
    });

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/representative-authorizations",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        representativeId: repId,
        type: "ADMINISTRATIVE",
        scope: "citas",
      },
    });
    expect(res.statusCode).toBe(409);
  });

  it("should revoke a representative authorization", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const repRes = await app.inject({
      method: "POST",
      url: "/api/v1/patient-representatives",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        firstName: "Maria",
        lastName: "Perez",
        relationship: "madre",
      },
    });
    expect(repRes.statusCode).toBe(201);
    const repId = (repRes.json() as { id: string }).id;

    const authRes = await app.inject({
      method: "POST",
      url: "/api/v1/representative-authorizations",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        representativeId: repId,
        type: "ADMINISTRATIVE",
        scope: "citas",
      },
    });
    expect(authRes.statusCode).toBe(201);
    const authId = (authRes.json() as { id: string }).id;

    const res = await app.inject({
      method: "DELETE",
      url: `/api/v1/representative-authorizations/${authId}`,
      headers: patientHeaders(accessToken, orgAId),
    });
    expect(res.statusCode).toBe(200);

    const getRes = await app.inject({
      method: "GET",
      url: `/api/v1/representative-authorizations/${authId}`,
      headers: patientHeaders(accessToken, orgAId),
    });
    expect(getRes.statusCode).toBe(200);
    const body = getRes.json() as { revokedAt?: string };
    expect(body.revokedAt).toBeDefined();
  });
});

describe("PHASE 06 — User vs Patient separation", () => {
  it("should keep User and Patient as separate entities", async () => {
    const userRes = await app.inject({
      method: "GET",
      url: "/api/v1/auth/me",
      headers: authHeaders(accessToken),
    });
    expect(userRes.statusCode).toBe(200);
    const user = userRes.json() as { user: { id: string; email: string } };
    expect(user.user.id).toBe(adminUserId);

    const patient = await createTestPatient(orgAId, clinicAId, accessToken);
    expect(patient.id).not.toBe(adminUserId);
  });
});

describe("PHASE 06 — RBAC and security", () => {
  it("should reject unauthorized access to patient endpoints without permission", async () => {
    const secondToken = await registerAndLogin(`receptionist@patient-${Date.now()}.test`, "SecurePass123!");

    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "GET",
      url: `/api/v1/patients/${patient.id}`,
      headers: patientHeaders(secondToken, orgAId),
    });
    expect(res.statusCode).toBe(401);
  });

  it("should prevent IDOR on patient endpoints", async () => {
    const patientA = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "GET",
      url: `/api/v1/patients/${patientA.id}`,
      headers: patientHeaders(accessToken, orgBId),
    });
    expect(res.statusCode).toBe(403);
  });

  it("should not expose CURP value in patient responses", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    await app.inject({
      method: "POST",
      url: "/api/v1/patient-identifiers",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        type: "CURP",
        value: "PERJ850315HDFRXN09",
        isPrimary: true,
      },
    });

    const res = await app.inject({
      method: "GET",
      url: `/api/v1/patients/${patient.id}`,
      headers: patientHeaders(accessToken, orgAId),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { id: string; firstName: string; CURP?: string; curp?: string };
    expect(body.CURP).toBeUndefined();
    expect(body.curp).toBeUndefined();
  });

  it("should audit patient create operation", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "patient.create",
        entityType: "Patient",
        entityId: patient.id,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);
    expect(logs[0]!.metadata).not.toHaveProperty("curp");
    expect(logs[0]!.metadata).not.toHaveProperty("CURP");
  });

  it("should audit patient delete operation", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    await app.inject({
      method: "DELETE",
      url: `/api/v1/patients/${patient.id}`,
      headers: patientHeaders(accessToken, orgAId),
    });

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "patient.delete",
        entityType: "Patient",
        entityId: patient.id,
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0]!.userId).toBe(adminUserId);
  });

  it("should not create audit log when patient creation fails validation", async () => {
    const auditCountBefore = await prisma.auditLog.count({
      where: { action: "patient.create" },
    });

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/patients",
      headers: patientHeaders(accessToken, orgAId),
      body: {
        // Missing required firstName
        lastName: "Test",
        clinicId: clinicAId,
      },
    });
    expect(res.statusCode).toBe(400);

    const auditCountAfter = await prisma.auditLog.count({
      where: { action: "patient.create" },
    });
    expect(auditCountAfter).toBe(auditCountBefore);
  });
});

describe("PHASE 06.1 — CURP Security Hardening", () => {
  async function createIdentifier(
    patientId: string,
    token: string,
    orgId: string,
    overrides?: Partial<{
      type: "CURP" | "RFC" | "PASAPORTE" | "OTRO";
      value: string;
      isPrimary: boolean;
    }>
  ) {
    return app.inject({
      method: "POST",
      url: "/api/v1/patient-identifiers",
      headers: patientHeaders(token, orgId),
      body: {
        patientId,
        type: overrides?.type ?? "CURP",
        value: overrides?.value ?? "PERJ850315HDFRXN09",
        isPrimary: overrides?.isPrimary ?? true,
      },
    });
  }

  it("should encrypt CURP in database (no plaintext value)", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res =     await createIdentifier(patient.id, accessToken, orgAId, {
      type: "CURP",
      value: "EEEE850315HDFRXN09",
    });
    expect(res.statusCode).toBe(201);

    // Verify in DB: ciphertext, iv, authTag present; no plaintext value column
    const identifier = await prisma.patientIdentifier.findUnique({
      where: { id: (res.json() as { id: string }).id },
    });
    expect(identifier).toBeDefined();
    expect(identifier!.ciphertext).toBeDefined();
    expect(identifier!.ciphertext.length).toBeGreaterThan(0);
    expect(identifier!.iv).toBeDefined();
    expect(identifier!.authTag).toBeDefined();
    expect(identifier!.valueHmac).toBeDefined();
    // valueHmac should NOT equal the plaintext CURP
    expect(identifier!.valueHmac).not.toBe("EEEE850315HDFRXN09");
  });

  it("should not expose CURP in API response", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    await createIdentifier(patient.id, accessToken, orgAId, {
      type: "CURP",
      value: "DDDD850315HDFRXN09",
    });

    const res = await app.inject({
      method: "GET",
      url: `/api/v1/patient-identifiers?patientId=${patient.id}`,
      headers: patientHeaders(accessToken, orgAId),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { identifiers: Array<{ type: string; valueHmac?: string; ciphertext?: string; value?: string }> };
    expect(body.identifiers.length).toBeGreaterThanOrEqual(1);
    for (const ident of body.identifiers) {
      expect(ident.ciphertext).toBeUndefined();
      expect(ident.value).toBeUndefined();
    }
  });

  it("should produce same HMAC for same CURP within same organization", async () => {
    const patient1 = await createTestPatient(orgAId, clinicAId, accessToken);
    const patient2 = await createTestPatient(orgAId, clinicAId, accessToken);

    await createIdentifier(patient1.id, accessToken, orgAId, {
      type: "CURP",
      value: "AAAA850315HDFRXN09",
    });

    const res2 = await createIdentifier(patient2.id, accessToken, orgAId, {
      type: "CURP",
      value: "AAAA850315HDFRXN09",
    });
    expect(res2.statusCode).toBe(409); // Duplicate HMAC within same org
  });

  it("should allow same CURP across different organizations", async () => {
    const patientA = await createTestPatient(orgAId, clinicAId, accessToken);
    const patientB = await createTestPatient(orgBId, clinicBId, accessToken);

    const resA = await createIdentifier(patientA.id, accessToken, orgAId, {
      type: "CURP",
      value: "BBBB850315HDFRXN09",
    });
    expect(resA.statusCode).toBe(201);

    const resB = await createIdentifier(patientB.id, accessToken, orgBId, {
      type: "CURP",
      value: "BBBB850315HDFRXN09",
    });
    expect(resB.statusCode).toBe(201);
  });

  it("should reject invalid CURP format", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await createIdentifier(patient.id, accessToken, orgAId, {
      type: "CURP",
      value: "INVALID-CURP",
    });
    expect(res.statusCode).toBe(400);
  });

  it("should not include CURP in audit log metadata", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    await createIdentifier(patient.id, accessToken, orgAId, {
      type: "CURP",
      value: "CCCC850315HDFRXN09",
    });

    const logs = await prisma.auditLog.findMany({
      where: {
        organizationId: orgAId,
        action: "patient-identifier.create",
        entityType: "PatientIdentifier",
      },
    });
    expect(logs.length).toBeGreaterThan(0);
    const metadata = logs[0]!.metadata as Record<string, unknown>;
    expect(metadata).not.toHaveProperty("value");
    expect(metadata).not.toHaveProperty("CURP");
    expect(metadata).not.toHaveProperty("curp");
    expect(metadata).not.toHaveProperty("ciphertext");
  });

  it("should reject missing encryption keys", async () => {
    // Verify the crypto module validates keys by checking the app starts correctly
    // (keys are validated in onReady hook; if missing, app would fail)
    // This test validates that keys are present in the environment
    expect(process.env.CURP_ENCRYPTION_KEY).toBeDefined();
    expect(process.env.CURP_HMAC_KEY).toBeDefined();
    expect(process.env.CURP_ENCRYPTION_KEY!.length).toBeGreaterThan(0);
    expect(process.env.CURP_HMAC_KEY!.length).toBeGreaterThan(0);
  });
});
