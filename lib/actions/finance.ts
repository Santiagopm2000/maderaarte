"use server";
import { z } from "zod";
import { f, fail, formData, invalid, type Result } from "../result";
import { requireSession } from "../session";
import { finish } from "./core";

export async function createPayment(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin", "contabilidad");
  const data = z.object({
    project_id: f.id, kind: z.enum(["anticipo", "abono", "saldo"]), amount: f.money, paid_on: f.day,
    method: z.enum(["transferencia", "efectivo", "tarjeta", "cheque", "otro"]), reference: f.optional(100),
  }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const { data: row, error } = await db.from("payments").insert(data.data).select("id").single();
  return finish(error, { id: row?.id, message: "Pago registrado. Falta validarlo" });
}

export async function reviewPayment(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin", "contabilidad");
  const data = z.object({ id: f.id, do: z.enum(["validar", "rechazar"]), reason: f.optional(300) }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const { data: order, error } = await db.rpc("review_payment", { p_payment: data.data.id, p_approve: data.data.do === "validar", p_reason: data.data.reason });
  return finish(error, { message: data.data.do === "rechazar" ? "Pago rechazado" : order ? "Pago validado. Se generó la orden de trabajo" : "Pago validado" });
}

export async function createExpense(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin", "contabilidad");
  const data = z.object({
    project_id: f.id, category: z.enum(["material", "herraje", "mano_obra", "transporte", "otro"]),
    description: f.text("Descripción"), amount: f.money, spent_on: f.day, supplier: f.optional(120),
  }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const { data: row, error } = await db.from("expenses").insert(data.data).select("id").single();
  return finish(error, { id: row?.id, message: "Gasto registrado" });
}

export async function deleteExpense(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireSession("admin", "contabilidad");
  const id = f.id.safeParse(form.get("id"));
  if (!id.success) return fail("No se encontró el gasto");
  const { data: files } = await db.from("documents").select("storage_path").eq("expense_id", id.data);
  const { error } = await db.from("expenses").delete().eq("id", id.data);
  if (!error && files?.length) await db.storage.from("archivos").remove(files.map((x) => x.storage_path));
  return finish(error, { message: "Gasto eliminado" });
}
