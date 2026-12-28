import { api, ApiError, phoneKey } from "@/lib/api";
import { appUrl } from "@/lib/env";
import { dateTime } from "@/lib/format";
import { APPOINTMENT, FURNITURE, LEAD_STAGE, QUOTE_STATUS, STAGE, TIER } from "@/lib/labels";

/** Resumen de un cliente por teléfono. No incluye costos, márgenes ni utilidades. */
export const GET = api(async (_, db, { params }: RouteContext<"/api/v1/clientes/[telefono]">) => {
  const phone = phoneKey((await params).telefono);
  const { data: c } = await db.from("clients").select(`name, client_portals(token), leads(id, code, furniture_type, stage, created_at,
      appointments(type, status, starts_at),
      projects(code, name, status, quotes(code, tier, status, total, deposit_amount, valid_until), contracts(status), payments(amount, status), work_orders(code, stage, due_date)))`)
    .eq("phone", phone).order("created_at", { referencedTable: "leads", ascending: false }).maybeSingle();
  if (!c) throw new ApiError(404, "No hay un cliente con ese teléfono");
  return {
    cliente: { nombre: c.name, enlace: c.client_portals ? `${appUrl()}/c/${c.client_portals.token}` : null },
    proyectos: c.leads.map((l) => {
      const p = l.projects;
      const approved = p?.quotes.find((q) => q.status === "aprobada");
      const paid = (p?.payments ?? []).filter((x) => x.status === "validado").reduce((s, x) => s + x.amount, 0);
      return {
        oportunidad_id: l.id, codigo: p?.code ?? l.code, nombre: p?.name ?? FURNITURE[l.furniture_type], tipo_mueble: l.furniture_type, etapa_comercial: LEAD_STAGE[l.stage], cancelado: p?.status === "cancelado",
        cotizaciones: (p?.quotes ?? []).filter((q) => q.status !== "borrador").map((q) => ({ codigo: q.code, gama: TIER[q.tier], estado: QUOTE_STATUS[q.status], total: q.total, anticipo: q.deposit_amount, vence: q.valid_until })),
        contrato_firmado: !!p?.contracts.some((k) => k.status === "firmado"),
        produccion: p?.work_orders ? { ot: p.work_orders.code, etapa: STAGE[p.work_orders.stage], entrega_estimada: p.work_orders.due_date } : null,
        pagos: approved ? { total: approved.total, pagado: paid, saldo: approved.total - paid } : null,
        proximas_citas: l.appointments.filter((a) => (a.status === "programada" || a.status === "solicitada") && Date.parse(a.starts_at) > Date.now()).map((a) => ({ tipo: APPOINTMENT[a.type], confirmada: a.status === "programada", inicio: a.starts_at, inicio_local: dateTime(a.starts_at) })),
      };
    }),
  };
});
