import { describe, expect, it, afterAll, beforeAll, beforeEach } from "vitest";
import { buildApp } from "./index.js";
import { prisma } from "./infrastructure/prisma.js";
import { closeRedisClient, getRedisClient } from "./infrastructure/redis.js";

let app: ReturnType<typeof buildApp>;

let orgAId: string;
let orgBId: string;
let clinicAId: string;
let accessToken: string;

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

async function createTestPatient(orgId: string, clinicId: string, token: string, overrides?: Partial<{
  firstName: string;
  lastName: string;
}>) {
  const res = await app.inject({
    method: "POST",
    url: "/api/v1/patients",
    headers: authHeaders(token, orgId),
    body: {
      firstName: overrides?.firstName ?? "Juan",
      lastName: overrides?.lastName ?? "Perez",
      dateOfBirth: "1985-03-15T00:00:00Z",
      sex: "M",
      clinicId,
    },
  });
  expect(res.statusCode).toBe(201);
  return res.json() as { id: string; organizationId: string; clinicId: string };
}

beforeAll(async () => {
  app = buildApp();
  await app.ready();

  await getRedisClient().flushall();

  accessToken = await registerAndLogin(`admin-phase07-${Date.now()}@healthmex.test`, "SecurePass123!");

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
});

afterAll(async () => {
  await prisma.referralRecord.deleteMany();
  await prisma.humanReview.deleteMany();
  await prisma.safetyAssessment.deleteMany();
  await prisma.clinicalSafetyRule.deleteMany();
  await prisma.intakeResponse.deleteMany();
  await prisma.intakeSubmission.deleteMany();
  await prisma.serviceCapability.deleteMany();
  await prisma.consentRecord.deleteMany();
  await prisma.visitorSession.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.auditLog.deleteMany({ where: { action: { contains: "consent" } } });
  await prisma.auditLog.deleteMany({ where: { action: { contains: "intake" } } });
  await prisma.auditLog.deleteMany({ where: { action: { contains: "safetyAssessment" } } });
  await prisma.auditLog.deleteMany({ where: { action: { contains: "humanReview" } } });
  await prisma.auditLog.deleteMany({ where: { action: { contains: "referralRecord" } } });
  await prisma.auditLog.deleteMany({ where: { action: { contains: "serviceCapability" } } });
  await prisma.auditLog.deleteMany({ where: { action: { contains: "clinicalSafetyRule" } } });
  await prisma.auditLog.deleteMany({ where: { action: { contains: "visitorSession" } } });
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

describe("PHASE 07 — ConsentRecord CRUD", () => {
  it("should create a consent record (CITAS_CONTACTO / type A)", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/consents",
      headers: authHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        type: "CITAS_CONTACTO",
        version: "1.0",
        granted: true,
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { id: string; type: string; granted: boolean };
    expect(body.type).toBe("CITAS_CONTACTO");
    expect(body.granted).toBe(true);
  });

  it("should create a consent record (DATOS_PERSONALES / type B)", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/consents",
      headers: authHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        type: "DATOS_PERSONALES",
        version: "1.0",
        granted: true,
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { type: string };
    expect(body.type).toBe("DATOS_PERSONALES");
  });

  it("should create a consent record (ACCESO_CLINICO / type C)", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/consents",
      headers: authHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        type: "ACCESO_CLINICO",
        version: "1.0",
        granted: true,
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { type: string };
    expect(body.type).toBe("ACCESO_CLINICO");
  });

  it("should create a consent record (CONSENTIMIENTO_INFORMADO / type D)", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/consents",
      headers: authHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        type: "CONSENTIMIENTO_INFORMADO",
        version: "1.0",
        granted: true,
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { type: string };
    expect(body.type).toBe("CONSENTIMIENTO_INFORMADO");
  });

  it("should list consent records filtered by organization", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    await app.inject({
      method: "POST",
      url: "/api/v1/consents",
      headers: authHeaders(accessToken, orgAId),
      body: { patientId: patient.id, type: "DATOS_PERSONALES", version: "1.0", granted: true },
    });

    const res = await app.inject({
      method: "GET",
      url: "/api/v1/consents",
      headers: authHeaders(accessToken, orgAId),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { consentRecords: Array<{ patientId: string }>; meta: { total: number } };
    expect(body.consentRecords.length).toBeGreaterThanOrEqual(1);
    expect(body.consentRecords.some((c) => c.patientId === patient.id)).toBe(true);
  });

  it("should reject consent for patient from another organization", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/consents",
      headers: authHeaders(accessToken, orgBId),
      body: { patientId: patient.id, type: "DATOS_PERSONALES", version: "1.0", granted: true },
    });
    expect(res.statusCode).toBe(403);
  });

  it("should withdraw consent (creates new record with granted=false)", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/consents",
      headers: authHeaders(accessToken, orgAId),
      body: { patientId: patient.id, type: "DATOS_PERSONALES", version: "1.0", granted: true },
    });
    expect(createRes.statusCode).toBe(201);
    const consentId = (createRes.json() as { id: string }).id;

    const withdrawRes = await app.inject({
      method: "POST",
      url: `/api/v1/consents/${consentId}/withdraw`,
      headers: authHeaders(accessToken, orgAId),
    });
    expect(withdrawRes.statusCode).toBe(200);
    const body = withdrawRes.json() as { granted: boolean; withdrawnAt?: string };
    expect(body.granted).toBe(false);
    expect(body.withdrawnAt).toBeDefined();
  });
});

describe("PHASE 07 — ServiceCapability CRUD", () => {
  it("should create a service capability", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/service-capabilities",
      headers: authHeaders(accessToken, orgAId),
      body: {
        clinicId: clinicAId,
        name: "Consulta General",
        description: "Atención médica general",
        isActive: true,
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { id: string; name: string; isActive: boolean };
    expect(body.name).toBe("Consulta General");
    expect(body.isActive).toBe(true);
  });

  it("should list service capabilities", async () => {
    await app.inject({
      method: "POST",
      url: "/api/v1/service-capabilities",
      headers: authHeaders(accessToken, orgAId),
      body: { clinicId: clinicAId, name: "Pediatría", isActive: true },
    });

    const res = await app.inject({
      method: "GET",
      url: "/api/v1/service-capabilities",
      headers: authHeaders(accessToken, orgAId),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { serviceCapabilities: Array<{ name: string }> };
    expect(body.serviceCapabilities.length).toBeGreaterThanOrEqual(1);
  });

  it("should deactivate a service capability", async () => {
    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/service-capabilities",
      headers: authHeaders(accessToken, orgAId),
      body: { clinicId: clinicAId, name: "Test Capability", isActive: true },
    });
    expect(createRes.statusCode).toBe(201);
    const capId = (createRes.json() as { id: string }).id;

    const delRes = await app.inject({
      method: "DELETE",
      url: `/api/v1/service-capabilities/${capId}`,
      headers: authHeaders(accessToken, orgAId),
    });
    expect(delRes.statusCode).toBe(200);
  });
});

describe("PHASE 07 — IntakeSubmission CRUD", () => {
  it("should create an intake submission with responses", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const res = await app.inject({
      method: "POST",
      url: "/api/v1/intake",
      headers: authHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        clinicId: clinicAId,
        responses: [
          { questionId: "q1", answer: "dolor de cabeza" },
          { questionId: "q2", answer: true },
        ],
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { id: string; status: string };
    expect(body.status).toBe("PENDING");
  });

  it("should get an intake submission with responses", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/intake",
      headers: authHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        clinicId: clinicAId,
        responses: [{ questionId: "q1", answer: "fiebre" }],
      },
    });
    expect(createRes.statusCode).toBe(201);
    const submissionId = (createRes.json() as { id: string }).id;

    const res = await app.inject({
      method: "GET",
      url: `/api/v1/intake/${submissionId}`,
      headers: authHeaders(accessToken, orgAId),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { responses: Array<{ questionId: string }> };
    expect(body.responses.length).toBe(1);
    expect(body.responses[0]!.questionId).toBe("q1");
  });
});

describe("PHASE 07 — Clinical Safety Rule Engine", () => {
  it("should create a clinical safety rule", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/clinical-safety/rules",
      headers: authHeaders(accessToken, orgAId),
      body: {
        name: "Fiebre alta",
        version: "1.0",
        approvedBy: "Dr. María López",
        approvedAt: "2026-12-01T00:00:00Z",
        isActive: true,
        definition: {
          logic: "OR",
          priority: 100,
          rules: [
            { questionId: "q1", operator: "eq", value: "fiebre alta", result: "RED" },
          ],
        },
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { id: string; name: string; isActive: boolean };
    expect(body.name).toBe("Fiebre alta");
    expect(body.isActive).toBe(true);
  });

  it("should list clinical safety rules", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/clinical-safety/rules",
      headers: authHeaders(accessToken, orgAId),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { rules: Array<{ name: string }> };
    expect(body.rules.length).toBeGreaterThanOrEqual(1);
  });
});

describe("PHASE 07 — SafetyAssessment (auto-evaluate)", () => {
  it("should auto-evaluate intake and create RED assessment", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    // Create a rule that matches "fiebre alta" -> RED
    await app.inject({
      method: "POST",
      url: "/api/v1/clinical-safety/rules",
      headers: authHeaders(accessToken, orgAId),
      body: {
        name: "Fiebre alta",
        version: "1.0",
        approvedBy: "Dr. Test",
        approvedAt: "2026-12-01T00:00:00Z",
        isActive: true,
        definition: {
          logic: "OR",
          priority: 100,
          rules: [
            { questionId: "q1", operator: "eq", value: "fiebre alta", result: "RED" },
          ],
        },
      },
    });

    // Create intake with matching answer
    const intakeRes = await app.inject({
      method: "POST",
      url: "/api/v1/intake",
      headers: authHeaders(accessToken, orgAId),
      body: {
        patientId: patient.id,
        clinicId: clinicAId,
        responses: [{ questionId: "q1", answer: "fiebre alta" }],
      },
    });
    expect(intakeRes.statusCode).toBe(201);
    const submissionId = (intakeRes.json() as { id: string }).id;

    // Evaluate
    const evalRes = await app.inject({
      method: "POST",
      url: "/api/v1/clinical-safety/assessments/evaluate",
      headers: authHeaders(accessToken, orgAId),
      body: { submissionId },
    });
    expect(evalRes.statusCode).toBe(200);
    const body = evalRes.json() as { result: string; description: string; recommendedAction: string };
    expect(body.result).toBe("RED");
    expect(body.description).toContain("urgencia");
    expect(body.recommendedAction).toContain("urgencia");
  });
});

describe("PHASE 07 — HumanReview and ReferralRecord", () => {
  it("should create a human review for a YELLOW assessment", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const intakeRes = await app.inject({
      method: "POST",
      url: "/api/v1/intake",
      headers: authHeaders(accessToken, orgAId),
      body: { patientId: patient.id, clinicId: clinicAId },
    });
    expect(intakeRes.statusCode).toBe(201);
    const submissionId = (intakeRes.json() as { id: string }).id;

    const assessRes = await app.inject({
      method: "POST",
      url: "/api/v1/clinical-safety/assessments",
      headers: authHeaders(accessToken, orgAId),
      body: {
        submissionId,
        result: "YELLOW",
        ruleVersion: "1.0",
        notes: "Información insuficiente",
      },
    });
    expect(assessRes.statusCode).toBe(201);
    const assessmentId = (assessRes.json() as { id: string }).id;

    const reviewRes = await app.inject({
      method: "POST",
      url: "/api/v1/clinical-safety/reviews",
      headers: authHeaders(accessToken, orgAId),
      body: { assessmentId, reviewerId: "00000000-0000-0000-0000-000000000001", outcome: "Revisado" },
    });
    expect(reviewRes.statusCode).toBe(403); // reviewer not a member
  });

  it("should create a referral record for a RED assessment", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const intakeRes = await app.inject({
      method: "POST",
      url: "/api/v1/intake",
      headers: authHeaders(accessToken, orgAId),
      body: { patientId: patient.id, clinicId: clinicAId },
    });
    expect(intakeRes.statusCode).toBe(201);
    const submissionId = (intakeRes.json() as { id: string }).id;

    const assessRes = await app.inject({
      method: "POST",
      url: "/api/v1/clinical-safety/assessments",
      headers: authHeaders(accessToken, orgAId),
      body: {
        submissionId,
        result: "RED",
        ruleVersion: "1.0",
        notes: "Posible urgencia",
      },
    });
    expect(assessRes.statusCode).toBe(201);
    const assessmentId = (assessRes.json() as { id: string }).id;

    const referralRes = await app.inject({
      method: "POST",
      url: "/api/v1/clinical-safety/referrals",
      headers: authHeaders(accessToken, orgAId),
      body: {
        assessmentId,
        referralType: "URGENCIA_EXTERNA",
        destination: "Hospital General",
        notes: "Derivación urgente",
      },
    });
    expect(referralRes.statusCode).toBe(201);
    const body = referralRes.json() as { referralType: string };
    expect(body.referralType).toBe("URGENCIA_EXTERNA");
  });

  it("should reject referral for non-RED assessment", async () => {
    const patient = await createTestPatient(orgAId, clinicAId, accessToken);

    const intakeRes = await app.inject({
      method: "POST",
      url: "/api/v1/intake",
      headers: authHeaders(accessToken, orgAId),
      body: { patientId: patient.id, clinicId: clinicAId },
    });
    expect(intakeRes.statusCode).toBe(201);
    const submissionId = (intakeRes.json() as { id: string }).id;

    const assessRes = await app.inject({
      method: "POST",
      url: "/api/v1/clinical-safety/assessments",
      headers: authHeaders(accessToken, orgAId),
      body: {
        submissionId,
        result: "GREEN",
        ruleVersion: "1.0",
      },
    });
    expect(assessRes.statusCode).toBe(201);
    const assessmentId = (assessRes.json() as { id: string }).id;

    const referralRes = await app.inject({
      method: "POST",
      url: "/api/v1/clinical-safety/referrals",
      headers: authHeaders(accessToken, orgAId),
      body: {
        assessmentId,
        referralType: "URGENCIA_EXTERNA",
      },
    });
    expect(referralRes.statusCode).toBe(400);
  });
});

describe("PHASE 10.4 — Visitor/Tenant Isolation (Exhaustive Negative Tests)", () => {
  let visitorSessionA: string;
  let visitorSessionB: string;
  let convIdA: string;
  let convIdB: string;
  let orgAClinicId: string;
  let orgBClinicId: string;
  let orgBConvId: string;
  let orgBVisitorSession: string;

  beforeEach(async () => {
    await getRedisClient().flushall();

    // Create Org A clinic
    const orgAClinicRes = await app.inject({
      method: "POST",
      url: "/api/v1/clinics",
      headers: authHeaders(accessToken, orgAId),
      body: { organizationId: orgAId, name: `Org A Clinic ${Date.now()}` },
    });
    expect(orgAClinicRes.statusCode).toBe(201);
    orgAClinicId = (orgAClinicRes.json() as { id: string }).id;

    // Create Org B clinic
    const orgBClinicRes = await app.inject({
      method: "POST",
      url: "/api/v1/clinics",
      headers: authHeaders(accessToken, orgBId),
      body: { organizationId: orgBId, name: `Org B Clinic ${Date.now()}` },
    });
    expect(orgBClinicRes.statusCode).toBe(201);
    orgBClinicId = (orgBClinicRes.json() as { id: string }).id;

    // Create Visitor Session A
    const vARes = await app.inject({
      method: "POST",
      url: "/api/v1/visitor/sessions",
      body: { organizationId: orgAId, clinicId: orgAClinicId, ttlSeconds: 3600 },
    });
    expect(vARes.statusCode).toBe(201);
    visitorSessionA = (vARes.json() as { sessionId: string }).sessionId;

    // Create Visitor Session B
    const vBRes = await app.inject({
      method: "POST",
      url: "/api/v1/visitor/sessions",
      body: { organizationId: orgAId, clinicId: orgAClinicId, ttlSeconds: 3600 },
    });
    expect(vBRes.statusCode).toBe(201);
    visitorSessionB = (vBRes.json() as { sessionId: string }).sessionId;

    // Create Conversation A (Visitor A)
    const convARes = await app.inject({
      method: "POST",
      url: "/api/v1/conversations",
      body: { clinicId: orgAClinicId, visitorSessionId: visitorSessionA },
    });
    expect(convARes.statusCode).toBe(201);
    convIdA = (convARes.json() as { id: string }).id;

    // Create Conversation B (Visitor B)
    const convBRes = await app.inject({
      method: "POST",
      url: "/api/v1/conversations",
      body: { clinicId: orgAClinicId, visitorSessionId: visitorSessionB },
    });
    expect(convBRes.statusCode).toBe(201);
    convIdB = (convBRes.json() as { id: string }).id;

    // Create Org B visitor session and conversation for cross-org tests
    const vBRes2 = await app.inject({
      method: "POST",
      url: "/api/v1/visitor/sessions",
      body: { organizationId: orgBId, clinicId: orgBClinicId, ttlSeconds: 3600 },
    });
    expect(vBRes2.statusCode).toBe(201);
    orgBVisitorSession = (vBRes2.json() as { sessionId: string }).sessionId;

    const convBRes2 = await app.inject({
      method: "POST",
      url: "/api/v1/conversations",
      body: { clinicId: orgBClinicId, visitorSessionId: orgBVisitorSession },
    });
    expect(convBRes2.statusCode).toBe(201);
    orgBConvId = (convBRes2.json() as { id: string }).id;
  });

  describe("Cross-Visitor Isolation (Same Organization)", () => {
    it("should reject Visitor A accessing Visitor B's conversation detail", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/v1/conversations/${convIdB}`,
        headers: { "x-visitor-session-id": visitorSessionA },
      });
      expect(res.statusCode).toBe(404);
    });

    it("should reject Visitor A accessing Visitor B's messages", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/v1/conversations/${convIdB}/messages`,
        headers: { "x-visitor-session-id": visitorSessionA },
      });
      expect(res.statusCode).toBe(404);
    });

    it("should reject Visitor A sending messages to Visitor B's conversation", async () => {
      const res = await app.inject({
        method: "POST",
        url: `/api/v1/conversations/${convIdB}/messages`,
        headers: { "x-visitor-session-id": visitorSessionA },
        body: { content: "Hola" },
      });
      expect(res.statusCode).toBe(404);
    });

    it("should reject Visitor A escalating Visitor B's conversation via public endpoint", async () => {
      const res = await app.inject({
        method: "POST",
        url: `/api/v1/conversations/${convIdB}/request-escalation`,
        headers: { "x-visitor-session-id": visitorSessionA },
        body: { reason: "Test" },
      });
      expect(res.statusCode).toBe(404);
    });

    it("should reject Visitor A deleting Visitor B's conversation", async () => {
      const res = await app.inject({
        method: "DELETE",
        url: `/api/v1/conversations/${convIdB}`,
        headers: { "x-visitor-session-id": visitorSessionA },
      });
      expect(res.statusCode).toBe(404);
    });

    it("should allow Visitor A to access their own conversation", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/v1/conversations/${convIdA}`,
        headers: { "x-visitor-session-id": visitorSessionA },
      });
      expect(res.statusCode).toBe(200);
      expect((res.json() as { id: string }).id).toBe(convIdA);
    });

    it("should allow Visitor A to access their own messages", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/v1/conversations/${convIdA}/messages`,
        headers: { "x-visitor-session-id": visitorSessionA },
      });
      expect(res.statusCode).toBe(200);
    });

    it("should allow Visitor A to send messages to their own conversation", async () => {
      const res = await app.inject({
        method: "POST",
        url: `/api/v1/conversations/${convIdA}/messages`,
        headers: { "x-visitor-session-id": visitorSessionA },
        body: { content: "Hola" },
      });
      expect(res.statusCode).toBe(200);
    });

    it("should allow Visitor A to escalate their own conversation", async () => {
      const res = await app.inject({
        method: "POST",
        url: `/api/v1/conversations/${convIdA}/request-escalation`,
        headers: { "x-visitor-session-id": visitorSessionA },
        body: { reason: "Test" },
      });
      expect(res.statusCode).toBe(200);
    });
  });

  describe("Cross-Organization Isolation", () => {
    it("should reject Org A visitor accessing Org B conversation", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/v1/conversations/${orgBConvId}`,
        headers: { "x-visitor-session-id": visitorSessionA },
      });
      expect(res.statusCode).toBe(404);
    });

    it("should reject Org A visitor accessing Org B messages", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/v1/conversations/${orgBConvId}/messages`,
        headers: { "x-visitor-session-id": visitorSessionA },
      });
      expect(res.statusCode).toBe(404);
    });

    it("should reject Org A visitor sending messages to Org B conversation", async () => {
      const res = await app.inject({
        method: "POST",
        url: `/api/v1/conversations/${orgBConvId}/messages`,
        headers: { "x-visitor-session-id": visitorSessionA },
        body: { content: "Hola" },
      });
      expect(res.statusCode).toBe(404);
    });

    it("should reject Org A visitor escalating Org B conversation", async () => {
      const res = await app.inject({
        method: "POST",
        url: `/api/v1/conversations/${orgBConvId}/request-escalation`,
        headers: { "x-visitor-session-id": visitorSessionA },
        body: { reason: "Test" },
      });
      expect(res.statusCode).toBe(404);
    });

    it("should reject Org B visitor accessing Org A conversation", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/v1/conversations/${convIdA}`,
        headers: { "x-visitor-session-id": orgBVisitorSession },
      });
      expect(res.statusCode).toBe(404);
    });
  });

  describe("Visitor Session Isolation", () => {
    it("should reject accessing another visitor's session by ID", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/v1/visitor/sessions/${visitorSessionB}`,
        headers: { "x-visitor-session-id": visitorSessionA },
      });
      expect(res.statusCode).toBe(404);
    });

    it("should reject deleting another visitor's session", async () => {
      const res = await app.inject({
        method: "DELETE",
        url: `/api/v1/visitor/sessions/${visitorSessionB}`,
        headers: { "x-visitor-session-id": visitorSessionA },
      });
      expect(res.statusCode).toBe(404);
    });

    it("should allow accessing own session", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/v1/visitor/sessions/${visitorSessionA}`,
        headers: { "x-visitor-session-id": visitorSessionA },
      });
      expect(res.statusCode).toBe(200);
    });

    it("should allow deleting own session", async () => {
      const createRes = await app.inject({
        method: "POST",
        url: "/api/v1/visitor/sessions",
        body: { organizationId: orgAId, clinicId: orgAClinicId },
      });
      const newSessionId = (createRes.json() as { sessionId: string }).sessionId;

      const delRes = await app.inject({
        method: "DELETE",
        url: `/api/v1/visitor/sessions/${newSessionId}`,
        headers: { "x-visitor-session-id": newSessionId },
      });
      expect(delRes.statusCode).toBe(200);
    });
  });

  describe("Admin Endpoint Tenant Isolation", () => {
    it("should reject admin access to Org B conversation from Org A context", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/v1/admin/conversations/${orgBConvId}`,
        headers: authHeaders(accessToken, orgAId),
      });
      expect(res.statusCode).toBe(404);
    });

    it("should allow admin access to Org A conversation from Org A context", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/v1/admin/conversations/${convIdA}`,
        headers: authHeaders(accessToken, orgAId),
      });
      expect(res.statusCode).toBe(200);
    });

    it("should filter SYSTEM messages in admin conversation endpoint", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/v1/admin/conversations/${convIdA}`,
        headers: authHeaders(accessToken, orgAId),
      });
      expect(res.statusCode).toBe(200);
      const body = res.json() as { messages: Array<{ role: string }> };
      const systemMessages = body.messages.filter((m) => m.role === "SYSTEM");
      expect(systemMessages.length).toBe(0);
    });
  });

  describe("Escalation Idempotency", () => {
    it("should allow first escalation", async () => {
      const res = await app.inject({
        method: "POST",
        url: `/api/v1/conversations/${convIdA}/request-escalation`,
        headers: { "x-visitor-session-id": visitorSessionA },
        body: { reason: "Test" },
      });
      expect(res.statusCode).toBe(200);
    });

    it("should return 200 for duplicate escalation (already escalated is idempotent)", async () => {
      // First escalation
      await app.inject({
        method: "POST",
        url: `/api/v1/conversations/${convIdA}/request-escalation`,
        headers: { "x-visitor-session-id": visitorSessionA },
        body: { reason: "Test" },
      });

      // Second escalation - should return 200 with current status (idempotent)
      const res = await app.inject({
        method: "POST",
        url: `/api/v1/conversations/${convIdA}/request-escalation`,
        headers: { "x-visitor-session-id": visitorSessionA },
        body: { reason: "Test again" },
      });
      expect(res.statusCode).toBe(200);
      const body = res.json() as { status: string };
      expect(body.status).toBe("ESCALATED");
    });

    it("should reject duplicate escalation with same idempotency key (409)", async () => {
      const idempotencyKey = `idem-test-${Date.now()}`;
      
      // First escalation with idempotency key
      await app.inject({
        method: "POST",
        url: `/api/v1/conversations/${convIdB}/request-escalation`,
        headers: { 
          "x-visitor-session-id": visitorSessionB,
          "idempotency-key": idempotencyKey
        },
        body: { reason: "Test" },
      });

      // Second escalation with same idempotency key - should return 409
      const res = await app.inject({
        method: "POST",
        url: `/api/v1/conversations/${convIdB}/request-escalation`,
        headers: { 
          "x-visitor-session-id": visitorSessionB,
          "idempotency-key": idempotencyKey
        },
        body: { reason: "Test again" },
      });
      expect(res.statusCode).toBe(409);
    });
  });

  describe("Rate Limiting on Public Escalation", () => {
    it("should allow escalation within rate limit", async () => {
      const res = await app.inject({
        method: "POST",
        url: `/api/v1/conversations/${convIdB}/request-escalation`,
        headers: { "x-visitor-session-id": visitorSessionB },
        body: { reason: "Test" },
      });
      expect(res.statusCode).toBe(200);
    });

    it("should enforce rate limit for excessive requests", async () => {
      // Make 10 rapid requests - some should be rate limited
      const promises = Array.from({ length: 15 }, () =>
        app.inject({
          method: "POST",
          url: `/api/v1/conversations/${convIdB}/request-escalation`,
          headers: { "x-visitor-session-id": visitorSessionB },
          body: { reason: "Test" },
        })
      );

      const results = await Promise.all(promises);
      const rateLimited = results.filter((r) => r.statusCode === 429);
      expect(rateLimited.length).toBeGreaterThan(0);
    });
  });
});
