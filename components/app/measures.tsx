"use client";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import type { Measure } from "@/lib/db";

type Draft = { label: string; width: string; height: string; depth: string };
const empty: Draft = { label: "", width: "", height: "", depth: "" };
const num = (v: string) => { const n = Number(v.replace(",", ".")); return v.trim() && Number.isFinite(n) ? n : null; };

export function MeasuresField({ name, initial = [] }: { name: string; initial?: Measure[] }) {
  const [rows, setRows] = useState<Draft[]>(initial.length ? initial.map((m) => ({ label: m.label, width: `${m.width ?? ""}`, height: `${m.height ?? ""}`, depth: `${m.depth ?? ""}` })) : [empty]);
  const set = (i: number, patch: Partial<Draft>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const value = rows.filter((r) => Object.values(r).some((v) => v.trim())).map((r) => ({ label: r.label, width: num(r.width), height: num(r.height), depth: num(r.depth) }));
  return (
    <fieldset>
      <legend className="label">Medidas en centímetros</legend>
      <input type="hidden" name={name} value={JSON.stringify(value)} />
      <div className="space-y-3">
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-[1fr_1fr_1fr_2.75rem] gap-2 sm:grid-cols-[2fr_1fr_1fr_1fr_2.75rem]">
            <input aria-label={`Qué se midió, fila ${i + 1}`} placeholder="Ej.: muro principal" value={r.label} onChange={(e) => set(i, { label: e.target.value })} className="input col-span-4 sm:col-span-1" />
            {(["width", "height", "depth"] as const).map((k) => (
              <input key={k} inputMode="decimal" aria-label={`${{ width: "Ancho", height: "Alto", depth: "Fondo" }[k]}, fila ${i + 1}`} placeholder={{ width: "Ancho", height: "Alto", depth: "Fondo" }[k]} value={r[k]} onChange={(e) => set(i, { [k]: e.target.value })} className="input num" />
            ))}
            <button type="button" aria-label={`Quitar fila ${i + 1}`} onClick={() => setRows(rows.length > 1 ? rows.filter((_, j) => j !== i) : [empty])} className="grid min-h-11 place-items-center rounded-lg text-slate hover:bg-cream"><X size={18} /></button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setRows([...rows, empty])} className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold"><Plus size={16} />Agregar medida</button>
    </fieldset>
  );
}
