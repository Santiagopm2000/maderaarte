import type { Metadata } from "next";
import Link from "next/link";
import { Form } from "@/components/form";
import { Chair, Wordmark } from "@/components/logo";
import { setupProblem } from "@/lib/setup";
import { signIn } from "./actions";

export const metadata: Metadata = { title: "Ingresar" };

export default async function Page({ searchParams }: PageProps<"/ingresar">) {
  const { ir, motivo } = await searchParams;
  const problem = await setupProblem();
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col items-center justify-center gap-6 bg-navy px-8 py-12 text-cream">
        <Chair className="h-28 w-auto sm:h-44" />
        <Link href="/"><Wordmark className="h-12 w-auto sm:h-16" /></Link>
      </div>
      <div className="flex items-start justify-center px-5 py-10 lg:items-center">
        <div className="w-full max-w-sm">
          <h1 className="title">Ingresar</h1>
          {motivo === "sesion" && <p className="mt-2 text-sm text-slate">Tu sesión terminó. Ingresa de nuevo.</p>}
          {problem && <p role="alert" className="mt-4 rounded-lg bg-warn-soft p-4 text-sm leading-relaxed [overflow-wrap:anywhere] text-navy"><b className="font-semibold">Falta terminar la instalación.</b> {problem}</p>}
          <Form action={signIn} submit="Ingresar" className="mt-6 space-y-4 [&>button]:w-full">
            <input type="hidden" name="ir" value={typeof ir === "string" ? ir : ""} />
            <label className="block"><span className="label">Correo</span><input name="email" type="email" required autoComplete="username" className="input" /></label>
            <label className="block"><span className="label">Contraseña</span><input name="password" type="password" required autoComplete="current-password" className="input" /></label>
          </Form>
          <p className="mt-6 text-sm text-slate">Si olvidaste tu contraseña, el administrador puede asignarte una nueva.</p>
        </div>
      </div>
    </main>
  );
}
