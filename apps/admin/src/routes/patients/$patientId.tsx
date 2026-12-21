import { createRoute, Link, useParams } from "@tanstack/react-router";
import { Route as rootRoute } from "../__root";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { apiRequest } from "@/lib/api";
import { User, Mail, Phone } from "lucide-react";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/patients/$patientId",
  component: PatientView,
  loader: async ({ params }) => {
    const res = await apiRequest(`/api/v1/patients/${params.patientId}`);
    const data = await res.json();
    return data.patient || data;
  },
});

function PatientView() {
  const params = useParams({ strict: false }) as any;
  const patient = (Route as any).loaderData as any;

  if (!patient) {
    return (
      <main className="min-h-screen bg-hm-slate-50 p-8 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-hm-tech-blue" />
          <p className="text-slate-500 text-sm">Cargando paciente…</p>
        </div>
      </main>
    );
  }

  const p = patient as any;

  return (
    <main className="min-h-screen bg-hm-slate-50 p-4 lg:p-8">
      <header className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <Link
            to="/patients"
            className="inline-flex items-center gap-2 px-4 py-2 bg-hm-slate-100 text-hm-slate-700 rounded-xl text-sm font-medium hover:bg-hm-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible-ring-hm-tech-blue focus-visible:ring-offset-2"
            aria-label="Volver a la lista de pacientes"
          >
            ← Volver a pacientes
          </Link>
          <div className="mt-4">
            <h1 className="text-3xl font-bold text-hm-navy tracking-tight">
              {p.firstName} {p.lastName}
            </h1>
            <p className="text-slate-600 mt-1">
              {p.gender || "—"} · {p.birthDate ? new Date(p.birthDate).toLocaleDateString("es-MX") : "—"}
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <Link
            to={`/patients/${params.patientId}/edit`}
            className="flex items-center gap-2 px-5 py-2.5 bg-hm-navy text-white rounded-xl text-sm font-semibold shadow-md shadow-hm-tech-blue/15 hover:bg-hm-navy/90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hm-tech-blue focus-visible:ring-offset-2"
          >
            <User className="h-4 w-4" />
            Editar
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Perfil */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="admin-card admin-card-hover">
            <CardHeader>
              <CardTitle className="text-sm font-semibold">Perfil</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              <div className="w-24 h-24 rounded-2xl bg-hm-blue-deep flex items-center justify-center text-2xl font-bold text-white shadow-lg shadow-hm-tech-blue/20 relative overflow-hidden">
                <div className="absolute inset-0 bg-hm-tech-blue/20 animate-ping rounded-full" />
                <span className="relative z-10">{p.firstName?.[0]}{p.lastName?.[0]}</span>
              </div>
              <div className="text-center">
                <p className="font-bold text-hm-navy text-lg">{p.firstName} {p.lastName}</p>
                <p className="text-xs text-slate-500 uppercase tracking-wider">Paciente de Clínica Healthmex</p>
              </div>
            </CardContent>
          </Card>

          <Card className="admin-card admin-card-hover">
            <CardHeader>
              <CardTitle className="text-sm font-semibold">Identificadores</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-hm-slate-100 last:border-0">
                <span className="text-xs text-slate-500">CURP</span>
                <span className="text-xs font-mono text-slate-400">•••• •• •••• •••• •••</span>
              </div>
              <div className="pt-3">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Nota de privacidad</p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  El CURP está cifrado en reposo y no se muestra en pantalla para proteger la privacidad del paciente.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Detalle */}
        <div className="lg:col-span-3 space-y-6">
          <Card className="admin-card admin-card-hover">
            <CardHeader>
              <CardTitle className="text-sm font-semibold">Información Personal</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-hm-slate-50 p-4 rounded-xl border border-hm-slate-100">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Nombres</p>
                  <p className="font-medium text-sm text-hm-navy">{p.firstName}</p>
                </div>
                <div className="bg-hm-slate-50 p-4 rounded-xl border border-hm-slate-100">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Apellidos</p>
                  <p className="font-medium text-sm text-hm-navy">{p.lastName}</p>
                </div>
                <div className="bg-hm-slate-50 p-4 rounded-xl border border-hm-slate-100">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Género</p>
                  <p className="font-medium text-sm text-hm-navy">{p.gender || "—"}</p>
                </div>
                <div className="bg-hm-slate-50 p-4 rounded-xl border border-hm-slate-100">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Fecha de nacimiento</p>
                  <p className="font-medium text-sm text-hm-navy">{p.birthDate ? new Date(p.birthDate).toLocaleDateString("es-MX") : "—"}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="admin-card admin-card-hover">
            <CardHeader>
              <CardTitle className="text-sm font-semibold">Contacto</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 bg-hm-slate-50 rounded-xl border border-hm-slate-100">
                  <div className="w-10 h-10 rounded-xl bg-hm-tech-blue/10 flex items-center justify-center text-hm-tech-blue">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Correo electrónico</p>
                    <p className="font-medium text-sm text-hm-navy">{p.email || "—"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 p-4 bg-hm-slate-50 rounded-xl border border-hm-slate-100">
                  <div className="w-10 h-10 rounded-xl bg-hm-cyan/10 flex items-center justify-center text-hm-cyan">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Teléfono</p>
                    <p className="font-medium text-sm text-hm-navy">{p.phone || "—"}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="admin-card admin-card-hover">
            <CardHeader>
              <CardTitle className="text-sm font-semibold">Metadatos del Sistema</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">ID del paciente:</span>
                <span className="font-mono text-xs text-slate-400">{p.id}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Creado:</span>
                <span className="text-sm text-hm-navy">{new Date(p.createdAt).toLocaleString("es-MX")}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Actualizado:</span>
                <span className="text-sm text-hm-navy">{new Date(p.updatedAt).toLocaleString("es-MX")}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
