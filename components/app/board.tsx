"use client";
import { useRouter } from "next/navigation";
import { startTransition, useOptimistic, useState, type ReactNode } from "react";
import type { Result } from "@/lib/result";
import { toast } from "../toast";

export type Column = { id: string; label: string; droppable?: boolean };
export type Card = { id: string; column: string; content: ReactNode; draggable?: boolean };

/** Tablero Kanban: columnas arrastrables en computador y pestañas en celular. */
export function Board({ columns, cards, move, field = "stage", empty = "Sin proyectos" }: {
  columns: Column[]; cards: Card[]; move?: (prev: Result, data: FormData) => Promise<Result>; field?: string; empty?: string;
}) {
  const first = columns.find((c) => cards.some((k) => k.column === c.id))?.id ?? columns[0].id;
  const [tab, setTab] = useState(first);
  const [over, setOver] = useState<string | null>(null);
  const [items, place] = useOptimistic(cards, (all, to: { id: string; column: string }) => all.map((c) => (c.id === to.id ? { ...c, column: to.column } : c)));
  const router = useRouter();
  const drop = (id: string, column: string) => {
    setOver(null);
    const card = items.find((c) => c.id === id);
    if (!move || !card || card.column === column) return;
    startTransition(async () => {
      place({ id, column });
      const data = new FormData();
      data.set("id", id);
      data.set(field, column);
      const r = await move(null, data);
      toast(r?.message ?? "", r?.ok ? "ok" : "error");
      if (r?.ok) router.refresh();
    });
  };
  return (
    <>
      <div className="mb-4 lg:hidden">
        <select aria-label="Etapa" value={tab} onChange={(e) => setTab(e.target.value)} className="input font-semibold">
          {columns.map((c) => <option key={c.id} value={c.id}>{c.label} ({items.filter((k) => k.column === c.id).length})</option>)}
        </select>
      </div>
      <div className="lg:flex lg:gap-3 lg:overflow-x-auto lg:pb-4">
        {columns.map((c) => {
          const list = items.filter((k) => k.column === c.id);
          return (
            <section key={c.id} aria-label={c.label}
              onDragOver={(e) => { if (move && c.droppable) { e.preventDefault(); setOver(c.id); } }}
              onDragLeave={() => setOver(null)} onDrop={(e) => { e.preventDefault(); drop(e.dataTransfer.getData("text/plain"), c.id); }}
              className={`rounded-xl lg:block lg:w-64 lg:shrink-0 lg:bg-cream lg:p-3 ${tab === c.id ? "" : "hidden"} ${over === c.id ? "lg:ring-2 lg:ring-navy-3" : ""}`}>
              <h2 className="mb-3 hidden items-center justify-between px-1 text-sm font-semibold lg:flex">{c.label}<span className="num text-slate">{list.length}</span></h2>
              <ul className="space-y-2">
                {list.map((k) => (
                  <li key={k.id} draggable={!!move && k.draggable !== false} onDragStart={(e) => { e.dataTransfer.setData("text/plain", k.id); e.dataTransfer.effectAllowed = "move"; }}
                    className={`rounded-lg border border-line bg-white ${move && k.draggable !== false ? "lg:cursor-grab" : ""}`}>{k.content}</li>
                ))}
              </ul>
              {!list.length && <p className="px-1 text-sm text-slate">{empty}</p>}
            </section>
          );
        })}
      </div>
    </>
  );
}
