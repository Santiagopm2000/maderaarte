"use client";
import { useEffect, useState } from "react";
import { getSlots } from "@/lib/actions/operations";
import { APPOINTMENT, ROLE } from "@/lib/labels";
import type { Enums, Role } from "@/lib/db";
import { dayKey, time } from "@/lib/format";

const MINUTES: Record<Enums<"appointment_type">, number> = { visita: 60, medicion: 90, instalacion: 480, entrega: 60 };
const DURATION: [number, string][] = [[30, "30 minutos"], [60, "1 hora"], [90, "1 hora y media"], [120, "2 horas"], [180, "3 horas"], [240, "4 horas"], [480, "8 horas"], [540, "9 horas"]];

/** Tipo, responsable, día y hora. Solo ofrece horarios que la base de datos confirma como libres. */
export function SlotPicker({ team, initial }: { team: { id: string; full_name: string; role: Role }[]; initial: { id?: string; type: Enums<"appointment_type">; assigned_to?: string | null; starts_at?: string; minutes?: number } }) {
  const [type, setType] = useState(initial.type);
  const [who, setWho] = useState(initial.assigned_to ?? "");
  const [minutes, setMinutes] = useState(initial.minutes ?? MINUTES[initial.type]);
  const [day, setDay] = useState(initial.starts_at && Date.parse(initial.starts_at) > Date.now() ? dayKey(initial.starts_at) : "");
  const [slots, setSlots] = useState<string[] | null>(null);
  const [slot, setSlot] = useState("");
  const [error, setError] = useState(false);
  const today = dayKey();
  useEffect(() => {
    setSlots(null); setSlot(""); setError(false);
    if (!who || !day) return;
    let live = true;
    getSlots(day, minutes, who, initial.id).then((s) => {
      if (!live) return;
      setSlots(s);
      const current = s.find((x) => initial.starts_at && Date.parse(x) === Date.parse(initial.starts_at));
      if (current) setSlot(current);
    }, () => live && setError(true));
    return () => { live = false; };
  }, [who, day, minutes, initial.id, initial.starts_at]);
  const durations = DURATION.some(([m]) => m === minutes) ? DURATION : [...DURATION, [minutes, `${minutes} minutos`] as [number, string]];
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <label><span className="label">Tipo de cita</span><select name="type" className="input" value={type} onChange={(e) => { const t = e.target.value as typeof type; setType(t); setMinutes(MINUTES[t]); }}>{Object.entries(APPOINTMENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label><span className="label">Responsable</span><select name="assigned_to" required className="input" value={who} onChange={(e) => setWho(e.target.value)}><option value="" disabled>Elige una persona</option>{team.map((t) => <option key={t.id} value={t.id}>{t.full_name} ({ROLE[t.role]})</option>)}</select></label>
        <label><span className="label">Duración</span><select name="minutes" className="input" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>{durations.map(([m, l]) => <option key={m} value={m}>{l}</option>)}</select></label>
        <label><span className="label">Día</span><input type="date" required min={today} className="input" value={day} onChange={(e) => setDay(e.target.value)} /></label>
      </div>
      <fieldset><legend className="label">Horarios disponibles</legend>
        {!who || !day ? <p className="muted">Elige responsable y día para ver las horas libres.</p>
          : error ? <p className="text-sm font-medium text-bad">No se pudieron consultar los horarios. Cambia el día para intentar de nuevo.</p>
          : !slots ? <p className="muted">Consultando…</p>
          : !slots.length ? <p className="muted">No hay espacio para esa duración ese día. Prueba con otra fecha u otra persona.</p>
          : <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{slots.map((s) => (
              <label key={s} className="num grid min-h-11 cursor-pointer place-items-center rounded-lg border border-navy/25 bg-white text-sm font-medium has-checked:border-navy has-checked:bg-navy has-checked:text-cream has-focus-visible:outline-3">
                <input type="radio" name="starts_at" value={s} checked={slot === s} onChange={() => setSlot(s)} className="sr-only" />{time(s)}</label>
            ))}</div>}
      </fieldset>
    </>
  );
}
