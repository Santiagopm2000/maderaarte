import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { hasSupabase } from "./env";
import { errorText } from "./result";
import { serviceClient } from "./supabase/server";

export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
type Db = ReturnType<typeof serviceClient>;
const digest = (v: string) => createHash("sha256").update(v).digest();

/** Envuelve los endpoints de n8n: clave, validación y errores con el mismo formato. */
export function api<C>(handler: (request: Request, db: Db, context: C) => Promise<unknown>) {
  return async (request: Request, context: C) => {
    const key = process.env.N8N_API_KEY;
    const sent = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
    if (!key || key.length < 24 || !hasSupabase()) return NextResponse.json({ error: "La integración no está configurada" }, { status: 503 });
    if (!timingSafeEqual(digest(sent), digest(key))) return NextResponse.json({ error: "Clave no válida" }, { status: 401 });
    try {
      return NextResponse.json(await handler(request, serviceClient("Asistente de WhatsApp"), context));
    } catch (e) {
      if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
      if (e instanceof z.ZodError) return NextResponse.json({ error: "Datos no válidos", detalles: e.issues.map((i) => ({ campo: i.path.join("."), mensaje: i.message })) }, { status: 422 });
      if (e instanceof SyntaxError) return NextResponse.json({ error: "El cuerpo debe ser JSON válido" }, { status: 400 });
      console.error("[api]", e);
      return NextResponse.json({ error: "Error interno" }, { status: 500 });
    }
  };
}

/** Devuelve los datos o convierte el error de la base en una respuesta 409. */
export function unwrap<T>({ data, error }: { data: T; error: { code?: string; message: string } | null }): NonNullable<T> {
  if (error) throw new ApiError(409, errorText(error));
  return data as NonNullable<T>;
}
export const phoneKey = (v: string) => { const d = v.replace(/\D/g, ""); return /^3\d{9}$/.test(d) ? `57${d}` : d; };

/** La oportunidad debe ser del teléfono que escribe: evita consultar o cambiar datos de otro cliente. */
export async function ownLead(db: Db, id: string, phone: string) {
  const { data } = await db.from("leads").select("id, stage, clients!inner(phone)").eq("id", id).eq("clients.phone", phoneKey(phone)).maybeSingle();
  if (!data) throw new ApiError(404, "No se encontró esa oportunidad para ese teléfono");
  return data;
}
