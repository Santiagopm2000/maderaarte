import Link from "next/link";
import { APPT_TONE } from "@/components/app/appointment-card";
import { SlotPicker } from "@/components/app/slot-picker";
import { Form } from "@/components/form";
import { Badge, Facts, Field, PageHead, Reveal, Section } from "@/components/ui";
import { appointmentStatus, saveAppointment } from "@/lib/actions/operations";
import type { Enums } from "@/lib/db";
import { dateTime, dayKey, phoneText, time } from "@/lib/format";
import { APPOINTMENT, APPOINTMENT_STATUS, FURNITURE } from "@/lib/labels";
import { requireSession } from "@/lib/session";

export const metadata = { title: "Cita" };

export default async function Page({ searchParams }: PageProps<"/app/agenda/cita">) {
  const { db } = await requireSession("admin", "comercial", "tecnico");
  const p = await searchParams;
  const { data: a } = typeof p.id === "string"
    ? await db.from("appointments").select("*, users!appointments_assigned_to_fkey(full_name), leads(id, code, furniture_type, site_address, projects(name), clients(name, phone, address))").eq("id", p.id).maybeSingle()
    : { data: null };
  const leadId = a?.lead_id ?? (typeof p.oportunidad === "string" ? p.oportunidad : null);
  const [{ data: team }, { data: leads }] = await Promise.all([
    db.from("users").select("id, full_name, role").neq("role", "contabilidad").eq("active", true).order("full_name"),
    leadId ? db.from("leads").select("id, code, furniture_type, site_address, projects(name), clients(name, address)").eq("id", leadId)
      : db.from("leads").select("id, code, furniture_type, site_address, projects(name), clients(name, address)").neq("stage", "perdido").order("updated_at", { ascending: false }).limit(200),
  ]);
  const type = (typeof p.tipo === "string" && p.tipo in APPOINTMENT ? p.tipo : a?.type ?? "visita") as Enums<"appointment_type">;
  const lead = leadId ? leads?.[0] : null;
  const address = a?.address ?? lead?.site_address ?? lead?.clients?.address ?? "";
  const editable = !a || ["solicitada", "programada", "incumplida"].includes(a.status);
  const form = editable && (
    <Form action={saveAppointment} submit={!a ? "Programar cita" : a.status === "solicitada" ? "Confirmar cita" : "Reprogramar cita"} className="space-y-5">
      {a && <input type="hidden" name="id" value={a.id} />}
      {lead ? <input type="hidden" name="lead_id" value={lead.id} /> : (
        <Field label="Cliente y proyecto"><select name="lead_id" required defaultValue="" className="input"><option value="" disabled>Elige un proyecto</option>{leads?.map((l) => <option key={l.id} value={l.id}>{l.clients?.name}: {l.projects?.name ?? FURNITURE[l.furniture_type]} ({l.code})</option>)}</select></Field>
      )}
      <SlotPicker team={team ?? []} initial={{ id: a?.id, type, assigned_to: a?.assigned_to, starts_at: a?.starts_at, minutes: a ? (Date.parse(a.ends_at) - Date.parse(a.starts_at)) / 6e4 : undefined }} />
      <Field label="Dirección"><input name="address" maxLength={200} defaultValue={address} className="input" /></Field>
      <Field label="Indicaciones"><textarea name="notes" rows={2} maxLength={1000} defaultValue={a?.notes ?? ""} className="input" /></Field>
    </Form>
  );
  const act = (status: string, label: string, cls: string, note?: boolean) => (
    <Form action={appointmentStatus} submit={label} submitClass={cls} className="space-y-3 [&>button]:w-full">
      <input type="hidden" name="id" value={a!.id} /><input type="hidden" name="status" value={status} />
      {note && <Field label="Resultado de la cita"><textarea name="result_note" rows={3} maxLength={1000} className="input" /></Field>}
    </Form>
  );

  if (!a) return (
    <div className="max-w-3xl">
      <PageHead title={lead ? `Cita con ${lead.clients?.name}` : "Programar cita"} back={{ href: "/app/agenda", label: "Agenda" }} />
      <div className="panel p-4 sm:p-6">{form}</div>
    </div>
  );
  const client = a.leads?.clients;
  return (
    <div className="max-w-3xl space-y-4">
      <PageHead title={`${APPOINTMENT[a.type]} con ${client?.name}`} back={{ href: `/app/agenda?dia=${dayKey(a.starts_at)}`, label: "Agenda" }}><Link href={`/app/ventas/${a.lead_id}`} className="btn-plain">Abrir proyecto</Link></PageHead>
      <Section title={`${dateTime(a.starts_at)} a ${time(a.ends_at)}`} action={<Badge tone={APPT_TONE[a.status]}>{APPOINTMENT_STATUS[a.status]}</Badge>}>
        <Facts items={[
          ["Responsable", a.users?.full_name], ["Teléfono", client && <a className="link" href={`tel:+${client.phone}`}>{phoneText(client.phone)}</a>],
          ["Dirección", address && <a className="link" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}>{address}</a>], ["Indicaciones", a.notes],
          ...(a.check_in_at ? [["Llegada", dateTime(a.check_in_at)] as [string, string]] : []), ...(a.finished_at ? [["Finalizó", dateTime(a.finished_at)] as [string, string]] : []), ...(a.result_note ? [["Resultado", a.result_note] as [string, string]] : []),
        ]} />
        <div className="mt-5 grid gap-3">
          {(a.status === "programada" || a.status === "incumplida") && act("en_curso", "Registrar llegada", "btn-primary")}
          {a.status === "en_curso" && act("completada", "Finalizar cita", "btn-primary", true)}
        </div>
      </Section>
      {editable && <Section title={a.status === "solicitada" ? "Confirmar solicitud" : "Cambios"}>
        {a.status === "solicitada" ? <><p className="muted mb-4">El cliente pidió este horario. Asigna un responsable para confirmarlo.</p>{form}</> : <Reveal label="Reprogramar">{form}</Reveal>}
        <div className="mt-3"><Reveal label="Cancelar cita" className="btn-danger">{act("cancelada", "Confirmar cancelación", "btn-danger", true)}</Reveal></div>
      </Section>}
    </div>
  );
}
