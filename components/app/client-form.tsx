import { saveClient } from "@/lib/actions/sales";
import type { Row } from "@/lib/db";
import { phoneText } from "@/lib/format";
import { Form } from "../form";
import { Field } from "../ui";

export const ClientForm = ({ client }: { client?: Row<"clients"> }) => (
  <Form action={saveClient} submit={client ? "Guardar cambios" : "Crear cliente"}>
    {client && <input type="hidden" name="id" value={client.id} />}
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Nombre"><input name="name" required maxLength={160} defaultValue={client?.name} className="input" /></Field>
      <Field label="Celular o WhatsApp"><input name="phone" type="tel" required defaultValue={client && phoneText(client.phone)} className="input" /></Field>
      <Field label="Cédula o NIT"><input name="document" maxLength={40} defaultValue={client?.document ?? ""} className="input" /></Field>
      <Field label="Correo"><input name="email" type="email" defaultValue={client?.email ?? ""} className="input" /></Field>
      <Field label="Dirección"><input name="address" maxLength={200} defaultValue={client?.address ?? ""} className="input" /></Field>
      <Field label="Ciudad"><input name="city" maxLength={80} defaultValue={client?.city ?? ""} className="input" /></Field>
      <Field label="Notas" className="sm:col-span-2"><textarea name="notes" rows={2} defaultValue={client?.notes ?? ""} className="input" /></Field>
    </div>
  </Form>
);
