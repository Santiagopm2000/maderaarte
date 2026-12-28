"use client";
import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { Enums } from "@/lib/db";
import { DOCUMENT_KIND } from "@/lib/labels";
import { uploadFile } from "@/lib/upload";
import { toast } from "../toast";

export function Uploader({ leadId, kinds, stageId, paymentId, expenseId, label = "Subir archivos" }: {
  leadId: string; kinds: Enums<"document_kind">[]; stageId?: string; paymentId?: string; expenseId?: string; label?: string;
}) {
  const [kind, setKind] = useState(kinds[0]);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const send = async (files: FileList) => {
    setBusy(true);
    let done = 0;
    for (const file of files) {
      try { await uploadFile(file, { leadId, kind, stageId, paymentId, expenseId }); done++; } catch (e) { toast((e as Error).message, "error"); }
    }
    if (done) { toast(done === 1 ? "Archivo guardado" : `${done} archivos guardados`); router.refresh(); }
    if (input.current) input.current.value = "";
    setBusy(false);
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {kinds.length > 1 && (
        <select aria-label="Tipo de archivo" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className="input w-auto">
          {kinds.map((k) => <option key={k} value={k}>{DOCUMENT_KIND[k]}</option>)}
        </select>
      )}
      <label className={`btn-plain ${busy ? "pointer-events-none opacity-60" : ""}`}>
        <Upload size={18} />{busy ? "Subiendo…" : label}
        <input ref={input} type="file" multiple accept="image/*,application/pdf,audio/*" className="sr-only" disabled={busy} onChange={(e) => e.target.files?.length && send(e.target.files)} />
      </label>
    </div>
  );
}
