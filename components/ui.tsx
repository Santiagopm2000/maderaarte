import Link from "next/link";
import type { ReactNode } from "react";

export type Tone = "ok" | "warn" | "bad" | "info" | "plain";
const TONE: Record<Tone, string> = {
  ok: "bg-ok-soft text-ok", warn: "bg-warn-soft text-warn", bad: "bg-bad-soft text-bad",
  info: "bg-[#e0e7f0] text-navy-3", plain: "bg-cream text-navy",
};
export const Badge = ({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) => (
  <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${TONE[tone]}`}>{children}</span>
);

const LIGHTS: Record<string, [string, string]> = {
  verde: ["bg-[#3a9a6e]", "A tiempo"], amarillo: ["bg-[#e0a21b]", "Próximo a vencer"], rojo: ["bg-[#c9402f]", "Atrasado"],
};
export function TrafficLight({ value }: { value: string | null }) {
  if (!value || !LIGHTS[value]) return null;
  const [color, label] = LIGHTS[value];
  return <span className="inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap"><span className={`size-2.5 rounded-full ${color}`} />{label}</span>;
}

export const PageHead = ({ title, children, back }: { title: ReactNode; children?: ReactNode; back?: { href: string; label: string } }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0">
      {back && <Link href={back.href} className="link mb-2 inline-block text-sm text-slate">{back.label}</Link>}
      <h1 className="title break-words">{title}</h1>
    </div>
    {children && <div className="flex flex-wrap gap-2">{children}</div>}
  </div>
);

export const Section = ({ title, action, children, id }: { title: ReactNode; action?: ReactNode; children: ReactNode; id?: string }) => (
  <section id={id} className="panel min-w-0 scroll-mt-20 p-4 sm:p-6">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="subtitle">{title}</h2>{action}</div>
    {children}
  </section>
);

export const Empty = ({ children }: { children: ReactNode }) => <p className="muted">{children}</p>;

export const Facts = ({ items, className = "" }: { items: [string, ReactNode][]; className?: string }) => (
  <dl className={`grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 ${className}`}>
    {items.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-slate">{k}</dt><dd className="font-medium break-words">{v || "Sin registrar"}</dd></div>)}
  </dl>
);

export const Field = ({ label, hint, children, className = "" }: { label: string; hint?: string; children: ReactNode; className?: string }) => (
  <label className={`block min-w-0 ${className}`}><span className="label">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-slate">{hint}</span>}</label>
);

export const Options = ({ from }: { from: Record<string, string> }) => <>{Object.entries(from).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</>;

/** Panel desplegable para formularios secundarios. */
export const Reveal = ({ label, children, className = "btn-plain", open }: { label: ReactNode; children: ReactNode; className?: string; open?: boolean }) => (
  <details className="group" open={open}>
    <summary className={`${className} list-none [&::-webkit-details-marker]:hidden`}>{label}</summary>
    <div className="mt-4">{children}</div>
  </details>
);
