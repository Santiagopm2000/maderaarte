"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="panel max-w-lg p-6">
      <h1 className="subtitle">No se pudo cargar esta página</h1>
      <p className="muted mt-2 mb-4">Revisa tu conexión y vuelve a intentar. Lo que ya guardaste no se perdió.</p>
      <button onClick={reset} className="btn-primary">Volver a intentar</button>
    </div>
  );
}
