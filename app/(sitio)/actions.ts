"use server";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { hasSupabase } from "@/lib/env";
import { dispatchEvents } from "@/lib/events";
import { errorText, f, fail, formData, furnitureType, invalid, type Result } from "@/lib/result";
import { serviceClient } from "@/lib/supabase/server";

const schema = z.object({
  name: f.text("tu nombre", 160), phone: f.phone, email: f.email, city: f.optional(80),
  furniture_type: furnitureType, description: f.optional(1500),
});

export async function requestQuote(_: Result, form: FormData): Promise<Result> {
  const done: Result = { ok: true, message: "Recibimos tu solicitud. Te contactaremos para agendar la visita." };
  if (form.get("sitio_web")) return done; // Campo trampa para robots
  const data = schema.safeParse(formData(form));
  if (!data.success) return invalid(data.error);
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "sin-ip";
  const ipHash = createHash("sha256").update(`${ip}${process.env.SUPABASE_SECRET_KEY}`).digest("hex");
  if (!hasSupabase()) return fail("El formulario no está disponible por ahora. Intenta más tarde");
  const { error } = await serviceClient("Sitio web").rpc("register_prospect", { p: { ...data.data, source: "web" }, p_ip_hash: ipHash });
  if (error) return fail(errorText(error));
  after(dispatchEvents);
  return done;
}
