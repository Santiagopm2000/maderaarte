import type { Metadata } from "next";
import Link from "next/link";
import { Form } from "@/components/form";
import { Badge, Empty, Field, Options, PageHead, Reveal } from "@/components/ui";
import { saveMaterial } from "@/lib/actions/admin";
import type { Row } from "@/lib/db";
import { money } from "@/lib/format";
import { TIER, UNIT } from "@/lib/labels";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Materiales" };

const Fields = ({ m, tier }: { m?: Row<"materials">; tier: string }) => (
  <Form action={saveMaterial} submit={m ? "Guardar cambios" : "Agregar material"} reset={!m} className="space-y-4 rounded-lg bg-ivory p-4">
    {m && <input type="hidden" name="id" value={m.id} />}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Field label="Nombre"><input name="name" required maxLength={160} defaultValue={m?.name} className="input" /></Field>
      <Field label="Clase"><select name="kind" defaultValue={m?.kind ?? "material"} className="input"><option value="material">Material</option><option value="herraje">Herraje</option></select></Field>
      <Field label="Gama"><select name="tier" defaultValue={m?.tier ?? tier} className="input"><Options from={TIER} /></select></Field>
      <Field label="Se cobra por"><select name="unit" defaultValue={m?.unit ?? "lamina"} className="input"><Options from={UNIT} /></select></Field>
      <Field label="Costo por unidad"><input name="unit_cost" required inputMode="numeric" defaultValue={m && Math.round(m.unit_cost).toLocaleString("es-CO")} className="input num" /></Field>
      <Field label="Proveedor (opcional)"><input name="supplier" maxLength={120} defaultValue={m?.supplier ?? ""} className="input" /></Field>
    </div>
    <label className={`flex min-h-11 items-center gap-2 text-sm font-medium ${m ? "" : "hidden"}`}><input type="checkbox" name="active" defaultChecked={m?.active ?? true} className="size-5 accent-navy" />Disponible para cotizar</label>
  </Form>
);

export default async function Page({ searchParams }: PageProps<"/app/materiales">) {
  const { db, user } = await requireSession("admin", "comercial");
  const tier = (await searchParams).gama === "premium" ? "premium" : "media";
  const { data } = await db.from("materials").select("*").eq("tier", tier).order("kind").order("name");
  const admin = user.role === "admin";
  return (
    <>
      <PageHead title="Materiales" />
      <div className="mb-5 flex gap-2">{(["media", "premium"] as const).map((t) => <Link key={t} href={`/app/materiales?gama=${t}`} aria-current={t === tier ? "true" : undefined} className={`inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-semibold ${t === tier ? "bg-navy text-cream" : "bg-cream"}`}>{TIER[t]}</Link>)}</div>
      {admin && <div className="mb-5"><Reveal label="Agregar material" className="btn-primary"><Fields tier={tier} key={tier} /></Reveal></div>}
      {(["material", "herraje"] as const).map((k) => {
        const list = data?.filter((m) => m.kind === k) ?? [];
        const row = (m: Row<"materials">) => <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm"><span><b className="font-semibold">{m.name}</b>{m.supplier && <span className="block text-slate">{m.supplier}</span>}</span><span className="flex items-center gap-3">{!m.active && <Badge tone="warn">No disponible</Badge>}<span className="num">{money(m.unit_cost)} por {UNIT[m.unit]}</span></span></span>;
        return <section key={k} className="mb-6"><h2 className="subtitle mb-3">{k === "material" ? "Materiales" : "Herrajes"}</h2>
          {list.length ? <ul className="panel divide-y divide-line px-4">{list.map((m) => <li key={m.id}>{admin ? <details><summary className="list-none [&::-webkit-details-marker]:hidden">{row(m)}</summary><div className="pb-4"><Fields m={m} tier={tier} key={m.updated_at} /></div></details> : row(m)}</li>)}</ul> : <Empty>Aún no hay {k === "material" ? "materiales" : "herrajes"} en esta gama.</Empty>}</section>;
      })}
      {admin && <p className="muted">Cambiar un costo no modifica las cotizaciones que ya existen.</p>}
    </>
  );
}
