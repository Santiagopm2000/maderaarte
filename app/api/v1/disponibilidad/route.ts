import { z } from "zod";
import { api, unwrap } from "@/lib/api";
import { addDays, dayKey, longDate, time } from "@/lib/format";
import { f } from "@/lib/result";

const query = z.object({ fecha: f.day.default(() => dayKey()), dias: z.coerce.number().int().min(1).max(14).default(5), duracion: z.coerce.number().int().min(15).max(540).default(60) });

export const GET = api(async (request, db) => {
  const q = query.parse(Object.fromEntries(new URL(request.url).searchParams));
  const days = await Promise.all(Array.from({ length: q.dias }, async (_, i) => {
    const day = addDays(q.fecha, i);
    const slots = unwrap(await db.rpc("available_slots", { p_date: day, p_minutes: q.duracion }));
    return { fecha: day, dia: longDate(day), horarios: slots.map((s) => ({ inicio: s.starts_at, hora: time(s.starts_at) })) };
  }));
  return { duracion_minutos: q.duracion, dias: days.filter((d) => d.horarios.length) };
});
