import type { Metadata } from "next";
import { MeasuresField } from "@/components/app/measures";
import { Form } from "@/components/form";
import { Field, Options, PageHead } from "@/components/ui";
import { createLead } from "@/lib/actions/sales";
import { FURNITURE, SOURCE } from "@/lib/labels";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Nueva oportunidad" };

export default async function Page({ searchParams }: PageProps<"/app/ventas/nueva">) {
  const { db, user } = await requireSession("admin", "comercial");
  const { cliente } = await searchParams;
  const { data: client } = typeof cliente === "string" ? await db.from("clients").select("id, name").eq("id", cliente).maybeSingle() : { data: null };
  const { data: team } = await db.from("users").select("id, full_name").in("role", ["admin", "comercial"]).eq("active", true).order("full_name");
  return (
    <div className="max-w-3xl">
      <PageHead title="Nueva oportunidad" back={{ href: "/app/ventas", label: "Ventas" }} />
      <Form action={createLead} submit="Crear oportunidad" className="panel space-y-5 p-4 sm:p-6">
        {client ? <><input type="hidden" name="client_id" value={client.id} /><p className="text-lg font-semibold">{client.name}</p></> : (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre del cliente"><input name="name" required className="input" maxLength={160} /></Field>
            <Field label="Celular o WhatsApp"><input name="phone" type="tel" required className="input" /></Field>
            <Field label="Correo (opcional)"><input name="email" type="email" className="input" /></Field>
            <Field label="Ciudad (opcional)"><input name="city" className="input" maxLength={80} /></Field>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tipo de trabajo"><select name="furniture_type" required defaultValue="" className="input"><option value="" disabled>Elige una opción</option><Options from={FURNITURE} /></select></Field>
          <Field label="Cómo nos conoció"><select name="source" defaultValue="otro" className="input"><Options from={SOURCE} /></select></Field>
          <Field label="Dirección de la obra (opcional)"><input name="site_address" className="input" maxLength={200} /></Field>
          <Field label="Responsable comercial"><select name="assigned_to" defaultValue={user.id} className="input">{team?.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}</select></Field>
        </div>
        <Field label="Qué necesita"><textarea name="description" rows={3} maxLength={3000} className="input" /></Field>
        <MeasuresField name="initial_measures" />
      </Form>
    </div>
  );
}
