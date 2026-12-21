import { createRoute, Link } from "@tanstack/react-router";
import { Route as rootRoute } from "../__root";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/api";
import { Calendar, Clock, User, Key } from "lucide-react";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/appointments/new",
  component: NewAppointment,
});

function NewAppointment() {
  const [formData, setFormData] = useState({
    patientId: "",
    clinicId: "",
    branchId: "",
    requestedDateTime: "",
    reason: "",
    notes: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest("/api/v1/appointment-requests", {
        method: "POST",
        body: JSON.stringify({
          patientId: formData.patientId,
          clinicId: formData.clinicId,
          ...(formData.branchId ? { branchId: formData.branchId } : {}),
          requestedDateTime: formData.requestedDateTime,
          ...(formData.reason ? { reason: formData.reason } : {}),
          ...(formData.notes ? { notes: formData.notes } : {}),
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Error ${res.status}: ${text}`);
      }
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <main className="min-h-screen bg-hm-slate-50 p-4 lg:p-8 flex items-center justify-center">
        <Card className="admin-card admin-card-hover w-full max-w-md">
          <CardHeader className="text-center">
            <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center text-green-600 mx-auto mb-4">
              <Calendar className="h-6 w-6" />
            </div>
            <CardTitle className="text-sm font-semibold">Solicitud de Cita Creada</CardTitle>
            <CardDescription>
              La solicitud ha sido registrada con estado PENDIENTE. La recepción la confirmará o rechazará.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              to="/appointments"
              className="flex items-center gap-2 px-5 py-2.5 bg-hm-navy text-white rounded-xl text-sm font-semibold shadow-md shadow-hm-tech-blue/15 hover:bg-hm-navy/90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible-ring-hm-tech-blue focus-visible:ring-offset-2 w-full justify-center"
            >
              <Calendar className="h-4 w-4" />
              Volver a la lista
            </Link>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-hm-slate-50 p-4 lg:p-8">
      <div className="max-w-2xl mx-auto">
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
              <h1 className="text-3xl font-bold text-hm-navy tracking-tight">Nueva Solicitud de Cita</h1>
              <p className="text-slate-600 mt-1">
                Registre una nueva solicitud de cita. Quedará en estado PENDIENTE hasta que la recepción la confirme.
              </p>
            </div>
          </div>
        </header>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl text-red-800 text-sm">
            {error}
          </div>
        )}

        <Card className="admin-card admin-card-hover">
          <CardHeader>
            <CardTitle className="text-sm font-semibold">Datos de la Solicitud</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    ID del Paciente
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      value={formData.patientId}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData({ ...formData, patientId: e.target.value })
                      }
                      placeholder="UUID del paciente"
                      required
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    ID de la Clínica
                  </label>
                  <div className="relative">
                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      value={formData.clinicId}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData({ ...formData, clinicId: e.target.value })
                      }
                      placeholder="UUID de la clínica"
                      required
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    ID de la Sucursal (opcional)
                  </label>
                  <div className="relative">
                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      value={formData.branchId}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData({ ...formData, branchId: e.target.value })
                      }
                      placeholder="UUID de la sucursal"
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Fecha y Hora Solicitada
                  </label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      type="datetime-local"
                      value={formData.requestedDateTime}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData({ ...formData, requestedDateTime: e.target.value })
                      }
                      required
                      className="pl-10"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Motivo
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    value={formData.reason}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setFormData({ ...formData, reason: e.target.value })
                    }
                    placeholder="Consulta general, control, etc."
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Notas
                </label>
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    value={formData.notes}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setFormData({ ...formData, notes: e.target.value })
                    }
                    placeholder="Notas adicionales"
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="pt-5 flex justify-end gap-3">
                <Button
                  type="button"
                  onClick={() => window.history.back()}
                  variant="outline"
                  disabled={loading}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={loading} className="bg-hm-navy hover:bg-hm-navy/90 shadow-md shadow-hm-tech-blue/15">
                  {loading ? "Guardando…" : "Guardar Solicitud"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
