import type { Metadata } from "next";
import { CalendarPlus, FileDown, Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Files, withUrls } from "@/components/app/files";
import { MeasuresField } from "@/components/app/measures";
import { MeasuresList, QUOTE_TONE, StageBar } from "@/components/app/pieces";
import { PortalLink } from "@/components/app/portal-link";
import { Uploader } from "@/components/app/uploader";
import { Form } from "@/components/form";
import { Badge, Empty, Facts, Field, Options, PageHead, Reveal, Section, TrafficLight } from "@/components/ui";
import { appUrl } from "@/lib/env";
import { cancelProject, moveLead, saveFinalMeasures, updateLead } from "@/lib/actions/sales";
import { asMeasures, date, dateTime, money, phoneText } from "@/lib/format";
import { APPOINTMENT, APPOINTMENT_STATUS, FURNITURE, LEAD_STAGE, PROJECT_STATUS, QUOTE_STATUS, SOURCE, STAGE, TIER } from "@/lib/labels";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Proyecto" };

export default async function Page({ params }: PageProps<"/app/ventas/[id]">) {
  const { id } = await params;
  const { db, user } = await requireSession("admin", "comercial", "tecnico");
  const { data: lead } = await db.from("leads").select("*, clients(*)").eq("id", id).maybeSingle();
  if (!lead?.clients) notFound();
  const client = lead.clients;
  const sales = user.role !== "tecnico";
  const [{ data: project }, { data: appts }, { data: docs }, { data: log }, { data: team }, { data: portal }] = await Promise.all([
    db.from("project_overview").select("*").eq("lead_id", id).maybeSingle(),
    db.from("appointments").select("*, users!appointments_assigned_to_fkey(full_name)").eq("lead_id", id).order("starts_at", { ascending: false }),
    db.from("documents").select("*").eq("lead_id", id).neq("kind", "comprobante").order("created_at", { ascending: false }),
    db.from("activity_logs").select("*").eq("lead_id", id).order("created_at", { ascending: false }).limit(30),
    db.from("users").select("id, full_name").in("role", ["admin", "comercial"]).eq("active", true),
    db.from("client_portals").select("token, last_seen_at").eq("client_id", client.id).maybeSingle(),
  ]);
  const [{ data: quotes }, { data: contract }] = project?.id
    ? await Promise.all([
        db.from("quotes").select("*").eq("project_id", project.id).order("version", { ascending: false }),
        db.from("contracts").select("id, code, status, signed_at, signer_name").eq("project_id", project.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      ])
    : [{ data: null }, { data: null }];
  const files = await withUrls(db, docs);
  const approved = quotes?.find((q) => q.status === "aprobada");
  const canQuote = sales && (!project || project.status === "cotizacion");
  const locked = project?.stage && project.stage !== "pendiente";
  const site = appUrl();

  const next =
    project?.status === "cancelado" ? null
    : approved && contract?.status === "pendiente" ? "Falta la firma del contrato. El cliente firma desde su enlace privado."
    : approved && contract?.status === "firmado" && !project?.work_order_id ? `Falta validar el anticipo de ${money(approved.deposit_amount)}. Al validarlo se genera la orden de trabajo.`
    : project?.stage === "pendiente" && !asMeasures(lead.final_measures).length ? "Faltan las medidas definitivas para iniciar el corte."
    : quotes?.some((q) => q.status === "enviada") && !approved ? "La cotización espera la aprobación del cliente."
    : null;

  return (
    <>
      <PageHead title={project?.name ?? FURNITURE[lead.furniture_type]} back={sales ? { href: "/app/ventas", label: "Ventas" } : { href: "/app/agenda", label: "Agenda" }}>
        <Link href={`/app/agenda/cita?oportunidad=${id}`} className="btn-plain"><CalendarPlus size={18} />Programar cita</Link>
        {canQuote && <Link href={`/app/cotizaciones/nueva?oportunidad=${id}`} className="btn-primary"><Plus size={18} />Nueva cotización</Link>}
      </PageHead>
      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span className="font-semibold">{client.name}</span>
        <span className="num text-slate">{[lead.code, project?.code, project?.work_order_code].filter(Boolean).join(", ")}</span>
        <Badge tone={lead.stage === "ganado" ? "ok" : lead.stage === "perdido" ? "bad" : "plain"}>{LEAD_STAGE[lead.stage]}</Badge>
        {project?.status && <Badge tone="info">{PROJECT_STATUS[project.status]}</Badge>}
        <TrafficLight value={project?.traffic_light ?? null} />
      </div>
      {next && <p className="mb-6 rounded-lg bg-navy px-4 py-3 text-sm font-medium text-cream">{next}</p>}

      <div className="grid items-start gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-4">
          {project?.work_order_id && project.stage && (
            <Section title="Producción" action={<Link href={`/app/produccion/${project.work_order_id}`} className="btn-plain">Abrir {project.work_order_code}</Link>}>
              <StageBar stage={project.stage} /><p className="mt-3 text-sm">{STAGE[project.stage]}. Entrega comprometida: <b>{date(project.due_date)}</b></p>
            </Section>
          )}

          {sales && (
            <Section title="Cotizaciones">
              {quotes?.length ? (
                <ul className="divide-y divide-line">
                  {quotes.map((q) => (
                    <li key={q.id}><Link href={`/app/cotizaciones/${q.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm hover:bg-ivory">
                      <span><b className="num">{q.code}</b><span className="block text-slate">Versión {q.version}, {TIER[q.tier]}</span></span>
                      <span className="flex items-center gap-3"><b className="num">{money(q.total)}</b><Badge tone={QUOTE_TONE[q.status]}>{QUOTE_STATUS[q.status]}</Badge></span>
                    </Link></li>
                  ))}
                </ul>
              ) : <Empty>Crea la primera cotización cuando tengas las medidas y los materiales.</Empty>}
              {contract && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm">
                  <span><b className="num">Contrato {contract.code}</b><span className="block text-slate">{contract.status === "firmado" ? `Firmado por ${contract.signer_name} el ${date(contract.signed_at)}` : contract.status === "anulado" ? "Anulado" : "Pendiente de firma"}</span></span>
                  <a href={`/api/pdf/contrato/${contract.id}`} target="_blank" className="btn-plain"><FileDown size={18} />Ver PDF</a>
                </div>
              )}
            </Section>
          )}

          <Section title="Medidas">
            <div className="grid gap-6 sm:grid-cols-2">
              <div><h3 className="mb-2 text-sm font-semibold">Iniciales</h3><MeasuresList items={asMeasures(lead.initial_measures)} /></div>
              <div><h3 className="mb-2 text-sm font-semibold">Definitivas</h3><MeasuresList items={asMeasures(lead.final_measures)} />{lead.final_measures_at && <p className="mt-2 text-xs text-slate">Tomadas el {dateTime(lead.final_measures_at)}</p>}</div>
            </div>
            {user.role !== "comercial" && !locked && (
              <div className="mt-4"><Reveal label="Registrar medidas definitivas" open={user.role === "tecnico" && !asMeasures(lead.final_measures).length}>
                <Form action={saveFinalMeasures} submit="Guardar medidas definitivas">
                  <input type="hidden" name="id" value={id} />
                  <MeasuresField name="measures" initial={asMeasures(lead.final_measures).length ? asMeasures(lead.final_measures) : asMeasures(lead.initial_measures)} />
                </Form>
              </Reveal></div>
            )}
          </Section>

          <Section title="Fotos y planos" action={<Uploader leadId={id} kinds={["foto", "plano", "otro"]} />}>
            {files.length ? <Files files={files} /> : <Empty>Sube fotos del espacio, planos o referencias.</Empty>}
          </Section>

          <Section title="Historial">
            <ul className="space-y-3 text-sm">
              {log?.map((a) => <li key={a.id}><span className="block">{a.summary}</span><span className="text-xs text-slate">{a.actor_name}, {dateTime(a.created_at)}</span></li>)}
            </ul>
          </Section>
        </div>

        <div className="min-w-0 space-y-4">
          <Section title="Cliente" action={sales && <Link href={`/app/clientes/${client.id}`} className="link text-sm">Editar</Link>}>
            <Facts items={[["Teléfono", <a key="t" className="link" href={`tel:+${client.phone}`}>{phoneText(client.phone)}</a>], ["Correo", client.email], ["Dirección", lead.site_address ?? client.address], ["Ciudad", client.city]]} />
            <a href={`https://wa.me/${client.phone}`} target="_blank" rel="noreferrer" className="btn-plain mt-4 w-full">Escribir por WhatsApp</a>
            {portal && <PortalLink url={`${site}/c/${portal.token}`} clientId={client.id} seen={portal.last_seen_at ? dateTime(portal.last_seen_at) : null} />}
          </Section>

          <Section title="Citas">
            {appts?.length ? (
              <ul className="space-y-3 text-sm">
                {appts.map((a) => (
                  <li key={a.id}><Link href={`/app/agenda/cita?id=${a.id}`} className="flex items-start justify-between gap-3">
                    <span><b>{APPOINTMENT[a.type]}</b><span className="block text-slate">{dateTime(a.starts_at)}{a.users && `, ${a.users.full_name}`}</span>{a.result_note && <span className="block">{a.result_note}</span>}</span>
                    <Badge tone={a.status === "incumplida" ? "bad" : a.status === "completada" ? "ok" : a.status === "solicitada" ? "warn" : "plain"}>{APPOINTMENT_STATUS[a.status]}</Badge>
                  </Link></li>
                ))}
              </ul>
            ) : <Empty>Aún no hay citas programadas.</Empty>}
          </Section>

          <Section title="Solicitud">
            <p className="text-sm whitespace-pre-line">{lead.description || "Sin descripción"}</p>
            <p className="muted mt-3">{FURNITURE[lead.furniture_type]}. Llegó por {SOURCE[lead.source].toLowerCase()} el {date(lead.created_at)}.</p>
            {sales && (
              <div className="mt-4 space-y-3">
                <Reveal label="Editar solicitud">
                  <Form action={updateLead} submit="Guardar cambios">
                    <input type="hidden" name="id" value={id} />
                    <Field label="Tipo de trabajo"><select name="furniture_type" defaultValue={lead.furniture_type} className="input"><Options from={FURNITURE} /></select></Field>
                    <Field label="Qué necesita"><textarea name="description" rows={4} defaultValue={lead.description} className="input" /></Field>
                    <Field label="Dirección de la obra"><input name="site_address" defaultValue={lead.site_address ?? ""} className="input" /></Field>
                    <Field label="Cómo nos conoció"><select name="source" defaultValue={lead.source} className="input"><Options from={SOURCE} /></select></Field>
                    <Field label="Responsable comercial"><select name="assigned_to" defaultValue={lead.assigned_to ?? ""} className="input"><option value="">Sin asignar</option>{team?.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}</select></Field>
                    <MeasuresField name="initial_measures" initial={asMeasures(lead.initial_measures)} />
                  </Form>
                </Reveal>
                {lead.stage !== "ganado" && (
                  <Reveal label="Cambiar etapa">
                    <Form action={moveLead} submit="Guardar etapa">
                      <input type="hidden" name="id" value={id} />
                      <Field label="Etapa"><select name="stage" defaultValue={lead.stage} className="input">{Object.entries(LEAD_STAGE).filter(([k]) => k !== "ganado").map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
                      <Field label="Motivo, si se perdió"><input name="lost_reason" defaultValue={lead.lost_reason ?? ""} className="input" /></Field>
                    </Form>
                  </Reveal>
                )}
                {user.role === "admin" && project?.id && project.status !== "entregado" && project.status !== "cancelado" && (
                  <Reveal label="Cancelar proyecto" className="btn-danger">
                    <Form action={cancelProject} submit="Cancelar definitivamente">
                      <input type="hidden" name="id" value={project.id} />
                      <p className="muted">Se rechazan las cotizaciones abiertas y se cancelan las citas. No se puede deshacer.</p>
                      <Field label="Motivo"><input name="reason" required className="input" /></Field>
                    </Form>
                  </Reveal>
                )}
              </div>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
