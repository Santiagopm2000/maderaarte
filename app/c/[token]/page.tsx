import type { Metadata } from "next";
import { FileDown } from "lucide-react";
import { notFound } from "next/navigation";
import { withUrls } from "@/components/app/files";
import { Form } from "@/components/form";
import { Logo } from "@/components/logo";
import { Toaster } from "@/components/toast";
import { Badge, Field } from "@/components/ui";
import { date, dateTime, money, percent } from "@/lib/format";
import { APPOINTMENT, FURNITURE, PAYMENT_KIND, PAYMENT_STATUS, STAGE, STAGES, TIER } from "@/lib/labels";
import type { ContractSnapshot } from "@/lib/pdf/documents";
import { portalAccess } from "@/lib/portal";
import { approveFromPortal } from "./actions";
import { SignForm } from "./sign-form";

export const metadata: Metadata = { title: "Tu proyecto", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Page({ params }: PageProps<"/c/[token]">) {
  const { token } = await params;
  const access = await portalAccess(token);
  if (!access) notFound();
  const { db, clientId } = access;
  const [{ data: client }, { data: company }, { data: leads }] = await Promise.all([
    db.from("clients").select("name, document").eq("id", clientId).single(),
    db.from("settings").select("company_name, phone").single(),
    db.from("leads").select(`id, code, furniture_type, created_at,
      appointments(id, type, status, starts_at),
      documents(*),
      projects(id, code, name, status,
        quotes(id, code, tier, status, scope, total, subtotal, tax_amount, tax_rate, deposit_percent, deposit_amount, balance_amount, delivery_days, valid_until, version),
        contracts(id, code, status, signed_at, snapshot),
        payments(id, kind, amount, paid_on, status),
        work_orders(id, code, stage, due_date))`)
      .eq("client_id", clientId).neq("stage", "perdido").order("created_at", { ascending: false }),
    db.from("client_portals").update({ last_seen_at: new Date().toISOString() }).eq("client_id", clientId),
  ]);
  if (!client) notFound();
  const visible = (leads ?? []).filter((l) => l.projects?.status !== "cancelado");
  const files = await withUrls(db, visible.flatMap((l) => l.documents.filter((d) => d.visible_to_client)));
  const pdf = (kind: string, id: string) => `/c/${token}/pdf/${kind}/${id}`;

  return (
    <div className="min-h-dvh">
      <header className="bg-navy px-5 py-6 text-cream sm:px-8"><div className="mx-auto max-w-3xl"><Logo /><h1 className="mt-8 font-display text-4xl sm:text-5xl">Hola, {client.name.split(" ")[0]}</h1><p className="mt-2 text-cream/85">Aquí ves todo sobre tu proyecto. Este enlace es solo tuyo: no lo compartas.</p></div></header>
      <main className="mx-auto max-w-3xl space-y-12 px-5 py-8 sm:px-8">
        {!visible.length && <p>Aún no tienes proyectos activos. Escríbenos y empezamos.</p>}
        {visible.map((l) => {
          const p = l.projects;
          const work = p?.work_orders;
          const quotes = (p?.quotes ?? []).filter((q) => q.status !== "borrador" && q.status !== "rechazada").sort((a, b) => b.version - a.version);
          const approved = quotes.find((q) => q.status === "aprobada");
          const contract = p?.contracts.find((c) => c.status !== "anulado");
          const snap = contract?.snapshot as unknown as ContractSnapshot | undefined;
          const payments = p?.payments ?? [];
          const paid = payments.filter((x) => x.status === "validado").reduce((s, x) => s + x.amount, 0);
          const next = l.appointments.filter((a) => a.status === "programada" && Date.parse(a.starts_at) > Date.now()).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
          const docs = files.filter((d) => d.lead_id === l.id);
          const at = work ? STAGES.indexOf(work.stage) : -1;
          const installs = next.filter((a) => a.type === "instalacion" || a.type === "entrega");
          return (
            <article key={l.id} className="space-y-4">
              <div><h2 className="title">{p?.name ?? FURNITURE[l.furniture_type]}</h2><p className="num muted mt-1">{p?.code ?? l.code}</p></div>

              {work && (
                <section className="rounded-xl bg-navy p-5 text-cream sm:p-6">
                  <h3 className="font-display text-2xl">{STAGE[work.stage]}</h3>
                  <div role="progressbar" aria-label="Avance de fabricación" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((at / (STAGES.length - 1)) * 100)} className="mt-4 h-3 overflow-hidden rounded-full bg-navy-3"><div className="h-full rounded-full bg-cream" style={{ width: `${Math.max(4, (at / (STAGES.length - 1)) * 100)}%` }} /></div>
                  <ol className="mt-4 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">{STAGES.map((s, i) => <li key={s} className={i <= at ? "font-semibold" : "text-cream/65"}>{i < at || work.stage === "entregado" ? "✓ " : ""}{STAGE[s]}</li>)}</ol>
                  {work.stage !== "entregado" && <p className="mt-4 text-sm">Entrega estimada: <b>{date(work.due_date)}</b>{installs[0] && <>. {APPOINTMENT[installs[0].type]} programada: <b>{dateTime(installs[0].starts_at)}</b></>}</p>}
                </section>
              )}

              {!!next.length && <section className="panel p-5 sm:p-6"><h3 className="subtitle mb-3">Próximas citas</h3><ul className="space-y-2 text-sm">{next.map((a) => <li key={a.id}><b>{APPOINTMENT[a.type]}</b><span className="block first-letter:uppercase">{dateTime(a.starts_at)}</span></li>)}</ul></section>}

              {contract && snap && (
                <section className="panel p-5 sm:p-6">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h3 className="subtitle">{contract.status === "firmado" ? "Contrato firmado" : "Firma tu contrato"}</h3><a href={pdf("contrato", contract.id)} target="_blank" className="btn-plain"><FileDown size={18} />{contract.code}</a></div>
                  {contract.status === "firmado" ? <p className="text-sm">Lo firmaste el {dateTime(contract.signed_at!)}</p> : <>
                    <dl className="num mb-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3"><div><dt className="text-slate">Valor total</dt><dd className="font-semibold">{money(snap.cotizacion.total)}</dd></div><div><dt className="text-slate">Anticipo {percent(snap.cotizacion.anticipo_porcentaje)}</dt><dd className="font-semibold">{money(snap.cotizacion.anticipo)}</dd></div><div><dt className="text-slate">Entrega</dt><dd className="font-semibold">{snap.cotizacion.dias_entrega} días desde el anticipo</dd></div></dl>
                    <div tabIndex={0} role="region" aria-label="Condiciones del contrato" className="mb-5 max-h-64 space-y-2 overflow-y-auto rounded-lg bg-ivory p-4 text-sm leading-relaxed">{snap.condiciones.split("\n").filter(Boolean).map((c, i) => <p key={i}>{c}</p>)}</div>
                    <SignForm token={token} id={contract.id} name={client.name} document={client.document ?? ""} />
                  </>}
                </section>
              )}

              {!!quotes.length && (
                <section className="panel p-5 sm:p-6"><h3 className="subtitle mb-4">{approved ? "Tu cotización" : quotes.filter((q) => q.status === "enviada").length > 1 ? "Elige tu cotización" : "Tu cotización"}</h3>
                  <ul className="space-y-6">{(approved ? [approved] : quotes).map((q) => (
                    <li key={q.id} className="space-y-3 border-t border-line pt-5 first:border-0 first:pt-0">
                      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{TIER[q.tier]}</p><p className="num muted">{q.code}</p></div><p className="num text-right text-2xl font-bold">{money(q.total)}<span className="block text-xs font-normal text-slate">IVA incluido</span></p></div>
                      {q.scope && <p className="text-sm whitespace-pre-line">{q.scope}</p>}
                      <p className="num text-sm text-slate">Anticipo de {money(q.deposit_amount)} ({percent(q.deposit_percent)}) y saldo de {money(q.balance_amount)}. Entrega en {q.delivery_days} días.</p>
                      <div className="flex flex-wrap items-center gap-3"><a href={pdf("cotizacion", q.id)} target="_blank" className="btn-plain"><FileDown size={18} />Descargar detalle</a>{q.status === "vencida" && <Badge tone="warn">Venció el {date(q.valid_until)}. Escríbenos para actualizarla</Badge>}{q.status === "aprobada" && <Badge tone="ok">Aprobada</Badge>}</div>
                      {q.status === "enviada" && <details className="rounded-lg bg-ivory p-4"><summary className="btn-primary w-full list-none sm:w-auto [&::-webkit-details-marker]:hidden">Aprobar esta cotización</summary>
                        <Form action={approveFromPortal} submit="Confirmar aprobación" className="mt-4 space-y-4"><input type="hidden" name="token" value={token} /><input type="hidden" name="id" value={q.id} /><Field label="Tu nombre completo"><input name="name" required defaultValue={client.name} className="input" /></Field><p className="muted">Válida hasta el {date(q.valid_until)}. Después de aprobarla podrás firmar el contrato.</p></Form></details>}
                    </li>))}</ul>
                </section>
              )}

              {approved && contract?.status === "firmado" && (
                <section className="panel p-5 sm:p-6"><h3 className="subtitle mb-4">Pagos</h3>
                  <dl className="num grid grid-cols-3 gap-3 text-sm"><div><dt className="text-slate">Total</dt><dd className="font-semibold">{money(approved.total)}</dd></div><div><dt className="text-slate">Pagado</dt><dd className="font-semibold">{money(paid)}</dd></div><div><dt className="text-slate">Saldo</dt><dd className="font-semibold">{money(approved.total - paid)}</dd></div></dl>
                  {paid < approved.deposit_amount && <p className="mt-4 rounded-lg bg-warn-soft px-3 py-2 text-sm font-medium text-warn">Empezamos a fabricar cuando confirmemos tu anticipo de {money(approved.deposit_amount)}.</p>}
                  {!!payments.filter((x) => x.status !== "rechazado").length && <ul className="num mt-4 divide-y divide-line text-sm">{payments.filter((x) => x.status !== "rechazado").map((x) => <li key={x.id} className="flex justify-between gap-3 py-2"><span>{PAYMENT_KIND[x.kind]}, {date(x.paid_on)}</span><span>{money(x.amount)}{x.status === "por_validar" && <span className="block text-right text-xs text-slate">{PAYMENT_STATUS[x.status]}</span>}</span></li>)}</ul>}
                </section>
              )}

              {!!docs.length && <section className="panel p-5 sm:p-6"><h3 className="subtitle mb-4">Fotos y documentos</h3><ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{docs.map((d) => <li key={d.id}><a href={d.url ?? undefined} target="_blank" rel="noreferrer" className="block text-xs font-medium">{d.mime_type.startsWith("image/") && d.url
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={d.url} alt={d.name} loading="lazy" className="mb-1 aspect-[4/3] w-full rounded-lg object-cover" /> : <span className="mb-1 grid aspect-[4/3] place-items-center rounded-lg bg-cream"><FileDown /></span>}<span className="block truncate">{d.name}</span></a></li>)}</ul></section>}
              {!work && !quotes.length && !next.length && <p className="panel p-5 text-sm">Recibimos tu solicitud. Pronto te contactamos para agendar la visita.</p>}
            </article>
          );
        })}
        {company?.phone && <p className="text-sm text-slate">¿Tienes preguntas? Llámanos al {company.phone}.</p>}
      </main>
      <Toaster />
    </div>
  );
}
