import { createRootRoute, Outlet } from "@tanstack/react-router";
import "../index.css";

export const Route = createRootRoute({
  component: Root,
  head: () => ({
    title: "Healthmex - Tu asistente médico virtual inteligente",
    meta: [
      { name: "description", content: "Plataforma de atención médica digital con tecnología inteligente. Tu salud, siempre acompañada." },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
      { name: "theme-color", content: "#7654F6" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
      { rel: "apple-touch-icon", href: "/favicon.svg" },
      { rel: "manifest", href: "/manifest.json" },
    ],
  }),
});

function Root() {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:top-4 focus:left-4 bg-hm-tech-blue text-white px-4 py-2 rounded-lg shadow-lg focus:outline-none focus:ring-2 focus:ring-hm-tech-blue focus:ring-offset-2"
      >
        Saltar al contenido principal
      </a>
      <Outlet />
    </>
  );
}
