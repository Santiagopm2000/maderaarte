import type { Metadata } from "next";
import { Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClientForm } from "@/components/app/client-form";
import { PortalLink } from "@/components/app/portal-link";
import { Badge, Empty, PageHead, Section } from "@/components/ui";
import { appUrl } from "@/lib/env";
import { date, dateTime } from "@/lib/format";
import { FURNITURE, LEAD_STAGE } from "@/lib/labels";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Cliente" };

export default async function Page({ params }: PageProps<"/app/clientes/[id]">) {
  const { id } = await params;
  const { db } = await requireSession("admin", "comercial");
  const [{ data: client }, { data: leads }, { data: portal }] = await Promise.all([
    db.from("clients").select("*").eq("id", id).maybeSingle(),
    db.from("leads").select("id, code, furniture_type, stage, created_at, projects(name)").eq("client_id", id).order("created_at", { ascending: false }),
    db.from("client_portals").select("token, last_seen_at").eq("client_id", id).maybeSingle(),
  ]);
  if (!client) notFound();
  return (
    <>
      <PageHead title={client.name} back={{ href: "/app/clientes", label: "Clientes" }}><Link href={`/app/ventas/nueva?cliente=${id}`} className="btn-primary"><Plus size={18} />Nueva oportunidad</Link></PageHead>
      <div className="grid items-start gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Section title="Datos de contacto"><ClientForm client={client} /></Section>
        <Section title="Proyectos">
          {leads?.length ? <ul className="divide-y divide-line">{leads.map((l) => (
            <li key={l.id}><Link href={`/app/ventas/${l.id}`} className="flex items-center justify-between gap-3 py-3 text-sm"><span><b>{l.projects?.name ?? FURNITURE[l.furniture_type]}</b><span className="block text-slate">{l.code}, {date(l.created_at)}</span></span><Badge>{LEAD_STAGE[l.stage]}</Badge></Link></li>
          ))}</ul> : <Empty>Crea la primera oportunidad de este cliente.</Empty>}
          {portal && <PortalLink url={`${appUrl()}/c/${portal.token}`} clientId={id} seen={portal.last_seen_at ? dateTime(portal.last_seen_at) : null} />}
        </Section>
      </div>
    </>
  );
}
