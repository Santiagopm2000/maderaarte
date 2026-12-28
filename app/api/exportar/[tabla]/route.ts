import { NextResponse } from "next/server";
import writeExcelFile from "write-excel-file/node";
import type { Role } from "@/lib/db";
import { dayKey } from "@/lib/format";
import { COST_KIND, PAYMENT_KIND, PAYMENT_METHOD, PAYMENT_STATUS, PROJECT_STATUS } from "@/lib/labels";
import { all } from "@/lib/paging";
import { getSession } from "@/lib/session";

type Db = NonNullable<Awaited<ReturnType<typeof getSession>>>["db"];
type Cell = string | number | null | undefined;
type Export = { roles: Role[]; head: string[]; rows: (db: Db) => Promise<Cell[][]> };

const EXPORTS: Record<string, Export> = {
  proyectos: {
    roles: ["admin", "contabilidad"],
    head: ["Proyecto", "Nombre", "Cliente", "Teléfono", "Estado", "Fecha de aprobación", "Venta sin IVA", "Venta total", "Anticipo pactado", "Recaudado", "Saldo pendiente", "Costo estimado", "Materiales", "Herrajes", "Mano de obra", "Transporte", "Otros gastos", "Costo real", "Utilidad estimada", "Utilidad a la fecha", "Margen a la fecha %"],
    rows: async (db) => (await all((a, b) => db.from("project_finance").select("*").order("code").range(a, b))).map((r) => [r.code, r.name, r.client_name, r.client_phone, PROJECT_STATUS[r.status!], r.approved_at && dayKey(r.approved_at), r.sold_subtotal, r.sold_total, r.deposit_amount, r.collected, r.receivable, r.estimated_cost, r.real_material, r.real_hardware, r.real_labor, r.real_transport, r.real_other, r.real_cost, r.estimated_profit, r.real_profit, r.real_margin]),
  },
  pagos: {
    roles: ["admin", "contabilidad"], head: ["Fecha", "Proyecto", "Nombre", "Cliente", "Tipo", "Medio", "Referencia", "Estado", "Valor"],
    rows: async (db) => (await all((a, b) => db.from("payments").select("*, projects(code, name, leads(clients(name)))").order("paid_on").order("id").range(a, b))).map((p) => [p.paid_on, p.projects?.code, p.projects?.name, p.projects?.leads?.clients?.name, PAYMENT_KIND[p.kind], PAYMENT_METHOD[p.method], p.reference, PAYMENT_STATUS[p.status], p.amount]),
  },
  gastos: {
    roles: ["admin", "contabilidad"], head: ["Fecha", "Proyecto", "Nombre", "Concepto", "Descripción", "Proveedor", "Valor"],
    rows: async (db) => (await all((a, b) => db.from("expenses").select("*, projects(code, name)").order("spent_on").order("id").range(a, b))).map((e) => [e.spent_on, e.projects?.code, e.projects?.name, COST_KIND[e.category], e.description, e.supplier, e.amount]),
  },
  clientes: {
    roles: ["admin", "comercial"], head: ["Nombre", "Documento", "Teléfono", "Correo", "Dirección", "Ciudad", "Creado"],
    rows: async (db) => (await all((a, b) => db.from("clients").select("*").order("name").order("id").range(a, b))).map((c) => [c.name, c.document, c.phone, c.email, c.address, c.city, dayKey(c.created_at)]),
  },
};

// Un texto que empieza por = + - @ se ejecutaría como fórmula al abrir el CSV
const csv = (v: Cell) => {
  const t = typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : `${v ?? ""}`;
  return /[";\n\r]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
};

export async function GET(request: Request, { params }: RouteContext<"/api/exportar/[tabla]">) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sesión requerida" }, { status: 401 });
  const { tabla } = await params;
  const spec = Object.hasOwn(EXPORTS, tabla) ? EXPORTS[tabla] : null;
  if (!spec) return NextResponse.json({ error: "No existe ese reporte" }, { status: 404 });
  if (!spec.roles.includes(session.user.role)) return NextResponse.json({ error: "Tu perfil no tiene acceso a este reporte" }, { status: 403 });
  const rows = await spec.rows(session.db);
  const name = `${tabla}-${dayKey()}`;
  if (new URL(request.url).searchParams.get("formato") === "csv") {
    // BOM y punto y coma: así Excel en español abre bien tildes y columnas
    return new Response("\ufeff" + [spec.head, ...rows].map((r) => r.map(csv).join(";")).join("\r\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${name}.csv"`, "cache-control": "no-store" } });
  }
  const data = [
    spec.head.map((h) => ({ value: h, fontWeight: "bold" as const, backgroundColor: "#1E2A3A", textColor: "#F7EEE1" })),
    ...rows.map((r) => r.map((v) => (v == null || v === "" ? null : typeof v === "number" ? { value: v, type: Number, format: "#,##0" } : { value: v, type: String }))),
  ];
  const file = await writeExcelFile(data, { columns: spec.head.map((h, i) => ({ width: Math.min(40, Math.max(h.length + 2, ...rows.slice(0, 200).map((r) => `${r[i] ?? ""}`.length + 2))) })), stickyRowsCount: 1 }).toBuffer();
  return new Response(new Uint8Array(file), { headers: { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "content-disposition": `attachment; filename="${name}.xlsx"`, "cache-control": "no-store" } });
}
