import { createRoute, Link } from "@tanstack/react-router";
import { Route as rootRoute } from "../__root";
import { useQuery } from "@tanstack/react-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { apiRequest } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar, Clock, User } from "lucide-react";

const statusConfig: Record<string, { label: string; className: string }> = {
  PENDING: { label: "Pendiente", className: "bg-amber-100 text-amber-700 border border-amber-200" },
  CONFIRMED: { label: "Confirmada", className: "bg-green-100 text-green-700 border border-green-200" },
  REJECTED: { label: "Rechazada", className: "bg-red-100 text-red-700 border border-red-200" },
  CANCELLED: { label: "Cancelada", className: "bg-slate-100 text-slate-700 border border-slate-200" },
  COMPLETED: { label: "Completada", className: "bg-blue-100 text-blue-700 border border-blue-200" },
};

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/appointments",
  component: AppointmentList,
  loader: async () => {
    const res = await apiRequest("/api/v1/appointment-requests");
    const data = await res.json();
    return data.appointmentRequests || data || [];
  },
});

function AppointmentList() {
  const { data: appointments = [], isLoading, error } = useQuery({
    queryKey: ["appointments"],
    queryFn: async () => {
      const res = await apiRequest("/api/v1/appointment-requests");
      const data = await res.json();
      return data.appointmentRequests || data || [];
    },
  });

  if (isLoading) {
    return (
      <main className="min-h-screen bg-hm-slate-50 p-4 lg:p-8">
        <div className="flex items-center justify-center min-h-[500px]">
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-hm-tech-blue" />
            <p className="text-slate-500 text-sm">Cargando solicitudes de cita…</p>
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-hm-slate-50 p-4 lg:p-8">
        <Card className="admin-card bg-red-50 border-red-100">
          <CardHeader>
            <CardTitle className="text-red-800 font-bold">Error al cargar citas</CardTitle>
          </CardHeader>
          <CardContent>{error.message}</CardContent>
        </Card>
      </main>
    );
  }

  const pendingCount = appointments.filter((a: any) => a.status === "PENDING").length;

  return (
    <main className="min-h-screen bg-hm-slate-50 p-4 lg:p-8">
      <header className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-hm-navy tracking-tight">Solicitudes de Cita</h1>
          <p className="text-slate-600 mt-2">
            Gestión de solicitudes de cita y recepción de Clínica Healthmex
          </p>
        </div>
        <div className="flex gap-3">
          <Input
            placeholder="Buscar por paciente, fecha o motivo…"
            className="w-72 admin-input"
          />
          <Link
            to="/appointments/new"
            className="flex items-center gap-2 px-5 py-2.5 bg-hm-navy text-white rounded-xl text-sm font-semibold shadow-md shadow-hm-tech-blue/15 hover:bg-hm-navy/90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible-ring-hm-tech-blue focus-visible:ring-offset-2"
          >
            <Calendar className="h-4 w-4" />
            Nueva Solicitud
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
        <Card className="admin-card admin-card-hover">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-slate-600">Total solicitudes</CardTitle>
            <div className="flex items-end gap-1 mt-2">
              <span className="text-2xl font-bold text-hm-navy">{appointments.length}</span>
            </div>
          </CardHeader>
        </Card>
        <Card className="admin-card admin-card-hover">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-slate-600">Pendientes de recepción</CardTitle>
            <div className="flex items-end gap-1 mt-2">
              <span className={`text-2xl font-bold ${pendingCount > 0 ? "text-amber-600" : "text-hm-navy"}`}>
                {pendingCount}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">Esperando confirmación</p>
          </CardHeader>
        </Card>
      </div>

      <Card className="admin-card admin-card-hover">
        <CardHeader>
          <CardTitle className="text-sm font-semibold">Lista de Solicitudes de Cita</CardTitle>
          <CardDescription>
            {appointments.length} solicitud(es) encontrada(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table className="admin-table">
              <TableHeader>
                <TableRow className="admin-table-row">
                  <TableHead className="admin-table-header-cell">Paciente</TableHead>
                  <TableHead className="admin-table-header-cell">Fecha y Hora</TableHead>
                  <TableHead className="admin-table-header-cell">Estado</TableHead>
                  <TableHead className="admin-table-header-cell">Motivo</TableHead>
                  <TableHead className="admin-table-header-cell text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {appointments.length === 0 ? (
                  <TableRow className="admin-table-row">
                    <TableCell colSpan={5} className="admin-table-cell py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center gap-3">
                        <Calendar className="h-8 w-8 opacity-50" />
                        <p className="text-sm font-medium text-slate-600">No se encontraron solicitudes de cita.</p>
                        <p className="text-xs text-slate-400">
                          Las solicitudes aparecerán aquí cuando pacientes soliciten una cita a través del Dr. Humberto o recepción.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  (appointments as Array<any>).map((a: any) => {
                    const config = statusConfig[a.status] ?? { label: a.status, className: "bg-slate-100 text-slate-700 border border-slate-200" };
                    return (
                      <TableRow key={a.id} className="admin-table-row group">
                        <TableCell className="admin-table-cell font-medium text-slate-700">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-hm-blue-deep flex items-center justify-center text-white text-xs font-bold shadow-sm shadow-hm-tech-blue/20">
                              {a.patientId?.slice(0, 2)?.toUpperCase()}
                            </div>
                            <div>
                              <span className="block text-sm">{a.patientId || "—"}</span>
                              <span className="text-xs text-slate-500 mt-0.5">ID: {a.id.slice(0, 8)}…</span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="admin-table-cell text-sm text-slate-600">
                          <div className="flex items-center gap-2">
                            <Clock className="h-3 w-3 opacity-50" />
                            <span>{new Date(a.requestedDateTime).toLocaleString("es-MX", {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}</span>
                          </div>
                        </TableCell>
                        <TableCell className="admin-table-cell text-sm">
                          <span className={`px-2.5 py-0.5 rounded text-xs font-medium border ${config.className}`}>
                            {config.label}
                          </span>
                        </TableCell>
                        <TableCell className="admin-table-cell text-sm text-slate-600">
                          {a.reason || "—"}
                        </TableCell>
                        <TableCell className="admin-table-cell text-right">
                          <Link
                            to={`/appointments/${a.id}`}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-hm-tech-blue hover:bg-hm-tech-blue/5 hover:text-hm-tech-blue/90 rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hm-tech-blue focus-visible:ring-offset-2"
                            aria-label={`Ver solicitud ${a.id.slice(0, 8)}`}
                          >
                            <User className="h-3 w-3" />
                            Ver detalle
                          </Link>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        <CardFooter className="pt-4">
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-500">
              Última actualización: {new Date().toLocaleString("es-MX")}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                Exportar CSV
              </Button>
              <Button variant="outline" size="sm">
                Filtros
              </Button>
            </div>
          </div>
        </CardFooter>
      </Card>
    </main>
  );
}
