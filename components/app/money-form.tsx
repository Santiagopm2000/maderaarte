"use client";
import { useRef, useState } from "react";
import { createExpense, createPayment } from "@/lib/actions/finance";
import { COST_KIND, PAYMENT_KIND, PAYMENT_METHOD } from "@/lib/labels";
import type { Result } from "@/lib/result";
import { uploadFile } from "@/lib/upload";
import { Form } from "../form";
import { toast } from "../toast";
import { Field, Options } from "../ui";

function Money({ initial }: { initial?: number }) {
  const [v, set] = useState(initial ? initial.toLocaleString("es-CO") : "");
  return <input name="amount" required inputMode="numeric" className="input num" value={v} onChange={(e) => { const d = e.target.value.replace(/\D/g, ""); set(d ? Number(d).toLocaleString("es-CO") : ""); }} />;
}

export function MoneyForm({ mode, projectId, leadId, today, suggested }: { mode: "payment" | "expense"; projectId: string; leadId: string; today: string; suggested?: { kind: string; amount: number } | null }) {
  const file = useRef<HTMLInputElement>(null);
  const [round, setRound] = useState(0);
  const run = async (prev: Result, data: FormData): Promise<Result> => {
    data.delete("receipt");
    const picked = file.current?.files?.[0];
    const r = await (mode === "payment" ? createPayment : createExpense)(prev, data);
    if (r?.ok && picked) {
      try { await uploadFile(picked, { leadId, kind: "comprobante", ...(mode === "payment" ? { paymentId: r.id } : { expenseId: r.id }) }); }
      catch (e) { toast(`Se guardó el registro, pero falta el comprobante. ${(e as Error).message}`, "error"); }
    }
    return r;
  };
  return (
    <Form key={round} action={run} submit={mode === "payment" ? "Registrar pago" : "Registrar gasto"} onDone={() => setRound(round + 1)} className="space-y-4 rounded-lg bg-ivory p-4">
      <input type="hidden" name="project_id" value={projectId} />
      <div className="grid gap-4 sm:grid-cols-2">
        {mode === "payment" ? <>
          <Field label="Tipo"><select name="kind" defaultValue={suggested?.kind} className="input"><Options from={PAYMENT_KIND} /></select></Field>
          <Field label="Valor"><Money initial={suggested?.amount} /></Field>
          <Field label="Fecha del pago"><input type="date" name="paid_on" required max={today} defaultValue={today} className="input" /></Field>
          <Field label="Medio"><select name="method" className="input"><Options from={PAYMENT_METHOD} /></select></Field>
          <Field label="Referencia (opcional)"><input name="reference" maxLength={100} className="input" /></Field>
        </> : <>
          <Field label="Concepto"><select name="category" className="input"><Options from={COST_KIND} /></select></Field>
          <Field label="Valor"><Money /></Field>
          <Field label="Descripción"><input name="description" required maxLength={200} className="input" /></Field>
          <Field label="Fecha"><input type="date" name="spent_on" required max={today} defaultValue={today} className="input" /></Field>
          <Field label="Proveedor (opcional)"><input name="supplier" maxLength={120} className="input" /></Field>
        </>}
        <Field label="Comprobante (foto o PDF)"><input ref={file} type="file" name="receipt" accept="image/*,application/pdf" className="input file:mr-3 file:border-0 file:bg-transparent file:font-semibold" /></Field>
      </div>
    </Form>
  );
}
