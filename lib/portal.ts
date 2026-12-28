import "server-only";
import { serviceClient } from "./supabase/server";

/** Resuelve el enlace privado. Todo lo que se consulta después se limita a este cliente. */
export async function portalAccess(token: string) {
  if (!/^[a-f0-9]{48}$/.test(token)) return null;
  const db = serviceClient("Cliente (enlace privado)");
  const { data } = await db.from("client_portals").select("client_id").eq("token", token).maybeSingle();
  return data ? { db, clientId: data.client_id } : null;
}
