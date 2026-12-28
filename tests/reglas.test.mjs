import assert from "node:assert/strict";
import { before, test } from "node:test";
import { PNG, anon, day, items, login, newLead, ok, quote, root } from "./helpers.mjs";

let admin, comercial, tecnico, contabilidad;
before(async () => { [admin, comercial, tecnico, contabilidad] = await Promise.all(["admin", "comercial", "tecnico", "contabilidad"].map(login)); });
const denied = async (q, pattern = /./) => { const { error } = await q; assert.ok(error, "debía fallar"); assert.match(error.message, pattern); };
const sign = (id) => root.rpc("sign_contract", { p_contract: id, p_name: "Cliente de prueba", p_document: "123456", p_signature: PNG, p_ip: "", p_user_agent: "" });

test("calcula cantidades, precio, IVA, anticipo y utilidad", async () => {
  const { lead } = await newLead(comercial);
  const id = ok(await comercial.rpc("save_quote", { p_quote: null, p_lead: lead.id, p: quote({ deposit_percent: 60 }) }));
  const q = ok(await comercial.from("quotes").select().eq("id", id).single());
  // 2 piezas de 1 × 2 m = 4 m² × 100.000 + 3 días × 200.000 = 1.000.000
  assert.equal(q.cost_total, 1000000); assert.equal(q.subtotal, 2000000); assert.equal(q.tax_amount, 380000); assert.equal(q.total, 2380000);
  assert.equal(q.deposit_amount, 1428000); assert.equal(q.balance_amount, 952000); assert.equal(q.estimated_profit, 1000000);
  ok(await comercial.rpc("save_quote", { p_quote: id, p_lead: lead.id, p: quote({ items: items({ quantity: 1 }) }) }));
  assert.equal(ok(await comercial.from("quotes").select("cost_total").eq("id", id).single()).cost_total, 800000);
  await denied(comercial.rpc("save_quote", { p_quote: null, p_lead: lead.id, p: quote({ items: items({ height_cm: null }) }) }), /ancho y alto/);
  await denied(comercial.rpc("save_quote", { p_quote: null, p_lead: lead.id, p: quote({ deposit_percent: 30 }) }));
});

test("flujo completo: la OT nace solo con cotización aprobada, contrato firmado y anticipo validado", async () => {
  const { lead } = await newLead(comercial);
  const p_quote = ok(await comercial.rpc("save_quote", { p_quote: null, p_lead: lead.id, p: quote() }));
  await denied(comercial.rpc("approve_quote", { p_quote, p_name: "Cliente", p_via: "presencial" }), /enviada/);
  ok(await comercial.rpc("send_quote", { p_quote }));
  await denied(comercial.rpc("save_quote", { p_quote, p_lead: lead.id, p: quote({ margin_percent: 10 }) }), /ya se envió/);
  const other = ok(await comercial.rpc("duplicate_quote", { p_quote }));
  const contract = ok(await comercial.rpc("approve_quote", { p_quote, p_name: "Cliente", p_via: "presencial" }));
  assert.equal(ok(await comercial.from("quotes").select("status").eq("id", other).single()).status, "rechazada");
  const { project_id, total } = ok(await comercial.from("quotes").select("project_id, total").eq("id", p_quote).single());
  const order = async () => ok(await admin.from("work_orders").select().eq("project_id", project_id).maybeSingle());

  // El anticipo llega antes de la firma: aún no hay OT
  const pay = (amount) => contabilidad.from("payments").insert({ project_id, kind: "anticipo", amount, method: "efectivo", paid_on: day() }).select().single();
  const half = ok(await pay(500000));
  assert.equal(half.status, "por_validar");
  await denied(comercial.rpc("review_payment", { p_payment: half.id, p_approve: true }), /permiso/);
  await denied(root.rpc("review_payment", { p_payment: half.id, p_approve: true }), /permiso/);
  ok(await contabilidad.rpc("review_payment", { p_payment: half.id, p_approve: true }));
  await denied(comercial.rpc("sign_contract", { p_contract: contract, p_name: "Cliente", p_document: "123456", p_signature: PNG, p_ip: "", p_user_agent: "" }));
  ok(await sign(contract));
  await denied(sign(contract), /pendiente de firma/);
  assert.equal(await order(), null, "un anticipo parcial no genera la OT");
  const rest = ok(await pay(690000));
  ok(await contabilidad.rpc("review_payment", { p_payment: rest.id, p_approve: true }));
  const w = await order();
  assert.match(w.code, /^OT-\d{4}-\d{4}$/); assert.equal(w.stage, "pendiente"); assert.equal(w.due_date, day(20));
  assert.equal(ok(await comercial.from("leads").select("stage").eq("id", lead.id).single()).stage, "ganado");

  // No se puede cobrar más de lo vendido
  const extra = ok(await pay(total));
  await denied(contabilidad.rpc("review_payment", { p_payment: extra.id, p_approve: true }), /supera el saldo/);
  ok(await contabilidad.rpc("review_payment", { p_payment: extra.id, p_approve: false, p_reason: "Valor equivocado" }));

  // Producción
  const step = (p_stage, p_note = null, db = tecnico) => db.rpc("set_production_stage", { p_work_order: w.id, p_stage, p_note });
  await denied(step("corte"), /medidas definitivas/);
  ok(await tecnico.rpc("save_final_measures", { p_lead: lead.id, p_measures: [{ label: "Muro", width: 100, height: 200, depth: 60 }] }));
  await denied(step("corte"), /responsable/);
  ok(await admin.from("work_orders").update({ responsible_id: tecnico.uid }).eq("id", w.id));
  await denied(step("armado"), /una etapa a la vez/);
  await denied(step("corte", null, comercial), /permiso/);
  ok(await step("corte"));
  await denied(tecnico.rpc("save_final_measures", { p_lead: lead.id, p_measures: [] }), /después de iniciar/);
  await denied(step("pendiente"), /por qué/);
  ok(await step("pendiente", "Faltó material")); 
  for (const s of ["corte", "armado", "acabados", "listo_instalacion", "instalacion", "entregado"]) ok(await step(s));
  assert.equal(ok(await admin.from("projects").select("status").eq("id", project_id).single()).status, "entregado");
  await denied(step("corte", "otra vez"), /ya se entregó/);

  // Finanzas del proyecto
  ok(await contabilidad.from("expenses").insert({ project_id, category: "material", description: "Tableros", amount: 700000, spent_on: day() }));
  const f = ok(await contabilidad.from("project_finance").select().eq("id", project_id).single());
  assert.equal(f.collected, 1190000); assert.equal(f.receivable, total - 1190000); assert.equal(f.real_cost, 700000); assert.equal(f.real_profit, 1300000); assert.equal(f.real_margin, 65);

  // Un contrato firmado es inmutable, incluso para el servidor
  await denied(root.from("contracts").update({ signer_name: "Otra persona" }).eq("id", contract), /no se puede modificar/);
  const types = ok(await root.from("outbox_events").select("type").eq("payload->oportunidad->>id", lead.id)).map((e) => e.type);
  for (const t of ["prospecto.creado", "cotizacion.enviada", "cotizacion.aprobada", "contrato.firmado", "pago.validado", "ot.creada", "ot.etapa"]) assert.ok(types.includes(t), `falta el evento ${t}`);
});

test("la agenda no permite cruces ni horarios por fuera de la jornada", async () => {
  const { lead } = await newLead(comercial);
  let date, slots = [];
  for (let n = 20; !slots.length; n++) { date = day(n); slots = ok(await comercial.rpc("available_slots", { p_date: date, p_minutes: 60, p_user: tecnico.uid })); }
  const { starts_at, ends_at } = slots[0];
  const row = { lead_id: lead.id, type: "visita", assigned_to: tecnico.uid, starts_at, ends_at };
  // Dos personas reservan a la vez: solo una lo logra
  const both = await Promise.all([comercial.from("appointments").insert(row).select().single(), admin.from("appointments").insert(row).select().single()]);
  assert.equal(both.filter((r) => !r.error).length, 1);
  assert.match(both.find((r) => r.error).error.message, /appointments_sin_cruces/);
  const after = ok(await comercial.rpc("available_slots", { p_date: date, p_minutes: 60, p_user: tecnico.uid }));
  assert.ok(!after.some((s) => s.starts_at === starts_at), "el horario ocupado no debe ofrecerse");
  await denied(comercial.from("appointments").insert({ ...row, starts_at: `${date}T20:00:00-05:00`, ends_at: `${date}T21:00:00-05:00` }), /fuera del horario/);
  await denied(comercial.from("appointments").insert({ ...row, starts_at: "2020-01-02T10:00:00-05:00", ends_at: "2020-01-02T11:00:00-05:00" }), /futuras/);
  const a = both.find((r) => !r.error).data;
  ok(await tecnico.from("appointments").update({ status: "en_curso" }).eq("id", a.id));
  const done = ok(await tecnico.from("appointments").update({ status: "completada" }).eq("id", a.id).select().single());
  assert.ok(done.check_in_at && done.finished_at);
  await denied(tecnico.from("appointments").update({ status: "programada" }).eq("id", a.id), /cerrada/);
});

test("cada rol ve y cambia solo lo suyo", async () => {
  const rows = async (db, t) => (await db.from(t).select("*").limit(5)).data?.length ?? 0;
  for (const t of ["quotes", "quote_items", "contracts", "materials", "payments", "expenses", "project_finance", "client_portals", "outbox_events"]) assert.equal(await rows(tecnico, t), 0, `tecnico no debe leer ${t}`);
  for (const t of ["payments", "expenses", "project_finance", "outbox_events"]) assert.equal(await rows(comercial, t), 0, `comercial no debe leer ${t}`);
  for (const t of ["client_portals", "appointments", "outbox_events"]) assert.equal(await rows(contabilidad, t), 0, `contabilidad no debe leer ${t}`);
  for (const t of ["payments", "project_finance", "quotes"]) assert.ok((await rows(contabilidad, t)) > 0, `contabilidad debe leer ${t}`);
  for (const t of ["users", "clients", "leads", "projects", "quotes", "payments", "work_orders", "documents", "settings", "client_portals"]) assert.equal(await rows(anon, t), 0, `anónimo no debe leer ${t}`);

  await denied(contabilidad.from("clients").insert({ name: "Intruso", phone: "573001112233" }));
  await denied(tecnico.from("payments").insert({ project_id: crypto.randomUUID(), kind: "anticipo", amount: 1, method: "efectivo", paid_on: day() }));
  await denied(comercial.from("quotes").update({ total: 1 }).neq("id", crypto.randomUUID()));
  await denied(comercial.from("payments").update({ status: "validado" }).neq("id", crypto.randomUUID()));
  await denied(anon.rpc("run_jobs")); await denied(admin.rpc("run_jobs"));
  await denied(anon.rpc("register_prospect", { p: {} }));
  await denied(comercial.rpc("try_create_work_order", { p_project: crypto.randomUUID() }));
  // Nadie se sube el rol
  await comercial.from("users").update({ role: "admin" }).eq("id", comercial.uid);
  assert.equal(ok(await root.from("users").select("role").eq("id", comercial.uid).single()).role, "comercial");
  await denied(admin.from("users").update({ role: "comercial" }).eq("id", admin.uid), /al menos un administrador/);
  // El historial no le muestra dinero al técnico
  assert.equal(ok(await tecnico.from("activity_logs").select("entity").in("entity", ["payments", "expenses", "quotes", "contracts"])).length, 0);
});

test("una cuenta sin perfil o inactiva no ve nada", async () => {
  const uid = tecnico.uid;
  ok(await root.from("users").update({ active: false }).eq("id", uid));
  try {
    for (const t of ["clients", "leads", "work_orders", "users"]) assert.equal(ok(await tecnico.from(t).select("*").limit(1)).length, 0);
    await denied(tecnico.rpc("available_slots", { p_date: day(3) }), /permiso/);
  } finally { ok(await root.from("users").update({ active: true }).eq("id", uid)); }
});

test("los comprobantes de pago son solo de finanzas", async () => {
  const body = new Blob(["x"], { type: "application/pdf" });
  const path = `comprobante/${crypto.randomUUID()}/a.pdf`;
  await denied(comercial.storage.from("archivos").upload(path, body, { contentType: "application/pdf" }));
  ok(await contabilidad.storage.from("archivos").upload(path, body, { contentType: "application/pdf" }));
  assert.ok((await tecnico.storage.from("archivos").download(path)).error);
  assert.ok((await anon.storage.from("archivos").download(path)).error);
  assert.ok(!(await contabilidad.storage.from("archivos").download(path)).error);
  await denied(contabilidad.storage.from("archivos").upload(`foto/${crypto.randomUUID()}.pdf`, body, { contentType: "application/pdf" }));
});

test("cancelar cierra lo pendiente", async () => {
  const { lead } = await newLead(comercial);
  const p_quote = ok(await comercial.rpc("save_quote", { p_quote: null, p_lead: lead.id, p: quote() }));
  ok(await comercial.rpc("send_quote", { p_quote }));
  const { project_id } = ok(await comercial.from("quotes").select("project_id").eq("id", p_quote).single());
  await denied(comercial.rpc("cancel_project", { p_project: project_id, p_reason: "No sigue" }), /permiso/);
  ok(await admin.rpc("cancel_project", { p_project: project_id, p_reason: "El cliente no sigue" }));
  assert.equal(ok(await comercial.from("quotes").select("status").eq("id", p_quote).single()).status, "rechazada");
  assert.equal(ok(await comercial.from("leads").select("stage").eq("id", lead.id).single()).stage, "perdido");
});
