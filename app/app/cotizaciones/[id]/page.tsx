import { FileDown } from "lucide-react";
import { notFound } from "next/navigation";
import { QUOTE_TONE } from "@/components/app/pieces";
import { QuoteEditor } from "@/components/app/quote-editor";
import { Form } from "@/components/form";
import { Badge, Facts, Field, PageHead, Reveal, Section } from "@/components/ui";
import { quoteAction } from "@/lib/actions/sales";
import { date, measureText, money, number, percent } from "@/lib/format";
import { COST_KIND, QUOTE_STATUS, TIER, units } from "@/lib/labels";
import { requireSession } from "@/lib/session";

export const metadata = { title: "Cotización" };

export default async function Page({ params }: PageProps<"/app/cotizaciones/[id]">) {
  const { id } = await params;
  const { db, user } = await requireSession("admin", "comercial", "contabilidad");
  const { data: q } = await db.from("quotes").select("*, quote_items(*), projects(name, status, lead_id, leads(clients(name)))").eq("id", id).order("position", { referencedTable: "quote_items" }).maybeSingle();
  if (!q?.projects) notFound();
  const edit = user.role !== "contabilidad";
  const back = edit ? { href: `/app/ventas/${q.projects.lead_id}`, label: "Volver al proyecto" } : { href: `/app/finanzas/${q.project_id}`, label: "Volver al proyecto" };
  const pdf = <a href={`/api/pdf/cotizacion/${id}`} target="_blank" className="btn-plain"><FileDown size={18} />Ver PDF</a>;
  const act = (what: string, label: string, cls = "btn-plain") => <Form action={quoteAction} submit={label} submitClass={cls} className="contents"><input type="hidden" name="id" value={id} /><input type="hidden" name="do" value={what} /></Form>;

  if (q.status === "borrador" && edit) {
    const [{ data: materials }, { data: s }] = await Promise.all([
      db.from("materials").select("id, name, kind, tier, unit, unit_cost").eq("active", true).order("name"),
      db.from("settings").select("margin_media, margin_premium").single(),
    ]);
    return (
      <>
        <PageHead title={q.code} back={back}>{pdf}{act("eliminar", "Eliminar borrador", "btn-danger")}</PageHead>
        <QuoteEditor key={q.updated_at} id={id} leadId={q.projects.lead_id} materials={materials ?? []} margins={{ media: s!.margin_media, premium: s!.margin_premium }}
          initial={{ tier: q.tier, project_name: q.projects.name, scope: q.scope, margin_percent: q.margin_percent, tax_rate: q.tax_rate, deposit_percent: q.deposit_percent, delivery_days: q.delivery_days, items: q.quote_items }} />
      </>
    );
  }

  return (
    <>
      <PageHead title={q.code} back={back}>{pdf}{edit && q.projects.status === "cotizacion" && act("duplicar", "Crear nueva versión")}</PageHead>
      <div className="mb-6 flex flex-wrap items-center gap-3 text-sm"><b>{q.projects.name}</b><span className="text-slate">{q.projects.leads?.clients?.name}</span><Badge tone={QUOTE_TONE[q.status]}>{QUOTE_STATUS[q.status]}</Badge></div>
      <div className="grid items-start gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Section title="Detalle de costos">
          {q.scope && <p className="mb-4 text-sm whitespace-pre-line">{q.scope}</p>}
          <ul className="divide-y divide-line text-sm">
            {q.quote_items.map((i) => (
              <li key={i.id} className="flex justify-between gap-4 py-3">
                <span className="min-w-0"><b className="font-semibold">{i.description}</b><span className="num block text-slate">{COST_KIND[i.kind]}, {i.unit === "m2" || i.unit === "ml" ? `${number(i.quantity)} pieza${i.quantity === 1 ? "" : "s"} (${number(i.billed_quantity)} ${i.unit === "m2" ? "m²" : "m"})` : units(i.quantity, i.unit)}{i.width_cm ? `, ${measureText({ width: i.width_cm, height: i.height_cm, depth: i.depth_cm }, i.unit)}` : ""}</span></span>
                <span className="num shrink-0 font-semibold">{money(i.line_cost)}</span>
              </li>
            ))}
          </ul>
        </Section>
        <div className="space-y-4">
          <Section title="Valores">
            <Facts items={[["Costo total", money(q.cost_total)], ["Margen", percent(q.margin_percent)], ["Utilidad estimada", money(q.estimated_profit)], ["Precio antes de IVA", money(q.subtotal)], [`IVA ${percent(q.tax_rate)}`, money(q.tax_amount)], ["Total para el cliente", money(q.total)], [`Anticipo ${percent(q.deposit_percent)}`, money(q.deposit_amount)], ["Saldo", money(q.balance_amount)], ["Gama", TIER[q.tier]], ["Plazo de entrega", `${q.delivery_days} días`], ["Vigente hasta", date(q.valid_until)], ["Aprobada por", q.approved_by_name]]} className="num" />
          </Section>
          {q.status === "enviada" && edit && (
            <Section title="Respuesta del cliente">
              <p className="muted mb-4">El cliente puede aprobarla en su enlace privado. Si te respondió por otro medio, regístralo aquí.</p>
              <Form action={quoteAction} submit="Registrar aprobación">
                <input type="hidden" name="id" value={id} /><input type="hidden" name="do" value="aprobar" />
                <Field label="Quién aprobó"><input name="name" required className="input" defaultValue={q.projects.leads?.clients?.name} /></Field>
                <Field label="Por qué medio"><select name="via" className="input"><option value="whatsapp">WhatsApp</option><option value="presencial">En persona</option><option value="correo">Correo</option></select></Field>
              </Form>
              <div className="mt-4"><Reveal label="El cliente la rechazó" className="btn-danger">{act("rechazar", "Confirmar rechazo", "btn-danger")}</Reveal></div>
            </Section>
          )}
        </div>
      </div>
    </>
  );
}
