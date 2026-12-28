import "server-only";
import { createHmac } from "node:crypto";
import { appUrl } from "./env";
import { serviceClient } from "./supabase/server";

type Payload = Record<string, unknown> & { portal_token?: string | null };

/**
 * Entrega a n8n los eventos pendientes. Cada evento se firma con HMAC-SHA256 sobre
 * `${timestamp}.${cuerpo}`. Si falla queda en la bandeja y se reintenta con espera creciente.
 */
export async function dispatchEvents() {
  const url = process.env.N8N_WEBHOOK_URL;
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!url || !secret) return { enviados: 0, fallidos: 0, configurado: false };
  const db = serviceClient("Sistema");
  let enviados = 0;
  let fallidos = 0;
  const { data: events, error } = await db.rpc("claim_events", { p_limit: 25 });
  if (error) throw new Error(error.message);
  await Promise.all((events ?? []).sort((a, b) => a.created_at.localeCompare(b.created_at)).map(async (e) => {
    const { portal_token, ...data } = e.payload as Payload;
    const body = JSON.stringify({
      id: e.id, tipo: e.type, fecha: e.created_at,
      datos: { ...data, enlace_cliente: portal_token ? `${appUrl()}/c/${portal_token}` : null },
    });
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
    let problem: string | null = null;
    try {
      const res = await fetch(url, {
        method: "POST", body, signal: AbortSignal.timeout(10_000),
        headers: { "content-type": "application/json", "x-maderarte-timestamp": timestamp, "x-maderarte-signature": signature },
      });
      // n8n puede responder 200 con el cuerpo vacío si el flujo se interrumpe: solo vale la confirmación explícita.
      const confirmed = res.ok && (await res.json().catch(() => null))?.ok === true;
      if (!confirmed) problem = `n8n no confirmó la entrega (${res.status})`;
    } catch (err) {
      problem = err instanceof Error ? err.message : "Sin conexión con n8n";
    }
    if (problem) fallidos++; else enviados++;
    await db.from("outbox_events").update(problem ? { last_error: problem } : { delivered_at: new Date().toISOString(), last_error: null }).eq("id", e.id);
  }));
  return { enviados, fallidos, configurado: true };
}
