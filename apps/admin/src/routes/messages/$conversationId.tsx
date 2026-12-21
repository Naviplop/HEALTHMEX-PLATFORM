import { createRoute, Link, useLoaderData } from "@tanstack/react-router";
import { Route as rootRoute } from "../__root";
import {
  getConversation,
  endConversation,
  escalateConversation,
  ConversationDetail,
  ConversationMessage,
} from "@/lib/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Activity } from "lucide-react";

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  ACTIVE: { label: "Activa", className: "bg-green-100 text-green-700 border border-green-200" },
  ESCALATED: { label: "Escalada", className: "bg-red-100 text-red-700 border border-red-200" },
  CLOSED: { label: "Cerrada", className: "bg-slate-100 text-slate-700 border border-slate-200" },
};

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/messages/$conversationId",
  component: ConversationDetailPage,
  loader: async ({ params }) => {
    const detail = await getConversation(params.conversationId);
    return detail;
  },
});

function ConversationDetailPage() {
  const conversation = useLoaderData({ from: Route } as any) as ConversationDetail | undefined;

  const handleEnd = async () => {
    if (
      !window.confirm(
        "¿Está seguro de que desea finalizar esta conversación? No se podrán enviar más mensajes."
      )
    ) {
      return;
    }
    try {
      await endConversation(conversation!.id);
      window.location.reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : "No se pudo finalizar la conversación.");
    }
  };

  const handleEscalate = async () => {
    try {
      await escalateConversation(conversation!.id, "Solicitud de atención humana desde panel administrativo");
      window.location.reload();
    } catch (err) {
      alert(err instanceof Error ? err.message : "No se pudo escalar la conversación.");
    }
  };

  if (!conversation) {
    return (
      <main className="min-h-screen bg-hm-slate-50 p-8 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-hm-tech-blue" />
          <p className="text-slate-500 text-sm">Cargando conversación…</p>
        </div>
      </main>
    );
  }

  const config = STATUS_CONFIG[conversation.status ?? "CLOSED"];
  const statusLabel = config?.label ?? conversation.status ?? "Cerrada";
  const statusClass = config?.className ?? "bg-slate-100 text-slate-700 border border-slate-200";

  return (
    <main className="min-h-screen bg-hm-slate-50 p-4 lg:p-8">
      <header className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-hm-navy tracking-tight">Conversación</h1>
          <p className="text-slate-600 mt-2">
            Detalle y gestión de la conversación del asistente virtual
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/messages"
            className="inline-flex items-center gap-2 px-4 py-2 bg-hm-slate-100 text-hm-slate-700 rounded-xl text-sm font-medium hover:bg-hm-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible-ring-hm-tech-blue focus-visible:ring-offset-2"
            aria-label="Volver a la lista de conversaciones"
          >
            ← Volver a conversaciones
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Información y acciones */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="admin-card admin-card-hover sticky top-24">
            <CardHeader>
              <CardTitle className="text-sm font-semibold">Información de la Conversación</CardTitle>
              <CardDescription>
                ID: {conversation.id.slice(0, 8)}…
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-hm-slate-50 p-4 rounded-xl border border-hm-slate-100">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Estado</p>
                <span
                  className={`px-2.5 py-0.5 rounded text-xs font-medium border ${statusClass}`}
                  aria-label={`Estado: ${statusLabel}`}
                >
                  {statusLabel}
                </span>
              </div>
              <div className="bg-hm-slate-50 p-4 rounded-xl border border-hm-slate-100">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Clínica</p>
                <p className="font-medium text-sm text-hm-navy">{conversation.clinicId}</p>
              </div>
              <div className="bg-hm-slate-50 p-4 rounded-xl border border-hm-slate-100">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Paciente</p>
                <p className="font-medium text-sm text-hm-navy">
                  {conversation.patientId ? `Paciente (${conversation.patientId.slice(0, 8)}…)` : "Visitante anónimo"}
                </p>
              </div>
              <div className="bg-hm-slate-50 p-4 rounded-xl border border-hm-slate-100">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Fechas</p>
                <div className="space-y-1 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Creada:</span>
                    <span>{new Date(conversation.createdAt).toLocaleString("es-MX")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Actualizada:</span>
                    <span>{new Date(conversation.updatedAt).toLocaleString("es-MX")}</span>
                  </div>
                </div>
              </div>
              {conversation.escalatedAt && (
                <div className="bg-red-50 border border-red-100 p-4 rounded-xl" role="status" aria-live="polite">
                  <p className="text-xs font-semibold text-red-800 mb-1">Escalada a revisión humana</p>
                  <p className="text-xs text-red-600">
                    {new Date(conversation.escalatedAt).toLocaleString("es-MX")}
                  </p>
                </div>
              )}
            </CardContent>
            <CardFooter>
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  onClick={handleEnd}
                  variant="destructive"
                  disabled={conversation.status === "CLOSED"}
                  className="w-full sm:w-auto"
                  aria-label="Finalizar conversación"
                >
                  Finalizar Conversación
                </Button>
                {conversation.status !== "ESCALATED" && (
                  <Button
                    onClick={handleEscalate}
                    className="w-full sm:w-auto"
                    aria-label="Escalar conversación a humano"
                  >
                    Escalar a Humano
                  </Button>
                )}
              </div>
            </CardFooter>
          </Card>
        </div>

        {/* Mensajes */}
        <div className="lg:col-span-3">
          <Card className="admin-card admin-card-hover flex flex-col h-full">
            <CardHeader>
              <CardTitle className="text-sm font-semibold">Mensajes</CardTitle>
              <CardDescription>
                {(conversation.messages.length ?? 0)} mensaje(s)
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <div
                className="space-y-4 max-h-[600px] overflow-y-auto pr-2"
                role="log"
                aria-label="Historial de mensajes de la conversación"
              >
                {(conversation.messages ?? []).length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="w-12 h-12 rounded-full bg-hm-slate-100 flex items-center justify-center text-hm-slate-400 mb-3">
                      <Activity className="h-6 w-6" />
                    </div>
                    <p className="text-sm text-slate-600">No hay mensajes en esta conversación.</p>
                  </div>
                ) : (
                  (conversation.messages ?? []).map((msg: ConversationMessage) => (
                    <div
                      key={msg.id}
                      className={`max-w-[80%] p-4 rounded-2xl animate-hm-fade-in-up ${
                        msg.role === "USER"
                          ? "ml-auto bg-hm-navy text-white rounded-tr-none shadow-md"
                          : "mr-auto bg-white border border-hm-slate-200 text-hm-slate-900 rounded-tl-none shadow-sm"
                      }`}
                    >
                      <p className="text-sm leading-relaxed">{msg.content}</p>
                      <span className={`text-[10px] ${msg.role === "USER" ? "text-hm-cyan/80" : "text-hm-slate-500"} mt-2 block`}>
                        {new Date(msg.createdAt).toLocaleTimeString("es-MX", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
