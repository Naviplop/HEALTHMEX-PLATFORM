"use client";

import { useState, useEffect, useCallback, useRef, memo } from "react";
import {
  startConversation,
  getConversation,
  sendMessage,
  endConversation,
  escalateConversation,
  createVisitorSession,
  type ConversationDetail,
  type Message,
  type SendMessageResult,
} from "../lib/api";
import { DrHumbertoCharacter } from "./DrHumbertoCharacter";

interface DrHumbertoChatProps {
  clinicId?: string;
  className?: string;
}

type ChatState =
  | "IDLE"
  | "GREETING"
  | "LISTENING"
  | "THINKING"
  | "RESPONDING"
  | "ERROR"
  | "ESCALATED";

// ── Memoized character ──────────────────────────────────────────────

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

// ── ChatInput: isolated input state ─────────────────────────────────

interface ChatInputProps {
  disabled: boolean;
  onSend: (content: string) => void;
  sending: boolean;
}

function ChatInput({ disabled, onSend, sending }: ChatInputProps) {
  const [input, setInput] = useState("");

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (input.trim()) onSend(input.trim()); }} className="p-6 border-t border-hm-slate-100 bg-white">
      <div className="flex gap-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Escribe tu mensaje al Dr. Humberto…"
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
        El Dr. Humberto es una herramienta de apoyo. Las solicitudes de cita quedan sujetas a confirmación por recepción.
      </p>
    </form>
  );
}

// ── ChatMessages: memoized messages list ────────────────────────────

interface ChatMessagesProps {
  messages: Message[];
  ended: boolean;
  escalated: boolean;
  error: string | null;
  typing: boolean;
  onRetry: () => void;
}

const MemoizedChatMessages = memo(
  function MemoizedChatMessages({
    messages,
    ended,
    error,
    typing,
    onRetry,
  }: ChatMessagesProps) {
    if (error) {
      return (
        <div
          className={`p-6 rounded-[1.5rem] bg-red-50 border border-red-200 text-red-900 ${""}`}
          role="alert"
          aria-live="polite"
        >
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center text-xl mb-4">
              DrHumbertoCharacter placeholder
            </div>
            <p className="text-sm font-medium mb-2">{error}</p>
            <button
              onClick={onRetry}
              className="mt-4 text-xs underline text-hm-tech-blue focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-hm-tech-blue rounded-md px-3 py-1 hover:bg-hm-tech-blue/10"
            >
              Reintentar
            </button>
          </div>
        </div>
      );
    }

    if (!messages) {
      return (
        <div className={`flex h-96 items-center justify-center ${""}`} role="status" aria-label="Conectando con el Dr. Humberto">
          <div className="flex flex-col items-center gap-4">
            <MemoizedDrHumbertoCharacter state="IDLE" size="lg" />
            <p className="text-sm text-hm-slate-500">Conectando con el Dr. Humberto…</p>
          </div>
        </div>
      );
    }

    if (ended) {
      return (
        <div className={`p-6 rounded-[1.5rem] bg-hm-navy/5 border border-hm-slate-200 text-hm-navy text-center ${""}`} role="status" aria-label="Conversación finalizada">
          <div className="flex flex-col items-center text-center">
            <MemoizedDrHumbertoCharacter state="IDLE" size="lg" className="mb-4" />
            <h3 className="font-bold text-hm-navy mb-2">Conversación finalizada</h3>
            <p className="text-sm text-hm-slate-600">
              Gracias por conversar con el Dr. Humberto. ¡Que tenga un excelente día!
            </p>
          </div>
        </div>
      );
    }

    return (
      <>
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`max-w-[85%] p-5 rounded-[1.5rem] animate-hm-fade-in-up ${
              msg.role === "USER"
                ? "ml-auto bg-hm-tech-blue text-white rounded-tr-none shadow-hm-shadow"
                : "mr-auto bg-hm-slate-100 border border-hm-slate-200 text-hm-slate-900 rounded-tl-none shadow-sm"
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
    prev.typing === next.typing
);

// ── Main component ──────────────────────────────────────────────────

export function DrHumbertoChat({ clinicId = "cc19d81a-27f1-4a0c-8e35-08eab52b74d3", className }: DrHumbertoChatProps) {
  const [conversation, setConversation] = useState<ConversationDetail | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ended, setEnded] = useState(false);
  const [escalated, setEscalated] = useState(false);
  const [typing, setTyping] = useState(false);
  const [chatState, setChatState] = useState<ChatState>("IDLE");
  const [greeted, setGreeted] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    setChatState(mapConversationToState());
  }, [mapConversationToState]);

  useEffect(() => {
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
        const detail = await getConversation(convId);
        if (cancelled) return;
        setConversation(detail);
        setEscalated(detail.status === "ESCALATED");
        setEnded(detail.status === "CLOSED");
        setError(null);
        if (!greeted && detail.messages.length > 0) {
          setGreeted(true);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "No se pudo iniciar la conversación con el Dr. Humberto. Intente nuevamente."
        );
      }
    })();
    return () => { cancelled = true; };
  }, [clinicId, greeted]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, []);

  useEffect(() => {
    if (conversation) {
      scrollToBottom();
    }
  }, [conversation, scrollToBottom]);

  const handleSend = useCallback(async (content: string) => {
    if (!content.trim() || sending || !conversationIdRef.current || ended || escalated) return;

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
    } catch (err) {
      setTyping(false);
      setConversation((prev) =>
        prev
          ? {
              ...prev,
              messages: prev.messages.filter((m) => m.id !== optimisticMessage.id),
            }
          : null
      );
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo enviar el mensaje. Verifique su conexión e intente nuevamente."
      );
    } finally {
      setSending(false);
    }
  }, [sending, ended, escalated]);

  const handleRetry = async () => {
    if (!conversationIdRef.current) return;
    setError(null);
    try {
      const detail = await getConversation(conversationIdRef.current);
      setConversation(detail);
      setEscalated(detail.status === "ESCALATED");
      setEnded(detail.status === "CLOSED");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al reintentar");
    }
  };

  const handleEnd = async () => {
    if (!conversationIdRef.current) return;
    if (
      !window.confirm(
        "¿Está seguro de que desea finalizar la conversación con el Dr. Humberto? No se podrán enviar más mensajes."
      )
    ) {
      return;
    }
    try {
      await endConversation(conversationIdRef.current);
      setEnded(true);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo finalizar la conversación. Intente nuevamente.");
    }
  };

  const handleEscalate = async () => {
    if (!conversationIdRef.current) return;
    try {
      await escalateConversation(conversationIdRef.current, "Paciente solicita atención humana");
      setEscalated(true);
      setConversation((prev) => (prev ? { ...prev, status: "ESCALATED" } : null));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo escalar la conversación. Intente nuevamente.");
    }
  };

  const isActive = conversation?.status === "ACTIVE";
  const showInput = isActive && !ended && !escalated;
  const statusLabel = escalated ? "Escalado a recepción humana" : "Activo";

  return (
    <div className={`flex flex-col h-full border border-hm-slate-200 rounded-[1.5rem] bg-white shadow-hm-shadow ${className ?? ""}`}>
      {/* Header */}
      <div className="p-6 border-b border-hm-slate-200 bg-hm-navy text-white">
        <div className="flex items-center gap-4">
          <div className="relative w-12 h-12">
            <div className="absolute inset-0 bg-hm-cyan/20 animate-hm-pulse-ambient rounded-full" />
            <MemoizedDrHumbertoCharacter state={chatState} size="md" className="relative z-10" />
          </div>
          <div>
            <div className="text-white font-bold text-lg tracking-tight">Dr. Humberto</div>
            <div className="flex items-center gap-2 text-[11px] text-hm-cyan/90">
              <span className="w-2 h-2 rounded-full bg-hm-cyan animate-pulse" />
              <span>En línea</span>
            </div>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 px-2">
          <span className={`px-2.5 py-0.5 rounded text-[10px] font-medium ${
            escalated ? "bg-amber-100 text-amber-900" : "bg-hm-cyan/10 text-hm-tech-blue"
          }`}>
            {statusLabel}
          </span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6" ref={messagesEndRef} role="log" aria-label="Historial de mensajes">
        <MemoizedChatMessages
          messages={conversation?.messages ?? []}
          ended={ended}
          escalated={escalated}
          error={error}
          typing={typing}
          onRetry={handleRetry}
        />
      </div>

      {/* Input */}
      {showInput && (
        <ChatInput
          disabled={sending || !isActive}
          onSend={handleSend}
          sending={sending}
        />
      )}

      {/* Actions */}
      {showInput && !escalated && (
        <div className="p-5 border-t border-hm-slate-50 bg-hm-slate-50 flex justify-between text-xs text-hm-slate-500">
          <button
            onClick={handleEscalate}
            disabled={escalated}
            className="flex items-center gap-2 underline hover:text-hm-tech-blue disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-hm-tech-blue rounded-md px-3 py-1.5 transition-colors"
            aria-label="Hablar con recepción"
          >
            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/></svg>
            <span>Hablar con recepción</span>
          </button>
          <button
            onClick={handleEnd}
            disabled={ended}
            className="flex items-center gap-2 underline hover:text-red-600 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500 rounded-md px-3 py-1.5 transition-colors"
            aria-label="Finalizar conversación"
          >
            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 0 7H2a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 7 0 19.5 19.5 0 0 1 6 6 19.79 19.79 0 0 1 3.07 8.67A2 2 0 0 1 22 16.92z"/></svg>
            <span>Finalizar</span>
          </button>
        </div>
      )}
    </div>
  );
}
