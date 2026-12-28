import type { Metadata } from "next";
import Link from "next/link";
import { Board } from "@/components/app/board";
import { PageHead, TrafficLight } from "@/components/ui";
import { setStage } from "@/lib/actions/operations";
import { date } from "@/lib/format";
import { FURNITURE, STAGE } from "@/lib/labels";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Producción" };

export default async function Page({ searchParams }: PageProps<"/app/produccion">) {
  const { db, user } = await requireSession();
  const { semaforo } = await searchParams;
  const sales = user.role === "admin" || user.role === "comercial";
  let active = db.from("project_overview").select("*").in("status", sales ? ["cotizacion", "contrato", "produccion"] : ["produccion"]).order("due_date", { nullsFirst: false }).limit(500);
  if (typeof semaforo === "string" && ["verde", "amarillo", "rojo"].includes(semaforo)) active = active.eq("traffic_light", semaforo);
  const [{ data: open }, { data: done }, { data: team }] = await Promise.all([
    active, semaforo ? Promise.resolve({ data: [] }) : db.from("project_overview").select("*").eq("status", "entregado").order("delivered_at", { ascending: false }).limit(15),
    db.from("users").select("id, full_name"),
  ]);
  const names = new Map(team?.map((t) => [t.id, t.full_name]));
  const canMove = user.role === "admin" || user.role === "tecnico";
  const columns = [
    ...(sales ? [{ id: "cotizacion", label: "Cotización" }, { id: "contrato", label: "Contrato y anticipo" }] : []),
    ...Object.entries(STAGE).map(([id, label]) => ({ id, label, droppable: canMove })),
  ];
  const filters: [string | null, string][] = [[null, "Todos"], ["rojo", "Atrasados"], ["amarillo", "Próximos a vencer"], ["verde", "A tiempo"]];
  return (
    <>
      <PageHead title="Producción" />
      <nav aria-label="Filtrar por estado de entrega" className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {filters.map(([k, l]) => <Link key={l} href={k ? `/app/produccion?semaforo=${k}` : "/app/produccion"} aria-current={(semaforo ?? null) === k ? "true" : undefined} className={`inline-flex min-h-10 shrink-0 items-center rounded-lg px-3 text-sm font-medium ${(semaforo ?? null) === k ? "bg-navy text-cream" : "bg-cream"}`}>{l}</Link>)}
      </nav>
      <Board columns={columns} move={canMove ? setStage : undefined}
        cards={[...(open ?? []), ...(done ?? [])].map((p) => ({
          // Las tarjetas en producción se identifican por su OT, que es lo que cambia de etapa
          id: p.work_order_id ?? p.id!, column: p.board_column!, draggable: p.status === "produccion",
          content: (
            <Link draggable={false} href={user.role === "contabilidad" ? `/app/finanzas/${p.id}` : p.work_order_id ? `/app/produccion/${p.work_order_id}` : `/app/ventas/${p.lead_id}`} className="block p-3 text-sm">
              <span className="flex items-start justify-between gap-2"><b className="font-semibold">{p.name}</b></span>
              <span className="block">{p.client_name}</span>
              <span className="num mt-1 block text-xs text-slate">{p.work_order_code ?? p.code}, {FURNITURE[p.furniture_type!]}</span>
              {p.responsible_id && <span className="block text-xs text-slate">{names.get(p.responsible_id)}</span>}
              {p.status === "produccion" && <span className="mt-2 flex items-center justify-between gap-2"><TrafficLight value={p.traffic_light} /><span className="num text-xs text-slate">{date(p.due_date)}</span></span>}
            </Link>
          ),
        }))} />
    </>
  );
}
