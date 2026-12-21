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
import {
  listConversations,
  ConversationSummary,
} from "@/lib/api";
import { Activity, Clock, User, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  ACTIVE: { label: "Activa", className: "bg-green-100 text-green-700 border border-green-200" },
  ESCALATED: { label: "Escalada", className: "bg-red-100 text-red-700 border border-red-200" },
  CLOSED: { label: "Cerrada", className: "bg-slate-100 text-slate-700 border border-slate-200" },
};

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/messages",
  component: MessageList,
});

function MessageList() {
  const { data: conversations = [], isLoading, error } = useQuery<ConversationSummary[]>({
    queryKey: ["conversations"],
    queryFn: async () => {
      const result = await listConversations(1, 100);
      return result.conversations;
    },
  });

  if (isLoading) {
    return (
      <main className="min-h-screen bg-hm-slate-50 p-8">
        <div className="flex items-center justify-center min-h-[500px]">
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-hm-tech-blue" />
            <p className="text-slate-500 text-sm">Cargando conversaciones…</p>
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-hm-slate-50 p-8">
        <Card className="admin-card bg-red-50 border-red-100">
          <CardHeader>
            <CardTitle className="text-red-800 font-bold">Error al cargar conversaciones</CardTitle>
          </CardHeader>
          <CardContent>{error.message}</CardContent>
          <CardFooter>
            <Button onClick={() => window.location.reload()}>Reintentar</Button>
          </CardFooter>
        </Card>
      </main>
    );
  }

  const statusBadge = (status: string) => {
    const config = STATUS_CONFIG[status] ?? { label: status, className: "bg-slate-100 text-slate-700 border border-slate-200" };
    return (
      <span
        className={`px-2.5 py-0.5 rounded text-xs font-medium border ${config.className}`}
        aria-label={`Estado: ${config.label}`}
      >
        {config.label}
      </span>
    );
  };

  return (
    <main className="min-h-screen bg-hm-slate-50 p-4 lg:p-8">
      <header className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-hm-navy tracking-tight">Conversaciones</h1>
          <p className="text-slate-600 mt-2">
            Gestión de conversaciones del asistente virtual Dr. Humberto
          </p>
        </div>
        <div className="flex gap-3">
          <Input
            placeholder="Buscar conversación…"
            className="w-64 admin-input"
          />
          <Button>
            <Activity className="h-4 w-4 mr-2" /> Refrescar
          </Button>
        </div>
      </header>

      <Card className="admin-card admin-card-hover">
        <CardHeader>
          <CardTitle className="text-sm font-semibold">Lista de Conversaciones</CardTitle>
          <CardDescription>
            {conversations.length} conversación(es) encontrada(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table className="admin-table">
              <TableHeader>
                <TableRow className="admin-table-row">
                  <TableHead className="admin-table-header-cell">Conversación</TableHead>
                  <TableHead className="admin-table-header-cell">Paciente</TableHead>
                  <TableHead className="admin-table-header-cell">Clínica</TableHead>
                  <TableHead className="admin-table-header-cell">Estado</TableHead>
                  <TableHead className="admin-table-header-cell text-center">Escalada</TableHead>
                  <TableHead className="admin-table-header-cell">Creada</TableHead>
                  <TableHead className="admin-table-header-cell text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {conversations.length === 0 ? (
                  <TableRow className="admin-table-row">
                    <TableCell colSpan={7} className="admin-table-cell py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center gap-3">
                        <Activity className="h-8 w-8 opacity-50" />
                        <p className="text-sm font-medium text-slate-600">No se encontraron conversaciones.</p>
                        <p className="text-xs text-slate-400">
                          Las conversaciones aparecerán aquí cuando pacientes o visitantes inicien un chat con el Dr. Humberto.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  conversations.map((conv: ConversationSummary) => (
                    <TableRow key={conv.id} className="admin-table-row group">
                      <TableCell className="admin-table-cell font-medium text-slate-700">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-hm-tech-blue" />
                          <span>#{conv.id.slice(0, 8)}</span>
                        </div>
                      </TableCell>
                      <TableCell className="admin-table-cell text-sm text-slate-600">
                        {conv.patientId ? (
                          <span className="flex items-center gap-1.5">
                            <User className="h-3 w-3 opacity-50" />
                            Paciente registrado
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5">
                            <Clock className="h-3 w-3 opacity-50" />
                            Visitante anónimo
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="admin-table-cell text-sm text-slate-600">
                        {conv.clinicId}
                      </TableCell>
                      <TableCell className="admin-table-cell text-sm">
                        {statusBadge(conv.status)}
                      </TableCell>
                      <TableCell className="admin-table-cell text-center text-sm">
                        {conv.escalatedAt ? (
                          <span className="px-2 py-0.5 rounded bg-red-100 text-red-700 border border-red-200 text-xs font-medium">
                            Sí
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium">
                            No
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="admin-table-cell text-sm text-slate-500">
                        {new Date(conv.createdAt).toLocaleString("es-MX", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </TableCell>
                      <TableCell className="admin-table-cell text-right">
                        <Link
                          to={`/messages/${conv.id}`}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-hm-tech-blue hover:bg-hm-tech-blue/5 hover:text-hm-tech-blue/90 rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hm-tech-blue focus-visible:ring-offset-2"
                          aria-label={`Ver conversación ${conv.id.slice(0, 8)}`}
                        >
                          <Stethoscope className="h-3 w-3" />
                          Ver detalle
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
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-500">
              Última actualización: {new Date().toLocaleString("es-MX")}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                Exportar CSV
              </Button>
              <Button variant="outline" size="sm">
                Filtrar avanzado
              </Button>
            </div>
          </div>
        </CardFooter>
      </Card>
    </main>
  );
}
