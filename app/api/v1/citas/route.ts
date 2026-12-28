import { after } from "next/server";
import { z } from "zod";
import { api, ApiError, ownLead, unwrap } from "@/lib/api";
import { dispatchEvents } from "@/lib/events";
import { dateTime, dayKey } from "@/lib/format";
import { f } from "@/lib/result";

const body = z.object({
  telefono: f.phone, oportunidad_id: z.uuid(), tipo: z.enum(["visita", "medicion"], "Desde WhatsApp solo se solicitan visitas y mediciones"),
  inicio: z.iso.datetime({ offset: true, error: "inicio debe ser una fecha ISO con zona horaria" }), direccion: f.optional(200), notas: f.optional(1000),
});

/** Crea una solicitud. Queda por confirmar: solo una persona del equipo la vuelve cita en firme. */
export const POST = api(async (request, db) => {
  const d = body.parse(await request.json());
  const lead = await ownLead(db, d.oportunidad_id, d.telefono);
  if (lead.stage === "perdido") throw new ApiError(409, "Esa oportunidad está cerrada");
  const { count } = await db.from("appointments").select("id", { count: "exact", head: true }).eq("lead_id", d.oportunidad_id).eq("status", "solicitada");
  if (count) throw new ApiError(409, "Ya hay una solicitud de visita por confirmar para este proyecto");
  const free = unwrap(await db.rpc("available_slots", { p_date: dayKey(d.inicio), p_minutes: 60 }));
  if (!free.some((s) => Date.parse(s.starts_at) === Date.parse(d.inicio))) throw new ApiError(409, "Ese horario no está disponible. Consulta /api/v1/disponibilidad");
  const row = unwrap(await db.from("appointments").insert({
    lead_id: d.oportunidad_id, type: d.tipo, status: "solicitada", starts_at: d.inicio, ends_at: new Date(Date.parse(d.inicio) + 36e5).toISOString(), address: d.direccion, notes: d.notas,
  }).select("id, starts_at").single());
  after(dispatchEvents);
  return { cita: { id: row.id, estado: "por confirmar", inicio: row.starts_at, inicio_local: dateTime(row.starts_at) } };
});
