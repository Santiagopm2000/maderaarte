"use client";
import { MessageCircleQuestion, SendHorizontal, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Chair } from "@/components/logo";
import type { Topic } from "@/lib/site";

type Message = { mine: boolean; text: string; help?: boolean };
const KEY = "maderarte-chat";
const HELLO: Message = { mine: false, text: "Hola. Soy el asistente de Mader Arte. ¿Qué quieres saber sobre tu mueble?" };
const newSession = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

export function ChatWidget({ whatsappUrl, topics }: { whatsappUrl: string | null; topics: Topic[] }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([HELLO]);
  const [busy, setBusy] = useState(false);
  const session = useRef("");
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
      if (saved) { session.current = saved.session; setMessages(saved.messages); }
    } catch { /* sin almacenamiento: la conversación vive mientras la página esté abierta */ }
    session.current ||= newSession();
  }, []);
  useEffect(() => {
    if (messages.length > 1) try { sessionStorage.setItem(KEY, JSON.stringify({ session: session.current, messages: messages.slice(-40) })); } catch { /* igual que arriba */ }
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [messages, open, busy]);
  useEffect(() => { if (open) field.current?.focus(); }, [open]);

  const add = (...m: Message[]) => setMessages((all) => [...all, ...m]);
  const close = () => { setOpen(false); opener.current?.focus(); };
  async function send(text: string) {
    add({ mine: true, text });
    setBusy(true);
    let reply: Message = { mine: false, help: true, text: "En este momento no puedo responderte por aquí. Una persona del equipo sí puede ayudarte:" };
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sesion: session.current, mensaje: text }) });
      const data = await res.json();
      if (res.ok) reply = { mine: false, text: data.respuesta };
      else if (res.status === 429) reply = { mine: false, help: true, text: `${data.error}, o escríbenos:` };
    } catch { /* queda la respuesta de ayuda */ }
    add(reply);
    setBusy(false);
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3">
      {open && (
        <div role="dialog" aria-label="Chat de ayuda" onKeyDown={(e) => e.key === "Escape" && close()}
          className="flex h-[min(34rem,calc(100svh-7rem))] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line bg-ivory text-navy shadow-[0_12px_40px_rgb(30_42_58/.28)]">
          <div className="flex items-center gap-3 bg-navy px-4 py-3 text-cream">
            <Chair className="h-8 w-auto" />
            <div className="min-w-0 flex-1"><p className="font-semibold">Ayuda de Mader Arte</p><p className="text-xs text-cream/80">Asistente automático</p></div>
            <button type="button" onClick={close} aria-label="Cerrar chat" className="-mr-2 grid size-11 place-items-center rounded-full hover:bg-navy-3"><X size={20} /></button>
          </div>
          <div ref={list} className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4 text-sm leading-relaxed" aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 whitespace-pre-wrap [overflow-wrap:anywhere] ${m.mine ? "ml-auto rounded-br-md bg-navy text-cream" : "rounded-bl-md bg-cream"}`}>
                {m.text}
                {m.help && <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1">{whatsappUrl && <a className="link inline-flex min-h-9 items-center" href={whatsappUrl} target="_blank" rel="noopener">Abrir WhatsApp</a>}<a className="link inline-flex min-h-9 items-center" href="#cotizar" onClick={() => setOpen(false)}>Dejar mis datos</a></span>}
              </div>
            ))}
            {busy && <p className="w-fit animate-pulse rounded-2xl rounded-bl-md bg-cream px-3.5 py-2.5">Escribiendo…</p>}
            {messages.length === 1 && <div className="flex flex-wrap gap-2 pt-1">{topics.map((t) => <button key={t.question} type="button" onClick={() => add({ mine: true, text: t.question }, { mine: false, text: t.answer })} className="min-h-10 rounded-full border border-navy/25 bg-white px-3.5 text-left font-medium hover:border-navy">{t.question}</button>)}</div>}
          </div>
          <form className="flex gap-2 border-t border-line bg-white p-3" onSubmit={(e) => { e.preventDefault(); const text = field.current!.value.trim(); if (text && !busy) { field.current!.value = ""; send(text); } }}>
            <input ref={field} maxLength={800} aria-label="Escribe tu mensaje" placeholder="Escribe tu mensaje" className="input rounded-full px-4" />
            <button aria-label="Enviar" disabled={busy} className="btn-primary w-11 shrink-0 rounded-full px-0"><SendHorizontal size={18} /></button>
          </form>
        </div>
      )}
      <div className={`flex flex-col gap-3 ${open ? "max-sm:hidden" : ""}`}>
        <button ref={opener} type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Chat de ayuda" className="grid size-12 place-items-center rounded-full sm:size-14 border border-cream/30 bg-navy text-cream shadow-lg transition-colors hover:bg-navy-3">{open ? <X size={24} /> : <MessageCircleQuestion size={26} />}</button>
        {whatsappUrl && (
          <a href={whatsappUrl} target="_blank" rel="noopener" aria-label="Escribir por WhatsApp" className="grid size-12 place-items-center rounded-full sm:size-14 bg-[#25d366] text-white shadow-lg transition-transform hover:scale-105">
            <svg viewBox="0 0 24 24" className="size-7 sm:size-8" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.53.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51l-.57-.01c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.42" /></svg>
          </a>
        )}
      </div>
    </div>
  );
}
