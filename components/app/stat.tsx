import Link from "next/link";
export function Stat({ label, value, note, href, alert }: { label: string; value: string | number; note?: string; href?: string; alert?: boolean }) {
  const body = <><span className="block text-sm text-slate">{label}</span><span className={`num mt-1 block text-[clamp(1rem,4.4vw,1.5rem)] leading-tight font-bold tracking-tight whitespace-nowrap xl:text-[clamp(1.1rem,1.5vw,1.5rem)] ${alert ? "text-bad" : ""}`}>{value}</span>{note && <span className="mt-1 block text-xs text-slate">{note}</span>}</>;
  return href ? <Link href={href} className="panel block p-4 hover:border-navy/40">{body}</Link> : <div className="panel p-4">{body}</div>;
}
