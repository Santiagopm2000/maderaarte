import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { withUrls } from "@/components/app/files";
import { MoneyForm } from "@/components/app/money-form";
import { Stat } from "@/components/app/stat";
import { Uploader } from "@/components/app/uploader";
import { Form } from "@/components/form";
import { Badge, Empty, Field, PageHead, Reveal, Section } from "@/components/ui";
import { deleteExpense, reviewPayment } from "@/lib/actions/finance";
import { date, dayKey, money, percent } from "@/lib/format";
import { COST_KIND, PAYMENT_KIND, PAYMENT_METHOD, PAYMENT_STATUS, PROJECT_STATUS } from "@/lib/labels";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Finanzas del proyecto" };

export default async function Page({ params }: PageProps<"/app/finanzas/[id]">) {
  const { id } = await params;
  const { db, user } = await requireSession("admin", "contabilidad");
  const { data: project } = await db.from("projects").select("id, name, code, status, lead_id, leads(clients(name))").eq("id", id).maybeSingle();
  if (!project) notFound();
  const [{ data: fin }, { data: payments }, { data: expenses }, { data: docs }, { data: quote }] = await Promise.all([
    db.from("project_finance").select("*").eq("id", id).maybeSingle(),
    db.from("payments").select("*").eq("project_id", id).order("created_at", { ascending: false }),
    db.from("expenses").select("*").eq("project_id", id).order("spent_on", { ascending: false }),
    db.from("documents").select("*").eq("lead_id", project.lead_id).eq("kind", "comprobante"),
    db.from("quotes").select("*").eq("project_id", id).eq("status", "aprobada").maybeSingle(),
  ]);
  const files = await withUrls(db, docs);
  const receipts = (k: "payment_id" | "expense_id", v: string) => files.filter((d) => d[k] === v).map((d) => <a key={d.id} href={d.url ?? undefined} target="_blank" rel="noreferrer" className="link text-xs">{d.name}</a>);
  const today = dayKey();
  const compare = quote && fin ? ([["Materiales", quote.cost_material, fin.real_material], ["Herrajes", quote.cost_hardware, fin.real_hardware], ["Mano de obra", quote.cost_labor, fin.real_labor], ["Transporte", quote.cost_transport, fin.real_transport], ["Otros gastos", quote.cost_other, fin.real_other], ["Total", quote.cost_total, fin.real_cost]] as [string, number, number][]) : [];
  const suggested = fin ? ((fin.collected ?? 0) + (fin.in_review ?? 0) < (fin.deposit_amount ?? 0) ? { kind: "anticipo", amount: (fin.deposit_amount ?? 0) - (fin.collected ?? 0) - (fin.in_review ?? 0) } : { kind: "saldo", amount: Math.max(0, (fin.receivable ?? 0) - (fin.in_review ?? 0)) }) : null;
  return (
    <>
      <PageHead title={project.name} back={{ href: "/app/finanzas", label: "Finanzas" }}>{user.role === "admin" && <Link className="btn-plain" href={`/app/ventas/${project.lead_id}`}>Abrir proyecto</Link>}{quote && <Link className="btn-plain" href={`/app/cotizaciones/${quote.id}`}>Ver cotización</Link>}</PageHead>
      <div className="mb-6 flex flex-wrap items-center gap-3 text-sm"><b>{project.leads?.clients?.name}</b><span className="num text-slate">{project.code}</span><Badge>{PROJECT_STATUS[project.status]}</Badge></div>
      {!fin ? <Empty>{project.status === "cancelado" ? "El proyecto se canceló." : "Este proyecto aún no tiene una cotización aprobada, así que no tiene movimientos."}</Empty> : <>
        <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Stat label="Valor vendido" value={money(fin.sold_total)} note={`${money(fin.sold_subtotal)} antes de IVA`} />
          <Stat label="Recaudado" value={money(fin.collected)} note={fin.in_review ? `${money(fin.in_review)} por validar` : `Anticipo pactado: ${money(fin.deposit_amount)}`} />
          <Stat label="Saldo pendiente" value={money(fin.receivable)} />
          <Stat label={project.status === "entregado" ? "Utilidad bruta" : "Utilidad a la fecha"} value={money(fin.real_profit)} note={`${fin.real_cost ? `Margen ${percent(fin.real_margin)}` : "Sin gastos registrados"}. Estimada: ${money(fin.estimated_profit)}`} alert={(fin.real_profit ?? 0) < 0} />
        </div>
        <div className="grid items-start gap-4 xl:grid-cols-2">
          <Section id="pagos" title="Pagos">
            {(fin.receivable ?? 0) > 0 && project.status !== "cancelado" && <div className="mb-5"><Reveal label="Registrar pago" className="btn-primary"><MoneyForm mode="payment" projectId={id} leadId={project.lead_id} today={today} suggested={suggested} /></Reveal></div>}
            {payments?.length ? <ul className="divide-y divide-line text-sm">{payments.map((p) => (
              <li key={p.id} className="space-y-3 py-4">
                <div className="flex justify-between gap-3"><span><b>{PAYMENT_KIND[p.kind]}</b><span className="block text-slate">{date(p.paid_on)}, {PAYMENT_METHOD[p.method].toLowerCase()}{p.reference && `, ref. ${p.reference}`}</span>{p.rejection_reason && <span className="block text-bad">{p.rejection_reason}</span>}<span className="flex flex-wrap gap-2">{receipts("payment_id", p.id)}</span></span><span className="num shrink-0 text-right"><b className="block">{money(p.amount)}</b><Badge tone={p.status === "validado" ? "ok" : p.status === "rechazado" ? "bad" : "warn"}>{PAYMENT_STATUS[p.status]}</Badge></span></div>
                {p.status === "por_validar" && <div className="flex flex-wrap items-start gap-2">
                  <Form action={reviewPayment} submit="Validar pago" className="contents"><input type="hidden" name="id" value={p.id} /><input type="hidden" name="do" value="validar" /></Form>
                  <Uploader leadId={project.lead_id} kinds={["comprobante"]} paymentId={p.id} label="Adjuntar comprobante" />
                  <Reveal label="Rechazar" className="btn-danger"><Form action={reviewPayment} submit="Confirmar rechazo" submitClass="btn-danger"><input type="hidden" name="id" value={p.id} /><input type="hidden" name="do" value="rechazar" /><Field label="Motivo"><input name="reason" required className="input" /></Field></Form></Reveal>
                </div>}
              </li>))}</ul> : <Empty>Registra el anticipo cuando el cliente pague.</Empty>}
          </Section>
          <Section title="Costos: estimado y real"><table className="num w-full text-sm"><thead><tr className="text-slate"><th className="pb-2 text-left font-medium">Concepto</th><th className="pb-2 text-right font-medium">Estimado</th><th className="pb-2 text-right font-medium">Real</th></tr></thead><tbody>{compare.map(([l, e, r]) => <tr key={l} className={`border-t border-line ${l === "Total" ? "font-bold" : ""}`}><td className="py-2">{l}</td><td className="text-right">{money(e)}</td><td className={`text-right ${r > e ? "text-bad" : ""}`}>{money(r)}</td></tr>)}</tbody></table></Section>
        </div>
        <div className="mt-4"><Section title="Gastos">
          <div className="mb-5"><Reveal label="Registrar gasto" className="btn-primary"><MoneyForm mode="expense" projectId={id} leadId={project.lead_id} today={today} /></Reveal></div>
          {expenses?.length ? <ul className="divide-y divide-line text-sm">{expenses.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span className="min-w-0"><b className="font-semibold">{e.description}</b><span className="block text-slate">{COST_KIND[e.category]}, {date(e.spent_on)}{e.supplier && `, ${e.supplier}`}</span><span className="flex gap-2">{receipts("expense_id", e.id)}</span></span>
              <span className="flex items-center gap-4"><b className="num">{money(e.amount)}</b><details className="relative"><summary className="inline-flex min-h-11 list-none items-center text-xs text-bad underline underline-offset-4">Eliminar</summary><div className="absolute right-0 z-10 w-56 rounded-lg border border-line bg-white p-3 shadow-lg"><p className="mb-2 text-xs">El gasto y su comprobante se borran para siempre.</p><Form action={deleteExpense} submit="Eliminar gasto" submitClass="btn-danger"><input type="hidden" name="id" value={e.id} /></Form></div></details></span></li>
          ))}</ul> : <Empty>Registra compras, mano de obra y transporte para conocer la utilidad real.</Empty>}
        </Section></div>
      </>}
    </>
  );
}
