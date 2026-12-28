import type { Measure } from "./db";

export const TZ = "America/Bogota";
const cop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
export const money = (n: number | null | undefined) => cop.format(n ?? 0);
export const percent = (n: number | null | undefined) => (n == null ? "Sin dato" : `${n.toLocaleString("es-CO", { maximumFractionDigits: 1 })} %`);
export const number = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 2 });

// Las fechas sin hora (YYYY-MM-DD) se leen al mediodía UTC para que no cambien de día.
const toDate = (v: string | Date) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T17:00:00Z`) : new Date(v));
export const date = (v: string | Date | null | undefined) =>
  v ? new Intl.DateTimeFormat("es-CO", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" }).format(toDate(v)) : "Sin fecha";
export const longDate = (v: string | Date) =>
  new Intl.DateTimeFormat("es-CO", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(toDate(v));
export const time = (v: string | Date) =>
  new Intl.DateTimeFormat("es-CO", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(toDate(v));
export const dateTime = (v: string | Date) => `${date(v)}, ${time(v)}`;
export const dayKey = (v: string | Date = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(toDate(v));
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

export const measureText = (m: Pick<Measure, "width" | "height" | "depth">, unit?: string) =>
  [m.width && `${number(m.width)} ${unit === "ml" ? "largo" : "ancho"}`, m.height && `${number(m.height)} alto`, m.depth && `${number(m.depth)} fondo`].filter(Boolean).join(" × ") + " cm";
export const phoneText = (p: string) => (/^57\d{10}$/.test(p) ? `${p.slice(2, 5)} ${p.slice(5, 8)} ${p.slice(8)}` : p);
export const asMeasures = (v: unknown): Measure[] => (Array.isArray(v) ? (v as Measure[]) : []);
