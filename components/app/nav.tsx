"use client";
import { CalendarDays, Hammer, House, Layers, LogOut, Menu, Search, Settings, Users, Wallet, Handshake, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Role } from "@/lib/db";
import { ROLE } from "@/lib/labels";
import { signOut } from "@/app/ingresar/actions";
import { Chair, Logo } from "../logo";

type Item = { href: string; label: string; icon: LucideIcon; roles: Role[] };
const ITEMS: Item[] = [
  { href: "/app", label: "Inicio", icon: House, roles: ["admin", "comercial", "tecnico", "contabilidad"] },
  { href: "/app/ventas", label: "Ventas", icon: Handshake, roles: ["admin", "comercial"] },
  { href: "/app/agenda", label: "Agenda", icon: CalendarDays, roles: ["admin", "comercial", "tecnico"] },
  { href: "/app/produccion", label: "Producción", icon: Hammer, roles: ["admin", "comercial", "tecnico", "contabilidad"] },
  { href: "/app/finanzas", label: "Finanzas", icon: Wallet, roles: ["admin", "contabilidad"] },
  { href: "/app/clientes", label: "Clientes", icon: Users, roles: ["admin", "comercial"] },
  { href: "/app/materiales", label: "Materiales", icon: Layers, roles: ["admin", "comercial"] },
  { href: "/app/configuracion", label: "Configuración", icon: Settings, roles: ["admin"] },
];

export function Shell({ role, name, children }: { role: Role; name: string; children: React.ReactNode }) {
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  const items = ITEMS.filter((i) => i.roles.includes(role));
  const active = (href: string) => (href === "/app" ? path === href : path.startsWith(href) || (href === "/app/ventas" && path.startsWith("/app/cotizaciones")));
  useEffect(() => setMenu(false), [path]);
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js");
  }, []);
  const bottom = items.slice(0, 4);

  const link = (i: Item) => (
    <Link key={i.href} href={i.href} aria-current={active(i.href) ? "page" : undefined}
      className={`flex min-h-12 items-center gap-3 rounded-lg px-3 text-sm font-medium ${active(i.href) ? "bg-cream text-navy" : "text-cream/90 hover:bg-navy-2"}`}>
      <i.icon size={20} strokeWidth={1.75} />{i.label}
    </Link>
  );
  const account = (
    <div className="border-t border-cream/15 px-3 pt-4 text-sm">
      <p className="font-semibold">{name}</p><p className="text-cream/70">{ROLE[role]}</p>
      <form action={signOut}><button className="mt-2 inline-flex min-h-11 items-center gap-2 font-medium hover:underline"><LogOut size={18} />Cerrar sesión</button></form>
    </div>
  );

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15.5rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col bg-navy p-4 text-cream lg:flex">
        <Link href="/app" className="mb-6 px-2 pt-1"><Logo /></Link>
        <nav className="flex-1 space-y-1 overflow-y-auto" aria-label="Módulos">{items.map(link)}</nav>
        {account}
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center gap-3 bg-navy px-4 py-2 text-cream lg:border-b lg:border-line lg:bg-ivory lg:px-8 lg:py-3 lg:text-navy">
          <Link href="/app" aria-label="Inicio" className="lg:hidden"><Chair className="h-9 w-auto" /></Link>
          <SearchBox />
        </header>
        <main className="mx-auto max-w-[90rem] px-4 pt-6 pb-28 lg:px-8 lg:pb-12">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid auto-cols-fr grid-flow-col bg-navy pb-[env(safe-area-inset-bottom)] text-cream lg:hidden" aria-label="Módulos">
        {bottom.map((i) => (
          <Link key={i.href} href={i.href} aria-current={active(i.href) ? "page" : undefined}
            className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium ${active(i.href) ? "bg-navy-3" : "text-cream/85"}`}>
            <i.icon size={22} strokeWidth={1.75} />{i.label}
          </Link>
        ))}
        <button onClick={() => setMenu(true)} aria-expanded={menu} className="flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-cream/85"><Menu size={22} strokeWidth={1.75} />Más</button>
      </nav>
      {menu && (
        <div className="fixed inset-0 z-50 flex flex-col bg-navy p-4 text-cream lg:hidden" role="dialog" aria-modal="true" aria-label="Menú">
          <div className="mb-4 flex items-center justify-between"><Logo /><button onClick={() => setMenu(false)} aria-label="Cerrar menú" className="grid size-11 place-items-center"><X /></button></div>
          <nav className="flex-1 space-y-1 overflow-y-auto">{items.map(link)}</nav>
          {account}
        </div>
      )}
    </div>
  );
}

type Hit = { href: string; title: string; detail: string };

function SearchBox() {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const router = useRouter();
  useEffect(() => {
    if (q.trim().length < 2) return setHits(null);
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/buscar?q=${encodeURIComponent(q.trim())}`, { signal: ctl.signal });
        if (res.ok) setHits(await res.json());
      } catch { /* búsqueda reemplazada por una más reciente */ }
    }, 200);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q]);
  useEffect(() => {
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setHits(null);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);
  const go = (h: Hit) => { setQ(""); setHits(null); router.push(h.href); };
  return (
    <div ref={box} className="relative w-full max-w-xl">
      <Search size={18} className="pointer-events-none absolute top-3 left-3 text-slate" />
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar cliente, proyecto u orden de trabajo" placeholder="Buscar cliente, proyecto u OT"
        onKeyDown={(e) => { if (e.key === "Enter" && hits?.[0]) go(hits[0]); if (e.key === "Escape") setHits(null); }}
        className="input rounded-lg pl-10" />
      {hits && (
        <ul className="absolute inset-x-0 top-full z-50 mt-1 max-h-[60vh] overflow-auto rounded-lg border border-line bg-white py-1 text-navy shadow-xl">
          {hits.length === 0 && <li className="px-4 py-3 text-sm text-slate">No hay resultados para “{q}”</li>}
          {hits.map((h) => (
            <li key={h.href + h.title}><button onClick={() => go(h)} className="block w-full px-4 py-2.5 text-left hover:bg-cream"><span className="block text-sm font-semibold">{h.title}</span><span className="block text-xs text-slate">{h.detail}</span></button></li>
          ))}
        </ul>
      )}
    </div>
  );
}
