import type { Metadata } from "next";
import { Plus } from "lucide-react";
import Link from "next/link";
import { AppointmentCard, appointmentSelect } from "@/components/app/appointment-card";
import { PageHead } from "@/components/ui";
import { addDays, date, dayKey, longDate } from "@/lib/format";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Agenda" };

export default async function Page({ searchParams }: PageProps<"/app/agenda">) {
  const { db, user } = await requireSession("admin", "comercial", "tecnico");
  const p = await searchParams;
  const today = dayKey();
  const day = typeof p.dia === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.dia) ? p.dia : today;
  const mine = p.ver === "mias" || (user.role === "tecnico" && p.ver !== "todas");
  const weekday = (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7;
  const monday = addDays(day, -weekday);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  let query = db.from("appointments").select(appointmentSelect).neq("status", "cancelada").gte("starts_at", `${monday}T00:00:00-05:00`).lt("starts_at", `${addDays(monday, 7)}T00:00:00-05:00`).order("starts_at");
  if (mine) query = query.eq("assigned_to", user.id);
  const [{ data: week }, { data: pending }, { data: missed }] = await Promise.all([
    query,
    db.from("appointments").select(appointmentSelect).eq("status", "solicitada").order("starts_at").limit(30),
    db.from("appointments").select(appointmentSelect).eq("status", "incumplida").order("starts_at", { ascending: false }).limit(10),
  ]);
  const href = (o: { dia?: string; ver?: string }) => `/app/agenda?${new URLSearchParams({ dia: o.dia ?? day, ver: o.ver ?? (mine ? "mias" : "todas") })}`;
  return (
    <>
      <PageHead title="Agenda"><Link href="/app/agenda/cita" className="btn-primary"><Plus size={18} />Programar cita</Link></PageHead>
      {!!pending?.length && <section className="mb-6"><h2 className="subtitle mb-3">Solicitudes por confirmar</h2><ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{pending.map((a) => <li key={a.id}><AppointmentCard a={a} showDay /></li>)}</ul></section>}
      {!!missed?.length && <section className="mb-6"><h2 className="subtitle mb-3">Incumplidas sin resolver</h2><ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{missed.map((a) => <li key={a.id}><AppointmentCard a={a} showDay /></li>)}</ul></section>}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href={href({ dia: addDays(monday, -7) })} className="btn-plain">Semana anterior</Link>
        <Link href={href({ dia: today })} className="btn-plain">Hoy</Link>
        <Link href={href({ dia: addDays(monday, 7) })} className="btn-plain">Semana siguiente</Link>
        <Link href={href({ ver: mine ? "todas" : "mias" })} className="btn-plain ml-auto">{mine ? "Ver todo el equipo" : "Ver solo mis citas"}</Link>
      </div>
      <p className="muted mb-3">Semana del {date(monday)} al {date(days[6])}</p>
      <div className="grid gap-3 lg:grid-cols-7">
        {days.map((d) => {
          const list = (week ?? []).filter((a) => dayKey(a.starts_at) === d);
          return (
            <section key={d} className={`rounded-xl p-3 ${d === today ? "bg-navy text-cream" : "bg-cream"} ${!list.length && d < today ? "hidden lg:block" : ""}`}>
              <h2 className="mb-2 text-sm font-semibold first-letter:uppercase">{longDate(d)}</h2>
              <ul className="space-y-2">{list.map((a) => <li key={a.id}><AppointmentCard a={a} compact /></li>)}</ul>
              {!list.length && <p className="text-sm opacity-75">Libre</p>}
            </section>
          );
        })}
      </div>
    </>
  );
}
