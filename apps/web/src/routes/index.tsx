"use client";

import { createRoute, Link } from "@tanstack/react-router";
import { Route as rootRoute } from "./__root";
import { Suspense, lazy } from "react";

// Lazy-load heavy chat components to reduce initial bundle
const DrHumbertoFloating = lazy(() => import("../components/DrHumbertoFloating"));
const DrHumbertoCharacter = lazy(() => import("../components/DrHumbertoCharacter"));

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: Home,
});

/*────────────────────────────────────────────
  SVG Icons
  ──────────────────────────────────────────*/

function StethoscopeIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2c3.34 0 6.32 1.94 7.5 5a5.5 5.5 0 0 1 0 8c-.42.74-1.16 1.2-1.95 1.2h-6c-4.97 0-9-3.2-9-9s4.03-9 9-9z" />
      <circle cx="12" cy="15" r="3" />
      <path d="M9 12l2 2 4-4" />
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

function PhoneIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 0 7H2a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 7 0 19.5 19.5 0 0 1 6 6 19.79 19.79 0 0 1 3.07 8.67A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

function MailIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  );
}

function MapPinIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 2 8 10 16 18 8" />
      <line x1="12" y1="18" x2="12" y2="12" />
    </svg>
  );
}

function ClockIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function ActivityIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  );
}

function UserIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function ChatIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function CheckCircleIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

function ArrowRightIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  );
}

function ShieldIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

/*────────────────────────────────────────────
  Navbar
  ──────────────────────────────────────────*/

function Navbar() {
  const sections = [
    { id: "clinica", label: "Clínica" },
    { id: "servicios", label: "Servicios" },
    { id: "especialidades", label: "Especialidades" },
    { id: "asistente", label: "Asistente" },
    { id: "contacto", label: "Contacto" },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-hm-navy/80 backdrop-blur-md border-b border-hm-white/10">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="flex items-center justify-between h-20">
          <Link
            to="/"
            className="flex items-center gap-3 group cursor-pointer"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-hm-violet to-hm-cyan flex items-center justify-center text-white shadow-lg shadow-hm-violet/30 group-hover:scale-105 transition-transform duration-300 relative overflow-hidden">
              <div className="absolute inset-0 bg-hm-cyan/20 rounded-full" />
              <StethoscopeIcon className="w-5 h-5 text-white relative z-10" />
            </div>
            <span className="font-bold text-xl tracking-tight text-hm-white">Healthmex</span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            {sections.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="text-sm font-medium text-hm-slate-300 hover:text-hm-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hm-violet focus-visible:ring-offset-2 px-3 py-2 rounded-lg"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                {s.label}
              </a>
            ))}
            <Link
              to="/portal/conversation?clinicId=e6c35fa6-742b-4aae-8df5-a3451387bf05"
              className="btn-premium text-sm px-6 py-3"
            >
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-hm-cyan text-hm-navy text-[10px] font-bold mr-2">→</span>
              Hablar con el Dr. Humberto
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <button
              className="md:hidden p-2.5 text-hm-slate-300 hover:text-hm-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hm-violet rounded-lg transition-colors"
              aria-label="Menú"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

/*────────────────────────────────────────────
  Section Header
  ──────────────────────────────────────────*/

function SectionHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="text-center mb-16 reveal-up animate-hm-fade-in-up">
      <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-hm-violet/10 backdrop-blur-sm text-hm-violet text-xs font-semibold border border-hm-violet/20 mb-6">
        <span className="h-1.5 w-1.5 rounded-full bg-hm-violet" />
        Clínica Healthmex
      </div>
      <h2 className="text-3xl md:text-4xl font-bold text-hm-white tracking-tight mb-6">{title}</h2>
      <p className="text-lg text-hm-slate-300 max-w-2xl mx-auto leading-relaxed">{subtitle}</p>
    </div>
  );
}

/*────────────────────────────────────────────
  Hero — MediCare inspirado, composición de tres zonas
  ──────────────────────────────────────────*/

function Hero() {
  const isReducedMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <section
      className="relative min-h-[100vh] flex items-center justify-center overflow-hidden bg-hm-navy text-hm-white"
      id="hero"
    >
      {/* Deep navy background with gradient */}
      <div className="absolute inset-0 z-0 bg-gradient-to-br from-hm-navy via-hm-navy-deep to-hm-navy-sec" />

      {/* Ambient lighting orbs (CSS-only, no JS) */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div
          className="w-[70vw] h-[70vw] bg-hm-violet/10 rounded-full blur-[40px]"
          style={{
            top: "-35vw",
            left: "-35vw",
            animation: isReducedMotion ? "none" : "hm-pulse-ambient 8s ease-in-out infinite",
          }}
        />
        <div
          className="w-[60vw] h-[60vw] bg-hm-cyan/8 rounded-full blur-[30px]"
          style={{
            top: "-30vw",
            right: "-30vw",
            animation: isReducedMotion ? "none" : "hm-float-slow 12s ease-in-out infinite reverse",
          }}
        />
        <div
          className="w-[50vw] h-[50vw] bg-hm-electric-blue/6 rounded-full blur-[20px]"
          style={{
            bottom: "-15vw",
            left: "-10vw",
            animation: isReducedMotion ? "none" : "hm-pulse-ambient 10s ease-in-out infinite",
          }}
        />
        <div
          className="w-[40vw] h-[40vw] bg-hm-violet/5 rounded-full blur-[15px]"
          style={{
            bottom: "-20vw",
            right: "-20vw",
            animation: isReducedMotion ? "none" : "hm-float-slow 14s ease-in-out infinite",
          }}
        />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-8 w-full py-20 lg:py-32">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-16 items-center">
          {/* Zona izquierda: Texto y propuesta de valor */}
          <div className="lg:col-span-5 space-y-8 reveal-up animate-hm-fade-in-up">
            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-hm-violet/10 backdrop-blur-md text-hm-cyan text-xs font-semibold border border-hm-violet/20 shadow-md shadow-hm-violet/10">
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-hm-cyan"></span>
              Tu salud, acompañada por tecnología inteligente
            </div>

            <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.05] text-hm-white mb-8">
              Tu asistente médico<br />
              <span className="hm-gradient-text">inteligente, siempre cerca de ti.</span>
            </h1>

            <p className="text-lg md:text-xl text-hm-slate-300 mb-10 max-w-xl leading-relaxed">
              Conoce nuestros servicios, recibe información sobre la clínica y solicita atención
              médica con ayuda del asistente virtual de Healthmex.
            </p>

            {/* Beneficios en cuadrícula */}
            <div className="grid md:grid-cols-2 gap-4 mb-10">
              <div className="card-premium p-6">
                <div className="w-8 h-8 rounded-xl bg-hm-violet/20 flex items-center justify-center text-hm-violet mb-4">
                  <ActivityIcon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-hm-white text-sm mb-2">Asistente médico virtual</h3>
                <p className="text-xs text-hm-slate-400 leading-relaxed">
                  Información y orientación médica las 24 horas del día.
                </p>
              </div>
              <div className="card-premium p-6">
                <div className="w-8 h-8 rounded-xl bg-hm-cyan/20 flex items-center justify-center text-hm-cyan mb-4">
                  <ChatIcon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-hm-white text-sm mb-2">Atención en español</h3>
                <p className="text-xs text-hm-slate-400 leading-relaxed">
                  Comunicación natural en tu idioma, siempre disponible.
                </p>
              </div>
              <div className="card-premium p-6">
                <div className="w-8 h-8 rounded-xl bg-hm-electric-blue/20 flex items-center justify-center text-hm-electric-blue mb-4">
                  <CalendarIcon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-hm-white text-sm mb-2">Solicitud de citas</h3>
                <p className="text-xs text-hm-slate-400 leading-relaxed">
                  Agenda tu consulta médica con la recepción de la clínica.
                </p>
              </div>
              <div className="card-premium p-6">
                <div className="w-8 h-8 rounded-xl bg-hm-violet/20 flex items-center justify-center text-hm-violet mb-4">
                  <ShieldIcon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-hm-white text-sm mb-2">Atención segura y privada</h3>
                <p className="text-xs text-hm-slate-400 leading-relaxed">
                  Tu información médica protegida con los más altos estándares.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-6">
              <Link
                to="/portal/conversation?clinicId=e6c35fa6-742b-4aae-8df5-a3451387bf05"
                className="btn-premium text-lg px-10 py-5"
              >
                <span className="group-hover:translate-x-1 transition-transform">
                  <ChatIcon className="w-5 h-5" />
                </span>
                <span className="group-hover:translate-x-1 transition-transform delay-75">Comenzar consulta</span>
              </Link>
              <button
                onClick={() => document.getElementById("clinica")?.scrollIntoView({ behavior: "smooth" })}
                className="btn-premium-outline text-lg px-10 py-5"
              >
                Conocer Healthmex
              </button>
            </div>
          </div>

          {/* Zona central: Interfaz visual del chat (demostración) */}
          <div className="lg:col-span-4 reveal-up animate-hm-fade-in-up" style={{ transitionDelay: "100ms" }}>
            <div className="relative h-[520px] w-full">
              {/* Glass panel chat visual */}
              <div className="absolute inset-0 bg-hm-surface/80 backdrop-blur-md border border-hm-white/10 rounded-[2rem] shadow-hm-shadow-lg overflow-hidden">
                {/* Header del chat visual */}
                <div className="absolute top-0 left-0 right-0 h-16 bg-hm-navy/60 border-b border-hm-white/5 px-8 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-hm-violet flex items-center justify-center text-white">
                      <StethoscopeIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-hm-white">Dr. Humberto</div>
                      <div className="text-[10px] text-hm-slate-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-hm-cyan animate-pulse" />
                        <span>Disponible</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-[10px] text-hm-slate-500">Demo visual</div>
                </div>

                {/* Mensajes del chat visual (simplificado) */}
                <div className="absolute top-16 bottom-14 left-0 right-0 overflow-y-auto p-6 space-y-4">
                  <div className="flex gap-3 max-w-[80%]">
                    <div className="w-8 h-8 rounded-xl bg-hm-violet flex items-center justify-center text-white text-xs shrink-0">
                      <StethoscopeIcon className="w-4 h-4" />
                    </div>
                    <div className="bg-hm-violet/20 border border-hm-violet/10 text-hm-slate-200 text-sm p-4 rounded-[1rem] rounded-tr-none">
                      Hola, soy el Dr. Humberto. ¿En qué puedo ayudarte hoy?
                    </div>
                  </div>
                  <div className="flex gap-3 justify-end max-w-[80%] ml-auto">
                    <div className="bg-hm-white text-hm-navy text-sm p-4 rounded-[1rem] rounded-tl-none">
                      Tengo dolor de cabeza y fiebre
                    </div>
                  </div>
                  <div className="flex gap-3 max-w-[80%]">
                    <div className="w-8 h-8 rounded-xl bg-hm-violet flex items-center justify-center text-white text-xs shrink-0">
                      <StethoscopeIcon className="w-4 h-4" />
                    </div>
                    <div className="bg-hm-violet/20 border border-hm-violet/10 text-hm-slate-200 text-sm p-4 rounded-[1rem] rounded-tr-none">
                      Te recomiendo agendar una cita. ¿Te ayudo con eso?
                    </div>
                  </div>
                </div>

                {/* Input visual del chat */}
                <div className="absolute bottom-0 left-0 right-0 h-14 bg-hm-surface/60 border-t border-hm-white/10 px-6 flex items-center gap-3">
                  <div className="flex-1 bg-hm-navy/40 rounded-full px-4 py-2 border border-hm-white/10 focus-within:border-hm-violet/50 transition-colors">
                    <span className="text-[11px] text-hm-slate-500">Escribe tu mensaje…</span>
                  </div>
                  <button className="w-10 h-10 rounded-full bg-hm-violet flex items-center justify-center text-white hover:bg-hm-electric-blue transition-colors" aria-label="Enviar mensaje en demo">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 0 7H2a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 7 0 19.5 19.5 0 0 1 6 6 19.79 19.79 0 0 1 3.07 8.67A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </button>
                </div>

                {/* Botón CTA overlay */}
                <button
                  onClick={() => { const btn = document.querySelector('button[aria-label="Abrir chat con el Dr. Humberto"]') as HTMLElement | null; btn?.click(); }}
                  className="absolute top-6 right-6 w-12 h-12 rounded-full bg-hm-cyan text-hm-navy flex items-center justify-center shadow-lg shadow-hm-cyan/40 hover:scale-105 transition-transform z-20"
                  aria-label="Abrir chat real"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 12h-4l-3 3L9 12l2-3h4v-4z" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* Zona derecha: Profesional médico */}
          <div className="lg:col-span-3 reveal-up animate-hm-fade-in-up" style={{ transitionDelay: "200ms" }}>
            <div className="relative h-[520px] w-full flex items-center justify-center">
              {/* Decorative gradient behind */}
              <div className="absolute inset-0 bg-gradient-to-r from-hm-violet/20 to-hm-cyan/20 rounded-[3rem] blur-[40px]" />
              {/* Professional medical figure composition */}
              <div className="relative z-10 w-[320px] h-[320px] flex items-center justify-center">
                <div className="absolute inset-0 bg-hm-navy/50 rounded-full blur-[60px] opacity-50" />
                <div className="relative z-10 w-64 h-64 rounded-[4rem] bg-white/10 border border-hm-white/10 flex items-center justify-center shadow-2xl shadow-white/5 overflow-hidden">
                  <Suspense fallback={<div className="w-64 h-64 animate-pulse bg-hm-violet/20 rounded-full" />}>
                    <DrHumbertoCharacter state="IDLE" size="hero" className="relative z-10" />
                  </Suspense>
                </div>
                <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-hm-violet flex items-center justify-center text-white shadow-lg shadow-hm-violet/50">
                  <StethoscopeIcon className="w-6 h-6" />
                </div>
                <div className="absolute -bottom-4 -left-4 w-20 h-20 rounded-full bg-hm-cyan flex items-center justify-center text-hm-navy shadow-lg shadow-hm-cyan/50">
                  <CheckCircleIcon className="w-6 h-6" />
                </div>
              </div>
              <div className="mt-8 text-center">
                <div className="text-hm-violet font-semibold text-sm mb-2">Dra. Carolina Méndez</div>
                <div className="text-hm-white font-medium text-sm">Medicina Interna</div>
                <div className="text-hm-slate-400 text-xs mt-1">Clínica Healthmex · CDMX</div>
              </div>
            </div>
          </div>
        </div>

        {/* Barra inferior del Hero con indicadores */}
        <div className="mt-16 reveal-up animate-hm-fade-in-up" style={{ transitionDelay: "300ms" }}>
          <div className="card-premium p-8">
            <div className="grid md:grid-cols-4 gap-6 text-center">
              <div className="flex flex-col gap-2">
                <div className="w-8 h-8 rounded-xl bg-hm-violet/20 flex items-center justify-center text-hm-violet mx-auto mb-2">
                  <ActivityIcon className="w-5 h-5" />
                </div>
                <div className="font-semibold text-hm-white text-sm">Tecnología inteligente</div>
                <div className="text-xs text-hm-slate-400">Asistencia médica virtual 24/7</div>
              </div>
              <div className="flex flex-col gap-2">
                <div className="w-8 h-8 rounded-xl bg-hm-cyan/20 flex items-center justify-center text-hm-cyan mx-auto mb-2">
                  <ShieldIcon className="w-5 h-5" />
                </div>
                <div className="font-semibold text-hm-white text-sm">Privacidad y seguridad</div>
                <div className="text-xs text-hm-slate-400">Tu información médica protegida</div>
              </div>
              <div className="flex flex-col gap-2">
                <div className="w-8 h-8 rounded-xl bg-hm-electric-blue/20 flex items-center justify-center text-hm-electric-blue mx-auto mb-2">
                  <ClockIcon className="w-5 h-5" />
                </div>
                <div className="font-semibold text-hm-white text-sm">Asistente disponible</div>
                <div className="text-xs text-hm-slate-400">Siempre listo para atenderte</div>
              </div>
              <div className="flex flex-col gap-2">
                <div className="w-8 h-8 rounded-xl bg-hm-violet/20 flex items-center justify-center text-hm-violet mx-auto mb-2">
                  <UserIcon className="w-5 h-5" />
                </div>
                <div className="font-semibold text-hm-white text-sm">Atención centrada en personas</div>
                <div className="text-xs text-hm-slate-400">Escalamiento a personal humano</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/*────────────────────────────────────────────
  Clínica — Sección 2
  ──────────────────────────────────────────*/

function ClinicSection() {
  return (
    <section id="clinica" className="py-24 px-4 md:px-8 bg-hm-surface reveal-up">
      <div className="max-w-7xl mx-auto">
        <SectionHeader
          title="Sobre Clínica Healthmex"
          subtitle="Centro médico integral comprometido con tu salud y bienestar. Atención personalizada con los más altos estándares de calidad."
        />

        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <h3 className="text-2xl font-bold text-hm-white mb-6">Atención médica de calidad, cerca de ti</h3>
            <p className="text-hm-slate-300 mb-8 leading-relaxed">
              Healthmex combina excelencia médica con tecnología de vanguardia. Nuestro equipo de
              profesionales certificados está comprometido con brindarte la mejor atención en cada
              consulta, ya sea presencial o virtual a través del Dr. Humberto.
            </p>
            <ul className="space-y-4">
              <li className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg bg-hm-violet/20 flex items-center justify-center text-hm-violet shrink-0">
                  <CheckCircleIcon className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-medium text-hm-white text-sm">Médicos certificados</div>
                  <div className="text-xs text-hm-slate-400">Profesionales con especialidad activa</div>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg bg-hm-cyan/20 flex items-center justify-center text-hm-cyan shrink-0">
                  <ClockIcon className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-medium text-hm-white text-sm">Horarios extendidos</div>
                  <div className="text-xs text-hm-slate-400">Lunes a viernes de 8:00 a 20:00</div>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg bg-hm-electric-blue/20 flex items-center justify-center text-hm-electric-blue shrink-0">
                  <ActivityIcon className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-medium text-hm-white text-sm">Tecnología avanzada</div>
                  <div className="text-xs text-hm-slate-400">Equipamiento para diagnóstico preciso</div>
                </div>
              </li>
            </ul>
            <Link
              to="/portal/conversation?clinicId=e6c35fa6-742b-4aae-8df5-a3451387bf05"
              className="mt-8 inline-flex items-center gap-2 btn-premium"
            >
              <span>Hablar con el Dr. Humberto <ArrowRightIcon className="w-4 h-4" /></span>
            </Link>
          </div>
          <div className="relative">
            <div className="absolute inset-0 bg-hm-navy/40 rounded-[3rem] blur-[60px]" />
            <div className="relative z-10 w-full h-[400px] bg-hm-surface/40 border border-hm-white/10 rounded-[3rem] flex items-center justify-center p-8">
              <div className="text-center">
                <div className="w-24 h-24 rounded-full bg-hm-violet/20 flex items-center justify-center text-hm-violet text-4xl mb-6 mx-auto">
                  <StethoscopeIcon className="w-12 h-12" />
                </div>
                <h4 className="text-xl font-bold text-hm-white mb-2">Clínica Healthmex</h4>
                <p className="text-hm-slate-400 text-sm">Centro Médico Integral · CDMX, México</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/*────────────────────────────────────────────
  Servicios — Sección 3
  ──────────────────────────────────────────*/

function ServicesSection() {
  const services = [
    {
      title: "Consulta General",
      desc: "Atención médica primaria para diagnóstico y tratamiento de enfermedades comunes.",
      Icon: StethoscopeIcon,
      color: "from-hm-violet to-hm-electric-blue",
    },
    {
      title: "Pediatría",
      desc: "Cuidado especializado para la salud de los niños desde el nacimiento hasta la adolescencia.",
      Icon: UserIcon,
      color: "from-hm-cyan to-hm-violet",
    },
    {
      title: "Cardiología",
      desc: "Evaluación y tratamiento de enfermedades cardiovasculares con equipo especializado.",
      Icon: ActivityIcon,
      color: "from-hm-navy-sec to-hm-electric-blue",
    },
    {
      title: "Odontología",
      desc: "Servicios de salud bucal, limpieza, blanqueamiento y tratamientos dentales.",
      Icon: UserIcon,
      color: "from-hm-cyan to-hm-violet",
    },
  ];

  return (
    <section id="servicios" className="py-24 px-4 md:px-8 bg-hm-navy reveal-up">
      <div className="max-w-7xl mx-auto">
        <SectionHeader
          title="Nuestros Servicios Médicos"
          subtitle="Atención integral para todas tus necesidades de salud con los más altos estándares."
        />

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((svc, i) => (
            <div
              key={svc.title}
              className="card-premium p-8 group reveal-up animate-hm-fade-in-up"
              style={{ transitionDelay: `${i * 100}ms` }}
            >
              <div className={`w-14 h-14 rounded-2xl ${svc.color} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                <svc.Icon className="w-7 h-7" />
              </div>
              <h4 className="font-bold text-hm-white text-lg mb-3">{svc.title}</h4>
              <p className="text-hm-slate-400 text-sm leading-relaxed">{svc.desc}</p>
              <Link
                to="/portal/conversation?clinicId=e6c35fa6-742b-4aae-8df5-a3451387bf05"
                className="mt-6 inline-flex items-center gap-2 text-hm-violet text-xs font-semibold hover:text-hm-cyan transition-colors"
              >
                <span>Solicitar información <ArrowRightIcon className="w-3 h-3" /></span>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/*────────────────────────────────────────────
  Especialidades — Sección 4
  ──────────────────────────────────────────*/

function SpecialtiesSection() {
  const specialties = [
    {
      name: "Medicina Interna",
      desc: "Atención integral para el diagnóstico y tratamiento de enfermedades del adulto.",
      doctors: "3 especialistas",
    },
    {
      name: "Pediatría",
      desc: "Cuidado especializado para la salud infantil y el desarrollo del bebé al adolescente.",
      doctors: "2 especialistas",
    },
    {
      name: "Cardiología",
      desc: "Evaluación y tratamiento de enfermedades cardiovasculares con tecnología avanzada.",
      doctors: "2 especialistas",
    },
    {
      name: "Odontología",
      desc: "Servicios de salud bucal, prevención y tratamientos dentales especializados.",
      doctors: "2 especialistas",
    },
  ];

  return (
    <section id="especialidades" className="py-24 px-4 md:px-8 bg-hm-surface reveal-up">
      <div className="max-w-7xl mx-auto">
        <SectionHeader
          title="Nuestras Especialidades"
          subtitle="Contamos con profesionales certificados en las áreas más solicitadas de la medicina."
        />

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {specialties.map((spec, i) => (
            <div key={spec.name} className="card-premium p-8 group reveal-up animate-hm-fade-in-up" style={{ transitionDelay: `${i * 100}ms` }}>
              <div className="w-10 h-10 rounded-xl bg-hm-violet/10 flex items-center justify-center text-hm-violet mb-5 group-hover:bg-hm-violet group-hover:text-white transition-colors">
                <UserIcon className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-hm-white text-lg mb-2">{spec.name}</h4>
              <p className="text-hm-slate-400 text-sm leading-relaxed mb-4">{spec.desc}</p>
              <div className="flex items-center justify-between text-xs text-hm-slate-500 pt-4 border-t border-hm-white/5">
                <span className="font-medium text-hm-slate-300">{spec.doctors}</span>
                <ArrowRightIcon className="w-3 h-3 text-hm-slate-500 group-hover:text-hm-violet transition-colors" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/*────────────────────────────────────────────
  Cómo funciona — Sección 5
  ──────────────────────────────────────────*/

function HowItWorksSection() {
  const steps = [
    {
      number: "01",
      title: "Inicia una conversación",
      desc: "Escribe al Dr. Humberto sobre tus síntomas o dudas médicas.",
      Icon: ChatIcon,
    },
    {
      number: "02",
      title: "Obtén información de la clínica",
      desc: "Recibe detalles sobre servicios, horarios y especialidades disponibles.",
      Icon: StethoscopeIcon,
    },
    {
      number: "03",
      title: "Solicita una cita",
      desc: "El Dr. Humberto registra tu solicitud para confirmación por recepción.",
      Icon: CalendarIcon,
    },
  ];

  return (
    <section id="asistente" className="py-24 px-4 md:px-8 bg-hm-navy reveal-up">
      <div className="max-w-7xl mx-auto">
        <SectionHeader
          title="Cómo funciona el Dr. Humberto"
          subtitle="Tres pasos simples para recibir atención médica virtual de calidad."
        />

        <div className="grid md:grid-cols-3 gap-8">
          {steps.map((step, i) => (
            <div key={step.title} className="card-premium p-10 reveal-up animate-hm-fade-in-up" style={{ transitionDelay: `${i * 100}ms` }}>
              <div className="w-12 h-12 rounded-full bg-hm-violet/20 flex items-center justify-center text-hm-violet text-xl mb-6">
                <span className="font-bold">{step.number}</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-hm-violet/20 flex items-center justify-center text-hm-violet mb-5">
                <step.Icon className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-hm-white text-lg mb-3">{step.title}</h4>
              <p className="text-hm-slate-400 text-sm leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 text-center">
          <Link
            to="/portal/conversation?clinicId=e6c35fa6-742b-4aae-8df5-a3451387bf05"
            className="btn-premium text-lg px-12 py-6"
          >
            <span className="group-hover:translate-x-1 transition-transform">
              <ChatIcon className="w-5 h-5" />
            </span>
            <span className="group-hover:translate-x-1 transition-transform delay-75">Comenzar consulta con el Dr. Humberto</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

/*────────────────────────────────────────────
  Dr. Humberto — Sección 6
  ──────────────────────────────────────────*/

function AssistantSection() {
  return (
    <section id="dr-humberto-section" className="py-24 px-4 md:px-8 bg-hm-surface reveal-up">
      <div className="max-w-7xl mx-auto">
        <SectionHeader
          title="Conoce al Dr. Humberto"
          subtitle="Tu asistente médico virtual, diseñado para acompañarte en cada paso de tu cuidado de salud."
        />

        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div className="relative">
            <div className="absolute inset-0 bg-hm-violet/10 rounded-[3rem] blur-[60px]" />
            <div className="relative z-10 w-full h-[400px] bg-hm-navy/50 border border-hm-white/10 rounded-[3rem] flex items-center justify-center p-8">
              <Suspense fallback={<div className="w-64 h-64 animate-pulse bg-hm-violet/20 rounded-full" />}>
                <DrHumbertoCharacter state="IDLE" size="hero" />
              </Suspense>
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-bold text-hm-white mb-6">Más que un asistente, tu aliado en salud</h3>
            <p className="text-hm-slate-300 mb-8 leading-relaxed">
              El Dr. Humberto está diseñado para ofrecerte información médica confiable, ayudarte a
              solicitar citas y orientarte sobre los servicios de la clínica. Siempre con respeto,
              privacidad y profesionalismo.
            </p>
            <div className="space-y-5">
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg bg-hm-cyan/20 flex items-center justify-center text-hm-cyan shrink-0">
                  <ActivityIcon className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-medium text-hm-white text-sm">Disponible 24/7</div>
                  <div className="text-xs text-hm-slate-400">Responde en cualquier momento del día</div>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg bg-hm-electric-blue/20 flex items-center justify-center text-hm-electric-blue shrink-0">
                  <CalendarIcon className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-medium text-hm-white text-sm">Solicitud de citas</div>
                  <div className="text-xs text-hm-slate-400">Registro de citas para confirmación por recepción</div>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-lg bg-hm-violet/20 flex items-center justify-center text-hm-violet shrink-0">
                  <ShieldIcon className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-medium text-hm-white text-sm">Escalamiento humano</div>
                  <div className="text-xs text-hm-slate-400">Conexión con personal de la clínica cuando lo necesites</div>
                </div>
              </div>
            </div>
            <Link
              to="/portal/conversation?clinicId=e6c35fa6-742b-4aae-8df5-a3451387bf05"
              className="mt-8 inline-flex items-center gap-2 btn-premium"
            >
              <span>Abrir al Dr. Humberto <ArrowRightIcon className="w-4 h-4" /></span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/*────────────────────────────────────────────
  Privacidad y confianza — Sección 7
  ──────────────────────────────────────────*/

function TrustSection() {
  const items = [
    {
      title: "Información protegida",
      desc: "Tus datos médicos se manejan con confidencialidad y respeto.",
      Icon: ShieldIcon,
    },
    {
      title: "Atención responsable",
      desc: "El Dr. Humberto ofrece orientación, no sustituye el diagnóstico profesional.",
      Icon: StethoscopeIcon,
    },
    {
      title: "Transparencia total",
      desc: "Conoce cómo se usa tu información y con quién se comparte.",
      Icon: ActivityIcon,
    },
    {
      title: "Personal humano",
      desc: "Siempre puedes solicitar atención directa del equipo de la clínica.",
      Icon: UserIcon,
    },
  ];

  return (
    <section id="privacidad" className="py-24 px-4 md:px-8 bg-hm-navy reveal-up">
      <div className="max-w-7xl mx-auto">
        <SectionHeader
          title="Privacidad y confianza"
          subtitle="Tu salud y tu información están protegidas con los más altos estándares."
        />

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((item, i) => (
            <div key={item.title} className="card-premium p-8 reveal-up animate-hm-fade-in-up" style={{ transitionDelay: `${i * 100}ms` }}>
              <div className="w-10 h-10 rounded-xl bg-hm-violet/20 flex items-center justify-center text-hm-violet mb-5">
                <item.Icon className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-hm-white text-lg mb-3">{item.title}</h4>
              <p className="text-hm-slate-400 text-sm leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/*────────────────────────────────────────────
  Ubicación y contacto — Sección 8
  ──────────────────────────────────────────*/

function LocationSection() {
  return (
    <section id="contacto" className="py-24 px-4 md:px-8 bg-hm-surface reveal-up">
      <div className="max-w-7xl mx-auto">
        <SectionHeader
          title="Ubicación y contacto"
          subtitle="Visítanos en la Ciudad de México o contáctanos para más información."
        />

        <div className="grid lg:grid-cols-2 gap-16 items-start">
          <div className="space-y-8">
            <div className="flex items-start gap-5">
              <div className="w-12 h-12 rounded-[1.5rem] bg-hm-violet/20 flex items-center justify-center text-hm-violet shrink-0">
                <MapPinIcon className="w-6 h-6" />
              </div>
              <div>
                <div className="font-medium text-hm-white text-sm">Dirección</div>
                <div className="text-hm-slate-300 text-sm mt-1 leading-relaxed">
                  Av. Insurgentes Sur 1234, Colonia del Valle, 03100, Ciudad de México, CDMX
                </div>
              </div>
            </div>
            <div className="flex items-start gap-5">
              <div className="w-12 h-12 rounded-[1.5rem] bg-hm-cyan/20 flex items-center justify-center text-hm-cyan shrink-0">
                <PhoneIcon className="w-6 h-6" />
              </div>
              <div>
                <div className="font-medium text-hm-white text-sm">Teléfono</div>
                <div className="text-hm-slate-300 text-sm mt-1">+52 55 1234 5678</div>
              </div>
            </div>
            <div className="flex items-start gap-5">
              <div className="w-12 h-12 rounded-[1.5rem] bg-hm-electric-blue/20 flex items-center justify-center text-hm-electric-blue shrink-0">
                <MailIcon className="w-6 h-6" />
              </div>
              <div>
                <div className="font-medium text-hm-white text-sm">Email</div>
                <div className="text-hm-slate-300 text-sm mt-1">contacto@healthmex.mx</div>
              </div>
            </div>
            <div className="flex items-start gap-5">
              <div className="w-12 h-12 rounded-[1.5rem] bg-hm-violet/20 flex items-center justify-center text-hm-violet shrink-0">
                <ClockIcon className="w-6 h-6" />
              </div>
              <div>
                <div className="font-medium text-hm-white text-sm">Horarios</div>
                <div className="text-hm-slate-300 text-sm mt-1 leading-relaxed">
                  Lunes a Viernes: 8:00 AM - 8:00 PM · Sábados: 9:00 AM - 2:00 PM · Domingos: Cerrado
                </div>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="absolute inset-0 bg-hm-navy/40 rounded-[3rem] blur-[60px]" />
            <div className="relative z-10 bg-hm-white/5 border border-hm-white/10 rounded-[3rem] p-8 md:p-16">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-10 h-10 rounded-xl bg-hm-violet flex items-center justify-center text-white">
                  <MapPinIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-hm-violet font-bold text-sm uppercase tracking-wider">Clínica Healthmex</div>
                  <div className="text-hm-slate-400 text-xs">Centro Médico Integral</div>
                </div>
              </div>
              <div className="bg-hm-navy/30 rounded-[2rem] h-80 flex items-center justify-center text-hm-slate-400 text-sm font-medium border border-hm-white/5 relative overflow-hidden">
                <span className="relative z-10">Mapa interactivo disponible próximamente</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/*────────────────────────────────────────────
  CTA final — Sección 9
  ──────────────────────────────────────────*/

function CTASection() {
  return (
    <section id="cta" className="py-24 px-4 md:px-8 bg-gradient-to-br from-hm-navy via-hm-navy-sec to-hm-violet relative overflow-hidden reveal-up">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] rounded-full bg-hm-cyan/10 blur-[120px]" />
      <div className="absolute bottom-0 right-1/2 -translate-x-1/2 w-[800px] h-[500px] rounded-full bg-hm-violet/20 blur-[100px]" />
      <div className="relative z-10 max-w-4xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-hm-white/10 backdrop-blur-md text-hm-cyan text-xs font-semibold border border-hm-white/10 mb-8">
          <span className="h-2 w-2 rounded-full bg-hm-cyan" />
          Estamos aquí para acompañarte
        </div>
        <h2 className="text-3xl md:text-5xl font-bold text-hm-white tracking-tight mb-8">Conoce Healthmex</h2>
        <p className="text-hm-slate-300 mb-12 max-w-2xl mx-auto text-lg leading-relaxed">
          Comienza una conversación con nuestro asistente virtual y recibe información sobre
          servicios, horarios y solicitud de citas médicas.
        </p>
        <Link
          to="/portal/conversation?clinicId=e6c35fa6-742b-4aae-8df5-a3451387bf05"
          className="inline-flex items-center gap-4 px-12 py-6 bg-hm-white text-hm-navy rounded-[2rem] text-xl font-bold shadow-2xl shadow-hm-violet/30 hover:bg-hm-white/90 hover:-translate-y-1 hover:shadow-hm-violet/50 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hm-white focus-visible:ring-offset-2"
        >
          <span className="text-2xl group-hover:translate-x-1 transition-transform">
            <ChatIcon className="w-6 h-6" />
          </span>
          <span className="group-hover:translate-x-1 transition-transform delay-75">Hablar con el Dr. Humberto</span>
        </Link>
      </div>
    </section>
  );
}

/*────────────────────────────────────────────
  Footer — Sección 10
  ──────────────────────────────────────────*/

function Footer() {
  return (
    <footer className="border-t border-hm-white/10 bg-hm-navy-deep py-16 px-4 md:px-8 reveal-up">
      <div className="max-w-7xl mx-auto grid md:grid-cols-4 gap-12">
        <div className="col-span-1 md:col-span-1">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-hm-violet to-hm-cyan flex items-center justify-center text-white shadow-lg shadow-hm-violet/30">
              <StethoscopeIcon className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight text-hm-white">Healthmex</span>
          </div>
          <p className="text-hm-slate-400 text-sm leading-relaxed mb-8">
            Plataforma de atención médica digital con tecnología inteligente. Tu salud, siempre acompañada.
          </p>
          <div className="flex gap-4">
            <a href="#" className="w-8 h-8 rounded-full bg-hm-white/10 flex items-center justify-center text-hm-slate-400 hover:text-hm-white hover:bg-hm-white/20 transition-colors" aria-label="Facebook">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z" /></svg>
            </a>
            <a href="#" className="w-8 h-8 rounded-full bg-hm-white/10 flex items-center justify-center text-hm-slate-400 hover:text-hm-white hover:bg-hm-white/20 transition-colors" aria-label="Twitter">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2c9 5 20 0 20-11.5a4.5 4.5 0 00-.08-.83A7.72 7.72 0 0023 3z" /></svg>
            </a>
            <a href="#" className="w-8 h-8 rounded-full bg-hm-white/10 flex items-center justify-center text-hm-slate-400 hover:text-hm-white hover:bg-hm-white/20 transition-colors" aria-label="Instagram">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><rect width="18" height="18" x="3" y="3" rx="2" ry="2" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="12" y1="3" x2="12" y2="21" /></svg>
            </a>
          </div>
        </div>

        <div>
          <h4 className="font-bold text-hm-white text-sm mb-6 uppercase tracking-wider">Navegación</h4>
          <ul className="space-y-3">
            <li><a href="#clinica" className="text-hm-slate-400 text-sm hover:text-hm-white transition-colors" onClick={(e) => { e.preventDefault(); document.getElementById('clinica')?.scrollIntoView({ behavior: "smooth" }); }}>Clínica</a></li>
            <li><a href="#servicios" className="text-hm-slate-400 text-sm hover:text-hm-white transition-colors" onClick={(e) => { e.preventDefault(); document.getElementById('servicios')?.scrollIntoView({ behavior: "smooth" }); }}>Servicios</a></li>
            <li><a href="#especialidades" className="text-hm-slate-400 text-sm hover:text-hm-white transition-colors" onClick={(e) => { e.preventDefault(); document.getElementById('especialidades')?.scrollIntoView({ behavior: "smooth" }); }}>Especialidades</a></li>
            <li><a href="#contacto" className="text-hm-slate-400 text-sm hover:text-hm-white transition-colors" onClick={(e) => { e.preventDefault(); document.getElementById('contacto')?.scrollIntoView({ behavior: "smooth" }); }}>Contacto</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-hm-white text-sm mb-6 uppercase tracking-wider">Servicios</h4>
          <ul className="space-y-3">
            <li><a href="#" className="text-hm-slate-400 text-sm hover:text-hm-white transition-colors">Consulta General</a></li>
            <li><a href="#" className="text-hm-slate-400 text-sm hover:text-hm-white transition-colors">Pediatría</a></li>
            <li><a href="#" className="text-hm-slate-400 text-sm hover:text-hm-white transition-colors">Cardiología</a></li>
            <li><a href="#" className="text-hm-slate-400 text-sm hover:text-hm-white transition-colors">Odontología</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-hm-white text-sm mb-6 uppercase tracking-wider">Legal</h4>
          <ul className="space-y-3">
            <li><a href="#" className="text-hm-slate-400 text-sm hover:text-hm-white transition-colors">Aviso de privacidad</a></li>
            <li><a href="#" className="text-hm-slate-400 text-sm hover:text-hm-white transition-colors">Términos de uso</a></li>
            <li><a href="#" className="text-hm-slate-400 text-sm hover:text-hm-white transition-colors">Información legal</a></li>
          </ul>
          <p className="mt-8 text-xs text-hm-slate-500">
            © 2026 Healthmex Platform · PHASE 10 · Entorno de desarrollo
          </p>
        </div>
      </div>
    </footer>
  );
}

/*────────────────────────────────────────────
  Page
  ──────────────────────────────────────────*/

function Home() {
  return (
    <main id="main-content" className="min-h-screen bg-hm-navy text-hm-white overflow-x-hidden selection:bg-hm-violet/30 selection:text-hm-white">
      {/* Dr. Humberto Floating Chat - Lazy loaded */}
      <Suspense fallback={null}>
        <DrHumbertoFloating clinicId="cc19d81a-27f1-4a0c-8e35-08eab52b74d3" />
      </Suspense>

      {/* Navigation */}
      <Navbar />

      {/* Hero */}
      <Hero />

      {/* Clinic */}
      <ClinicSection />

      {/* Services */}
      <ServicesSection />

      {/* Specialties */}
      <SpecialtiesSection />

      {/* How it works */}
      <HowItWorksSection />

      {/* Dr. Humberto */}
      <AssistantSection />

      {/* Trust */}
      <TrustSection />

      {/* Location */}
      <LocationSection />

      {/* CTA */}
      <CTASection />

      {/* Footer */}
      <Footer />
    </main>
  );
}
