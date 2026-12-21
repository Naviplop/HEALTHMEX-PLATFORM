"use client";

import { useState, useEffect, useCallback, useRef, memo } from "react";
import {
  startConversation,
  sendMessage,
  endConversation,
  requestEscalation,
  createVisitorSession,
  type ConversationDetail,
  type Message,
  type SendMessageResult,
} from "../lib/api";
import { DrHumbertoCharacter } from "./DrHumbertoCharacter";

interface DrHumbertoFloatingProps {
  clinicId?: string;
}

type ChatState =
  | "IDLE"
  | "GREETING"
  | "LISTENING"
  | "THINKING"
  | "RESPONDING"
  | "ERROR"
  | "ESCALATED";

const BAD_WORDS = [
  "idiota", "estúpido", "estupido", "maldito", "pendejo", "cabrón", "cabron",
  "puto", "puta", "mierda", "carajo", "chingada", "chingar", "joder",
  "fuck", "shit", "damn", "asshole", "bitch", "bastard",
];

const isBadWord = (text: string): boolean => {
  const lower = text.toLowerCase();
  return BAD_WORDS.some((w) => lower.includes(w));
};

const COMMON_WORDS = new Set([
  "hola", "buenos", "buenas", "dias", "tardes", "noches", "gracias", "por", "favor",
  "si", "no", "que", "como", "que", "cual", "cuando", "donde", "quien", "quienes",
  "servicios", "cita", "citas", "horario", "horarios", "ubicacion", "direccion",
  "doctor", "doctores", "medico", "medicos", "clinica", "salud", "ayuda",
  "informacion", "quiero", "necesito", "tengo", "dolor", "fiebre", "tos",
  "gripe", "malestar", "sintomas", "enfermedad", "agendar", "reservar",
]);

const extractName = (text: string): string | null => {
  const patterns = [
    /me llamo (\w+)/i,
    /mi nombre es (\w+)/i,
    /soy (\w+)/i,
    /me dicen (\w+)/i,
    /me puedes llamar (\w+)/i,
    /puedes llamarme (\w+)/i,
    /mi nombre (\w+)/i,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m && m[1]) return m[1];
  }
  // If the message is a single capitalized word that looks like a name
  const trimmed = text.trim();
  const words = trimmed.split(/\s+/);
  if (words.length === 1) {
    const word = words[0];
    if (word && word.length >= 2 && word.length <= 20) {
      const lower = word.toLowerCase();
      if (!COMMON_WORDS.has(lower) && /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+$/i.test(word)) {
        return word;
      }
    }
  }
  return null;
};

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  greeting: ["hola", "buenos", "buenas", "saluda", "saludos"],
  symptoms: ["dolor", "fiebre", "tos", "síntoma", "sintoma", "malestar", "enfermedad", "gripe", "tengo"],
  appointment: ["cita", "citas", "agendar", "reservar", "consulta", "horario"],
  services: ["servicio", "servicios", "pediatría", "cardiología", "odontología", "medicina", "especialidad"],
  location: ["ubicación", "ubicacion", "dirección", "direccion", "dónde", "donde", "direccion"],
  hours: ["horario", "horarios", "atención", "atencion", "abierto", "cerrado"],
  thanks: ["gracias", "agradezco"],
  farewell: ["adiós", "adios", "hasta", "chao", "nos vemos"],
};

const detectCategory = (text: string): string => {
  const lower = text.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((k) => lower.includes(k))) {
      return category;
    }
  }
  return "general";
};

const getDemoResponse = (userMessage: string, userName: string | null, detectedName: string | null = null): string => {
  const effectiveName = userName || detectedName;
  const name = effectiveName ? effectiveName : "";

  const category = detectCategory(userMessage);

  // Conversational follow-up questions
  const followUps: Record<string, string[]> = {
    greeting: [
      "¿En qué puedo ayudarte hoy?",
      "¿Hay algo en lo que pueda asistirte?",
      "¿Qué te trae por aquí?",
    ],
    symptoms: [
      "¿Desde cuándo tienes estos síntomas?",
      "¿Has tenido esto antes?",
      "¿Te gustaría agendar una cita para que te evalúen?",
    ],
    appointment: [
      "¿Qué tipo de consulta necesitas?",
      "¿Tienes alguna preferencia de fecha u horario?",
      "¿Podrías darme tu nombre completo y motivo de consulta?",
    ],
    services: [
      "¿Te gustaría saber más sobre alguno en particular?",
      "¿Hay algún servicio que te interese?",
      "¿Te puedo ayudar con algo más?",
    ],
    location: [
      "¿Te gustaría saber los horarios de atención?",
      "¿Necesitas indicaciones para llegar?",
      "¿Puedo ayudarte con algo más?",
    ],
    hours: [
      "¿Te gustaría agendar una cita?",
      "¿Hay algo más en lo que pueda ayudarte?",
      "¿Necesitas información sobre algún servicio?",
    ],
    thanks: [
      "¿Hay algo más en lo que pueda asistirte?",
      "¿Te gustaría conocer más sobre nuestros servicios?",
      "No dudes en consultar cuando lo necesites.",
    ],
    farewell: [
      "¡Hasta pronto!",
      "Recuerda que puedes volver cuando lo necesites.",
      "¡Cuídate mucho!",
    ],
    general: [
      "¿Te puedo ayudar en algo más?",
      "¿Hay algo más que quieras saber?",
      "¿Te gustaría agendar una cita?",
    ],
  };

  // Build natural conversational response
  const baseResponses: Record<string, string[]> = {
    greeting: name
      ? [`¡Hola ${name}! Qué gusto saludarte.`, `¡Hola ${name}! Me da gusto verte por aquí.`, `¡Hola ${name}! Bienvenido/a a Healthmex.`]
      : ["¡Hola! Qué gusto saludarte.", "¡Hola! Bienvenido/a a Healthmex.", "¡Hola! Me da gusto verte por aquí."],
    symptoms: [
      "Entiendo, es importante que te evalúen. Los síntomas que describes pueden tener varias causas.",
      "Comprendo tu preocupación. Te recomiendo agendar una cita para que un médico te evalúe adecuadamente.",
      "Gracias por compartir eso. Para darte una orientación más precisa, sería ideal que un especialista te revise.",
      "Entiendo, no te preocupes. Te sugiero agendar una cita para que te atiendan pronto.",
    ],
    appointment: [
      "Claro, te ayudo con eso. Para registrar tu solicitud necesito algunos datos.",
      "Perfecto, con gusto te ayudo a solicitar una cita.",
      "Por supuesto. Para agendar una cita, necesitaré algunos datos básicos.",
    ],
    services: [
      "Contamos con varios servicios: consulta general, pediatría, cardiología y odontología.",
      "Ofrecemos atención integral: medicina interna, pediatría, cardiología y odontología.",
      "Tenemos especialistas en medicina interna, pediatría, cardiología y odontología.",
    ],
    location: [
      "Estamos ubicados en Av. Insurgentes Sur 1234, Colonia del Valle, Ciudad de México.",
      "Nuestra clínica se encuentra en Av. Insurgentes Sur 1234, Colonia del Valle, CDMX.",
      "Puedes visitarnos en Av. Insurgentes Sur 1234, Colonia del Valle.",
    ],
    hours: [
      "Nuestro horario es de lunes a viernes de 8am a 8pm, y sábados de 9am a 2pm.",
      "Atendemos de lunes a viernes de 8:00 a 20:00 y sábados de 9:00 a 14:00.",
      "Abrimos de lunes a viernes de 8am a 8pm. Los sábados de 9am a 2pm.",
    ],
    thanks: name
      ? [`¡De nada, ${name}! Estoy aquí para ayudarte.`, `Con gusto, ${name}. ¿Algo más?`, `Me alegra haber podido ayudar, ${name}.`]
      : ["¡De nada! Estoy aquí para ayudarte.", "Con gusto. ¿Algo más?", "Me alegra haber podido ayudar."],
    farewell: name
      ? [`¡Hasta pronto, ${name}! Que tengas un excelente día.`, `¡Adiós ${name}! Cuídate mucho.`, `Hasta luego, ${name}. ¡Que te vaya bien!`]
      : ["¡Hasta pronto! Que tengas un excelente día.", "¡Adiós! Cuídate mucho.", "Hasta luego. ¡Que te vaya bien!"],
    general: name
      ? [`Claro ${name}, ¿en qué puedo ayudarte?`, `Por supuesto ${name}. ¿Qué necesitas?`, `Entiendo ${name}. ¿Hay algo más?`]
      : ["Claro, ¿en qué puedo ayudarte?", "Por supuesto. ¿Qué necesitas?", "Entiendo. ¿Hay algo más?"],
  };

  if (!effectiveName && !extractName(userMessage)) {
    return "Antes de continuar, ¿me podrías decir tu nombre? Así puedo atenderte de manera más personalizada.";
  }

  const base = baseResponses[category] as string[];
  const followUp = (followUps[category] as string[])[Math.floor(Math.random() * (followUps[category] as string[]).length)];
  const response = base[Math.floor(Math.random() * base.length)] ?? "";
  return `${response} ${followUp}`;
};

const MemoizedDrHumbertoCharacter = memo(
  function MemoizedDrHumbertoCharacter({
    state = "IDLE",
    size = "md",
    className = "",
  }: {
    state?: ChatState;
    size?: "sm" | "md" | "lg" | "xl" | "hero";
    className?: string;
  }) {
    return <DrHumbertoCharacter state={state} size={size} className={className} />;
  },
  (prev, next) => prev.state === next.state && prev.size === next.size && prev.className === next.className
);

interface ChatInputProps {
  disabled: boolean;
  onSend: (content: string) => void;
  sending: boolean;
  demoMode: boolean;
}

function ChatInput({
  disabled,
  onSend,
  sending,
  demoMode,
}: ChatInputProps) {
  const [input, setInput] = useState("");

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (input.trim()) { onSend(input.trim()); setInput(""); } }} className="p-6 border-t border-hm-slate-100 bg-white">
      <div className="flex gap-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Escribe al Dr. Humberto…"
          className="flex-1 px-5 py-4 rounded-[1rem] border border-hm-slate-200 text-hm-slate-900 focus:ring-2 focus:ring-hm-tech-blue focus:border-transparent outline-none disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200"
          disabled={disabled}
          aria-label="Escribe tu mensaje"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          className="px-7 py-4 bg-hm-tech-blue text-white rounded-[1rem] text-sm font-semibold hover:bg-hm-tech-blue/90 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-300 shadow-hm-shadow-lg shadow-hm-tech-blue/20 hover:shadow-hm-tech-blue/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hm-tech-blue focus-visible:ring-offset-2 active:scale-95"
        >
          {sending ? "Enviando…" : "Enviar"}
        </button>
      </div>
      <p className="text-[11px] text-hm-slate-500 mt-4 text-center">
        {demoMode ? "Modo demo — Respuestas simuladas" : "Asistente virtual de apoyo médico — No sustituye consulta presencial"}
      </p>
    </form>
  );
}

interface ChatMessagesProps {
  messages: Message[];
  ended: boolean;
  escalated: boolean;
  error: string | null;
  typing: boolean;
  apiAvailable: boolean;
  onRetryDemo: () => void;
}

const MemoizedChatMessages = memo(
  function MemoizedChatMessages({
    messages,
    ended,
    escalated,
    error,
    typing,
    onRetryDemo,
  }: ChatMessagesProps) {
    if (error) {
      return (
        <div className="p-6 rounded-[1.5rem] bg-red-50 border border-red-200 text-red-900 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-xl" aria-hidden="true">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            </div>
            <span className="text-sm font-medium">{error}</span>
          </div>
          <button
            onClick={onRetryDemo}
            className="text-xs underline text-hm-tech-blue hover:text-hm-tech-blue/90 bg-hm-tech-blue/10 px-4 py-2 rounded-lg transition-colors"
          >
            Modo demo
          </button>
        </div>
      );
    }

    if (!messages) {
      return (
        <div className="flex h-full items-center justify-center text-hm-slate-500 text-sm animate-pulse">
          Conectando con el Dr. Humberto…
        </div>
      );
    }

    if (ended) {
      return (
        <div className="p-6 rounded-[1.5rem] bg-hm-navy/5 border border-hm-slate-200 text-hm-navy text-center text-sm">
          Gracias por conversar con el Dr. Humberto.
        </div>
      );
    }

    if (escalated) {
      return (
        <div className="p-6 rounded-[1.5rem] bg-amber-50 border border-amber-200 text-amber-900 text-center text-sm">
          Conversación escalada a recepción humana.
        </div>
      );
    }

    return (
      <>
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`max-w-[85%] p-6 rounded-[1.5rem] animate-hm-fade-in-up ${
              msg.role === "USER"
                ? "ml-auto bg-hm-tech-blue text-white rounded-tr-none shadow-hm-shadow hover:shadow-hm-shadow-lg transition-shadow duration-300"
                : "mr-auto bg-hm-slate-100 border border-hm-slate-200 text-hm-slate-900 rounded-tl-none shadow-sm hover:shadow-md transition-shadow duration-300"
            }`}
          >
            <p className="text-sm leading-relaxed">{msg.content}</p>
            <span className={`text-[11px] ${msg.role === "USER" ? "text-hm-cyan/80" : "text-hm-slate-500"} mt-2 block`}>
              {new Date(msg.createdAt).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}
            </span>
          </div>
        ))}
        {typing && (
          <div className="ml-auto max-w-[85%] p-4">
            <div className="bg-hm-slate-100 p-4 rounded-[1.5rem] rounded-tr-none text-xs text-hm-slate-600 flex items-center gap-3 animate-hm-pulse-ambient">
              <MemoizedDrHumbertoCharacter state="LISTENING" size="sm" className="hidden md:block" />
              <div className="flex gap-1">
                <span className="hm-think-dot" />
                <span className="hm-think-dot" />
                <span className="hm-think-dot" />
              </div>
              <span className="ml-2">El Dr. Humberto escribe…</span>
            </div>
          </div>
        )}
      </>
    );
  },
  (prev, next) =>
    prev.messages === next.messages &&
    prev.ended === next.ended &&
    prev.escalated === next.escalated &&
    prev.error === next.error &&
    prev.typing === next.typing &&
    prev.apiAvailable === next.apiAvailable
);

interface ChatWindowProps {
  isOpen: boolean;
  onClose: () => void;
  conversation: ConversationDetail | null;
  chatState: ChatState;
  apiAvailable: boolean;
  disabled: boolean;
  onSend: (content: string) => void;
  sending: boolean;
  demoMode: boolean;
  ended: boolean;
  escalated: boolean;
  error: string | null;
  typing: boolean;
  onRetryDemo: () => void;
  onEnd: () => void;
  onEscalate: () => void;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
}

const MemoizedChatWindow = memo(
  function MemoizedChatWindow({
    isOpen,
    onClose,
    conversation,
    chatState,
    apiAvailable,
    disabled,
    onSend,
    sending,
    demoMode,
    ended,
    escalated,
    error,
    typing,
    onRetryDemo,
    onEnd,
    onEscalate,
    messagesEndRef,
  }: ChatWindowProps) {
    if (!isOpen) return null;

    const isActive = conversation?.status === "ACTIVE";

    return (
      <div
        className="w-full md:w-[440px] h-[680px] bg-white rounded-[2rem] border border-hm-slate-200 shadow-hm-shadow-xl flex flex-col overflow-hidden transform scale-95 opacity-0 transition-all duration-300 animate-hm-fade-in-up"
        id="dr-humberto-chat"
      >
        <div className="p-6 border-b border-hm-slate-200 bg-gradient-to-br from-hm-navy via-hm-blue-deep to-hm-tech-blue text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-hm-cyan/20 rounded-full blur-[60px] -mt-8 -mr-8" />
          <div className="relative z-10 flex items-center gap-4">
            <div className="relative w-14 h-14">
              <div className="absolute inset-0 bg-hm-cyan/30 animate-hm-pulse-ambient rounded-full" />
              <MemoizedDrHumbertoCharacter state={chatState} size="lg" className="relative z-10" />
            </div>
            <div>
              <div className="text-white font-bold text-lg tracking-tight">Dr. Humberto</div>
              <div className="flex items-center gap-2 text-[11px] text-hm-cyan/90">
                <span className={`w-2 h-2 rounded-full ${apiAvailable ? "bg-hm-cyan animate-pulse" : "bg-hm-slate-500"}`} />
                <span>{apiAvailable ? "En línea" : "Modo demo"}</span>
              </div>
            </div>
          </div>
<button
              onClick={onClose}
              className="absolute right-6 top-6 w-8 h-8 rounded-full bg-white/15 hover:bg-white/30 flex items-center justify-center text-white transition-colors backdrop-blur-sm z-20"
              aria-label="Cerrar chat"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg>
            </button>
        </div>

        <div
          className="flex-1 overflow-y-auto p-8 space-y-6"
          ref={messagesEndRef}
          role="log"
          aria-label="Historial de mensajes"
        >
          <MemoizedChatMessages
            messages={conversation?.messages ?? []}
            ended={ended}
            escalated={escalated}
            error={error}
            typing={typing}
            apiAvailable={apiAvailable}
            onRetryDemo={onRetryDemo}
          />
        </div>

        {isActive && !ended && !escalated && (
          <ChatInput
            disabled={disabled}
            onSend={onSend}
            sending={sending}
            demoMode={demoMode}
          />
        )}

        {isActive && !ended && !escalated && (
          <div className="p-5 border-t border-hm-slate-50 bg-hm-slate-50 flex justify-between text-xs text-hm-slate-500">
            <button
              onClick={onEscalate}
              className="flex items-center gap-2 underline hover:text-hm-tech-blue focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-hm-tech-blue rounded-md px-3 py-1.5 transition-colors"
              aria-label="Hablar con recepción"
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/></svg>
              <span>Recepción</span>
            </button>
            <button
              onClick={onEnd}
              className="flex items-center gap-2 underline hover:text-red-600 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500 rounded-md px-3 py-1.5 transition-colors"
              aria-label="Finalizar"
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 0 7H2a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 7 0 19.5 19.5 0 0 1 6 6 19.79 19.79 0 0 1 3.07 8.67A2 2 0 0 1 22 16.92z"/></svg>
              <span>Finalizar</span>
            </button>
          </div>
        )}
      </div>
    );
  },
  (prev, next) =>
    prev.isOpen === next.isOpen &&
    prev.conversation === next.conversation &&
    prev.chatState === next.chatState &&
    prev.apiAvailable === next.apiAvailable &&
    prev.disabled === next.disabled &&
    prev.sending === next.sending &&
    prev.demoMode === next.demoMode &&
    prev.ended === next.ended &&
    prev.escalated === next.escalated &&
    prev.error === next.error &&
    prev.typing === next.typing
);

// ── ChatLauncher: floating toggle button ────────────────────────────

interface ChatLauncherProps {
  isOpen: boolean;
  onOpen: () => void;
  chatState: ChatState;
  newMessageCount: number;
}

function ChatLauncher({ isOpen, onOpen, chatState, newMessageCount }: ChatLauncherProps) {
  if (isOpen) return null;

  return (
    <button
      onClick={onOpen}
      className="w-18 h-18 rounded-full bg-gradient-to-br from-hm-tech-blue to-hm-navy text-white flex items-center justify-center shadow-hm-shadow-lg shadow-hm-tech-blue/30 hover:shadow-hm-shadow-xl hover:shadow-hm-tech-blue/50 hover:-translate-y-1 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hm-tech-blue focus-visible:ring-offset-2"
      aria-label="Abrir chat con el Dr. Humberto"
    >
      <div className="relative">
        <MemoizedDrHumbertoCharacter state={chatState} size="sm" className="relative z-10" />
        {newMessageCount > 0 && (
          <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-500 border-2 border-white animate-ping">
            <span className="absolute inset-0 rounded-full bg-red-500 opacity-75" />
          </div>
        )}
      </div>
    </button>
  );
}

// ── Main component ──────────────────────────────────────────────────

export function DrHumbertoFloating({ clinicId = "cc19d81a-27f1-4a0c-8e35-08eab52b74d3" }: DrHumbertoFloatingProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [conversation, setConversation] = useState<ConversationDetail | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ended, setEnded] = useState(false);
  const [escalated, setEscalated] = useState(false);
  const [typing, setTyping] = useState(false);
  const [apiAvailable, setApiAvailable] = useState(true);
  const [demoMode, setDemoMode] = useState(false);
  const [greeted, setGreeted] = useState(false);
  const [newMessageCount, setNewMessageCount] = useState(0);
  const userNameRef = useRef<string | null>(null);
  const [hasOpened, setHasOpened] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const conversationIdRef = useRef<string | null>(null);

  const mapConversationToState = useCallback((): ChatState => {
    if (error) return "ERROR";
    if (escalated) return "ESCALATED";
    if (ended) return "IDLE";
    if (typing) return "LISTENING";
    if (sending) return "THINKING";
    if (!greeted) return "GREETING";
    return "IDLE";
  }, [error, escalated, ended, typing, sending, greeted]);

  const chatState = mapConversationToState();

  useEffect(() => {
    if (!isOpen || hasOpened) return;
    setHasOpened(true);
    let cancelled = false;
    (async () => {
      try {
        let convId = conversationIdRef.current;
        if (!convId) {
          // Create visitor session first
          const visitorSession = await createVisitorSession({ clinicId });
          const started = await startConversation({ clinicId, visitorSessionId: visitorSession.sessionId });
          convId = started.id;
        }
        if (cancelled) return;
        conversationIdRef.current = convId;
        // Build conversation detail from start response; GET /conversations/:id
        // requires authentication and is not available for public visitor chats.
        setConversation({
          id: convId,
          status: "ACTIVE",
          organizationId: "",
          clinicId,
          branchId: null,
          escalatedAt: null,
          messages: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        setError(null);
        setGreeted(true);
      } catch {
        console.error("API not available, switching to demo mode");
        setApiAvailable(false);
        setDemoMode(true);
        setConversation({
          id: "demo-conv-1",
          status: "ACTIVE",
          organizationId: "demo-org",
          clinicId,
          branchId: null,
          escalatedAt: null,
          messages: [
            {
              id: "msg-1",
              role: "ASSISTANT",
              content: "Hola, soy el Dr. Humberto. ¿En qué puedo ayudarte hoy?",
              createdAt: new Date().toISOString(),
            },
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        conversationIdRef.current = "demo-conv-1";
        setError(null);
        setGreeted(true);
      }
    })();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, clinicId, hasOpened]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, []);

  useEffect(() => {
    if (conversation && isOpen) {
      scrollToBottom();
    }
  }, [isOpen, conversation?.messages?.length, scrollToBottom]); // eslint-disable-line react-hooks/exhaustive-deps

  const sendingRef = useRef(sending);
  const endedRef = useRef(ended);
  const escalatedRef = useRef(escalated);
  const demoModeRef = useRef(demoMode);
  sendingRef.current = sending;
  endedRef.current = ended;
  escalatedRef.current = escalated;
  demoModeRef.current = demoMode;

  const handleSend = useCallback(async (content: string) => {
    if (!content.trim() || sendingRef.current || !conversationIdRef.current || endedRef.current || escalatedRef.current) return;

    if (isBadWord(content)) {
      setConversation((prev) =>
        prev ? { ...prev, messages: [...prev.messages, { id: "warn-" + Date.now(), role: "ASSISTANT", content: "Por favor, mantengamos una conversación respetuosa. Estoy aquí para ayudarte con información médica y servicios de la clínica.", createdAt: new Date().toISOString() }] } : null
      );
      return;
    }

    const detectedName = extractName(content);
    if (detectedName && !userNameRef.current) {
      userNameRef.current = detectedName;
    }

    setSending(true);
    setError(null);
    setTyping(true);

    const optimisticMessage: Message = {
      id: "optimistic-" + Date.now(),
      role: "USER",
      content,
      createdAt: new Date().toISOString(),
    };
    setConversation((prev) =>
      prev ? { ...prev, messages: [...prev.messages, optimisticMessage] } : null
    );

    try {
      if (demoModeRef.current) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        setTyping(false);
        const demoResponse = getDemoResponse(content, userNameRef.current, detectedName);
        const assistantMessage: Message = {
          id: "msg-" + Date.now(),
          role: "ASSISTANT",
          content: demoResponse,
          createdAt: new Date().toISOString(),
        };
        setConversation((prev) =>
          prev
            ? {
                ...prev,
                messages: [
                  ...prev.messages.filter((m) => m.id !== optimisticMessage.id),
                  optimisticMessage,
                  assistantMessage,
                ],
              }
            : null
        );
        setNewMessageCount((c) => c + 1);
      } else {
        const result: SendMessageResult = await sendMessage(conversationIdRef.current, content);
        setTyping(false);
        if (result.escalated) {
          setEscalated(true);
          setConversation((prev) =>
            prev
              ? {
                  ...prev,
                  messages: prev.messages.filter((m) => m.id !== optimisticMessage.id),
                  ...(result.assistantMessage
                    ? { messages: [...prev.messages, result.assistantMessage] }
                    : {}),
                  status: "ESCALATED",
                }
              : null
          );
        } else {
          setConversation((prev) =>
            prev
              ? {
                  ...prev,
                  messages: prev.messages.filter((m) => m.id !== optimisticMessage.id),
                  ...(result.assistantMessage
                    ? { messages: [...prev.messages, result.assistantMessage] }
                    : {}),
                  status: result.conversationStatus,
                }
              : null
          );
        }
      }
    } catch {
      setTyping(false);
      setDemoMode(true);
      setApiAvailable(false);
      const demoResponse = getDemoResponse(content, userNameRef.current, detectedName);
      const assistantMessage: Message = {
        id: "msg-" + Date.now(),
        role: "ASSISTANT",
        content: demoResponse,
        createdAt: new Date().toISOString(),
      };
      setConversation((prev) =>
        prev
          ? {
              ...prev,
              messages: [
                ...prev.messages.filter((m) => m.id !== optimisticMessage.id),
                optimisticMessage,
                assistantMessage,
              ],
            }
          : null
      );
      setNewMessageCount((c) => c + 1);
    } finally {
      setSending(false);
    }
  }, []);

  const handleEnd = async () => {
    if (!conversationIdRef.current) return;
    if (!window.confirm("¿Finalizar conversación con el Dr. Humberto?")) {
      return;
    }
    try {
      if (!demoMode) {
        await endConversation(conversationIdRef.current);
      }
      setEnded(true);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo finalizar");
    }
  };

  const handleEscalate = async () => {
    if (!conversationIdRef.current) return;
    try {
      if (!demoMode) {
        await requestEscalation(conversationIdRef.current, "Paciente solicita atención humana");
      }
      setEscalated(true);
      setConversation((prev) => (prev ? { ...prev, status: "ESCALATED" } : null));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo escalar");
    }
  };

  const onRetryDemo = () => {
    setError(null);
    setDemoMode(true);
    setApiAvailable(false);
    setConversation({
      id: "demo-conv-1",
      status: "ACTIVE",
      organizationId: "demo-org",
      clinicId,
      branchId: null,
      escalatedAt: null,
      messages: [
        {
          id: "msg-1",
          role: "ASSISTANT",
          content: "Hola, soy el Dr. Humberto. ¿En qué puedo ayudarte hoy?",
          createdAt: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    conversationIdRef.current = "demo-conv-1";
    setGreeted(true);
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-[49] bg-black/20 backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}
      <div className="fixed bottom-6 right-6 z-[50]">
        <ChatLauncher
          key={isOpen ? "chat-open" : "chat-closed"}
          isOpen={isOpen}
          onOpen={() => { setIsOpen(true); setNewMessageCount(0); }}
          chatState={chatState}
          newMessageCount={newMessageCount}
        />

        <MemoizedChatWindow
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          conversation={conversation}
          chatState={chatState}
          apiAvailable={apiAvailable}
          disabled={sending}
          onSend={handleSend}
          sending={sending}
          demoMode={demoMode}
          ended={ended}
          escalated={escalated}
          error={error}
          typing={typing}
          onRetryDemo={onRetryDemo}
          onEnd={handleEnd}
          onEscalate={handleEscalate}
          messagesEndRef={messagesEndRef}
        />
      </div>
    </>
  );
}

export default DrHumbertoFloating;