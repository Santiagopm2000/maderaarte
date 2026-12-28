import type { Metadata } from "next";
import Link from "next/link";
import { AppointmentCard, appointmentSelect } from "@/components/app/appointment-card";
import { Stat } from "@/components/app/stat";
import { Empty, PageHead, Section, TrafficLight } from "@/components/ui";
import { addDays, date, dayKey, longDate, money } from "@/lib/format";
import { STAGE } from "@/lib/labels";
import { all } from "@/lib/paging";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Inicio" };

export default async function Page({ searchParams }: PageProps<"/app">) {
  const { db, user } = await requireSession();
  const { motivo } = await searchParams;
  const role = user.role;
  const finance = role === "admin" || role === "contabilidad";
  const sales = role === "admin" || role === "comercial";
  const schedule = role !== "contabilidad";
  const today = dayKey();
  const month = `${today.slice(0, 7)}-01`;
  const start = `${month}T00:00:00-05:00`;
  const nothing = Promise.resolve({ data: null, count: null });
  const count = { count: "exact", head: true } as const;

  const [projects, contracts, quotes, installs, fin, paid, review, todays, requests, missed] = await Promise.all([
    all((a, b) => db.from("project_overview").select("id, name, status, stage, traffic_light, due_date, client_name, work_order_id, work_order_code").in("status", ["cotizacion", "contrato", "produccion"]).order("due_date").order("id").range(a, b)),
    role !== "tecnico" ? db.from("contracts").select("quotes(total)").eq("status", "firmado").gte("signed_at", start) : nothing,
    role !== "tecnico" ? db.from("quotes").select("id", count).eq("status", "enviada") : nothing,
    schedule ? db.from("appointments").select("id", count).in("type", ["instalacion", "entrega"]).eq("status", "programada").gte("starts_at", `${today}T00:00:00-05:00`) : nothing,
    finance ? all((a, b) => db.from("project_finance").select("status, receivable, estimated_profit, real_profit").order("id").range(a, b)) : Promise.resolve([]),
    finance ? db.from("payments").select("amount").eq("status", "validado").gte("paid_on", month) : nothing,
    finance ? db.from("payments").select("id", count).eq("status", "por_validar") : nothing,
    schedule ? (() => { const q = db.from("appointments").select(appointmentSelect).in("status", ["programada", "en_curso", "completada"]).gte("starts_at", `${today}T00:00:00-05:00`).lt("starts_at", `${addDays(today, 1)}T00:00:00-05:00`).order("starts_at"); return role === "tecnico" ? q.eq("assigned_to", user.id) : q; })() : nothing,
    schedule ? db.from("appointments").select("id", count).eq("status", "solicitada") : nothing,
    schedule ? db.from("appointments").select("id", count).eq("status", "incumplida") : nothing,
  ]);
  const production = projects.filter((p) => p.status === "produccion");
  const late = production.filter((p) => p.traffic_light === "rojo");
  const soon = production.filter((p) => p.traffic_light === "amarillo");
  const active = projects.filter((p) => p.status !== "cotizacion");
  const sum = (list: { [k: string]: unknown }[] | null, k: string) => (list ?? []).reduce((s, r) => s + Number(r[k] ?? 0), 0);
  const sold = (contracts.data ?? []).reduce((s, c) => s + (c.quotes?.total ?? 0), 0);
  const running = fin.filter((f) => f.status !== "entregado");
  const delivered = fin.filter((f) => f.status === "entregado");
  const tasks = [
    review.count && { href: "/app/finanzas", text: review.count === 1 ? "1 pago por validar" : `${review.count} pagos por validar` },
    requests.count && { href: "/app/agenda", text: requests.count === 1 ? "1 visita por confirmar" : `${requests.count} visitas por confirmar` },
    missed.count && { href: "/app/agenda", text: missed.count === 1 ? "1 cita incumplida sin resolver" : `${missed.count} citas incumplidas sin resolver` },
  ].filter((t) => !!t);

  return (
    <>
      <PageHead title={`Hola, ${user.full_name.split(" ")[0]}`}><p className="text-sm text-slate first-letter:uppercase">{longDate(today)}</p></PageHead>
      {motivo === "permiso" && <p role="status" className="mb-4 rounded-lg bg-warn-soft px-4 py-3 text-sm font-medium text-warn">Tu perfil no tiene acceso a esa sección.</p>}
      {!!tasks.length && <ul className="mb-6 flex flex-wrap gap-2">{tasks.map((t) => <li key={t.text}><Link href={t.href} className="btn bg-navy text-cream hover:bg-navy-3">{t.text}</Link></li>)}</ul>}
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {role !== "tecnico" && <Stat label="Ventas del mes" value={money(sold)} note="Contratos firmados, con IVA" href={sales ? "/app/ventas" : "/app/finanzas"} />}
        <Stat label="Proyectos activos" value={active.length} note="Con contrato o en producción" href="/app/produccion" />
        {role !== "tecnico" && <Stat label="Cotizaciones pendientes" value={quotes.count ?? 0} note="Esperan respuesta del cliente" href={sales ? "/app/ventas" : undefined} />}
        <Stat label="Órdenes en producción" value={production.length} href="/app/produccion" />
        <Stat label="Entregas atrasadas" value={late.length} alert={late.length > 0} href="/app/produccion?semaforo=rojo" />
        {schedule && <Stat label="Instalaciones programadas" value={installs.count ?? 0} note="Incluye entregas" href="/app/agenda" />}
        {finance && <>
          <Stat label="Recaudado este mes" value={money(sum(paid.data, "amount"))} href="/app/finanzas" />
          <Stat label="Cartera pendiente" value={money(sum(fin, "receivable"))} href="/app/finanzas?ver=cartera" />
          <Stat label="Utilidad estimada" value={money(sum(running, "estimated_profit"))} note="Proyectos en curso" href="/app/finanzas" />
          <Stat label="Utilidad real" value={money(sum(delivered, "real_profit"))} note="Proyectos entregados" href="/app/finanzas" />
        </>}
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Section title="Entregas que necesitan atención">
          {[...late, ...soon].length ? <ul className="divide-y divide-line">{[...late, ...soon].slice(0, 10).map((p) => <li key={p.id}><Link href={role === "contabilidad" ? `/app/finanzas/${p.id}` : `/app/produccion/${p.work_order_id}`} className="flex items-center justify-between gap-3 py-3 text-sm"><span><b className="font-semibold">{p.name}</b><span className="block text-slate">{p.client_name}, {STAGE[p.stage!].toLowerCase()}</span></span><span className="text-right"><TrafficLight value={p.traffic_light} /><span className="num block text-xs text-slate">{date(p.due_date)}</span></span></Link></li>)}</ul> : <Empty>Todas las entregas van a tiempo.</Empty>}
        </Section>
        {schedule && <Section title={role === "tecnico" ? "Mis citas de hoy" : "Citas de hoy"} action={<Link href="/app/agenda" className="link text-sm">Ver agenda</Link>}>
          {todays.data?.length ? <ul className="grid gap-3 sm:grid-cols-2">{todays.data.map((a) => <li key={a.id}><AppointmentCard a={a} /></li>)}</ul> : <Empty>No hay citas para hoy.</Empty>}
        </Section>}
      </div>
    </>
  );
}
