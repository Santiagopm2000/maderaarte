import { NextResponse } from "next/server";
import { phoneText } from "@/lib/format";
import { getSession } from "@/lib/session";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sesión requerida" }, { status: 401 });
  const { db, user } = session;
  // Se quitan los caracteres con significado en los filtros de PostgREST
  const q = (new URL(request.url).searchParams.get("q") ?? "").replace(/[%_,()"\\:*]/g, " ").trim().slice(0, 60);
  if (q.length < 2) return NextResponse.json([]);
  const like = `%${q}%`;
  const digits = q.replace(/\D/g, "");
  const [projects, clients, leads] = await Promise.all([
    db.from("project_overview").select("*").or(`code.ilike."${like}",name.ilike."${like}",client_name.ilike."${like}",work_order_code.ilike."${like}"`).order("created_at", { ascending: false }).limit(8),
    db.from("clients").select("id, name, phone").or(`name.ilike."${like}"${digits.length > 3 ? `,phone.like."%${digits}%"` : ""}`).limit(5),
    db.from("leads").select("id, code, clients(name)").ilike("code", like).limit(5),
  ]);
  const sales = user.role === "admin" || user.role === "comercial";
  const hits = [
    ...(projects.data ?? []).map((p) => ({
      href: user.role === "contabilidad" ? `/app/finanzas/${p.id}` : p.work_order_id && (!sales || p.work_order_code?.toLowerCase().includes(q.toLowerCase())) ? `/app/produccion/${p.work_order_id}` : `/app/ventas/${p.lead_id}`,
      title: `${p.name}`, detail: [p.client_name, p.code, p.work_order_code].filter(Boolean).join(", "),
    })),
    ...(sales ? (clients.data ?? []).map((c) => ({ href: `/app/clientes/${c.id}`, title: c.name, detail: `Cliente, ${phoneText(c.phone)}` })) : []),
    ...(user.role !== "contabilidad" ? (leads.data ?? []).map((l) => ({ href: `/app/ventas/${l.id}`, title: l.code, detail: `Oportunidad de ${l.clients?.name}` })) : []),
  ];
  return NextResponse.json(hits);
}
