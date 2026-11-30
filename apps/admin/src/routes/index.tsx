import { createRoute, Link } from "@tanstack/react-router";
import { Route as rootRoute } from "./__root";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: Dashboard,
});

function Dashboard() {
  return (
    <main className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Panel Administrativo</h1>
          <p className="text-gray-600 mt-2">
            Gestión de la clínica Healthmex
          </p>
        </header>

        <nav className="mb-8 flex gap-4">
          <Link to="/" className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">
            Sitio Público
          </Link>
        </nav>

        <section className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Estado del Sistema</h2>
          <p className="text-gray-500">Verificando estado del sistema...</p>
        </section>

        <section className="mt-8 bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Módulos Disponibles</h2>
          <ul className="list-disc list-inside text-gray-600 space-y-2">
            <li>Solicitudes de citas (PHASE 03)</li>
            <li>Gestión de médicos y especialidades (PHASE 03)</li>
            <li>Asistentes virtuales (PHASE 03)</li>
            <li>Base de conocimiento (PHASE 03)</li>
            <li>Auditoría y seguridad (PHASE 03)</li>
          </ul>
        </section>

        <footer className="mt-12 pt-6 border-t border-gray-200 text-sm text-gray-500">
          Healthmex Admin Panel — v0.1.0 &middot; PHASE 02 scaffold
        </footer>
      </div>
    </main>
  );
}
