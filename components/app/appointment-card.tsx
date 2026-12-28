import Link from "next/link";
import type { Enums } from "@/lib/db";
import { date, time } from "@/lib/format";
import { APPOINTMENT, APPOINTMENT_STATUS } from "@/lib/labels";
import { Badge, type Tone } from "../ui";

export const appointmentSelect = "id, type, status, starts_at, ends_at, address, users!appointments_assigned_to_fkey(full_name), leads(site_address, clients(name, address))" as const;
export const APPT_TONE: Record<Enums<"appointment_status">, Tone> = { solicitada: "warn", programada: "info", en_curso: "plain", completada: "ok", incumplida: "bad", cancelada: "plain" };
export type Appointment = {
  id: string; type: Enums<"appointment_type">; status: Enums<"appointment_status">; starts_at: string; ends_at: string; address: string | null;
  users: { full_name: string } | null; leads: { site_address: string | null; clients: { name: string; address: string | null } | null } | null;
};

export function AppointmentCard({ a, compact, showDay }: { a: Appointment; compact?: boolean; showDay?: boolean }) {
  return (
    <Link href={`/app/agenda/cita?id=${a.id}`} className="block rounded-lg border border-line bg-white p-3 text-sm text-navy">
      <span className="num block font-semibold">{showDay && `${date(a.starts_at)}, `}{time(a.starts_at)} a {time(a.ends_at)}</span>
      <span className="block">{APPOINTMENT[a.type]}</span>
      <span className="block font-medium break-words">{a.leads?.clients?.name}</span>
      {!compact && <span className="block text-slate">{a.address ?? a.leads?.site_address ?? a.leads?.clients?.address}</span>}
      <span className="mt-2 flex flex-wrap items-center gap-2"><Badge tone={APPT_TONE[a.status]}>{APPOINTMENT_STATUS[a.status]}</Badge>{a.users && <span className="text-xs text-slate">{a.users.full_name}</span>}</span>
    </Link>
  );
}
