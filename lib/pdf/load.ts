import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../db";
import { asMeasures } from "../format";
import { STAGE } from "../labels";
import { contractPdf, orderPdf, quotePdf, type Client, type Company, type ContractSnapshot } from "./documents";

type Db = SupabaseClient<Database>;
export type PdfKind = "cotizacion" | "contrato" | "ot";

async function company(db: Db): Promise<Company> {
  const { data: s } = await db.from("settings").select("*").single();
  return { nombre: s?.company_name ?? "Mader Arte", nit: s?.tax_id, direccion: s?.address, ciudad: s?.city, telefono: s?.phone, correo: s?.email };
}
const client = (c: { name: string; document?: string | null; phone: string; email?: string | null; address: string | null; city: string | null }, site: string | null): Client => ({ nombre: c.name, documento: c.document, telefono: c.phone, correo: c.email, direccion: site ?? c.address, ciudad: c.city });

/** Genera el PDF desde los datos vigentes. `db` define qué puede ver quien lo pide. */
export async function buildPdf(db: Db, kind: PdfKind, id: string): Promise<{ name: string; body: Buffer; clientId: string } | null> {
  if (kind === "cotizacion") {
    const { data: q } = await db.from("quotes").select("*, quote_items(*), projects(name, leads(furniture_type, site_address, client_id, clients(*)))").eq("id", id).order("position", { referencedTable: "quote_items" }).maybeSingle();
    const lead = q?.projects?.leads;
    if (!q?.projects || !lead?.clients) return null;
    return { name: q.code, clientId: lead.client_id, body: await quotePdf({
      company: await company(db), client: client(lead.clients, lead.site_address), project: q.projects.name, type: lead.furniture_type, code: q.code, issued: q.created_at, validUntil: q.valid_until,
      draft: q.status === "borrador", tier: q.tier, scope: q.scope, days: q.delivery_days,
      items: q.quote_items.filter((i) => i.kind === "material" || i.kind === "herraje").map((i) => ({ descripcion: i.description, ancho: i.width_cm, alto: i.height_cm, fondo: i.depth_cm, cantidad: i.quantity, unidad: i.unit })),
      values: { subtotal: q.subtotal, iva_porcentaje: q.tax_rate, iva: q.tax_amount, total: q.total, anticipo_porcentaje: q.deposit_percent, anticipo: q.deposit_amount, saldo: q.balance_amount },
    }) };
  }
  if (kind === "contrato") {
    const { data: k } = await db.from("contracts").select("*, projects(leads(client_id))").eq("id", id).maybeSingle();
    if (!k?.projects?.leads) return null;
    const sign = k.status === "firmado" ? { name: k.signer_name!, document: k.signer_document!, image: k.signature_image!, at: k.signed_at!, ip: k.signer_ip } : null;
    return { name: k.code, clientId: k.projects.leads.client_id, body: await contractPdf(k.snapshot as unknown as ContractSnapshot, k.content_hash, sign) };
  }
  const { data: w } = await db.from("work_orders").select("*, users(full_name), projects(name, lead_id, leads(client_id, furniture_type, description, site_address, final_measures, clients(name, phone, address, city)))").eq("id", id).maybeSingle();
  const lead = w?.projects?.leads;
  if (!w?.projects || !lead?.clients) return null;
  const [{ data: items }, { data: docs }, { data: quote }, own] = await Promise.all([
    db.rpc("work_order_items", { p_work_order: id }),
    db.from("documents").select("name, storage_path, mime_type, kind").eq("lead_id", w.projects.lead_id).in("kind", ["foto", "plano"]).order("created_at").limit(20),
    db.from("quotes").select("cost_total").eq("id", w.quote_id).maybeSingle(), company(db),
  ]);
  const pictures = (docs ?? []).filter((d) => /^image\/(jpeg|png)$/.test(d.mime_type)).slice(0, 6);
  const photos = (await Promise.all(pictures.map(async (d) => {
    const { data } = await db.storage.from("archivos").download(d.storage_path);
    return data ? { name: d.name, src: `data:${d.mime_type};base64,${Buffer.from(await data.arrayBuffer()).toString("base64")}` } : null;
  }))).filter((p) => p !== null);
  return { name: w.code, clientId: lead.client_id, body: await orderPdf({
    company: own, client: client(lead.clients, lead.site_address), project: w.projects.name, type: lead.furniture_type, code: w.code, responsible: w.users?.full_name ?? null, start: w.start_date, due: w.due_date, stage: STAGE[w.stage],
    measures: asMeasures(lead.final_measures), items: (items ?? []).map((i) => ({ descripcion: i.description, ancho: i.width_cm, alto: i.height_cm, fondo: i.depth_cm, cantidad: i.quantity, unidad: i.unit })),
    notes: w.notes, request: lead.description, cost: quote?.cost_total ?? null, photos, plans: (docs ?? []).filter((d) => d.kind === "plano").map((d) => d.name),
  }) };
}

export const pdfResponse = (pdf: { name: string; body: Buffer }) =>
  new Response(new Uint8Array(pdf.body), { headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="${pdf.name}.pdf"`, "cache-control": "private, no-store" } });
