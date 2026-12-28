"use server";
import { z } from "zod";
import { dispatchEvents } from "../events";
import { f, fail, formData, invalid, type Result } from "../result";
import { requireSession } from "../session";
import { serviceClient } from "../supabase/server";
import { finish } from "./core";

const role = z.enum(["admin", "comercial", "tecnico", "contabilidad"]);
const password = z.string("Escribe una contraseña").min(10, "La contraseña debe tener al menos 10 caracteres").max(72);

export async function createUser(_: Result, form: FormData): Promise<Result> {
  const { user } = await requireSession("admin");
  const data = z.object({ full_name: f.text("Nombre", 120), email: z.email("Escribe un correo válido"), phone: f.phone.optional(), role, password }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const { password: pass, ...profile } = data.data;
  const service = serviceClient(user.full_name);
  const { data: auth, error } = await service.auth.admin.createUser({ email: profile.email, password: pass, email_confirm: true });
  if (error) return fail(error.code === "email_exists" ? "Ya existe una persona con ese correo" : "No se pudo crear la cuenta. Revisa el correo y la contraseña");
  const created = await service.from("users").insert({ ...profile, id: auth.user.id });
  if (created.error) await service.auth.admin.deleteUser(auth.user.id);
  return finish(created.error, { message: `Cuenta creada para ${profile.full_name}` });
}

export async function updateUser(_: Result, form: FormData): Promise<Result> {
  const { db, user } = await requireSession("admin");
  const data = z.object({ id: f.id, full_name: f.text("Nombre", 120), phone: f.phone.optional(), role, active: z.literal("on").optional(), password: password.optional() }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const { id, password: pass, active, ...row } = data.data;
  const { error } = await db.from("users").update({ ...row, phone: row.phone ?? null, active: !!active }).eq("id", id);
  if (error) return finish(error);
  if (pass) {
    const changed = await serviceClient(user.full_name).auth.admin.updateUserById(id, { password: pass });
    if (changed.error) return fail("Se guardaron los datos, pero no la contraseña. Prueba con una más segura");
  }
  return finish(null, { message: "Cuenta actualizada" });
}

export async function saveMaterial(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin");
  const data = z.object({
    id: f.id.optional(), name: f.text("Nombre", 160), kind: z.enum(["material", "herraje"]), tier: z.enum(["media", "premium"]),
    unit: z.enum(["m2", "ml", "lamina", "unidad", "juego", "hora", "dia"]), unit_cost: f.money, supplier: f.optional(120), active: z.literal("on").optional(),
  }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const { id, active, supplier, ...row } = data.data;
  const { error } = id
    ? await db.from("materials").update({ ...row, supplier: supplier ?? null, active: !!active }).eq("id", id)
    : await db.from("materials").insert({ ...row, supplier });
  return finish(error, { message: id ? "Material actualizado" : "Material agregado" });
}

const n = (label: string, min: number, max: number) => z.coerce.number(`Revisa: ${label}`).min(min, `${label}: mínimo ${min}`).max(max, `${label}: máximo ${max}`);
export async function saveSettings(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin");
  const days = form.getAll("work_days").map(Number);
  const raw = formData(form);
  delete raw.work_days;
  const hour = z.string().regex(/^\d{2}:\d{2}/, "Elige la hora de la jornada");
  const data = z.object({
    company_name: f.text("Nombre de la empresa", 120), tax_id: f.optional(40), address: f.optional(200), city: f.optional(80), phone: f.optional(40), email: f.email,
    whatsapp: f.phone.transform((v) => (/^3\d{9}$/.test(v) ? `57${v}` : v)).optional(),
    margin_media: n("Margen Gama Media", 0, 94), margin_premium: n("Margen Gama Premium", 0, 94), tax_rate: n("IVA", 0, 50),
    quote_valid_days: n("Vigencia", 1, 180), delivery_days: n("Plazo de entrega", 1, 365), warning_days: n("Días de aviso", 0, 60), reminder_hours: n("Recordatorio", 1, 168),
    workday_start: hour, workday_end: hour, contract_terms: z.string("Escribe las condiciones del contrato").min(50, "Las condiciones del contrato están muy cortas").max(20000),
  }).safeParse(raw);
  if (!data.success) return invalid(data.error);
  if (!days.length) return fail("Elige al menos un día de trabajo");
  const d = data.data;
  const { error } = await db.from("settings").update({ ...d, tax_id: d.tax_id ?? "", address: d.address ?? "", city: d.city ?? "", phone: d.phone ?? "", whatsapp: d.whatsapp ?? "", email: d.email ?? "", work_days: days }).eq("id", true);
  return finish(error, { message: "Configuración guardada" });
}

export async function retryEvents(): Promise<Result> {
  await requireSession("admin");
  const service = serviceClient("Sistema");
  await service.from("outbox_events").update({ next_attempt_at: new Date().toISOString(), attempts: 0 }).is("delivered_at", null);
  const r = await dispatchEvents();
  if (!r.configurado) return fail("Falta configurar la dirección del webhook de n8n en el servidor");
  return r.fallidos ? fail(`Se enviaron ${r.enviados} y fallaron ${r.fallidos}. Revisa que el flujo de n8n esté activo`) : finish(null, { message: `Se enviaron ${r.enviados} avisos` });
}
