import { createRoute, Link } from "@tanstack/react-router";
import { Route as rootRoute } from "./__root";
import { DrHumbertoChat } from "../components/DrHumbertoChat";

/*────────────────────────────────────────────
  SVG Icons (no emojis)
  ──────────────────────────────────────────*/

function StethoscopeIcon({ className = "", size = 24 }: { className?: string; size?: number }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2c3.34 0 6.32 1.94 7.5 5a5.5 5.5 0 0 1 0 8c-.42.74-1.16 1.2-1.95 1.2h-6c-4.97 0-9-3.2-9-9s4.03-9 9-9z" />
      <circle cx="12" cy="15" r="3" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

function MessageCircleIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function CalendarIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

function HospitalIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9l-4-4H9z" />
      <path d="M9 3v6h6V3z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  );
}

function AlertTriangleIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/portal/conversation",
  component: ConversationPortal,
});

function ConversationPortal() {
  const urlParams = new URLSearchParams(window.location.search);
  const clinicId = urlParams.get("clinicId") || "cc19d81a-27f1-4a0c-8e35-08eab52b74d3";
  void urlParams.get("branchId");
  void urlParams.get("visitorSessionId");
  void urlParams.get("patientId");

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 rounded-md px-2 py-1"
            aria-label="Volver al inicio"
          >
            <span aria-hidden="true">←</span>
            <span>Volver al inicio</span>
          </Link>
          <div className="flex items-center gap-3 px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-medium border border-blue-100">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span>Dr. Humberto en línea</span>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 md:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Left: Info */}
          <div className="lg:w-1/3">
            <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm sticky top-24">
              <div className="flex items-center gap-3 mb-8">
              <div className="w-12 h-12 rounded-2xl bg-blue-500 flex items-center justify-center text-2xl shadow-lg shadow-blue-500/40 relative overflow-hidden">
                <div className="absolute inset-0 bg-green-500/20 animate-pulse rounded-full"></div>
                <StethoscopeIcon className="relative text-white" size={24} />
              </div>
                <div>
                  <div className="text-white font-bold text-lg">Dr. Humberto</div>
                  <div className="text-blue-100 text-xs">Asistente Médico Virtual</div>
                </div>
              </div>
              <h2 className="text-lg font-bold text-slate-900 mb-4">¿En qué puedo ayudarte?</h2>
              <div className="space-y-4">
                <FeatureRow
                  icon={MessageCircleIcon}
                  title="Consulta médica virtual"
                  description="Pregunta sobre síntomas, orientación de salud y servicios médicos."
                />
                <FeatureRow
                  icon={CalendarIcon}
                  title="Solicitar cita"
                  description="El Dr. Humberto registra tu solicitud para confirmación por recepción."
                />
                <FeatureRow
                  icon={HospitalIcon}
                  title="Información de clínica"
                  description="Horarios, médicos disponibles y ubicación."
                />
                <FeatureRow
                  icon={AlertTriangleIcon}
                  title="Escalamiento humano"
                  description="Si lo necesitas, el Dr. Humberto te conecta con recepción humana."
                />
              </div>
              <div className="mt-8 p-4 bg-blue-50 rounded-2xl border border-blue-100">
                <h4 className="text-sm font-bold text-blue-900 mb-2">Triaje Clínico RED/YELLOW/GREEN</h4>
                <ul className="text-xs text-blue-800 space-y-1">
                  <li className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-red-500" aria-label="RED" />
                    <span className="text-red-500 font-medium">RED</span>
                    <span>Urgente - Atención inmediata</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500" aria-label="YELLOW" />
                    <span className="text-amber-500 font-medium">YELLOW</span>
                    <span>Prioritario - Consulta pronto</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" aria-label="GREEN" />
                    <span className="text-emerald-500 font-medium">GREEN</span>
                    <span>Rutino - Consulta programada</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Right: Chat */}
          <div className="flex-1">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col h-[calc(100vh-132px)]">
              <DrHumbertoChat clinicId={clinicId} />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function FeatureRow({ icon: Icon, title, description }: { icon: React.ElementType; title: string; description: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center text-sm shrink-0">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <h4 className="font-bold text-slate-900 text-sm mb-1">{title}</h4>
        <p className="text-xs text-slate-600 leading-tight">{description}</p>
      </div>
    </div>
  );
}
