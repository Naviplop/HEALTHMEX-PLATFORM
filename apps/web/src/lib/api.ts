const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

async function request<T>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_BASE}${typeof input === "string" ? input : ""}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(errBody.message ?? res.statusText);
  }
  return res.json();
}

export interface ConversationSummary {
  id: string;
  status: string;
  escalatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  role: string;
  content: string;
  createdAt: string;
}

export interface ConversationDetail {
  id: string;
  organizationId: string;
  clinicId: string;
  branchId: string | null;
  status: string;
  escalatedAt: string | null;
  messages: Message[];
  createdAt: string;
  updatedAt: string;
}

export interface SendMessageResult {
  userMessage: Message;
  assistantMessage: Message | null;
  escalated: boolean;
  conversationStatus: string;
}

export interface MessagesPage {
  messages: Message[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface StartConversationInput {
  clinicId: string;
  branchId?: string;
  visitorSessionId?: string;
  patientId?: string;
}

export async function startConversation(
  input: StartConversationInput
): Promise<ConversationSummary> {
  return request<ConversationSummary>("/api/v1/conversations", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function getConversation(id: string): Promise<ConversationDetail> {
  return request<ConversationDetail>(`/api/v1/conversations/${id}`);
}

export async function sendMessage(
  id: string,
  content: string
): Promise<SendMessageResult> {
  return request<SendMessageResult>(`/api/v1/conversations/${id}/messages`, {
    method: "POST",
    body: JSON.stringify({ content }),
  });
}

export async function getMessages(
  id: string,
  page?: number,
  limit?: number
): Promise<MessagesPage> {
  const params = new URLSearchParams();
  if (page) params.set("page", String(page));
  if (limit) params.set("limit", String(limit));
  return request<MessagesPage>(
    `/api/v1/conversations/${id}/messages?${params.toString()}`
  );
}

export async function endConversation(id: string): Promise<{ success: boolean; message: string }> {
  return request<{ success: boolean; message: string }>(
    `/api/v1/conversations/${id}`,
    { method: "DELETE" }
  );
}

export async function escalateConversation(
  id: string,
  reason?: string
): Promise<{ id: string; status: string; escalatedAt: string | null }> {
  return request<{ id: string; status: string; escalatedAt: string | null }>(
    `/api/v1/conversations/${id}/escalate`,
    { method: "POST", body: JSON.stringify({ reason }) }
  );
}

export async function requestEscalation(
  id: string,
  reason?: string
): Promise<{ id: string; status: string; requestedByVisitor: boolean; escalatedAt: string }> {
  return request<{ id: string; status: string; requestedByVisitor: boolean; escalatedAt: string }>(
    `/api/v1/conversations/${id}/request-escalation`,
    { method: "POST", body: JSON.stringify({ reason }) }
  );
}

export async function healthCheck(): Promise<{ status: string }> {
  return request<{ status: string }>("/api/health");
}

export interface CreateVisitorSessionInput {
  organizationId?: string;
  clinicId?: string;
  branchId?: string;
  ttlSeconds?: number;
}

export interface VisitorSessionResponse {
  sessionId: string;
  expiresAt: string;
  isActive: boolean;
}

export async function createVisitorSession(
  input: CreateVisitorSessionInput
): Promise<VisitorSessionResponse> {
  return request<VisitorSessionResponse>("/api/v1/visitor/sessions", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
