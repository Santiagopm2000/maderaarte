"use server";
import { z } from "zod";
import { dayKey } from "../format";
import { f, fail, formData, invalid, type Result } from "../result";
import { requireSession } from "../session";
import { finish } from "./core";

const appointmentType = z.enum(["visita", "medicion", "instalacion", "entrega"], "Elige el tipo de cita");

/** Horarios libres de una persona para un día. */
export async function getSlots(day: string, minutes: number, userId: string, ignore?: string) {
  const { db } = await requireSession("admin", "comercial", "tecnico");
  if (!f.day.safeParse(day).success || !f.id.safeParse(userId).success) return [];
  const { data, error } = await db.rpc("available_slots", { p_date: day, p_minutes: minutes, p_user: userId, p_ignore: ignore });
  if (error) throw new Error("No se pudieron consultar los horarios");
  return data.map((s) => s.starts_at);
}

export async function saveAppointment(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin", "comercial", "tecnico");
  const data = z.object({
    id: f.id.optional(), lead_id: f.id, type: appointmentType, assigned_to: f.id,
    starts_at: z.iso.datetime({ offset: true, error: "Elige un horario disponible" }), minutes: z.coerce.number().int().min(15).max(720),
    address: f.optional(200), notes: f.optional(1000),
  }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const { id, minutes, lead_id, ...rest } = data.data;
  const row = { ...rest, address: rest.address ?? null, notes: rest.notes ?? null, status: "programada" as const, ends_at: new Date(Date.parse(rest.starts_at) + minutes * 6e4).toISOString() };
  const { error } = id ? await db.from("appointments").update(row).eq("id", id) : await db.from("appointments").insert({ ...row, lead_id });
  return finish(error, { message: "Cita programada", redirect: `/app/agenda?dia=${dayKey(rest.starts_at)}` });
}

export async function appointmentStatus(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin", "comercial", "tecnico");
  const data = z.object({ id: f.id, status: z.enum(["en_curso", "completada", "cancelada"]), result_note: f.optional(1000) }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const { id, status, result_note } = data.data;
  const { error } = await db.from("appointments").update({ status, ...(result_note ? { result_note } : {}) }).eq("id", id);
  return finish(error, { message: { en_curso: "Llegada registrada", completada: "Cita finalizada", cancelada: "Cita cancelada" }[status] });
}

export async function updateWorkOrder(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin");
  const data = z.object({ id: f.id, responsible_id: f.id.optional(), start_date: f.day, due_date: f.day, notes: f.optional(3000) }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const { id, ...row } = data.data;
  const { error } = await db.from("work_orders").update({ ...row, responsible_id: row.responsible_id ?? null, notes: row.notes ?? "" }).eq("id", id);
  return finish(error, { message: "Orden de trabajo actualizada" });
}

export async function setStage(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin", "tecnico");
  const data = z.object({ id: f.id, stage: z.enum(["pendiente", "corte", "armado", "acabados", "listo_instalacion", "instalacion", "entregado"]), note: f.optional(500) }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const { data: stageId, error } = await db.rpc("set_production_stage", { p_work_order: data.data.id, p_stage: data.data.stage, p_note: data.data.note });
  return finish(error, { message: "Etapa actualizada", id: stageId ?? undefined });
}

const kinds = ["foto", "plano", "evidencia", "comprobante", "audio", "otro"] as const;
/** Registra un archivo que el navegador ya subió al almacenamiento privado. */
export async function registerDocument(input: { leadId: string; kind: string; name: string; path: string; mime: string; size: number; stageId?: string; paymentId?: string; expenseId?: string; visible?: boolean }): Promise<Result> {
  const { db } = await requireSession();
  const data = z.object({
    leadId: f.id, kind: z.enum(kinds), name: z.string().min(1).max(200), path: z.string().max(400), mime: z.string().max(100), size: z.number().positive(),
    stageId: f.id.optional(), paymentId: f.id.optional(), expenseId: f.id.optional(), visible: z.boolean().default(false),
  }).refine((d) => d.path.startsWith(`${d.kind}/`)).safeParse(input);
  if (!data.success) return fail("No se pudo registrar el archivo");
  const d = data.data;
  const { error } = await db.from("documents").insert({
    lead_id: d.leadId, kind: d.kind, name: d.name, storage_path: d.path, mime_type: d.mime, size_bytes: d.size,
    production_stage_id: d.stageId, payment_id: d.paymentId, expense_id: d.expenseId, visible_to_client: d.visible,
  });
  return finish(error, { message: "Archivo guardado" });
}

export async function documentAction(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin", "comercial", "tecnico");
  const data = z.object({ id: f.id, do: z.enum(["mostrar", "ocultar", "eliminar"]) }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const { id } = data.data;
  if (data.data.do !== "eliminar") {
    const visible = data.data.do === "mostrar";
    return finish((await db.from("documents").update({ visible_to_client: visible }).eq("id", id)).error, { message: visible ? "El cliente ya puede verlo" : "Oculto para el cliente" });
  }
  const { data: gone, error } = await db.from("documents").delete().eq("id", id).select("storage_path").maybeSingle();
  if (error) return finish(error);
  if (!gone) return fail("Solo quien subió el archivo o el administrador puede eliminarlo");
  await db.storage.from("archivos").remove([gone.storage_path]);
  return finish(null, { message: "Archivo eliminado" });
}
