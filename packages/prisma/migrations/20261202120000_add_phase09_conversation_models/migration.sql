-- Migration: Add PHASE 09 models (Virtual Assistant & Conversations)
-- Additive migration — no existing tables or columns are modified or dropped

-- ============================================================
-- ConversationStatus enum
-- ============================================================
CREATE TYPE "ConversationStatus" AS ENUM ('ACTIVE', 'ESCALATED', 'CLOSED');

-- ============================================================
-- MessageRole enum
-- ============================================================
CREATE TYPE "MessageRole" AS ENUM ('USER', 'ASSISTANT', 'SYSTEM');

-- ============================================================
-- Conversation (PHASE 09: Asistente virtual y conversaciones)
-- ============================================================
CREATE TABLE "Conversation" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "organizationId" UUID NOT NULL,
  "clinicId" UUID NOT NULL,
  "branchId" UUID,
  "visitorSessionId" UUID,
  "patientId" UUID,
  "status" "ConversationStatus" NOT NULL DEFAULT 'ACTIVE',
  "escalatedAt" TIMESTAMP(3),
  "escalatedById" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "Conversation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Conversation_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Conversation_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "Clinic"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Conversation_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "Conversation_visitorSessionId_fkey" FOREIGN KEY ("visitorSessionId") REFERENCES "VisitorSession"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "Conversation_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "Conversation_escalatedById_fkey" FOREIGN KEY ("escalatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "Conversation_organizationId_idx" ON "Conversation"("organizationId");
CREATE INDEX "Conversation_clinicId_idx" ON "Conversation"("clinicId");
CREATE INDEX "Conversation_branchId_idx" ON "Conversation"("branchId");
CREATE INDEX "Conversation_visitorSessionId_idx" ON "Conversation"("visitorSessionId");
CREATE INDEX "Conversation_patientId_idx" ON "Conversation"("patientId");
CREATE INDEX "Conversation_status_idx" ON "Conversation"("status");
CREATE INDEX "Conversation_createdAt_idx" ON "Conversation"("createdAt");

-- ============================================================
-- Message (PHASE 09: Mensajes de conversación)
-- ============================================================
CREATE TABLE "Message" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "conversationId" UUID NOT NULL,
  "role" "MessageRole" NOT NULL,
  "content" TEXT NOT NULL,
  "metadata" JSON,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "Message_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "Message_conversationId_idx" ON "Message"("conversationId");
CREATE INDEX "Message_createdAt_idx" ON "Message"("createdAt");

-- ============================================================
-- AssistantTool (PHASE 09: Herramientas del asistente)
-- ============================================================
CREATE TABLE "AssistantTool" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "inputSchema" JSON NOT NULL,
  "isEnabled" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "AssistantTool_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AssistantTool_name_key" ON "AssistantTool"("name");
CREATE INDEX "AssistantTool_isEnabled_idx" ON "AssistantTool"("isEnabled");

-- ============================================================
-- AssistantToolCall (PHASE 09: Registro de llamadas a herramientas)
-- ============================================================
CREATE TABLE "AssistantToolCall" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "conversationId" UUID NOT NULL,
  "toolId" UUID NOT NULL,
  "toolCallId" TEXT NOT NULL,
  "input" JSON NOT NULL,
  "output" JSON,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "error" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "AssistantToolCall_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AssistantToolCall_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AssistantToolCall_toolId_fkey" FOREIGN KEY ("toolId") REFERENCES "AssistantTool"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "AssistantToolCall_toolCallId_key" ON "AssistantToolCall"("toolCallId");
CREATE INDEX "AssistantToolCall_conversationId_idx" ON "AssistantToolCall"("conversationId");
CREATE INDEX "AssistantToolCall_toolId_idx" ON "AssistantToolCall"("toolId");
CREATE INDEX "AssistantToolCall_status_idx" ON "AssistantToolCall"("status");
CREATE INDEX "AssistantToolCall_createdAt_idx" ON "AssistantToolCall"("createdAt");

-- ============================================================
-- KnowledgeDocument (PHASE 09: Documentos de base de conocimiento)
-- ============================================================
CREATE TABLE "KnowledgeDocument" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "organizationId" UUID NOT NULL,
  "clinicId" UUID,
  "branchId" UUID,
  "title" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "KnowledgeDocument_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "KnowledgeDocument_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "KnowledgeDocument_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "Clinic"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "KnowledgeDocument_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "KnowledgeDocument_organizationId_idx" ON "KnowledgeDocument"("organizationId");
CREATE INDEX "KnowledgeDocument_clinicId_idx" ON "KnowledgeDocument"("clinicId");
CREATE INDEX "KnowledgeDocument_branchId_idx" ON "KnowledgeDocument"("branchId");
CREATE INDEX "KnowledgeDocument_type_idx" ON "KnowledgeDocument"("type");
CREATE INDEX "KnowledgeDocument_isActive_idx" ON "KnowledgeDocument"("isActive");
