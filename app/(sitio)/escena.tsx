"use client";
import { useEffect, useRef, type ReactNode } from "react";

/** Sección alta con contenido fijo: publica en --p qué parte del recorrido lleva la persona. */
export function Escena({ className = "", id, label, children }: { className?: string; id?: string; label?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current!;
    let frame = 0;
    const paint = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
      el.style.setProperty("--p", p.toFixed(4));
    };
    const ask = () => { frame ||= requestAnimationFrame(paint); };
    paint();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    return () => { removeEventListener("scroll", ask); removeEventListener("resize", ask); cancelAnimationFrame(frame); };
  }, []);
  return <section ref={ref} id={id} aria-label={label} className={`escena ${className}`}>{children}</section>;
}
