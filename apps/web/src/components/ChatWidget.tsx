"use client";

import { useState, useEffect, useCallback, useRef } from "react";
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

interface ChatWidgetProps {
  clinicId: string;
  branchId?: string;
  visitorSessionId?: string;
  patientId?: string;
  conversationId?: string;
  onEscalate?: (conversationId: string) => void;
  className?: string;
}

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Activa",
  ESCALATED: "Escalada a recepción",
  CLOSED: "Cerrada",
};

export function ChatWidget({
  clinicId,
  branchId,
  visitorSessionId,
  patientId,
  conversationId: initialConversationId,
  onEscalate,
  className,
}: ChatWidgetProps) {
  const [conversation, setConversation] = useState<ConversationDetail | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ended, setEnded] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const conversationIdRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let convId = initialConversationId;
        let effectiveVisitorSessionId = visitorSessionId;
        if (!convId) {
          // Create visitor session if not provided
          if (!effectiveVisitorSessionId) {
            const visitorSession = await createVisitorSession({
              clinicId,
              ...(branchId ? { branchId } : {}),
            });
            effectiveVisitorSessionId = visitorSession.sessionId;
          }
          const started = await startConversation({
            clinicId,
            ...(branchId ? { branchId } : {}),
            ...(effectiveVisitorSessionId ? { visitorSessionId: effectiveVisitorSessionId } : {}),
            ...(patientId ? { patientId } : {}),
          });
          convId = started.id;
        }
        if (cancelled) return;
        conversationIdRef.current = convId;
        const detail = await getConversation(convId);
        if (cancelled) return;
        setConversation(detail);
        setError(null);
        setEnded(false);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "No se pudo iniciar la conversación. Intente nuevamente."
        );
      }
    })();
    return () => { cancelled = true; };
  }, [initialConversationId, clinicId, branchId, visitorSessionId, patientId]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [conversation, scrollToBottom]);

  const handleSend = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending || !conversationIdRef.current) return;

    const content = input.trim();
    setInput("");
    setSending(true);
    setError(null);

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
      if (result.escalated && onEscalate) {
        onEscalate(conversationIdRef.current);
      }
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
    } catch (err) {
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
  }, [input, sending, onEscalate]);

  const handleRetry = async () => {
    if (!conversationIdRef.current) return;
    setError(null);
    const detail = await getConversation(conversationIdRef.current);
    setConversation(detail);
  };

  const handleEnd = async () => {
    if (!conversationIdRef.current) return;
    if (
      !window.confirm(
        "¿Está seguro de que desea finalizar esta conversación? No se podrán enviar más mensajes."
      )
    ) {
      return;
    }
    try {
      await endConversation(conversationIdRef.current);
      setEnded(true);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo finalizar la conversación. Intente nuevamente."
      );
    }
  };

  const handleEscalate = async () => {
    if (!conversationIdRef.current) return;
    try {
      await escalateConversation(conversationIdRef.current);
      if (onEscalate) onEscalate(conversationIdRef.current);
      setConversation((prev) =>
        prev ? { ...prev, status: "ESCALATED" } : null
      );
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo escalar la conversación. Intente nuevamente."
      );
    }
  };

  if (error) {
    return (
      <div
        className={`p-4 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm ${className ?? ""}`}
        role="alert"
        aria-live="polite"
      >
        <p>{error}</p>
        <button
          onClick={handleRetry}
          className="mt-2 text-xs underline text-red-600 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-600 rounded-md px-2 py-1"
        >
          Reintentar
        </button>
      </div>
    );
  }

  if (!conversation) {
    return (
      <div
        className={`flex h-64 items-center justify-center ${className ?? ""}`}
        role="status"
        aria-label="Conectando con el asistente virtual"
      >
        <div className="flex flex-col items-center gap-2">
          <div
            className="w-8 h-8 rounded-full border-2 border-blue-200 border-t-blue-600 animate-spin"
            role="progressbar"
            aria-label="Cargando"
          />
          <p className="text-sm text-gray-500">Conectando con el asistente virtual…</p>
        </div>
      </div>
    );
  }

  if (ended) {
    return (
      <div
        className={`p-4 rounded-lg bg-green-50 border border-green-200 text-green-800 text-sm ${className ?? ""}`}
        role="status"
        aria-label="Conversación finalizada"
      >
        Conversación finalizada. Gracias por contactar a la clínica.
      </div>
    );
  }

  const isEscalated = conversation.status === "ESCALATED";
  const isClosed = conversation.status === "CLOSED";
  const isActive = conversation.status === "ACTIVE";
  const showInput = isActive && !ended;
  const showFooter = isActive && !ended;
  const statusLabel = STATUS_LABELS[conversation.status] ?? conversation.status;

  return (
    <div
      className={`flex flex-col h-full border border-gray-200 rounded-lg bg-white shadow-sm ${className ?? ""}`}
    >
      <div className="p-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500" />
          <span className="text-sm font-semibold text-gray-900">Asistente Virtual</span>
        </div>
        <span
          className={`text-xs font-medium px-2 py-0.5 rounded ${
            isEscalated
              ? "bg-red-100 text-red-700"
              : isClosed
                ? "bg-gray-100 text-gray-700"
                : "bg-green-100 text-green-700"
          }`}
        >
          {statusLabel}
        </span>
      </div>

      <div
        className="flex-1 overflow-y-auto p-4 space-y-4"
        ref={messagesEndRef}
        role="log"
        aria-label="Historial de mensajes"
        aria-live="polite"
      >
        {conversation.messages.map((msg) => (
          <div
            key={msg.id}
            className={`max-w-[85%] p-3 rounded-lg ${
              msg.role === "USER"
                ? "ml-auto bg-blue-600 text-white rounded-tr-none"
                : "mr-auto bg-gray-100 text-gray-900 rounded-tl-none"
            }`}
          >
            <p className="text-sm leading-relaxed">{msg.content}</p>
            <span className={`text-[10px] ${msg.role === "USER" ? "text-blue-200" : "text-gray-500"} mt-1 block`}>
              {new Date(msg.createdAt).toLocaleTimeString("es-MX", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
        ))}
        {sending && (
          <div
            className="ml-auto max-w-[85%] p-3 bg-blue-100 text-blue-900 rounded-tr-none text-sm animate-pulse"
            role="status"
            aria-label="Escribiendo respuesta…"
          >
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-blue-600 animate-pulse" />
              Escribiendo…
            </span>
          </div>
        )}
      </div>

      {showInput ? (
        <form onSubmit={handleSend} className="p-4 border-t border-gray-200 bg-gray-50">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Escribe tu mensaje…"
              className="flex-1 px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={sending || !isActive}
              aria-label="Escribe tu mensaje"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending || !isActive}
              className="px-4 py-2.5 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              aria-label="Enviar mensaje"
            >
              {sending ? "Enviando…" : "Enviar"}
            </button>
          </div>
          <p className="text-[11px] text-gray-500 mt-2">
            Este asistente es una herramienta de apoyo. Las solicitudes de cita quedan sujetas a confirmación por recepción.
          </p>
        </form>
      ) : null}

      {showFooter ? (
        <div className="p-3 border-t border-gray-200 bg-gray-50 flex items-center justify-between text-xs text-gray-500">
          <button
            onClick={handleEscalate}
            disabled={isEscalated || isClosed}
            className="underline hover:text-blue-600 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 rounded-md px-2 py-1"
            aria-label="Hablar con recepción"
          >
            Hablar con recepción
          </button>
          <button
            onClick={handleEnd}
            disabled={isClosed}
            className="underline hover:text-red-600 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500 rounded-md px-2 py-1"
            aria-label="Finalizar conversación"
          >
            Finalizar conversación
          </button>
        </div>
      ) : null}
    </div>
  );
}
