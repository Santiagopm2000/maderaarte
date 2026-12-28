import Link from "next/link";
import { Chair } from "@/components/logo";
export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-4 bg-navy p-6 text-center text-cream">
      <Chair className="h-28 w-auto" /><h1 className="title">Esta página no existe</h1>
      <p className="max-w-sm text-cream/85">Revisa el enlace. Si es tu enlace privado, pide uno nuevo a Mader Arte.</p>
      <Link href="/" className="btn bg-cream text-navy">Ir al inicio</Link>
    </main>
  );
}
