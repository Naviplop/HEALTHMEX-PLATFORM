import { FastifyInstance } from "fastify";
import organizationRoutes from "./organization.js";
import clinicRoutes from "./clinic.js";
import branchRoutes from "./branch.js";
import authRoutes from "./auth.js";
import userRoutes from "./user.js";
import membershipRoutes from "./membership.js";
import roleRoutes from "./role.js";
import permissionRoutes from "./permission.js";
import patientRoutes from "./patient.js";
import patientIdentifierRoutes from "./patient-identifier.js";
import patientContactRoutes from "./patient-contact.js";
import patientRepresentativeRoutes from "./patient-representative.js";
import representativeAuthorizationRoutes from "./representative-authorization.js";

// PHASE 07: Privacy, Consent, Clinical Safety
import consentRoutes from "./consent.js";
import serviceCapabilityRoutes from "./service-capability.js";
import intakeRoutes from "./intake.js";
import clinicalSafetyRoutes from "./clinical-safety.js";
import visitorRoutes from "./visitor.js";

// PHASE 08: Appointment Requests (Recepción)
import appointmentRequestRoutes from "./appointment-request.js";

// PHASE 09: Virtual Assistant & Conversations
import conversationRoutes, { adminConversationRoutes } from "./conversation.js";

export function registerRoutes(app: FastifyInstance): void {
  // Register auth routes (public: login, register, logout, me)
  app.register(authRoutes);

  // Register domain routes
  app.register(organizationRoutes);
  app.register(clinicRoutes);
  app.register(branchRoutes);
  app.register(userRoutes);
  app.register(membershipRoutes);
  app.register(roleRoutes);
  app.register(permissionRoutes);

  // PHASE 06: Patient Identity & Representation routes
  app.register(patientRoutes);
  app.register(patientIdentifierRoutes);
  app.register(patientContactRoutes);
  app.register(patientRepresentativeRoutes);
  app.register(representativeAuthorizationRoutes);

  // PHASE 07: Privacy, Consent, Clinical Safety routes
  app.register(consentRoutes);
  app.register(serviceCapabilityRoutes);
  app.register(intakeRoutes);
  app.register(clinicalSafetyRoutes);
  app.register(visitorRoutes);

  // PHASE 08: Appointment Requests (Recepción)
  app.register(appointmentRequestRoutes);

  // PHASE 09: Virtual Assistant & Conversations
  app.register(conversationRoutes);
  app.register(adminConversationRoutes);
}
