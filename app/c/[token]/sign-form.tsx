"use client";
import { useEffect, useRef, useState } from "react";
import { Form } from "@/components/form";
import { Field } from "@/components/ui";
import { signFromPortal } from "./actions";

/** Firma con el dedo o el mouse. Se envía como PNG con fondo transparente. */
export function SignForm({ token, id, name, document: doc }: { token: string; id: string; name: string; document: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState("");
  const drawing = useRef(false);
  useEffect(() => {
    const c = canvas.current!;
    const scale = Math.min(2, window.devicePixelRatio || 1);
    c.width = c.clientWidth * scale;
    c.height = c.clientHeight * scale;
    const ctx = c.getContext("2d")!;
    ctx.scale(scale, scale);
    Object.assign(ctx, { lineWidth: 2.4, lineCap: "round", lineJoin: "round", strokeStyle: "#1e2a3a" });
  }, []);
  const at = (e: React.PointerEvent) => { const r = canvas.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
  const end = () => { if (drawing.current) { drawing.current = false; setImage(canvas.current!.toDataURL("image/png")); } };
  const clear = () => { const c = canvas.current!; const ctx = c.getContext("2d")!; ctx.save(); ctx.resetTransform(); ctx.clearRect(0, 0, c.width, c.height); ctx.restore(); setImage(""); };
  return (
    <Form action={signFromPortal} submit="Firmar contrato" className="space-y-4 [&>button]:min-h-14 [&>button]:w-full [&>button]:text-base">
      <input type="hidden" name="token" value={token} /><input type="hidden" name="id" value={id} /><input type="hidden" name="signature" value={image} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre completo"><input name="name" required defaultValue={name} autoComplete="name" className="input" /></Field>
        <Field label="Cédula o NIT"><input name="document" required defaultValue={doc} className="input" /></Field>
      </div>
      <div>
        <div className="flex items-end justify-between"><span className="label">Firma en el recuadro</span><button type="button" onClick={clear} className="min-h-11 text-sm font-medium underline underline-offset-4">Borrar firma</button></div>
        <canvas ref={canvas} aria-label="Recuadro para firmar" className="h-44 w-full touch-none rounded-lg border-2 border-dashed border-navy/30 bg-white"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drawing.current = true; const [x, y] = at(e); const c = canvas.current!.getContext("2d")!; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 0.1, y); c.stroke(); }}
          onPointerMove={(e) => { if (!drawing.current) return; const c = canvas.current!.getContext("2d")!; const [x, y] = at(e); c.lineTo(x, y); c.stroke(); }}
          onPointerUp={end} onPointerCancel={end} />
      </div>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="accept" required className="mt-0.5 size-5 shrink-0 accent-navy" />Leí el contrato, acepto sus condiciones y firmo por medios electrónicos.</label>
    </Form>
  );
}
