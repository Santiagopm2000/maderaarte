import { CHAIR_BASE, CHAIR_BODY, CHAIR_PANEL, CHAIR_VIEWBOX, WORDMARK, WORDMARK_VIEWBOX } from "@/lib/logo-paths";

/** `on` indica el fondo sobre el que va el logo. */
export function Chair({ on = "navy", className }: { on?: "navy" | "light"; className?: string }) {
  const [body, panel] = on === "navy" ? ["#f7eee1", "#faf7f0"] : ["#1e2a3a", "#3c4e66"];
  return (
    <svg viewBox={CHAIR_VIEWBOX} className={className} aria-hidden="true">
      <path d={CHAIR_BODY + CHAIR_BASE} fill={body} />
      <path d={CHAIR_PANEL} fill={panel} />
    </svg>
  );
}

export function Wordmark({ className, title = "MaderArte" }: { className?: string; title?: string }) {
  return (
    <svg viewBox={WORDMARK_VIEWBOX} className={className} role="img" aria-label={title}>
      <path d={WORDMARK} fill="currentColor" />
    </svg>
  );
}

export function Logo({ on = "navy", className = "" }: { on?: "navy" | "light"; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${on === "navy" ? "text-cream" : "text-navy"} ${className}`}>
      <Chair on={on} className="h-9 w-auto" />
      <Wordmark className="h-6 w-auto" />
    </span>
  );
}
