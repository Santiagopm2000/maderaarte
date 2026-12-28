import { z } from "zod";

export type Result = { ok: boolean; message?: string; redirect?: string; id?: string } | null;

const CONSTRAINTS: Record<string, string> = {
  appointments_sin_cruces: "Esa persona ya tiene una cita en ese horario. Elige otra hora",
  clients_phone_key: "Ya existe un cliente con ese teléfono",
  clients_phone_check: "Escribe un teléfono válido, solo números",
  clients_email_check: "Escribe un correo válido",
  materials_name_tier_key: "Ya existe un material con ese nombre en la misma gama",
  leads_check: "Escribe el motivo por el que se perdió la oportunidad",
  work_orders_check: "La entrega no puede ser anterior al inicio",
  settings_check: "La jornada debe terminar después de la hora de inicio",
  users_email_key: "Ya existe una persona con ese correo",
};

/** Convierte un error de la base de datos en un mensaje que la persona pueda resolver. */
export function errorText(error: { code?: string; message: string }): string {
  if (error.code === "P0001") return error.message;
  if (error.code === "42501") return error.message.startsWith("No tienes") ? error.message : "No tienes permiso para realizar esta acción";
  for (const [key, text] of Object.entries(CONSTRAINTS)) if (error.message.includes(`"${key}"`)) return text;
  console.error("[db]", error.code, error.message);
  return "No se pudo guardar. Revisa los datos e intenta de nuevo";
}

export const fail = (message: string): Result => ({ ok: false, message });
export const invalid = (error: z.ZodError): Result => fail(error.issues[0]?.message ?? "Revisa los datos del formulario");
export const formData = (f: FormData) => Object.fromEntries([...f.entries()].map(([k, v]) => [k, v === "" ? undefined : v]));

z.config(z.locales.es());

export const f = {
  id: z.uuid("Elige una opción de la lista"),
  text: (label: string, max = 200) => z.string({ error: `Completa: ${label}` }).trim().min(2, `Completa: ${label}`).max(max, `${label}: máximo ${max} caracteres`),
  optional: (max = 2000) => z.string().trim().max(max, `Máximo ${max} caracteres`).optional(),
  phone: z.string({ error: "Escribe el teléfono" }).transform((v) => v.replace(/\D/g, "")).pipe(z.string().min(7, "El teléfono debe tener al menos 7 números").max(15, "El teléfono tiene demasiados números")),
  email: z.email("Escribe un correo válido").optional(),
  day: z.iso.date("Elige una fecha válida"),
  // Acepta 1.500.000 y 1500000
  money: z.string({ error: "Escribe el valor" }).transform((v) => Number(v.replace(/[^\d]/g, ""))).pipe(z.number().positive("El valor debe ser mayor que cero").max(1e11, "El valor es demasiado alto")),
  measures: z.string().optional().transform((v, ctx) => {
    try { return JSON.parse(v || "[]"); } catch { ctx.addIssue("Revisa las medidas"); return z.NEVER; }
  }).pipe(z.array(z.object({
    label: z.string().trim().min(1, "Escribe qué se midió en cada fila de medidas").max(80),
    width: z.number().positive().max(5000).nullable(), height: z.number().positive().max(5000).nullable(), depth: z.number().positive().max(5000).nullable(),
  }).refine((m) => m.width || m.height || m.depth, "Cada fila necesita al menos una medida")).max(40)),
};
export const furnitureType = z.enum(["cocina", "closet", "puerta", "bano", "estudio", "moldura", "personalizado"], "Elige el tipo de trabajo");
