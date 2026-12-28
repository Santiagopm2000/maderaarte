"use client";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/logo";

const LINKS = [["#muebles", "Lo que hacemos"], ["#proceso", "Cómo trabajamos"], ["#gamas", "Gamas"]];

export function Nav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-3 z-40 px-4">
      <div className="mx-auto max-w-3xl rounded-[1.75rem] bg-ivory/85 text-navy shadow-[0_2px_16px_rgb(30_42_58/.12)] backdrop-blur-md">
        <nav className="flex items-center justify-between gap-3 py-1.5 pr-1.5 pl-4" aria-label="Principal">
          <a href="#inicio" aria-label="Mader Arte, inicio"><Logo on="light" className="[&>svg:first-child]:h-8 [&>svg:last-child]:h-5" /></a>
          <div className="hidden items-center text-sm md:flex">
            {LINKS.map(([href, t]) => <a key={href} href={href} className="inline-flex min-h-11 items-center px-3 text-slate transition-colors hover:text-navy">{t}</a>)}
            <Link href="/ingresar" className="inline-flex min-h-11 items-center px-3 text-slate transition-colors hover:text-navy">Ingresar</Link>
          </div>
          <div className="flex items-center gap-1">
            <a href="#cotizar" className="btn rounded-full bg-navy px-5 text-cream hover:bg-navy-3">Cotizar</a>
            <button type="button" className="grid size-11 place-items-center rounded-full md:hidden" aria-expanded={open} aria-label={open ? "Cerrar menú" : "Abrir menú"} onClick={() => setOpen(!open)}>{open ? <X size={22} /> : <Menu size={22} />}</button>
          </div>
        </nav>
        {open && (
          <div className="grid px-4 pb-3 md:hidden">
            {LINKS.map(([href, t]) => <a key={href} href={href} onClick={() => setOpen(false)} className="flex min-h-12 items-center border-t border-line font-medium">{t}</a>)}
            <Link href="/ingresar" className="flex min-h-12 items-center border-t border-line font-medium">Ingresar</Link>
          </div>
        )}
      </div>
    </header>
  );
}
