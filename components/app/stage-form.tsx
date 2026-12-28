"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { setStage } from "@/lib/actions/operations";
import type { Enums } from "@/lib/db";
import { STAGE, STAGES } from "@/lib/labels";
import { uploadFile } from "@/lib/upload";
import { toast } from "../toast";

/** Cambio de etapa pensado para el celular: un botón grande, foto de evidencia y nota opcional. */
export function StageForm({ id, leadId, stage }: { id: string; leadId: string; stage: Enums<"production_stage"> }) {
  const at = STAGES.indexOf(stage);
  const next = STAGES[at + 1];
  const [files, setFiles] = useState<File[]>([]);
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const go = (to: string) => start(async () => {
    try {
      const data = new FormData();
      data.set("id", id); data.set("stage", to); data.set("note", note);
      const r = await setStage(null, data);
      if (!r?.ok) { toast(r?.message ?? "No se pudo actualizar", "error"); return; }
      for (const f of input.current?.files ?? []) { try { await uploadFile(f, { leadId, kind: "evidencia", stageId: r.id }); } catch (e) { toast((e as Error).message, "error"); } }
      setNote(""); setFiles([]); if (input.current) input.current.value = "";
      toast(`La orden quedó en: ${STAGE[to as typeof stage]}`);
      router.refresh();
    } catch { toast("No hay conexión. Intenta de nuevo", "error"); }
  });
  return (
    <div className="mt-5 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="btn-plain min-h-12"><span>{files.length ? `${files.length} foto${files.length > 1 ? "s" : ""} lista${files.length > 1 ? "s" : ""}` : "Agregar fotos de evidencia"}</span><input ref={input} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => setFiles([...(e.target.files ?? [])])} /></label>
        <input aria-label="Nota" placeholder="Nota (opcional al avanzar)" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} className="input min-h-12" />
      </div>
      <button className="btn-primary min-h-14 w-full text-base" disabled={pending} onClick={() => go(next)}>{pending ? "Guardando…" : `Pasar a: ${STAGE[next]}`}</button>
      {at > 0 && <details><summary className="inline-flex min-h-11 items-center text-sm text-slate underline underline-offset-4">Regresar a una etapa anterior</summary>
        <p className="muted mb-2">Escribe el motivo en la nota y elige la etapa.</p>
        <div className="flex flex-wrap gap-2">{STAGES.slice(0, at).map((s) => <button key={s} className="btn-plain" disabled={pending} onClick={() => go(s)}>{STAGE[s]}</button>)}</div></details>}
    </div>
  );
}
