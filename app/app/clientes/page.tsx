import type { Metadata } from "next";
import { FileDown, Plus } from "lucide-react";
import Link from "next/link";
import { Empty, PageHead } from "@/components/ui";
import { date, phoneText } from "@/lib/format";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Clientes" };
const SIZE = 50;

export default async function Page({ searchParams }: PageProps<"/app/clientes">) {
  const { db } = await requireSession("admin", "comercial");
  const page = Math.max(1, Number((await searchParams).pagina) || 1);
  const { data, count } = await db.from("clients").select("*, leads(id)", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * SIZE, page * SIZE - 1);
  return (
    <>
      <PageHead title="Clientes">
        <a href="/api/exportar/clientes?formato=xlsx" className="btn-plain"><FileDown size={18} />Exportar a Excel</a>
        <Link href="/app/clientes/nuevo" className="btn-primary"><Plus size={18} />Nuevo cliente</Link>
      </PageHead>
      {data?.length ? (
        <ul className="panel divide-y divide-line">
          {data.map((c) => (
            <li key={c.id}><Link href={`/app/clientes/${c.id}`} className="grid gap-x-6 gap-y-0.5 px-4 py-3 text-sm hover:bg-ivory sm:grid-cols-[1.5fr_1fr_1fr_auto] sm:items-center">
              <b className="font-semibold">{c.name}</b><span className="num">{phoneText(c.phone)}</span><span className="text-slate">{c.city ?? "Sin ciudad"}</span>
              <span className="text-slate">{c.leads.length === 1 ? "1 proyecto" : `${c.leads.length} proyectos`}, desde {date(c.created_at)}</span>
            </Link></li>
          ))}
        </ul>
      ) : <Empty>Los clientes aparecen aquí cuando creas una oportunidad o llega una solicitud del sitio.</Empty>}
      {(count ?? 0) > SIZE && (
        <div className="mt-4 flex gap-2">
          {page > 1 && <Link className="btn-plain" href={`/app/clientes?pagina=${page - 1}`}>Anteriores</Link>}
          {page * SIZE < (count ?? 0) && <Link className="btn-plain" href={`/app/clientes?pagina=${page + 1}`}>Siguientes</Link>}
        </div>
      )}
    </>
  );
}
