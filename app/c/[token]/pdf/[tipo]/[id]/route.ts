import { NextResponse } from "next/server";
import { z } from "zod";
import { buildPdf, pdfResponse } from "@/lib/pdf/load";
import { portalAccess } from "@/lib/portal";

export async function GET(_: Request, { params }: RouteContext<"/c/[token]/pdf/[tipo]/[id]">) {
  const missing = NextResponse.json({ error: "No se encontró el documento" }, { status: 404 });
  const { token, ...rest } = await params;
  const p = z.object({ tipo: z.enum(["cotizacion", "contrato"]), id: z.uuid() }).safeParse(rest);
  const access = await portalAccess(token);
  if (!p.success || !access) return missing;
  if (p.data.tipo === "cotizacion") {
    const { data } = await access.db.from("quotes").select("status").eq("id", p.data.id).maybeSingle();
    if (!data || data.status === "borrador") return missing;
  }
  const pdf = await buildPdf(access.db, p.data.tipo, p.data.id);
  return pdf && pdf.clientId === access.clientId ? pdfResponse(pdf) : missing;
}
