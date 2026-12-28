import { createHash, createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { hasSupabase } from "@/lib/env";
import { serviceClient } from "@/lib/supabase/server";

export const maxDuration = 60;
const body = z.object({ sesion: z.string().regex(/^[a-z0-9]{24,40}$/), mensaje: z.string().trim().min(1).max(800) });
const say = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Chat del sitio: valida, limita por conexión y pasa el mensaje firmado al asistente en n8n. */
export async function POST(request: Request) {
  const h = request.headers;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!URL.canParse(h.get("origin") ?? "") || new URL(h.get("origin")!).host !== host) return say("Solicitud no válida", 403);
  const data = body.safeParse(await request.json().catch(() => null));
  if (!data.success) return say("Escribe un mensaje de hasta 800 caracteres", 422);

  const url = process.env.N8N_CHAT_WEBHOOK_URL;
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!url || !secret || !hasSupabase()) return say("El asistente no está conectado", 503);

  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "sin-ip";
  const hash = createHash("sha256").update(`${ip}${process.env.SUPABASE_SECRET_KEY}`).digest("hex");
  const { data: allowed, error } = await serviceClient("Sitio web").rpc("chat_allowed", { p_ip_hash: hash });
  if (error) { console.error("[chat] Falta aplicar las migraciones:", error.message); return say("El asistente no está disponible", 503); }
  if (!allowed) return say("Recibimos muchos mensajes desde tu conexión. Intenta más tarde", 429);

  const payload = JSON.stringify(data.data);
  const timestamp = Math.floor(Date.now() / 1000).toString();
  try {
    const res = await fetch(url, {
      method: "POST", body: payload, signal: AbortSignal.timeout(45_000),
      headers: { "content-type": "application/json", "x-maderarte-timestamp": timestamp, "x-maderarte-signature": createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex") },
    });
    const answer = z.object({ respuesta: z.string().trim().min(1) }).safeParse(await res.json().catch(() => null));
    if (res.ok && answer.success) return NextResponse.json({ respuesta: answer.data.respuesta.slice(0, 3000) });
    console.error("[chat] n8n no respondió bien:", res.status);
  } catch (e) {
    console.error("[chat]", e instanceof Error ? e.message : e);
  }
  return say("El asistente no está disponible", 502);
}
