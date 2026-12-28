import type { Metadata } from "next";
import { Plus } from "lucide-react";
import Link from "next/link";
import { Board } from "@/components/app/board";
import { PageHead } from "@/components/ui";
import { moveLead } from "@/lib/actions/sales";
import { date } from "@/lib/format";
import { FURNITURE, LEAD_STAGE, SOURCE } from "@/lib/labels";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Ventas" };
const select = "id, code, stage, furniture_type, source, created_at, lost_reason, clients(name), projects(name)" as const;

export default async function Page({ searchParams }: PageProps<"/app/ventas">) {
  const { db } = await requireSession("admin", "comercial");
  const { tipo } = await searchParams;
  const kind = typeof tipo === "string" && tipo in FURNITURE ? (tipo as keyof typeof FURNITURE) : null;
  const base = () => { const q = db.from("leads").select(select); return kind ? q.eq("furniture_type", kind) : q; };
  const [open, won, lost] = await Promise.all([
    base().not("stage", "in", "(ganado,perdido)").order("created_at", { ascending: false }).limit(500),
    base().eq("stage", "ganado").order("updated_at", { ascending: false }).limit(20),
    base().eq("stage", "perdido").order("updated_at", { ascending: false }).limit(20),
  ]);
  const leads = [...(open.data ?? []), ...(won.data ?? []), ...(lost.data ?? [])];
  return (
    <>
      <PageHead title="Ventas"><Link href="/app/ventas/nueva" className="btn-primary"><Plus size={18} />Nueva oportunidad</Link></PageHead>
      <nav aria-label="Filtrar por tipo de trabajo" className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {[[null, "Todos"] as const, ...Object.entries(FURNITURE)].map(([k, v]) => (
          <Link key={v} href={k ? `/app/ventas?tipo=${k}` : "/app/ventas"} aria-current={kind === k ? "true" : undefined}
            className={`inline-flex min-h-10 shrink-0 items-center rounded-lg px-3 text-sm font-medium ${kind === k ? "bg-navy text-cream" : "bg-cream"}`}>{v}</Link>
        ))}
      </nav>
      <Board move={moveLead} empty="Sin oportunidades"
        columns={Object.entries(LEAD_STAGE).map(([id, label]) => ({ id, label, droppable: id !== "ganado" && id !== "perdido" }))}
        cards={leads.map((l) => ({
          id: l.id, column: l.stage, draggable: l.stage !== "ganado",
          content: (
            <Link href={`/app/ventas/${l.id}`} draggable={false} className="block p-3 text-sm">
              <span className="block font-semibold">{l.clients?.name}</span>
              <span className="block">{l.projects?.name ?? FURNITURE[l.furniture_type]}</span>
              <span className="mt-2 block text-xs text-slate">{l.stage === "perdido" ? l.lost_reason : `${SOURCE[l.source]}, ${date(l.created_at)}`}</span>
            </Link>
          ),
        }))} />
    </>
  );
}
