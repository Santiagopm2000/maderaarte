import type { Metadata } from "next";
import { Form } from "@/components/form";
import { Badge, Field, Options, PageHead, Reveal, Section } from "@/components/ui";
import { createUser, retryEvents, saveSettings, updateUser } from "@/lib/actions/admin";
import { dateTime, phoneText } from "@/lib/format";
import { ROLE } from "@/lib/labels";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Configuración" };
const DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

export default async function Page() {
  const { db } = await requireSession("admin");
  const [{ data: s }, { data: team }, { data: events }, { count: waiting }] = await Promise.all([
    db.from("settings").select("*").single(), db.from("users").select("*").order("active", { ascending: false }).order("full_name"),
    db.from("outbox_events").select("*").order("created_at", { ascending: false }).limit(8), db.from("outbox_events").select("id", { count: "exact", head: true }).is("delivered_at", null),
  ]);
  if (!s) return null;
  const connected = !!(process.env.N8N_WEBHOOK_URL && process.env.N8N_WEBHOOK_SECRET);
  const n = (name: keyof typeof s, label: string, hint?: string) => <Field label={label} hint={hint}><input name={name} required inputMode="decimal" defaultValue={`${s[name]}`} className="input num" /></Field>;
  return (
    <>
      <PageHead title="Configuración" />
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Section title="Empresa y reglas">
          <Form action={saveSettings} submit="Guardar configuración" className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre de la empresa"><input name="company_name" required defaultValue={s.company_name} className="input" /></Field>
              <Field label="NIT"><input name="tax_id" defaultValue={s.tax_id} className="input" /></Field>
              <Field label="Dirección"><input name="address" defaultValue={s.address} className="input" /></Field>
              <Field label="Ciudad"><input name="city" defaultValue={s.city} className="input" /></Field>
              <Field label="Teléfono"><input name="phone" defaultValue={s.phone} className="input" /></Field>
              <Field label="WhatsApp del sitio" hint="Número del botón de la página pública"><input name="whatsapp" type="tel" defaultValue={s.whatsapp ? phoneText(s.whatsapp) : ""} className="input" /></Field>
              <Field label="Correo"><input name="email" type="email" defaultValue={s.email} className="input" /></Field>
              {n("margin_media", "Margen Gama Media, %", "Precio = costo ÷ (1 − margen)")}{n("margin_premium", "Margen Gama Premium, %")}
              {n("tax_rate", "IVA, %")}{n("quote_valid_days", "Vigencia de cotizaciones, días")}
              {n("delivery_days", "Plazo de entrega habitual, días")}{n("warning_days", "Semáforo amarillo, días antes")}
              {n("reminder_hours", "Recordar citas, horas antes")}
            </div>
            <fieldset><legend className="label">Jornada de trabajo</legend>
              <div className="mb-3 grid grid-cols-2 gap-4"><Field label="Desde"><input type="time" name="workday_start" required defaultValue={s.workday_start.slice(0, 5)} className="input" /></Field><Field label="Hasta"><input type="time" name="workday_end" required defaultValue={s.workday_end.slice(0, 5)} className="input" /></Field></div>
              <div className="flex flex-wrap gap-2">{DAYS.map((d, i) => <label key={d} className="flex min-h-11 cursor-pointer items-center rounded-lg border border-navy/25 px-3 text-sm font-medium has-checked:border-navy has-checked:bg-navy has-checked:text-cream has-focus-visible:outline-3"><input type="checkbox" name="work_days" value={i + 1} defaultChecked={s.work_days.includes(i + 1)} className="sr-only" />{d}</label>)}</div>
            </fieldset>
            <Field label="Condiciones del contrato" hint="Se copian en cada contrato nuevo. Los contratos existentes no cambian."><textarea name="contract_terms" rows={12} required defaultValue={s.contract_terms} className="input" /></Field>
          </Form>
        </Section>
        <div className="min-w-0 space-y-4">
          <Section title="Equipo">
            <div className="mb-4"><Reveal label="Agregar persona" className="btn-primary">
              <Form action={createUser} submit="Crear cuenta" reset className="space-y-4 rounded-lg bg-ivory p-4"><div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nombre"><input name="full_name" required className="input" /></Field><Field label="Correo"><input name="email" type="email" required className="input" autoComplete="off" /></Field>
                <Field label="Celular (opcional)"><input name="phone" type="tel" className="input" /></Field><Field label="Rol"><select name="role" defaultValue="comercial" className="input"><Options from={ROLE} /></select></Field>
                <Field label="Contraseña inicial" hint="Mínimo 10 caracteres"><input name="password" type="password" required minLength={10} autoComplete="new-password" className="input" /></Field></div></Form>
            </Reveal></div>
            <ul className="divide-y divide-line">{team?.map((u) => <li key={u.id}><details>
              <summary className="flex min-h-14 list-none items-center justify-between gap-3 py-2 text-sm [&::-webkit-details-marker]:hidden"><span className="min-w-0"><b className="font-semibold">{u.full_name}</b><span className="block break-all text-slate">{u.email}</span></span><Badge tone={u.active ? "plain" : "bad"}>{u.active ? ROLE[u.role] : "Inactiva"}</Badge></summary>
              <Form action={updateUser} submit="Guardar cambios" className="mb-4 space-y-4 rounded-lg bg-ivory p-4"><input type="hidden" name="id" value={u.id} /><div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nombre"><input name="full_name" required defaultValue={u.full_name} className="input" /></Field><Field label="Celular"><input name="phone" type="tel" defaultValue={u.phone ? phoneText(u.phone) : ""} className="input" /></Field>
                <Field label="Rol"><select name="role" defaultValue={u.role} className="input"><Options from={ROLE} /></select></Field><Field label="Contraseña nueva (opcional)"><input name="password" type="password" minLength={10} autoComplete="new-password" className="input" /></Field></div>
                <label className="flex min-h-11 items-center gap-2 text-sm font-medium"><input type="checkbox" name="active" defaultChecked={u.active} className="size-5 accent-navy" />Puede ingresar</label></Form>
            </details></li>)}</ul>
          </Section>
          <Section title="Avisos por WhatsApp" action={<Badge tone={connected ? "ok" : "warn"}>{connected ? "n8n configurado" : "Sin conectar"}</Badge>}>
            <p className="muted">{connected ? "Cada cambio importante se envía a n8n, que se encarga de escribir por WhatsApp." : "Falta conectar n8n. Mientras tanto, los avisos quedan en espera y ningún mensaje sale por WhatsApp."} {waiting ? `Hay ${waiting} en espera.` : ""}</p>
            <ul className="my-4 divide-y divide-line text-sm">{events?.map((e) => <li key={e.id} className="flex justify-between gap-3 py-2"><span className="min-w-0"><b className="font-medium">{e.type}</b><span className="block text-xs text-slate">{dateTime(e.created_at)}{e.last_error && `. ${e.last_error}`}</span></span><Badge tone={e.delivered_at ? "ok" : e.last_error ? "bad" : "warn"}>{e.delivered_at ? "Entregado a n8n" : e.last_error ? "Falló" : "En espera"}</Badge></li>)}</ul>
            {connected && !!waiting && <Form action={retryEvents} submit="Enviar los que están en espera" submitClass="btn-plain" />}
          </Section>
        </div>
      </div>
    </>
  );
}
