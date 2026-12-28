import { api, unwrap } from "@/lib/api";
import { FURNITURE } from "@/lib/labels";

const DAYS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

/** Datos vigentes para responder preguntas frecuentes sin inventar. */
export const GET = api(async (_, db) => {
  const s = unwrap(await db.from("settings").select("*").single());
  return {
    empresa: s.company_name, direccion: s.address || null, ciudad: s.city || null, telefono: s.phone || null, correo: s.email || null,
    horario: { dias: s.work_days.map((d) => DAYS[d - 1]), desde: s.workday_start.slice(0, 5), hasta: s.workday_end.slice(0, 5) },
    muebles: FURNITURE, gamas: ["Gama Media", "Gama Premium"],
    plazo_habitual_dias: s.delivery_days, vigencia_cotizacion_dias: s.quote_valid_days, anticipo: "50 % o 60 % según la cotización",
    proceso: ["Visita y medidas", "Cotización", "Aprobación y firma del contrato en el enlace privado", "Anticipo", "Fabricación", "Instalación y entrega"],
  };
});
