"use client";
import { Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveQuote } from "@/lib/actions/sales";
import type { Row } from "@/lib/db";
import { money } from "@/lib/format";
import { COST_KIND, TIER, UNIT } from "@/lib/labels";
import { lineCost, totals, type Item } from "@/lib/quote-math";
import { toast } from "../toast";

type Material = Pick<Row<"materials">, "id" | "name" | "kind" | "tier" | "unit" | "unit_cost">;
type Draft = Omit<Item, "width_cm" | "height_cm" | "depth_cm" | "quantity" | "unit_cost"> & { width_cm: string; height_cm: string; depth_cm: string; quantity: string; unit_cost: string; key: number };
export type QuoteInitial = { tier: "media" | "premium"; project_name: string; scope: string; margin_percent: number; tax_rate: number; deposit_percent: number; delivery_days: number; items: Item[] };

const parse = (v: string) => { const n = Number(v.replace(",", ".")); return v.trim() && Number.isFinite(n) ? n : null; };
const toItem = (d: Draft): Item => ({ kind: d.kind, material_id: d.material_id, description: d.description, unit: d.unit, width_cm: parse(d.width_cm), height_cm: parse(d.height_cm), depth_cm: parse(d.depth_cm), quantity: parse(d.quantity) ?? 0, unit_cost: parse(d.unit_cost) ?? 0 });
let seq = 0;
const toDraft = (i: Item): Draft => ({ ...i, width_cm: `${i.width_cm ?? ""}`, height_cm: `${i.height_cm ?? ""}`, depth_cm: `${i.depth_cm ?? ""}`, quantity: `${i.quantity}`, unit_cost: `${i.unit_cost}`, key: ++seq });

export function QuoteEditor({ id, leadId, initial, materials, margins }: { id: string | null; leadId: string; initial: QuoteInitial; materials: Material[]; margins: Record<"media" | "premium", number> }) {
  const [head, setHead] = useState({ ...initial, margin: `${initial.margin_percent}`, tax: `${initial.tax_rate}`, days: `${initial.delivery_days}` });
  const [rows, setRows] = useState<Draft[]>(() => initial.items.map(toDraft));
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const router = useRouter();
  const items = rows.map(toItem);
  const t = totals(items, parse(head.margin) ?? 0, parse(head.tax) ?? 0, head.deposit_percent);
  const catalog = materials.filter((m) => m.tier === head.tier);
  const patch = (key: number, p: Partial<Draft>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...p } : r)));

  const addMaterial = (mid: string) => {
    const m = materials.find((x) => x.id === mid);
    if (m) setRows([...rows, toDraft({ kind: m.kind, material_id: m.id, description: m.name, width_cm: null, height_cm: null, depth_cm: null, quantity: 1, unit: m.unit, unit_cost: m.unit_cost })]);
  };
  const add = (kind: "mano_obra" | "transporte" | "otro") =>
    setRows([...rows, toDraft({ kind, material_id: null, description: { mano_obra: "Fabricación e instalación", transporte: "Transporte a obra", otro: "" }[kind], width_cm: null, height_cm: null, depth_cm: null, quantity: 1, unit: kind === "mano_obra" ? "dia" : "unidad", unit_cost: 0 })]);

  const changeTier = (tier: "media" | "premium") => {
    if (tier === head.tier) return;
    // Los materiales son de una sola gama; mano de obra y transporte se conservan.
    if (rows.some((r) => r.material_id)) toast(`Agrega los materiales de ${TIER[tier]}. Se conservaron mano de obra y transporte`);
    setRows(rows.filter((r) => !r.material_id));
    setHead({ ...head, tier, margin: `${margins[tier]}` });
  };

  const save = (send: boolean) => start(async () => {
    setError(undefined);
    try {
      const r = await saveQuote({ id, leadId, send, quote: { tier: head.tier, project_name: head.project_name, scope: head.scope, margin_percent: parse(head.margin) ?? -1, tax_rate: parse(head.tax) ?? -1, deposit_percent: head.deposit_percent, delivery_days: parse(head.days) ?? 0, items } });
      if (!r?.ok) { setError(r?.message); if (r?.id && !id) router.replace(`/app/cotizaciones/${r.id}`); return; }
      toast(r.message ?? "Guardado");
      router.push(r.redirect!);
      router.refresh();
    } catch { setError("No hay conexión. Tus cambios siguen aquí: intenta guardar de nuevo"); }
  });

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-4">
        <div className="panel space-y-4 p-4 sm:p-6">
          <label className="block"><span className="label">Nombre del proyecto</span><input className="input" value={head.project_name} maxLength={160} onChange={(e) => setHead({ ...head, project_name: e.target.value })} /></label>
          <fieldset><legend className="label">Gama de materiales</legend>
            <div className="grid grid-cols-2 gap-2">{(["media", "premium"] as const).map((k) => (
              <button key={k} type="button" aria-pressed={head.tier === k} onClick={() => changeTier(k)} className={`min-h-12 rounded-lg border text-sm font-semibold ${head.tier === k ? "border-navy bg-navy text-cream" : "border-navy/25 bg-white"}`}>{TIER[k]}</button>
            ))}</div>
          </fieldset>
          <label className="block"><span className="label">Qué incluye</span><textarea rows={3} maxLength={4000} className="input" value={head.scope} onChange={(e) => setHead({ ...head, scope: e.target.value })} placeholder="Describe el mueble, los acabados y lo que no está incluido. El cliente lo ve en la cotización." /></label>
        </div>

        <div className="panel p-4 sm:p-6">
          <h2 className="subtitle mb-1">Materiales, mano de obra y otros costos</h2>
          <p className="muted mb-4">Medidas en centímetros. Lo que se cobra por m² usa ancho por alto; por metro lineal usa el largo. En un marco de moldura, el largo es la suma de sus cuatro lados.</p>
          <ul className="space-y-3">
            {rows.map((r, n) => (
              <li key={r.key} className="rounded-lg border border-line p-3">
                <div className="flex items-start gap-2">
                  <label className="min-w-0 flex-1"><span className="mb-1 block text-xs font-medium text-slate">{COST_KIND[r.kind]}</span>
                    <input className="input" aria-label={`Descripción del ítem ${n + 1}`} value={r.description} maxLength={200} onChange={(e) => patch(r.key, { description: e.target.value })} /></label>
                  <button type="button" aria-label={`Quitar ${r.description || "ítem"}`} onClick={() => setRows(rows.filter((x) => x.key !== r.key))} className="mt-5 grid size-11 shrink-0 place-items-center rounded-lg text-slate hover:bg-cream"><X size={18} /></button>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {(r.kind === "material" || r.kind === "herraje") && (["width_cm", "height_cm", "depth_cm"] as const).map((k) => (
                    <label key={k}><span className="mb-1 block text-xs text-slate">{k === "width_cm" ? (r.unit === "ml" ? "Largo" : "Ancho") : k === "height_cm" ? "Alto" : "Fondo"}</span><input inputMode="decimal" className="input num" value={r[k]} onChange={(e) => patch(r.key, { [k]: e.target.value })} /></label>
                  ))}
                  <label><span className="mb-1 block text-xs text-slate">Cantidad</span><input inputMode="decimal" className="input num" value={r.quantity} onChange={(e) => patch(r.key, { quantity: e.target.value })} /></label>
                  <label><span className="mb-1 block text-xs text-slate">Unidad</span>
                    {r.material_id ? <span className="flex min-h-11 items-center text-sm">{UNIT[r.unit]}</span> : <select className="input" value={r.unit} onChange={(e) => patch(r.key, { unit: e.target.value as Draft["unit"] })}>{(["unidad", "hora", "dia"] as const).map((u) => <option key={u} value={u}>{UNIT[u]}</option>)}</select>}</label>
                  <label><span className="mb-1 block text-xs text-slate">Costo unitario</span><input inputMode="numeric" className="input num" value={r.unit_cost} onChange={(e) => patch(r.key, { unit_cost: e.target.value })} /></label>
                </div>
                <p className="num mt-2 text-right text-sm font-semibold">{money(lineCost(toItem(r)))}</p>
              </li>
            ))}
          </ul>
          {!rows.length && <p className="muted mb-3">Empieza por el material principal.</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <select aria-label="Agregar material o herraje" className="input w-full sm:w-72" value="" onChange={(e) => addMaterial(e.target.value)}>
              <option value="">Agregar material o herraje</option>
              {(["material", "herraje"] as const).map((k) => <optgroup key={k} label={k === "material" ? "Materiales" : "Herrajes"}>{catalog.filter((m) => m.kind === k).map((m) => <option key={m.id} value={m.id}>{m.name} ({money(m.unit_cost)} / {UNIT[m.unit]})</option>)}</optgroup>)}
            </select>
            {(["mano_obra", "transporte", "otro"] as const).map((k) => <button key={k} type="button" className="btn-plain" onClick={() => add(k)}><Plus size={16} />{COST_KIND[k]}</button>)}
          </div>
        </div>
      </div>

      <div className="space-y-4 xl:sticky xl:top-20">
        <div className="panel space-y-3 p-4 sm:p-6">
          <div className="grid grid-cols-2 gap-3">
            <label><span className="label">Margen %</span><input inputMode="decimal" className="input num" value={head.margin} onChange={(e) => setHead({ ...head, margin: e.target.value })} /></label>
            <label><span className="label">IVA %</span><input inputMode="decimal" className="input num" value={head.tax} onChange={(e) => setHead({ ...head, tax: e.target.value })} /></label>
            <label><span className="label">Anticipo</span><select className="input" value={head.deposit_percent} onChange={(e) => setHead({ ...head, deposit_percent: Number(e.target.value) })}><option value={50}>50 %</option><option value={60}>60 %</option></select></label>
            <label><span className="label">Entrega, días</span><input inputMode="numeric" className="input num" value={head.days} onChange={(e) => setHead({ ...head, days: e.target.value })} /></label>
          </div>
          <dl className="num space-y-1.5 border-t border-line pt-3 text-sm [&>div]:flex [&>div]:justify-between [&_dt]:text-slate">
            <div><dt>Costo</dt><dd>{money(t.cost)}</dd></div>
            <div><dt>Utilidad estimada</dt><dd className="font-semibold text-ok">{money(t.profit)}</dd></div>
            <div className="border-t border-line pt-2"><dt>Precio antes de IVA</dt><dd>{money(t.subtotal)}</dd></div>
            <div><dt>IVA</dt><dd>{money(t.iva)}</dd></div>
            <div className="text-lg font-bold"><dt className="!text-navy">Total</dt><dd>{money(t.total)}</dd></div>
            <div><dt>Anticipo</dt><dd>{money(t.anticipo)}</dd></div>
            <div><dt>Saldo</dt><dd>{money(t.saldo)}</dd></div>
          </dl>
        </div>
        {error && <p role="alert" className="rounded-lg bg-bad-soft px-3 py-2 text-sm font-medium text-bad">{error}</p>}
        <div className="grid gap-2">
          <button className="btn-primary" disabled={pending} onClick={() => save(true)}>{pending ? "Guardando…" : "Guardar y enviar al cliente"}</button>
          <button className="btn-plain" disabled={pending} onClick={() => save(false)}>Guardar borrador</button>
        </div>
      </div>
    </div>
  );
}
