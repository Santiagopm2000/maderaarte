"use client";
import { Copy } from "lucide-react";
import { regeneratePortal } from "@/lib/actions/sales";
import { Form } from "../form";
import { toast } from "../toast";

export function PortalLink({ url, clientId, seen }: { url: string; clientId: string; seen: string | null }) {
  return (
    <div className="mt-4 border-t border-line pt-4 text-sm">
      <h3 className="font-semibold">Enlace privado</h3>
      <p className="muted mt-1">Aquí el cliente aprueba, firma y sigue su proyecto. {seen ? `Lo abrió por última vez el ${seen}.` : "Aún no lo ha abierto."}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn-plain flex-1" onClick={() => navigator.clipboard ? navigator.clipboard.writeText(url).then(() => toast("Enlace copiado"), () => toast(url)) : toast(url)}><Copy size={16} />Copiar enlace</button>
        <a className="btn-plain" href={url} target="_blank" rel="noreferrer">Abrir</a>
      </div>
      <details className="mt-2">
        <summary className="inline-flex min-h-11 items-center text-slate underline underline-offset-4">Cambiar enlace</summary>
        <p className="muted mb-2">Úsalo si el enlace llegó a otra persona. El actual deja de funcionar.</p>
        <Form action={regeneratePortal} submit="Crear enlace nuevo" submitClass="btn-danger"><input type="hidden" name="id" value={clientId} /></Form>
      </details>
    </div>
  );
}
