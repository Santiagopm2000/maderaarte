"use client";
import { useState } from "react";
import { FURNITURE } from "@/lib/labels";
import { Form } from "@/components/form";
import { requestQuote } from "./actions";

export function ContactForm({ initial }: { initial?: string }) {
  const [sent, setSent] = useState<string>();
  if (sent) return <p role="status" className="font-display text-3xl leading-snug">{sent}</p>;
  return (
    <Form action={requestQuote} submit="Pedir una visita" onDone={(r) => setSent(r.message)} className="grid gap-4 sm:grid-cols-2 [&>button]:sm:col-span-2 [&>button]:sm:justify-self-start [&>p]:sm:col-span-2">
      <label className="block"><span className="label">Nombre</span><input name="name" required maxLength={160} autoComplete="name" className="input" /></label>
      <label className="block"><span className="label">Celular o WhatsApp</span><input name="phone" type="tel" required autoComplete="tel" className="input" /></label>
      <label className="block"><span className="label">Qué necesitas</span>
        <select name="furniture_type" required defaultValue={initial ?? ""} key={initial} className="input">
          <option value="" disabled>Elige una opción</option>
          {Object.entries(FURNITURE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className="block"><span className="label">Ciudad</span><input name="city" maxLength={80} autoComplete="address-level2" className="input" /></label>
      <label className="block sm:col-span-2"><span className="label">Cuéntanos del espacio</span>
        <textarea name="description" rows={4} maxLength={1500} className="input" placeholder="Medidas aproximadas, materiales que te gustan, para cuándo lo necesitas" /></label>
      <input name="sitio_web" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px]" />
    </Form>
  );
}
