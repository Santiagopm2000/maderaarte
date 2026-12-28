import { api, unwrap } from "@/lib/api";
import { dateTime } from "@/lib/format";
import { APPOINTMENT, STAGE } from "@/lib/labels";

/** Resumen para el equipo: lo que necesita atención hoy. */
export const GET = api(async (_, db) => {
  const [quotes, late, requests, installs, balances] = await Promise.all([
    db.from("quotes").select("code, total, sent_at, valid_until, projects(name, leads(clients(name, phone)))").eq("status", "enviada").order("sent_at").limit(100),
    db.from("project_overview").select("work_order_code, name, client_name, stage, due_date").eq("traffic_light", "rojo").order("due_date").limit(100),
    db.from("appointments").select("id, type, starts_at, leads(clients(name, phone))").eq("status", "solicitada").order("starts_at").limit(100),
    db.from("appointments").select("id, type, starts_at, address, users!appointments_assigned_to_fkey(full_name), leads(clients(name, phone))").eq("status", "programada").in("type", ["instalacion", "entrega"]).gte("starts_at", new Date().toISOString()).order("starts_at").limit(100),
    db.from("project_finance").select("code, name, client_name, client_phone, receivable").gt("receivable", 0).order("receivable", { ascending: false }).limit(100),
  ]);
  return {
    cotizaciones_sin_respuesta: unwrap(quotes).map((q) => ({ codigo: q.code, proyecto: q.projects?.name, cliente: q.projects?.leads?.clients, total: q.total, enviada: q.sent_at, vence: q.valid_until })),
    ordenes_atrasadas: unwrap(late).map((w) => ({ ot: w.work_order_code, proyecto: w.name, cliente: w.client_name, etapa: STAGE[w.stage!], entrega: w.due_date })),
    visitas_por_confirmar: unwrap(requests).map((a) => ({ id: a.id, tipo: APPOINTMENT[a.type], inicio_local: dateTime(a.starts_at), cliente: a.leads?.clients })),
    instalaciones_y_entregas: unwrap(installs).map((a) => ({ id: a.id, tipo: APPOINTMENT[a.type], inicio_local: dateTime(a.starts_at), direccion: a.address, responsable: a.users?.full_name, cliente: a.leads?.clients })),
    saldos_pendientes: unwrap(balances).map((b) => ({ proyecto: b.code, nombre: b.name, cliente: b.client_name, telefono: b.client_phone, saldo: b.receivable })),
  };
});
