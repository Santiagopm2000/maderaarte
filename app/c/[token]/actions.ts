"use server";
import { headers } from "next/headers";
import { z } from "zod";
import { finish } from "@/lib/actions/core";
import { portalAccess } from "@/lib/portal";
import { f, fail, formData, invalid, type Result } from "@/lib/result";

const expired: Result = { ok: false, message: "Este enlace ya no funciona. Pide uno nuevo a Mader Arte" };

export async function approveFromPortal(_: Result, form: FormData): Promise<Result> {
  const data = z.object({ token: z.string(), id: f.id, name: f.text("tu nombre completo", 160) }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const access = await portalAccess(data.data.token);
  if (!access) return expired;
  const { data: q } = await access.db.from("quotes").select("id, projects!inner(leads!inner(client_id))").eq("id", data.data.id).eq("projects.leads.client_id", access.clientId).maybeSingle();
  if (!q) return fail("No se encontró la cotización");
  const { error } = await access.db.rpc("approve_quote", { p_quote: q.id, p_name: data.data.name, p_via: "enlace" });
  return finish(error, { message: "Cotización aprobada. Ahora puedes firmar el contrato" });
}

export async function signFromPortal(_: Result, form: FormData): Promise<Result> {
  const data = z.object({
    token: z.string(), id: f.id, name: f.text("tu nombre completo", 160), document: z.string("Escribe tu número de documento").trim().min(5, "Escribe tu número de documento").max(40),
    accept: z.literal("on", "Marca la casilla para aceptar las condiciones"), signature: z.string("Dibuja tu firma en el recuadro").startsWith("data:image/png;base64,", "Dibuja tu firma en el recuadro").max(400000, "La firma es muy pesada. Bórrala y firma de nuevo"),
  }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const access = await portalAccess(data.data.token);
  if (!access) return expired;
  const { data: k } = await access.db.from("contracts").select("id, projects!inner(leads!inner(client_id))").eq("id", data.data.id).eq("projects.leads.client_id", access.clientId).maybeSingle();
  if (!k) return fail("No se encontró el contrato");
  const h = await headers();
  const { error } = await access.db.rpc("sign_contract", { p_contract: k.id, p_name: data.data.name, p_document: data.data.document, p_signature: data.data.signature, p_ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "", p_user_agent: h.get("user-agent") ?? "" });
  return finish(error, { message: "Contrato firmado" });
}
