import { after } from "next/server";
import { z } from "zod";
import { api, unwrap } from "@/lib/api";
import { dispatchEvents } from "@/lib/events";
import { f, furnitureType } from "@/lib/result";

const measure = z.number().positive().max(5000).nullish().transform((v) => v ?? null);
const body = z.object({
  nombre: f.text("nombre", 160), telefono: f.phone, correo: f.email, ciudad: f.optional(80), tipo_mueble: furnitureType, descripcion: f.optional(3000),
  origen: z.enum(["whatsapp", "web"]).default("whatsapp"),
  medidas: z.array(z.object({ nombre: z.string().trim().min(1).max(80), ancho: measure, alto: measure, fondo: measure })).max(40).default([]),
});

export const POST = api(async (request, db) => {
  const d = body.parse(await request.json());
  const lead = unwrap(await db.rpc("register_prospect", { p: {
    name: d.nombre, phone: d.telefono, email: d.correo, city: d.ciudad, furniture_type: d.tipo_mueble, description: d.descripcion, source: d.origen,
    initial_measures: d.medidas.map((m) => ({ label: m.nombre, width: m.ancho, height: m.alto, depth: m.fondo })),
  } }));
  after(dispatchEvents);
  return { oportunidad: lead };
});
