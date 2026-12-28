"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, formData, invalid, type Result } from "@/lib/result";
import { userClient } from "@/lib/supabase/server";

export async function signIn(_: Result, form: FormData): Promise<Result> {
  const data = z.object({ email: z.email("Escribe un correo válido"), password: z.string("Escribe tu contraseña").min(1), ir: z.string().optional() }).safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const db = await userClient();
  const { data: auth, error } = await db.auth.signInWithPassword({ email: data.data.email, password: data.data.password });
  if (error) return fail(error.status === 429 ? "Demasiados intentos. Espera un minuto" : "El correo o la contraseña no coinciden");
  const { data: user } = await db.from("users").select("active").eq("id", auth.user.id).maybeSingle();
  if (!user?.active) {
    await db.auth.signOut();
    return fail("Tu cuenta no está activa. Habla con el administrador");
  }
  redirect(data.data.ir?.startsWith("/app") ? data.data.ir : "/app");
}

export async function signOut() {
  await (await userClient()).auth.signOut();
  redirect("/ingresar");
}
