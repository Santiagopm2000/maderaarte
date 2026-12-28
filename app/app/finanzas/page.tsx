import type { Metadata } from "next";
import { FileDown } from "lucide-react";
import Link from "next/link";
import { Badge, Empty, PageHead, Section } from "@/components/ui";
import { Stat } from "@/components/app/stat";
import { all } from "@/lib/paging";
import { date, money, percent } from "@/lib/format";
import { PAYMENT_KIND, PAYMENT_METHOD, PROJECT_STATUS } from "@/lib/labels";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Finanzas" };

export default async function Page({ searchParams }: PageProps<"/app/finanzas">) {
  const { db } = await requireSession("admin", "contabilidad");
  const { ver } = await searchParams;
  const [rows, { data: review }] = await Promise.all([
    all((a, b) => db.from("project_finance").select("*").order("approved_at", { ascending: false }).order("id").range(a, b)),
    db.from("payments").select("*, projects(name, leads(clients(name)))").eq("status", "por_validar").order("created_at").limit(50),
  ]);
  const shown = ver === "cartera" ? rows.filter((r) => (r.receivable ?? 0) > 0) : rows;
  const sum = (k: "sold_total" | "collected" | "receivable" | "real_cost") => rows.reduce((s, r) => s + (r[k] ?? 0), 0);
  const exp = (t: string) => {
    const label = { proyectos: "Proyectos", pagos: "Pagos", gastos: "Gastos" }[t];
    return <li key={t} className="flex items-center justify-between gap-3 px-3"><span className="text-sm font-medium">{label}</span><span className="flex"><a href={`/api/exportar/${t}?formato=xlsx`} className="link inline-flex min-h-11 items-center px-2 text-sm">Excel</a><a href={`/api/exportar/${t}?formato=csv`} className="link inline-flex min-h-11 items-center px-2 text-sm">CSV</a></span></li>;
  };
  return (
    <>
      <PageHead title="Finanzas"><details className="relative"><summary className="btn-plain list-none"><FileDown size={18} />Exportar</summary><ul className="absolute right-0 z-20 mt-1 w-64 rounded-lg border border-line bg-white py-1 shadow-xl max-sm:right-auto max-sm:left-0">{["proyectos", "pagos", "gastos"].map(exp)}</ul></details></PageHead>
      <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Vendido" value={money(sum("sold_total"))} /><Stat label="Recaudado" value={money(sum("collected"))} />
        <Stat label="Cartera pendiente" value={money(sum("receivable"))} href="/app/finanzas?ver=cartera" /><Stat label="Costo real" value={money(sum("real_cost"))} />
      </div>
      {!!review?.length && <div className="mb-6"><Section title="Pagos por validar"><ul className="divide-y divide-line text-sm">{review.map((p) => (
        <li key={p.id}><Link href={`/app/finanzas/${p.project_id}#pagos`} className="flex flex-wrap items-center justify-between gap-2 py-3"><span><b>{p.projects?.leads?.clients?.name}</b><span className="block text-slate">{p.projects?.name}. {PAYMENT_KIND[p.kind]}, {PAYMENT_METHOD[p.method].toLowerCase()}, {date(p.paid_on)}</span></span><b className="num">{money(p.amount)}</b></Link></li>
      ))}</ul></Section></div>}
      <div className="mb-3 flex gap-2">{[["", "Todos los proyectos"], ["cartera", "Con saldo pendiente"]].map(([k, l]) => <Link key={k} href={k ? `/app/finanzas?ver=${k}` : "/app/finanzas"} className={`inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-medium ${(ver ?? "") === k ? "bg-navy text-cream" : "bg-cream"}`}>{l}</Link>)}</div>
      {!shown.length && <Empty>Los proyectos aparecen aquí cuando el cliente aprueba la cotización.</Empty>}
      <ul className="space-y-2 lg:hidden">{shown.map((r) => (
        <li key={r.id}><Link href={`/app/finanzas/${r.id}`} className="panel num block p-4 text-sm"><span className="flex justify-between gap-3"><b>{r.name}</b><Badge tone={r.status === "entregado" ? "ok" : "plain"}>{PROJECT_STATUS[r.status!]}</Badge></span><span className="text-slate">{r.client_name}</span>
          <span className="mt-3 grid grid-cols-2 gap-2"><span><span className="block text-xs text-slate">Vendido</span>{money(r.sold_total)}</span><span><span className="block text-xs text-slate">Saldo</span><b>{money(r.receivable)}</b></span><span><span className="block text-xs text-slate">Costo real</span>{money(r.real_cost)}</span><span><span className="block text-xs text-slate">Margen a la fecha</span>{(r.real_cost ? percent(r.real_margin) : "Sin gastos")}</span></span></Link></li>
      ))}</ul>
      {!!shown.length && <div className="panel hidden overflow-x-auto lg:block"><table className="table num">
        <thead><tr><th>Proyecto</th><th>Estado</th><th className="!text-right">Vendido</th><th className="!text-right">Recaudado</th><th className="!text-right">Saldo</th><th className="!text-right">Costo estimado</th><th className="!text-right">Costo real</th><th className="!text-right">Margen a la fecha</th></tr></thead>
        <tbody>{shown.map((r) => <tr key={r.id} className="hover:bg-ivory"><td><Link href={`/app/finanzas/${r.id}`} className="font-semibold hover:underline">{r.name}</Link><span className="block text-xs text-slate">{r.client_name}, {r.code}</span></td><td><Badge tone={r.status === "entregado" ? "ok" : "plain"}>{PROJECT_STATUS[r.status!]}</Badge></td>
          {[r.sold_total, r.collected, r.receivable, r.estimated_cost, r.real_cost].map((v, i) => <td key={i} className={`text-right whitespace-nowrap ${i === 2 && v ? "font-semibold" : ""}`}>{money(v)}</td>)}<td className="text-right">{(r.real_cost ? percent(r.real_margin) : "Sin gastos")}</td></tr>)}</tbody>
      </table></div>}
      <p className="muted mt-3">El margen compara el precio antes de IVA con los gastos registrados hasta hoy. En proyectos en curso baja a medida que se registran gastos.</p>
    </>
  );
}
