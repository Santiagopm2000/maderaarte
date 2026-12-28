"use server";
import { z } from "zod";
import { f, fail, formData, furnitureType, invalid, type Result } from "../result";
import { requireSession } from "../session";
import { finish } from "./core";

const clientFields = z.object({
  name: f.text("Nombre", 160), phone: f.phone, email: f.email, document: f.optional(40),
  address: f.optional(200), city: f.optional(80), notes: f.optional(),
});

export async function saveClient(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin", "comercial");
  const data = clientFields.extend({ id: f.id.optional() }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const { id, name, phone, ...rest } = data.data;
  const row = { name, phone, email: rest.email ?? null, document: rest.document ?? null, address: rest.address ?? null, city: rest.city ?? null, notes: rest.notes ?? null };
  if (id) {
    const { error } = await db.from("clients").update(row).eq("id", id);
    return finish(error, { message: "Cliente actualizado" });
  }
  const { data: created, error } = await db.from("clients").insert(row).select("id").single();
  return finish(error, { message: "Cliente creado", redirect: `/app/clientes/${created?.id}` });
}

const leadFields = z.object({
  furniture_type: furnitureType, description: f.optional(3000), site_address: f.optional(200),
  source: z.enum(["web", "whatsapp", "referido", "redes", "local", "otro"]).default("otro"),
  assigned_to: f.id.optional(), initial_measures: f.measures,
});

export async function createLead(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin", "comercial");
  const raw = formData(form);
  const lead = leadFields.safeParse(raw);
  if (!lead.success) return invalid(lead.error);
  let clientId = raw.client_id as string | undefined;
  if (!clientId) {
    const client = clientFields.safeParse(raw);
    if (!client.success) return invalid(client.error);
    const { data, error } = await db.from("clients").insert(client.data).select("id").single();
    if (error) return finish(error);
    clientId = data.id;
  }
  const { data, error } = await db.from("leads").insert({ ...lead.data, code: "", client_id: clientId }).select("id, code").single();
  return finish(error, { message: `Oportunidad ${data?.code} creada`, redirect: `/app/ventas/${data?.id}` });
}

export async function updateLead(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin", "comercial");
  const data = leadFields.extend({ id: f.id }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const { id, ...row } = data.data;
  const { error } = await db.from("leads").update({ ...row, description: row.description ?? "", site_address: row.site_address ?? null, assigned_to: row.assigned_to ?? null }).eq("id", id);
  return finish(error, { message: "Solicitud actualizada" });
}

const stages = z.enum(["nuevo", "contactado", "visita", "cotizado", "negociacion", "ganado", "perdido"]);
export async function moveLead(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin", "comercial");
  const data = z.object({ id: f.id, stage: stages, lost_reason: f.optional(300) }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const { id, stage, lost_reason } = data.data;
  if (stage === "perdido" && !lost_reason) return fail("Escribe el motivo por el que se perdió la oportunidad");
  const { error } = await db.from("leads").update({ stage, lost_reason: stage === "perdido" ? lost_reason : null }).eq("id", id);
  return finish(error, { message: "Etapa actualizada" });
}

export async function saveFinalMeasures(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin", "tecnico");
  const data = z.object({ id: f.id, measures: f.measures }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  if (!data.data.measures.length) return fail("Agrega al menos una medida");
  const { error } = await db.rpc("save_final_measures", { p_lead: data.data.id, p_measures: data.data.measures });
  return finish(error, { message: "Medidas definitivas guardadas" });
}

export async function regeneratePortal(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin", "comercial");
  const id = f.id.safeParse(form.get("id"));
  if (!id.success) return fail("No se encontró el cliente");
  const { error } = await db.rpc("regenerate_portal", { p_client: id.data });
  return finish(error, { message: "Enlace nuevo creado. El anterior ya no funciona" });
}

// ── Cotizaciones ──
const num = (label: string, max = 1e10) => z.coerce.number(`Revisa: ${label}`).min(0, `Revisa: ${label}`).max(max, `Revisa: ${label}`);
const size = z.number().positive().max(5000, "Las medidas van en centímetros, máximo 5.000").nullable();
const quoteSchema = z.object({
  tier: z.enum(["media", "premium"]), project_name: f.text("Nombre del proyecto", 160), scope: z.string().max(4000).default(""),
  margin_percent: num("margen", 94.99), tax_rate: num("IVA", 50), deposit_percent: z.union([z.literal(50), z.literal(60)]),
  delivery_days: z.number().int().min(1, "El plazo debe ser de al menos un día").max(365),
  items: z.array(z.object({
    kind: z.enum(["material", "herraje", "mano_obra", "transporte", "otro"]), material_id: f.id.nullable(),
    description: z.string().trim().min(1, "Cada ítem necesita una descripción").max(200),
    width_cm: size, height_cm: size, depth_cm: size,
    quantity: z.number("Revisa las cantidades").positive("Las cantidades deben ser mayores que cero").max(1e6),
    unit: z.enum(["m2", "ml", "lamina", "unidad", "juego", "hora", "dia"]), unit_cost: num("costo unitario"),
  })).min(1, "Agrega al menos un ítem a la cotización").max(150),
});

export async function saveQuote(input: { id: string | null; leadId: string; send: boolean; quote: unknown }): Promise<Result> {
  const { db } = await requireSession("admin", "comercial");
  const data = quoteSchema.safeParse(input.quote);
  const ids = z.object({ id: f.id.nullable(), leadId: f.id }).safeParse(input);
  if (!data.success) return invalid(data.error);
  if (!ids.success) return invalid(ids.error);
  const { data: id, error } = await db.rpc("save_quote", { p_quote: ids.data.id as string, p_lead: ids.data.leadId, p: data.data });
  if (error) return finish(error);
  if (ids.data.id) await db.from("projects").update({ name: data.data.project_name }).eq("lead_id", ids.data.leadId);
  if (input.send) {
    const sent = await db.rpc("send_quote", { p_quote: id });
    if (sent.error) return { ...finish(sent.error)!, id };
  }
  return finish(null, { id, message: input.send ? "Cotización enviada. Ya está en el enlace del cliente" : "Borrador guardado", redirect: `/app/cotizaciones/${id}` });
}

export async function quoteAction(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin", "comercial");
  const data = z.object({ id: f.id, do: z.enum(["enviar", "duplicar", "rechazar", "aprobar", "eliminar"]), name: f.optional(160), via: z.enum(["presencial", "whatsapp", "correo"]).optional() }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const { id, name, via } = data.data;
  switch (data.data.do) {
    case "enviar": return finish((await db.rpc("send_quote", { p_quote: id })).error, { message: "Cotización enviada. Ya está en el enlace del cliente" });
    case "rechazar": return finish((await db.rpc("reject_quote", { p_quote: id })).error, { message: "Cotización marcada como rechazada" });
    case "aprobar": return finish((await db.rpc("approve_quote", { p_quote: id, p_name: name ?? "", p_via: via ?? "presencial" })).error, { message: "Aprobación registrada. El contrato quedó listo para firma" });
    case "duplicar": {
      const { data: copy, error } = await db.rpc("duplicate_quote", { p_quote: id });
      return finish(error, { message: "Nueva versión creada como borrador", redirect: `/app/cotizaciones/${copy}` });
    }
    case "eliminar": {
      const { data: q } = await db.from("quotes").select("projects(lead_id)").eq("id", id).maybeSingle();
      return finish((await db.from("quotes").delete().eq("id", id)).error, { message: "Borrador eliminado", redirect: `/app/ventas/${q?.projects?.lead_id}` });
    }
  }
}

export async function cancelProject(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin");
  const data = z.object({ id: f.id, reason: f.text("Motivo", 300) }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  return finish((await db.rpc("cancel_project", { p_project: data.data.id, p_reason: data.data.reason })).error, { message: "Proyecto cancelado" });
}
