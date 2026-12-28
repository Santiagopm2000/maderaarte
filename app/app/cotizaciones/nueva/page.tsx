import { notFound } from "next/navigation";
import { QuoteEditor } from "@/components/app/quote-editor";
import { PageHead } from "@/components/ui";
import { FURNITURE } from "@/lib/labels";
import { requireSession } from "@/lib/session";

export const metadata = { title: "Nueva cotización" };

export default async function Page({ searchParams }: PageProps<"/app/cotizaciones/nueva">) {
  const { db } = await requireSession("admin", "comercial");
  const { oportunidad } = await searchParams;
  if (typeof oportunidad !== "string") notFound();
  const [{ data: lead }, { data: s }, { data: materials }] = await Promise.all([
    db.from("leads").select("id, description, furniture_type, clients(name), projects(name)").eq("id", oportunidad).maybeSingle(),
    db.from("settings").select("*").single(),
    db.from("materials").select("id, name, kind, tier, unit, unit_cost").eq("active", true).order("name"),
  ]);
  if (!lead || !s) notFound();
  return (
    <>
      <PageHead title={`Cotización para ${lead.clients?.name}`} back={{ href: `/app/ventas/${lead.id}`, label: "Volver al proyecto" }} />
      <QuoteEditor id={null} leadId={lead.id} materials={materials ?? []} margins={{ media: s.margin_media, premium: s.margin_premium }}
        initial={{ tier: "media", project_name: lead.projects?.name ?? `${FURNITURE[lead.furniture_type]} ${lead.clients?.name.split(" ").at(-1) ?? ""}`.trim(), scope: lead.description, margin_percent: s.margin_media, tax_rate: s.tax_rate, deposit_percent: 50, delivery_days: s.delivery_days, items: [] }} />
    </>
  );
}
