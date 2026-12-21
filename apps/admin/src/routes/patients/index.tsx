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
import { Input } from "@/components/ui/input";
import { User, Clock, Phone } from "lucide-react";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/patients",
  component: PatientList,
  loader: async () => {
    const res = await apiRequest("/api/v1/patients");
    const data = await res.json();
    return data.patients || data || [];
  },
});

function PatientList() {
  const { data: patients = [], isLoading, error } = useQuery({
    queryKey: ["patients"],
    queryFn: async () => {
      const res = await apiRequest("/api/v1/patients");
      const data = await res.json();
      return data.patients || data || [];
    },
  });

  if (isLoading) {
    return (
      <main className="min-h-screen bg-hm-slate-50 p-4 lg:p-8">
        <div className="flex items-center justify-center min-h-[500px]">
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-hm-tech-blue" />
            <p className="text-slate-500 text-sm">Cargando pacientes…</p>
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
            <CardTitle className="text-red-800 font-bold">Error al cargar pacientes</CardTitle>
          </CardHeader>
          <CardContent>{error.message}</CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-hm-slate-50 p-4 lg:p-8">
      <header className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-hm-navy tracking-tight">Pacientes</h1>
          <p className="text-slate-600 mt-2">
            Gestión de pacientes de la Clínica Healthmex
          </p>
        </div>
        <div className="flex gap-3">
          <Input
            placeholder="Buscar por nombre, email o CURP…"
            className="w-72 admin-input"
          />
          <Link
            to="/patients/new"
            className="flex items-center gap-2 px-5 py-2.5 bg-hm-navy text-white rounded-xl text-sm font-semibold shadow-md shadow-hm-tech-blue/15 hover:bg-hm-navy/90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible-ring-hm-tech-blue focus-visible:ring-offset-2"
          >
            <User className="h-4 w-4" />
            Nuevo Paciente
          </Link>
        </div>
      </header>

      <Card className="admin-card admin-card-hover">
        <CardHeader>
          <CardTitle className="text-sm font-semibold">Lista de Pacientes</CardTitle>
          <CardDescription>
            {patients.length} paciente(s) encontrado(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table className="admin-table">
              <TableHeader>
                <TableRow className="admin-table-row">
                  <TableHead className="admin-table-header-cell">Paciente</TableHead>
                  <TableHead className="admin-table-header-cell">Contacto</TableHead>
                  <TableHead className="admin-table-header-cell">Fecha de Nacimiento</TableHead>
                  <TableHead className="admin-table-header-cell text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {patients.length === 0 ? (
                  <TableRow className="admin-table-row">
                    <TableCell colSpan={4} className="admin-table-cell py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center gap-3">
                        <User className="h-8 w-8 opacity-50" />
                        <p className="text-sm font-medium text-slate-600">No se encontraron pacientes.</p>
                        <p className="text-xs text-slate-400">
                          Los pacientes aparecerán aquí una vez registrados en el sistema.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  (patients as Array<any>).map((patient: any) => (
                    <TableRow key={patient.id} className="admin-table-row group">
                      <TableCell className="admin-table-cell font-medium text-slate-700">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-hm-blue-deep flex items-center justify-center text-white text-xs font-bold shadow-sm shadow-hm-tech-blue/20">
                            {patient.firstName?.[0]}{patient.lastName?.[0]}
                          </div>
                          <div>
                            <span className="block text-sm">{patient.firstName} {patient.lastName}</span>
                            <span className="text-xs text-slate-500 mt-0.5">{patient.gender || "—"} · {patient.birthDate ? new Date(patient.birthDate).toLocaleDateString("es-MX") : "—"}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="admin-table-cell text-sm text-slate-600">
                        <div className="space-y-1">
                          {patient.email ? (
                            <div className="flex items-center gap-2">
                              <span className="w-3 h-3 rounded-full bg-hm-tech-blue/20 text-hm-tech-blue flex items-center justify-center text-[10px]">@</span>
                              <span>{patient.email}</span>
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                          {patient.phone ? (
                            <div className="flex items-center gap-2 mt-1">
                              <span className="w-3 h-3 rounded-full bg-hm-cyan/20 text-hm-cyan flex items-center justify-center text-[10px]">
                              <Phone className="h-2.5 w-2.5" />
                            </span>
                              <span>{patient.phone}</span>
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="admin-table-cell text-sm text-slate-600">
                        {patient.birthDate ? new Date(patient.birthDate).toLocaleDateString("es-MX") : "—"}
                      </TableCell>
                      <TableCell className="admin-table-cell text-right">
                        <Link
                          to={`/patients/${patient.id}`}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-hm-tech-blue hover:bg-hm-tech-blue/5 hover:text-hm-tech-blue/90 rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hm-tech-blue focus-visible:ring-offset-2"
                          aria-label={`Ver perfil de ${patient.firstName} ${patient.lastName}`}
                        >
                          <Clock className="h-3 w-3" />
                          Ver perfil
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        <CardFooter className="pt-4">
          <div className="text-xs text-slate-500">
            Última actualización: {new Date().toLocaleString("es-MX")}
          </div>
        </CardFooter>
      </Card>
    </main>
  );
}
