import "server-only";
import { hasSupabase, missingEnv, siteWhatsapp } from "./env";
import { FURNITURE } from "./labels";
import { serviceClient } from "./supabase/server";

const DAYS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const WELCOME = "Hola, quiero información sobre un mueble a medida.";

export type Topic = { question: string; answer: string };

/** Datos públicos de la empresa. Si la base no responde, el sitio se muestra igual. */
export async function siteInfo() {
  if (!hasSupabase()) console.error("[configuración] Faltan variables:", missingEnv().join(", "));
  const { data: s } = hasSupabase() ? await serviceClient("Sitio web").from("settings").select("*").maybeSingle() : { data: null };
  const digits = (s?.whatsapp || siteWhatsapp()).replace(/\D/g, "");
  const whatsapp = /^3\d{9}$/.test(digits) ? `57${digits}` : digits || null;
  const address = [s?.address, s?.city].filter(Boolean).join(", ") || null;
  const days = (s?.work_days ?? []).map((d) => DAYS[d - 1]);
  const hours = s && days.length ? `Atendemos ${days.length > 1 ? `${days.slice(0, -1).join(", ")} y ${days.at(-1)}` : days[0]}, de ${s.workday_start.slice(0, 5)} a ${s.workday_end.slice(0, 5)}.` : null;
  const topics: Topic[] = [
    { question: "¿Cómo es el proceso?", answer: "Vamos a tu espacio y medimos. Con eso recibes una cotización detallada. Si la apruebas, firmas en línea, pagas el anticipo y empezamos a fabricar. Al final instalamos en la fecha acordada." },
    { question: "¿Qué muebles hacen?", answer: `${Object.values(FURNITURE).join(", ")}. Todo a la medida de tu espacio.` },
    { question: "¿Cuánto cuesta?", answer: "Depende de las medidas, los materiales y la gama. Un asesor te da el precio en una cotización después de la visita. Puedes pedirla en el formulario de esta página." },
    ...(hours ? [{ question: "¿Cuál es el horario?", answer: `${hours}${address ? ` Estamos en ${address}.` : ""}` }] : []),
  ];
  return { whatsapp, whatsappUrl: whatsapp && `https://wa.me/${whatsapp}?text=${encodeURIComponent(WELCOME)}`, email: s?.email || null, address, topics };
}
