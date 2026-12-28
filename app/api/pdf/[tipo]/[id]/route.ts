import { NextResponse } from "next/server";
import { z } from "zod";
import { buildPdf, pdfResponse } from "@/lib/pdf/load";
import { getSession } from "@/lib/session";

export async function GET(_: Request, { params }: RouteContext<"/api/pdf/[tipo]/[id]">) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sesión requerida" }, { status: 401 });
  const p = z.object({ tipo: z.enum(["cotizacion", "contrato", "ot"]), id: z.uuid() }).safeParse(await params);
  // RLS decide si la persona puede ver el documento
  const pdf = p.success ? await buildPdf(session.db, p.data.tipo, p.data.id) : null;
  return pdf ? pdfResponse(pdf) : NextResponse.json({ error: "No se encontró el documento" }, { status: 404 });
}
