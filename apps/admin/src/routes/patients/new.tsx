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
import { User, Clock, Mail, Phone, Key } from "lucide-react";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/patients/new",
  component: NewPatient,
});

function NewPatient() {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    birthDate: "",
    gender: "",
    curp: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest("/api/v1/patients", {
        method: "POST",
        body: JSON.stringify(formData),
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
              <User className="h-6 w-6" />
            </div>
            <CardTitle className="text-sm font-semibold">Paciente Creado</CardTitle>
            <CardDescription>
              El paciente ha sido registrado exitosamente en el sistema.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              to="/patients"
              className="flex items-center gap-2 px-5 py-2.5 bg-hm-navy text-white rounded-xl text-sm font-semibold shadow-md shadow-hm-tech-blue/15 hover:bg-hm-navy/90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible-ring-hm-tech-blue focus-visible:ring-offset-2 w-full justify-center"
            >
              <User className="h-4 w-4" />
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
              to="/patients"
              className="inline-flex items-center gap-2 px-4 py-2 bg-hm-slate-100 text-hm-slate-700 rounded-xl text-sm font-medium hover:bg-hm-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible-ring-hm-tech-blue focus-visible:ring-offset-2"
              aria-label="Volver a la lista de pacientes"
            >
              ← Volver a pacientes
            </Link>
            <div className="mt-4">
              <h1 className="text-3xl font-bold text-hm-navy tracking-tight">Nuevo Paciente</h1>
              <p className="text-slate-600 mt-1">
                Registre un nuevo paciente en el sistema de Clínica Healthmex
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
            <CardTitle className="text-sm font-semibold">Datos del Paciente</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Nombres
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      value={formData.firstName}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData({ ...formData, firstName: e.target.value })
                      }
                      placeholder="Juan"
                      required
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Apellidos
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      value={formData.lastName}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData({ ...formData, lastName: e.target.value })
                      }
                      placeholder="Pérez López"
                      required
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Correo Electrónico
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      placeholder="juan.perez@email.com"
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Teléfono
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      type="tel"
                      value={formData.phone}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      placeholder="+52 55 1234 5678"
                      className="pl-10"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Fecha de Nacimiento
                  </label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      type="date"
                      value={formData.birthDate}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData({ ...formData, birthDate: e.target.value })
                      }
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Género
                  </label>
                  <div className="relative">
                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      value={formData.gender}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData({ ...formData, gender: e.target.value })
                      }
                      placeholder="Masculino"
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    CURP
                  </label>
                  <div className="relative">
                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      value={formData.curp}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setFormData({ ...formData, curp: e.target.value.toUpperCase() })
                      }
                      placeholder="PERJ850315HDFRXN09"
                      maxLength={18}
                      className="pl-10"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-mono">
                      18 caracteres
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">
                    El CURP se almacenará cifrado en reposo.
                  </p>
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
                  {loading ? "Guardando…" : "Guardar Paciente"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
