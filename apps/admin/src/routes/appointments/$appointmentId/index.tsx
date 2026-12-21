import { createRoute, Link } from "@tanstack/react-router";
import { Route as rootRoute } from "../../__root";
import { useParams } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { apiRequest } from "@/lib/api";
import { Calendar, Stethoscope } from "lucide-react";

const statusConfig: Record<string, { label: string; className: string }> = {
  PENDING: { label: "Pendiente", className: "bg-amber-100 text-amber-700 border border-amber-200" },
  CONFIRMED: { label: "Confirmada", className: "bg-green-100 text-green-700 border border-green-200" },
  REJECTED: { label: "Rechazada", className: "bg-red-100 text-red-700 border border-red-200" },
  CANCELLED: { label: "Cancelada", className: "bg-slate-100 text-slate-700 border border-slate-200" },
  COMPLETED: { label: "Completada", className: "bg-blue-100 text-blue-700 border border-blue-200" },
};

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/appointments/$appointmentId",
  component: AppointmentDetail,
});

function AppointmentDetail() {
  const params = useParams({ strict: false }) as any;
  const [appointment, setAppointment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadAppointment = async () => {
    try {
      const res = await apiRequest(`/api/v1/appointment-requests/${params.appointmentId}`);
      const data = await res.json();
      setAppointment(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar la cita");
    } finally {
      setLoading(false);
    }
  };

  const performAction = async (action: "confirm" | "reject" | "cancel", reason?: string) => {
    setActionLoading(action);
    try {
      const res = await apiRequest(
        `/api/v1/appointment-requests/${params.appointmentId}/${action}`,
        {
          method: "PATCH",
          body: JSON.stringify(reason ? { reason } : {}),
        }
      );
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Error ${res.status}: ${text}`);
      }
      await loadAppointment();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al ejecutar la acción");
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-hm-slate-50 p-8 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-hm-tech-blue" />
          <p className="text-slate-500 text-sm">Cargando cita…</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-hm-slate-50 p-8">
        <Card className="admin-card bg-red-50 border-red-100">
          <CardHeader>
            <CardTitle className="text-red-800 font-bold">Error al cargar la cita</CardTitle>
          </CardHeader>
          <CardContent>{error}</CardContent>
          <CardFooter>
            <Link
              to="/appointments"
              className="inline-flex items-center gap-2 px-4 py-2 bg-hm-slate-100 text-hm-slate-700 rounded-xl text-sm font-medium hover:bg-hm-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible-ring-hm-tech-blue focus-visible:ring-offset-2"
            >
              ← Volver a la lista
            </Link>
          </CardFooter>
        </Card>
      </main>
    );
  }

  if (!appointment) {
    return (
      <main className="min-h-screen bg-hm-slate-50 p-8 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-hm-slate-100 flex items-center justify-center text-hm-slate-400 mx-auto mb-4">
            <Calendar className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-hm-navy">Cita no encontrada</h2>
          <p className="text-slate-600 mt-2">La solicitud de cita solicitada no existe.</p>
          <Link
            to="/appointments"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-hm-navy text-white rounded-xl text-sm font-semibold shadow-md shadow-hm-tech-blue/15 hover:bg-hm-navy/90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible-ring-hm-tech-blue focus-visible:ring-offset-2 mt-4"
          >
            <Calendar className="h-4 w-4" />
            Volver a la lista
          </Link>
        </div>
      </main>
    );
  }

  const config = statusConfig[appointment.status] ?? { label: appointment.status, className: "bg-slate-100 text-slate-700 border border-slate-200" };
  const canConfirm = appointment.status === "PENDING";
  const canReject = appointment.status === "PENDING";
  const canCancel = appointment.status === "PENDING" || appointment.status === "CONFIRMED";

  return (
    <main className="min-h-screen bg-hm-slate-50 p-4 lg:p-8">
      <header className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <Link
            to="/appointments"
            className="inline-flex items-center gap-2 px-4 py-2 bg-hm-slate-100 text-hm-slate-700 rounded-xl text-sm font-medium hover:bg-hm-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible-ring-hm-tech-blue focus-visible:ring-offset-2"
            aria-label="Volver a la lista de citas"
          >
            ← Volver a citas
          </Link>
          <div className="mt-4">
            <h1 className="text-3xl font-bold text-hm-navy tracking-tight">Detalle de Solicitud de Cita</h1>
            <p className="text-slate-600 mt-1">
              ID: {appointment.id.slice(0, 8)}…
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`px-2.5 py-0.5 rounded text-xs font-medium border ${config.className}`}
          >
            {config.label}
          </span>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Información */}
        <div className="lg:col-span-3 space-y-6">
          <Card className="admin-card admin-card-hover">
            <CardHeader>
              <CardTitle className="text-sm font-semibold">Información de la Cita</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-hm-slate-50 p-5 rounded-xl border border-hm-slate-100">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Estado</p>
                  <span className={`px-2.5 py-0.5 rounded text-xs font-medium border ${config.className}`}>
                    {config.label}
                  </span>
                </div>
                <div className="bg-hm-slate-50 p-5 rounded-xl border border-hm-slate-100">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Paciente ID</p>
                  <span className="font-mono text-sm text-slate-600 block">{appointment.patientId}</span>
                </div>
                <div className="bg-hm-slate-50 p-5 rounded-xl border border-hm-slate-100">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Clínica ID</p>
                  <span className="font-mono text-sm text-slate-600 block">{appointment.clinicId}</span>
                </div>
                <div className="bg-hm-slate-50 p-5 rounded-xl border border-hm-slate-100">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Sucursal ID</p>
                  <span className="font-mono text-sm text-slate-600 block">{appointment.branchId || "—"}</span>
                </div>
                <div className="bg-hm-slate-50 p-5 rounded-xl border border-hm-slate-100">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Fecha y Hora Solicitada</p>
                  <span className="font-medium text-sm text-hm-navy block">
                    {new Date(appointment.requestedDateTime).toLocaleString("es-MX", {
                      day: "2-digit", month: "2-digit", year: "numeric",
                      hour: "2-digit", minute: "2-digit",
                    })}
                  </span>
                </div>
                <div className="bg-hm-slate-50 p-5 rounded-xl border border-hm-slate-100">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Creado por</p>
                  <span className="font-mono text-sm text-slate-600 block">{appointment.createdById}</span>
                </div>
                {appointment.confirmedById && (
                  <div className="bg-hm-slate-50 p-5 rounded-xl border border-hm-slate-100">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Confirmado por</p>
                    <span className="font-mono text-sm text-slate-600 block">{appointment.confirmedById}</span>
                  </div>
                )}
                {appointment.confirmedAt && (
                  <div className="bg-hm-slate-50 p-5 rounded-xl border border-hm-slate-100">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Confirmado el</p>
                    <span className="font-medium text-sm text-hm-navy block">
                      {new Date(appointment.confirmedAt).toLocaleString("es-MX")}
                    </span>
                  </div>
                )}
                {appointment.cancelledAt && (
                  <div className="bg-hm-slate-50 p-5 rounded-xl border border-hm-slate-100">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Cancelado el</p>
                    <span className="font-medium text-sm text-hm-navy block">
                      {new Date(appointment.cancelledAt).toLocaleString("es-MX")}
                    </span>
                  </div>
                )}
              </div>

              {appointment.reason && (
                <div className="bg-hm-slate-50 p-5 rounded-xl border border-hm-slate-100">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Motivo</p>
                  <p className="text-sm text-slate-700">{appointment.reason}</p>
                </div>
              )}
              {appointment.notes && (
                <div className="bg-hm-slate-50 p-5 rounded-xl border border-hm-slate-100">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Notas</p>
                  <p className="text-sm text-slate-700">{appointment.notes}</p>
                </div>
              )}
              {appointment.cancellationReason && (
                <div className="bg-hm-slate-50 p-5 rounded-xl border border-hm-slate-100">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Razón de cancelación/rechazo</p>
                  <p className="text-sm text-slate-700">{appointment.cancellationReason}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {(canConfirm || canReject || canCancel) && (
            <Card className="admin-card admin-card-hover sticky top-24">
              <CardHeader>
                <CardTitle className="text-sm font-semibold">Acciones de Recepción</CardTitle>
                <CardDescription>
                  Solo la recepción puede confirmar citas. El asistente virtual nunca confirma.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {canConfirm && (
                  <Button
                    onClick={() => {
                      const reason = prompt("Nota de confirmación (opcional):");
                      performAction("confirm", reason || undefined);
                    }}
                    disabled={actionLoading === "confirm"}
                    className="bg-hm-tech-blue text-white hover:bg-hm-tech-blue/90 shadow-md shadow-hm-tech-blue/20 hover:shadow-hm-tech-blue/40 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible-ring-hm-tech-blue focus-visible:ring-offset-2 w-full"
                  >
                    {actionLoading === "confirm" ? (
                      <span className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full border border-white/50 border-right-0 animate-ping" />
                        Confirmando…
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Stethoscope className="h-4 w-4" />
                        Confirmar Cita
                      </span>
                    )}
                  </Button>
                )}
                {canReject && (
                  <Button
                    onClick={() => {
                      const reason = prompt("Razón del rechazo (opcional):");
                      performAction("reject", reason || undefined);
                    }}
                    disabled={actionLoading === "reject"}
                    variant="destructive"
                    className="w-full"
                  >
                    {actionLoading === "reject" ? "Rechazando…" : "Rechazar Cita"}
                  </Button>
                )}
                {canCancel && (
                  <Button
                    onClick={() => {
                      const reason = prompt("Razón de cancelación (opcional):");
                      performAction("cancel", reason || undefined);
                    }}
                    disabled={actionLoading === "cancel"}
                    variant="outline"
                    className="w-full"
                  >
                    {actionLoading === "cancel" ? "Cancelando…" : "Cancelar Cita"}
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Resumen rápido */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="admin-card admin-card-hover sticky top-24">
            <CardHeader>
              <CardTitle className="text-sm font-semibold">Resumen Rápido</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-hm-slate-50 rounded-xl border border-hm-slate-100">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Paciente</p>
                  <p className="font-medium text-sm text-hm-navy">{appointment.patientId}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Clínica</p>
                  <p className="font-medium text-sm text-hm-navy">{appointment.clinicId}</p>
                </div>
              </div>
              <div className="flex items-center justify-between p-4 bg-hm-slate-50 rounded-xl border border-hm-slate-100">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Fecha Solicitada</p>
                  <p className="font-medium text-sm text-hm-navy">
                    {new Date(appointment.requestedDateTime).toLocaleDateString("es-MX", {
                      weekday: "long", day: "2-digit", month: "2-digit", year: "numeric",
                    })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Hora</p>
                  <p className="font-medium text-sm text-hm-navy">
                    {new Date(appointment.requestedDateTime).toLocaleTimeString("es-MX", {
                      hour: "2-digit", minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between p-4 bg-hm-slate-50 rounded-xl border border-hm-slate-100">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Motivo</p>
                  <p className="font-medium text-sm text-hm-navy">{appointment.reason || "—"}</p>
                </div>
              </div>
              <div className="pt-4 border-t border-hm-slate-200">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Estado Actual</p>
                <span className={`px-2.5 py-0.5 rounded text-xs font-medium border ${config.className}`}>
                  {config.label}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="mt-8 text-xs text-slate-500">
        Última actualización: {new Date().toLocaleString("es-MX")}
      </div>
    </main>
  );
}
