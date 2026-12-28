import type { Metadata } from "next";
import { FileDown } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Files, withUrls } from "@/components/app/files";
import { MeasuresList, StageBar } from "@/components/app/pieces";
import { StageForm } from "@/components/app/stage-form";
import { Uploader } from "@/components/app/uploader";
import { Form } from "@/components/form";
import { Empty, Facts, Field, PageHead, Reveal, Section, TrafficLight } from "@/components/ui";
import { updateWorkOrder } from "@/lib/actions/operations";
import { asMeasures, date, dateTime, measureText, money, number } from "@/lib/format";
import { FURNITURE, STAGE, units } from "@/lib/labels";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Orden de trabajo" };

export default async function Page({ params }: PageProps<"/app/produccion/[id]">) {
  const { id } = await params;
  const { db, user } = await requireSession("admin", "comercial", "tecnico");
  const { data: w } = await db.from("work_orders").select("*, users(full_name), projects(id, code, name, lead_id, leads(furniture_type, description, final_measures, site_address, clients(name, phone, address, city)))").eq("id", id).maybeSingle();
  const lead = w?.projects?.leads;
  if (!w?.projects || !lead) notFound();
  const leadId = w.projects.lead_id;
  const [{ data: items }, { data: stages }, { data: docs }, { data: team }, { data: view }, { data: quote }] = await Promise.all([
    db.rpc("work_order_items", { p_work_order: id }),
    db.from("production_stages").select("*, users(full_name)").eq("work_order_id", id).order("started_at", { ascending: false }),
    db.from("documents").select("*").eq("lead_id", leadId).neq("kind", "comprobante").order("created_at", { ascending: false }),
    db.from("users").select("id, full_name").in("role", ["tecnico", "admin"]).eq("active", true).order("full_name"),
    db.from("project_overview").select("traffic_light, status").eq("id", w.project_id).maybeSingle(),
    db.from("quotes").select("id, cost_total").eq("id", w.quote_id).maybeSingle(),
  ]);
  const files = await withUrls(db, docs);
  const measures = asMeasures(lead.final_measures);
  const canWork = user.role !== "comercial" && w.stage !== "entregado" && view?.status === "produccion";
  const missing = w.stage === "pendiente" ? [!measures.length && "medidas definitivas", !w.responsible_id && "un responsable"].filter(Boolean) : [];
  return (
    <>
      <PageHead title={w.code} back={{ href: "/app/produccion", label: "Producción" }}>
        <a href={`/api/pdf/ot/${id}`} target="_blank" className="btn-plain"><FileDown size={18} />Ver PDF</a>
        <Link href={`/app/ventas/${leadId}`} className="btn-plain">Abrir proyecto</Link>
      </PageHead>
      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm"><b>{w.projects.name}</b><span className="text-slate">{lead.clients?.name}</span><TrafficLight value={view?.traffic_light ?? null} /></div>
      <div className="grid items-start gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-4">
          <Section title={STAGE[w.stage]}>
            <StageBar stage={w.stage} />
            {canWork && missing.length > 0 && <p className="mt-4 rounded-lg bg-warn-soft px-3 py-2 text-sm font-medium text-warn">Para iniciar el corte falta registrar {missing.join(" y ")}. {!measures.length && <Link className="underline" href={`/app/ventas/${leadId}`}>Registrar medidas</Link>}</p>}
            {canWork && <StageForm id={id} leadId={leadId} stage={w.stage} />}
          </Section>
          <Section title="Materiales y herrajes">
            <ul className="divide-y divide-line text-sm">{items?.map((i, n) => (
              <li key={n} className="flex justify-between gap-4 py-2.5"><span><b className="font-semibold">{i.description}</b>{i.width_cm && <span className="num block text-slate">{measureText({ width: i.width_cm, height: i.height_cm, depth: i.depth_cm }, i.unit)}</span>}</span><span className="num shrink-0">{i.unit === "m2" || i.unit === "ml" ? `${number(i.quantity)} ${i.quantity === 1 ? "pieza" : "piezas"}` : units(i.quantity, i.unit)}</span></li>
            ))}</ul>
          </Section>
          <Section title="Fotos, planos y evidencias" action={<Uploader leadId={leadId} kinds={["evidencia", "foto", "plano"]} />}>{files.length ? <Files files={files} /> : <Empty>Sube planos y fotos del avance.</Empty>}</Section>
          <Section title="Historial de etapas"><ul className="space-y-3 text-sm">{stages?.map((s) => <li key={s.id}><b>{STAGE[s.stage]}</b><span className="block text-slate">{dateTime(s.started_at)}{s.users && `, ${s.users.full_name}`}</span>{s.note && <span className="block">{s.note}</span>}</li>)}</ul></Section>
        </div>
        <div className="min-w-0 space-y-4">
          <Section title="Datos de la orden">
            <Facts items={[["Tipo de trabajo", FURNITURE[lead.furniture_type]], ["Responsable", w.users?.full_name], ["Inicio", date(w.start_date)], ["Entrega comprometida", date(w.due_date)], ["Dirección", lead.site_address ?? lead.clients?.address], ["Ciudad", lead.clients?.city], ...(quote ? [["Costo estimado", money(quote.cost_total)] as [string, string]] : []), ["Indicaciones", w.notes]]} />
            {user.role === "admin" && <div className="mt-4"><Reveal label="Asignar responsable y fechas" open={!w.responsible_id}>
              <Form action={updateWorkOrder} submit="Guardar cambios">
                <input type="hidden" name="id" value={id} />
                <Field label="Responsable de fabricación"><select name="responsible_id" defaultValue={w.responsible_id ?? ""} className="input"><option value="">Sin asignar</option>{team?.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}</select></Field>
                <div className="grid grid-cols-2 gap-3"><Field label="Inicio"><input type="date" name="start_date" required defaultValue={w.start_date} className="input" /></Field><Field label="Entrega"><input type="date" name="due_date" required defaultValue={w.due_date} className="input" /></Field></div>
                <Field label="Indicaciones para el taller"><textarea name="notes" rows={3} defaultValue={w.notes} className="input" /></Field>
              </Form></Reveal></div>}
          </Section>
          <Section title="Medidas definitivas"><MeasuresList items={measures} /></Section>
          {lead.description && <Section title="Solicitud del cliente"><p className="text-sm whitespace-pre-line">{lead.description}</p></Section>}
        </div>
      </div>
    </>
  );
}
