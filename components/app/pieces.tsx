import type { Enums, Measure } from "@/lib/db";
import { measureText } from "@/lib/format";
import { STAGE, STAGES } from "@/lib/labels";
import type { Tone } from "../ui";

export const QUOTE_TONE: Record<Enums<"quote_status">, Tone> = { borrador: "plain", enviada: "info", aprobada: "ok", rechazada: "bad", vencida: "warn" };

export const MeasuresList = ({ items }: { items: Measure[] }) =>
  items.length ? (
    <ul className="space-y-1.5 text-sm">{items.map((m, i) => <li key={i}><b className="font-semibold">{m.label}</b><span className="num block text-slate">{measureText(m)}</span></li>)}</ul>
  ) : <p className="muted">Sin registrar</p>;

/** Barra de avance: un tramo por etapa. */
export function StageBar({ stage, on = "light" }: { stage: Enums<"production_stage">; on?: "light" | "navy" }) {
  const at = STAGES.indexOf(stage);
  return (
    <div role="img" aria-label={`Etapa ${at + 1} de ${STAGES.length}: ${STAGE[stage]}`} className="flex gap-1">
      {STAGES.map((s, i) => <span key={s} className={`h-2.5 flex-1 rounded-sm ${i <= at ? (on === "navy" ? "bg-cream" : "bg-navy") : on === "navy" ? "bg-navy-3" : "bg-line"}`} />)}
    </div>
  );
}
