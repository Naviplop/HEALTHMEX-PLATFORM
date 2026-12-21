const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";

export async function apiRequest(
  path: string,
  options: RequestInit = {},
  headersOverride?: Record<string, string>,
): Promise<Response> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(headersOverride ?? {}),
      ...options.headers,
    },
    ...options,
  });
  return res;
}

export async function apiJson<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await apiRequest(path, options);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API error ${res.status}: ${text}`);
  }
  return res.json() as T;
}

export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  birthDate?: string;
  gender?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PatientIdentifier {
  id: string;
  type: string;
  valueHmac?: string;
  ciphertext?: string;
  iv?: string;
  authTag?: string;
  organizationId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentRequest {
  id: string;
  patientId: string;
  clinicId: string;
  branchId?: string;
  requestedDateTime: string;
  status: string;
  reason?: string;
  notes?: string;
  createdById: string;
  confirmedById?: string;
  confirmedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationSummary {
  id: string;
  status: string;
  patientId: string | null;
  visitorSessionId: string | null;
  clinicId: string;
  organizationId: string;
  escalatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationMessage {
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
  patientId: string | null;
  visitorSessionId: string | null;
  status: string;
  escalatedAt: string | null;
  messages: ConversationMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface ConversationsPage {
  conversations: ConversationSummary[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export async function listConversations(
  page?: number,
  limit?: number
): Promise<ConversationsPage> {
  const params = new URLSearchParams();
  if (page) params.set("page", String(page));
  if (limit) params.set("limit", String(limit));
  return apiJson<ConversationsPage>(
    `/api/v1/admin/conversations?${params.toString()}`
  );
}

export async function getConversation(id: string): Promise<ConversationDetail> {
  return apiJson<ConversationDetail>(`/api/v1/admin/conversations/${id}`);
}

export async function endConversation(id: string): Promise<{ success: boolean; message: string }> {
  return apiJson<{ success: boolean; message: string }>(
    `/api/v1/admin/conversations/${id}`,
    { method: "DELETE" }
  );
}

export async function escalateConversation(
  id: string,
  reason?: string
): Promise<{ id: string; status: string; escalatedAt: string | null }> {
  return apiJson<{ id: string; status: string; escalatedAt: string | null }>(
    `/api/v1/admin/conversations/${id}/escalate`,
    { method: "POST", body: JSON.stringify({ reason }) }
  );
}
