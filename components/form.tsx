"use client";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useRef, type ReactNode } from "react";
import { unstable_rethrow } from "next/navigation";
import type { Result } from "@/lib/result";
import { toast } from "./toast";

type Action = (prev: Result, data: FormData) => Promise<Result>;

/** Formulario conectado a una acción del servidor: conserva lo escrito si hay error y muestra el resultado. */
export function Form({ action, children, submit, submitClass = "btn-primary", className = "space-y-4", onDone, reset = false }: {
  action: Action; children?: ReactNode; submit: ReactNode; submitClass?: string; className?: string; 
  onDone?: (r: NonNullable<Result>) => void; reset?: boolean;
}) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const primary = submitClass === "btn-primary";
  // El aviso se muestra aquí y no en un efecto: al guardar, el formulario puede desaparecer de la pantalla.
  const [state, run, pending] = useActionState(async (prev: Result, data: FormData): Promise<Result> => {
    let result: Result;
    try {
      result = await action(prev, data);
    } catch (e) {
      unstable_rethrow(e);
      result = { ok: false, message: "No hay conexión. Lo que escribiste sigue aquí: intenta de nuevo" };
    }
    if (result?.ok) {
      if (result.message) toast(result.message);
      if (reset) ref.current?.reset();
      onDone?.(result);
      if (result.redirect) router.push(result.redirect);
    } else if (result && !primary) toast(result.message ?? "No se pudo completar", "error");
    return result;
  }, null);
  return (
    <form
      ref={ref} className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => run(data));
      }}
    >
      {children}
      {state && !state.ok && primary && (
        <p role="alert" className="rounded-lg bg-bad-soft px-3 py-2 text-sm font-medium text-bad">{state.message}</p>
      )}
      <button className={submitClass} disabled={pending}>{pending ? "Guardando…" : submit}</button>
    </form>
  );
}
