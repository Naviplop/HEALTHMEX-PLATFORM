import { createRoute, Link } from "@tanstack/react-router";
import { Route as rootRoute } from "./__root";
import { useQuery } from "@tanstack/react-query";
import {
  listConversations,
  ConversationSummary,
} from "@/lib/api";
import { apiRequest } from "@/lib/api";
import {
  Activity,
  Users,
  Calendar,
  Stethoscope,
  Mail,
  ChevronRight,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ElementType;
  trend?: string;
  trendPositive?: boolean;
}

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendPositive,
}: StatCardProps) {
  return (
    <Card className="admin-kpi-card group border-b-2 border-transparent group-hover:border-hm-tech-blue/30">
      <CardHeader className="pb-4 flex flex-row items-start justify-between">
        <div>
          <CardTitle className="text-sm font-medium text-slate-600">{title}</CardTitle>
          <div className="flex items-end gap-1 mt-3">
            <span className="admin-kpi-value">{value}</span>
            {trend && (
              <span className={`admin-kpi-trend ${trendPositive ? "admin-kpi-trend-positive" : "admin-kpi-trend-negative"}`}>
                {trend}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-2">{subtitle}</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-hm-slate-100 flex items-center justify-center text-hm-tech-blue group-hover:bg-hm-tech-blue group-hover:text-white transition-colors">
          <Icon className="h-5 w-5" />
        </div>
      </CardHeader>
    </Card>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; className: string }> = {
    ACTIVE: { label: "Activa", className: "bg-green-100 text-green-700 border border-green-200" },
    ESCALATED: { label: "Escalada", className: "bg-red-100 text-red-700 border border-red-200" },
    CLOSED: { label: "Cerrada", className: "bg-slate-100 text-slate-700 border border-slate-200" },
  };
  const cfg = config[status] ?? config["CLOSED"]!;
  return (
    <Badge className={cfg.className}>
      {cfg.label}
    </Badge>
  );
}

function EmptyState({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 rounded-full bg-hm-slate-100 flex items-center justify-center text-slate-400 mb-6">
        <Activity className="h-8 w-8" />
      </div>
      <h3 className="text-lg font-semibold text-hm-navy mb-2">{title}</h3>
      <p className="text-slate-600 max-w-sm mb-6">{subtitle}</p>
      {action}
    </div>
  );
}

function SkeletonCard() {
  return (
    <Card className="admin-kpi-card">
      <CardContent className="pt-12 pb-8">
        <div className="h-8 w-32 rounded-lg bg-hm-slate-200 animate-pulse mb-4" />
        <div className="h-4 w-48 rounded-lg bg-hm-slate-200 animate-pulse mb-2" />
        <div className="h-4 w-full rounded-lg bg-hm-slate-200 animate-pulse" />
      </CardContent>
    </Card>
  );
}

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: Dashboard,
});

function Dashboard() {
  const { data: conversationsData, isLoading } = useQuery({
    queryKey: ["dashboard-conversations"],
    queryFn: async () => {
      const result = await listConversations(1, 100);
      return result.conversations;
    },
  });

  const conversations: ConversationSummary[] = conversationsData || [];

  const { data: patients = [], isLoading: patientsLoading } = useQuery({
    queryKey: ["dashboard-patients"],
    queryFn: async () => {
      const res = await apiRequest("/api/v1/patients");
      const data = await res.json();
      return data.patients || data || [];
    },
  });

  const { data: appointments = [], isLoading: appointmentsLoading } = useQuery({
    queryKey: ["dashboard-appointments"],
    queryFn: async () => {
      const res = await apiRequest("/api/v1/appointment-requests");
      const data = await res.json();
      return data.appointmentRequests || data || [];
    },
  });

  const loading = isLoading || patientsLoading || appointmentsLoading;

  const activeConversations = conversations.filter((c) => c.status === "ACTIVE").length;
  const pendingAppointments = (appointments as Array<{ status: string }>).filter((a) => a.status === "PENDING").length;
  const escalatedConversations = conversations.filter((c) => c.status === "ESCALATED").length;

  if (loading) {
    return (
      <main className="min-h-screen bg-hm-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <header className="mb-12">
            <h1 className="text-3xl font-bold text-hm-navy tracking-tight">Panel Administrativo</h1>
            <p className="text-slate-600 mt-2">Centro de control de Clínica Healthmex</p>
          </header>
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
            {[1, 2, 3, 4].map(() => (
              <SkeletonCard key={Math.random()} />
            ))}
          </div>
          <Card className="admin-card">
            <CardContent className="pt-12 pb-20">
              <div className="h-4 w-64 rounded-lg bg-hm-slate-200 animate-pulse mb-4" />
              <div className="h-4 w-full rounded-lg bg-hm-slate-200 animate-pulse" />
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-hm-surface">
      {/* Header */}
      <header className="mb-10 border-b border-hm-slate-200 bg-white/50 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 py-6">
            <div>
              <h1 className="text-2xl font-bold text-hm-navy tracking-tight">Panel Administrativo</h1>
              <p className="text-slate-600 text-sm mt-1">
                Clínica Healthmex · {new Date().toLocaleDateString("es-MX", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="outline" size="sm" asChild>
                <a href="#" className="flex items-center gap-2">
                  <Activity className="h-4 w-4" /> Exportar reporte
                </a>
              </Button>
              <Button size="sm">
                <Activity className="h-4 w-4 mr-2" /> Nuevo registro
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* KPI Stat Cards */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Conversaciones activas"
            value={activeConversations}
            subtitle="Chats en curso con el Dr. Humberto"
            icon={Activity}
            trend="+12% vs ayer"
            trendPositive={true}
          />
          <StatCard
            title="Citas pendientes"
            value={pendingAppointments}
            subtitle="Esperando confirmación"
            icon={Calendar}
            trend="+3 nuevas"
            trendPositive={false}
          />
          <StatCard
            title="Pacientes registrados"
            value={patients.length}
            subtitle="Base de pacientes de la clínica"
            icon={Users}
          />
          <StatCard
            title="Escalados a humano"
            value={escalatedConversations}
            subtitle="Requieren atención de recepción"
            icon={Stethoscope}
            trend="+2 hoy"
            trendPositive={false}
          />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Conversaciones recientes */}
          <Card className="lg:col-span-2 admin-card admin-card-hover">
            <CardHeader className="pb-4 flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-hm-tech-blue" />
                <CardTitle className="text-sm font-semibold">Conversaciones recientes</CardTitle>
              </div>
              <Link
                to="/messages"
                className="text-xs font-medium text-hm-tech-blue hover:text-hm-tech-blue/90 underline underline-offset-4"
              >
                Ver todas <ChevronRight className="h-3 w-3 ml-1" />
              </Link>
            </CardHeader>
            <Separator className="my-4" />
            <CardContent className="pt-0">
              {conversations.length > 0 ? (
                <div className="overflow-hidden">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="text-slate-400 uppercase text-[10px] border-b border-hm-slate-200">
                        <th className="pb-4 font-medium w-1/3">Paciente / Sesión</th>
                        <th className="pb-4 font-medium text-center w-1/6">Estado</th>
                        <th className="pb-4 font-medium text-center w-1/6">Escalada</th>
                        <th className="pb-4 font-medium text-right w-1/4">Última actividad</th>
                      </tr>
                    </thead>
                    <tbody>
                      {conversations.slice(0, 8).map((conv) => (
                        <tr key={conv.id} className="border-b border-hm-slate-100 hover:bg-hm-slate-50/50 transition-colors">
                          <td className="py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-2 h-2 rounded-full bg-hm-tech-blue" />
                              <span className="text-slate-700 font-medium">
                                {conv.patientId ? `Paciente ${conv.patientId.slice(0, 8)}` : `Sesión ${conv.visitorSessionId?.slice(0, 8)}`}
                              </span>
                            </div>
                          </td>
                          <td className="py-4 text-center">
                            <StatusBadge status={conv.status} />
                          </td>
                          <td className="py-4 text-center">
                            <Badge
                              className={conv.escalatedAt ? "bg-red-100 text-red-700 border border-red-200" : "bg-slate-100 text-slate-700 border border-slate-200"}
                              variant="secondary"
                            >
                              {conv.escalatedAt ? "Sí" : "No"}
                            </Badge>
                          </td>
                          <td className="py-4 text-right text-slate-500 text-xs">
                            {new Date(conv.updatedAt).toLocaleDateString("es-MX", {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  title="Sin conversaciones"
                  subtitle="Aún no hay conversaciones registradas con el Dr. Humberto."
                  action={
                    <Button variant="outline" asChild>
                      <Link to="/messages" className="flex items-center gap-2">
                        <Mail className="h-4 w-4" /> Ir a conversaciones
                      </Link>
                    </Button>
                  }
                />
              )}
            </CardContent>
          </Card>

          {/* Panel lateral: Accesos rápidos + Indicadores */}
          <div className="space-y-8">
            <Card className="admin-card admin-card-hover">
              <CardHeader className="pb-4">
                <CardTitle className="text-sm font-semibold">Accesos rápidos</CardTitle>
              </CardHeader>
              <Separator className="my-4" />
              <CardContent className="pt-0 space-y-0">
                <Link
                  to="/messages"
                  className="flex items-center gap-3 px-5 py-4 border-b border-hm-slate-100 hover:bg-hm-slate-50/50 transition-colors text-hm-slate-700 hover:text-hm-tech-blue group"
                >
                  <Mail className="h-4 w-4 text-slate-400 group-hover:text-hm-tech-blue" />
                  <span className="font-medium">Gestionar conversaciones</span>
                </Link>
                <Link
                  to="/patients"
                  className="flex items-center gap-3 px-5 py-4 border-b border-hm-slate-100 hover:bg-hm-slate-50/50 transition-colors text-hm-slate-700 hover:text-hm-tech-blue group"
                >
                  <Users className="h-4 w-4 text-slate-400 group-hover:text-hm-tech-blue" />
                  <span className="font-medium">Administrar pacientes</span>
                </Link>
                <Link
                  to="/appointments"
                  className="flex items-center gap-3 px-5 py-4 border-b border-hm-slate-100 hover:bg-hm-slate-50/50 transition-colors text-hm-slate-700 hover:text-hm-tech-blue group"
                >
                  <Calendar className="h-4 w-4 text-slate-400 group-hover:text-hm-tech-blue" />
                  <span className="font-medium">Revisar solicitudes de cita</span>
                </Link>
              </CardContent>
            </Card>

            <Card className="admin-card admin-card-hover bg-hm-navy text-hm-white">
              <CardHeader className="pb-4">
                <CardTitle className="text-sm font-semibold text-hm-tech-blue">Estado del sistema</CardTitle>
              </CardHeader>
              <Separator className="my-4 border-hm-slate-700" />
              <CardContent className="pt-0 space-y-4">
                <div className="flex items-center justify-between py-3 border-b border-hm-slate-700/30 last:border-0">
                  <span className="text-sm text-slate-300">API Healthmex</span>
                  <Badge className="bg-hm-tech-blue text-hm-navy text-xs">Operativo</Badge>
                </div>
                <div className="flex items-center justify-between py-3 border-b border-hm-slate-700/30 last:border-0">
                  <span className="text-sm text-slate-300">Base de datos</span>
                  <Badge className="bg-hm-tech-blue text-hm-navy text-xs">Conectado</Badge>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-sm text-slate-300">Sesiones activas</span>
                  <span className="text-sm font-mono text-hm-white">{activeConversations}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
