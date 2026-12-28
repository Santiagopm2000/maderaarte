import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { userClient } from "./supabase/server";
import type { Role } from "./db";

export const getSession = cache(async () => {
  const db = await userClient();
  const { data } = await db.auth.getUser();
  if (!data.user) return null;
  const { data: user } = await db.from("users").select("*").eq("id", data.user.id).maybeSingle();
  if (!user?.active) return null;
  return { db, user };
});

/** Exige sesión activa y, si se indica, uno de los roles. */
export async function requireSession(...roles: Role[]) {
  const session = await getSession();
  if (!session) redirect("/ingresar?motivo=sesion");
  if (roles.length && !roles.includes(session.user.role)) redirect("/app?motivo=permiso");
  return session;
}
