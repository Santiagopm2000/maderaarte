"use client";
import { Chair } from "@/components/logo";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-4 bg-navy p-6 text-center text-cream">
      <Chair className="h-28 w-auto" /><h1 className="title">No pudimos abrir esta página</h1>
      <p className="max-w-sm text-cream/85">Intenta de nuevo. Si sigue igual, avisa al administrador{error.digest && <> con este código: <b className="font-semibold">{error.digest}</b></>}.</p>
      <button type="button" onClick={reset} className="btn bg-cream text-navy">Intentar de nuevo</button>
    </main>
  );
}
