// Carga datos de demostración pasando por las mismas reglas que usa la aplicación.
// Uso: DEMO_PASSWORD=… npm run demo      (solo en una base vacía y de pruebas)
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const PASS = process.env.DEMO_PASSWORD;
if (!PASS || PASS.length < 10) throw new Error("Define DEMO_PASSWORD (mínimo 10 caracteres) en .env.local");
if (!/127\.0\.0\.1|localhost/.test(URL_) && !process.argv.includes("--confirmar")) throw new Error(`Vas a cargar datos ficticios en ${URL_}. Si es una base de pruebas, agrega: -- --confirmar`);

const opts = { auth: { persistSession: false } };
const root = createClient(URL_, process.env.SUPABASE_SECRET_KEY, { ...opts, global: { headers: { "x-actor": "Demo" } } });
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
const { count } = await root.from("clients").select("id", { count: "exact", head: true });
if (count) throw new Error("La base ya tiene clientes. Los datos de demostración solo se cargan en una base vacía");

const day = (n) => new Date(Date.now() - 5 * 36e5 + n * 864e5).toISOString().slice(0, 10);
const team = {};
for (const [key, full_name, role, phone] of [["admin", "Andrea Molina", "admin", "3000000001"], ["comercial", "Julián Restrepo", "comercial", "3000000002"], ["tecnico", "Wilson Cárdenas", "tecnico", "3000000003"], ["tecnico2", "Óscar Pinzón", "tecnico", "3000000004"], ["contabilidad", "Marcela Duque", "contabilidad", "3000000005"]]) {
  const email = `${key}@demo.maderarte.test`;
  const { user } = ok(await root.auth.admin.createUser({ email, password: PASS, email_confirm: true }));
  ok(await root.from("users").insert({ id: user.id, full_name, email, role, phone: `57${phone}` }));
  const db = createClient(URL_, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, opts);
  ok(await db.auth.signInWithPassword({ email, password: PASS }));
  team[key] = { id: user.id, db };
}
const sales = team.comercial.db, shop = team.tecnico.db, books = team.contabilidad.db, boss = team.admin.db;

const catalog = [
  ["Tablero melamina 18 mm blanco", "material", "media", "lamina", 168000, "Maderas del Centro"], ["Tablero melamina 18 mm nogal", "material", "media", "lamina", 214000, "Maderas del Centro"],
  ["MDF 15 mm para frentes", "material", "media", "lamina", 142000, "Maderas del Centro"], ["Fondo MDF 3 mm", "material", "media", "lamina", 46000, "Maderas del Centro"], ["Mesón en quarztone 15 mm", "material", "media", "ml", 385000, "Mesones y Piedra"],
  ["Canto PVC 22 mm", "material", "media", "ml", 1800, "Herrajes Bogotá"], ["Bisagra cierre suave", "herraje", "media", "unidad", 7800, "Herrajes Bogotá"], ["Corredera telescópica 45 cm", "herraje", "media", "juego", 26500, "Herrajes Bogotá"], ["Manija perfil aluminio", "herraje", "media", "unidad", 14500, "Herrajes Bogotá"],
  ["Moldura de pino 6 cm", "material", "media", "ml", 9800, "Maderas del Centro"], ["Moldura de roble 6 cm", "material", "premium", "ml", 34000, "Aserrío San José"],
  ["Madera maciza de cedro", "material", "premium", "m2", 298000, "Aserrío San José"], ["Tablero enchapado en roble 18 mm", "material", "premium", "lamina", 486000, "Maderas del Centro"], ["Frente lacado poliuretano", "material", "premium", "m2", 265000, "Lacas y Color"], ["Mesón en sinterizado 12 mm", "material", "premium", "ml", 980000, "Mesones y Piedra"],
  ["Bisagra oculta 110° regulable", "herraje", "premium", "unidad", 21500, "Herrajes Bogotá"], ["Corredera oculta extracción total", "herraje", "premium", "juego", 124000, "Herrajes Bogotá"], ["Sistema corredizo oculto para puerta", "herraje", "premium", "juego", 540000, "Herrajes Bogotá"],
];
const mats = Object.fromEntries(ok(await root.from("materials").insert(catalog.map(([name, kind, tier, unit, unit_cost, supplier]) => ({ name, kind, tier, unit, unit_cost, supplier }))).select()).map((m) => [m.name, m]));
const mat = (name, quantity, w = null, h = null, d = null) => ({ kind: mats[name].kind, material_id: mats[name].id, description: name, width_cm: w, height_cm: h, depth_cm: d, quantity, unit: mats[name].unit, unit_cost: mats[name].unit_cost });
const labor = (days, cost = 185000) => ({ kind: "mano_obra", material_id: null, description: "Fabricación e instalación", width_cm: null, height_cm: null, depth_cm: null, quantity: days, unit: "dia", unit_cost: cost });
const freight = (cost) => ({ kind: "transporte", material_id: null, description: "Transporte a obra", width_cm: null, height_cm: null, depth_cm: null, quantity: 1, unit: "unidad", unit_cost: cost });

async function lead(name, phone, city, address, furniture_type, description, source, measures, extra = {}) {
  const c = ok(await sales.from("clients").insert({ name, phone, city, address, document: extra.document, email: extra.email }).select("id").single());
  return ok(await sales.from("leads").insert({ code: "", client_id: c.id, furniture_type, description, source, site_address: address, assigned_to: team.comercial.id, initial_measures: measures.map(([label, width, height, depth]) => ({ label, width, height, depth })) }).select("id").single()).id;
}
async function quote(leadId, project_name, tier, scope, items, deposit_percent, delivery_days, send = true) {
  const margin = tier === "media" ? 35 : 42;
  const id = ok(await sales.rpc("save_quote", { p_quote: null, p_lead: leadId, p: { tier, project_name, scope, margin_percent: margin, tax_rate: 19, deposit_percent, delivery_days, items } }));
  if (send) ok(await sales.rpc("send_quote", { p_quote: id }));
  return id;
}
const SIGNATURE = "data:image/png;base64," + readFileSync(new URL("./demo/firma.png", import.meta.url)).toString("base64");
async function approve(quoteId, name, doc, { sign = true } = {}) {
  const contract = ok(await root.rpc("approve_quote", { p_quote: quoteId, p_name: name, p_via: "enlace" }));
  if (sign) ok(await root.rpc("sign_contract", { p_contract: contract, p_name: name, p_document: doc, p_signature: SIGNATURE, p_ip: "190.0.2.10", p_user_agent: "Demostración" }));
}
async function pay(quoteId, kind, fraction, daysAgo, validate = true) {
  const q = ok(await root.from("quotes").select("project_id, total, deposit_amount").eq("id", quoteId).single());
  const amount = kind === "anticipo" ? q.deposit_amount : Math.round((q.total - q.deposit_amount) * fraction);
  const p = ok(await books.from("payments").insert({ project_id: q.project_id, kind, amount, method: "transferencia", reference: `TR-${Math.floor(1e5 + Math.random() * 9e5)}`, paid_on: day(-daysAgo) }).select("id").single());
  if (validate) ok(await books.rpc("review_payment", { p_payment: p.id, p_approve: true }));
  return q.project_id;
}
async function produce(projectId, leadId, measures, steps, { start, due, who = "tecnico" }) {
  const w = ok(await boss.from("work_orders").select("id").eq("project_id", projectId).single());
  ok(await boss.from("work_orders").update({ responsible_id: team[who].id, start_date: day(start), due_date: day(due) }).eq("id", w.id));
  if (measures) ok(await shop.rpc("save_final_measures", { p_lead: leadId, p_measures: measures.map(([label, width, height, depth]) => ({ label, width, height, depth })) }));
  for (const stage of ["corte", "armado", "acabados", "listo_instalacion", "instalacion", "entregado"].slice(0, steps)) ok(await shop.rpc("set_production_stage", { p_work_order: w.id, p_stage: stage, p_note: null }));
}
const spend = async (project_id, rows) => ok(await books.from("expenses").insert(rows.map(([category, description, amount, ago, supplier]) => ({ project_id, category, description, amount, spent_on: day(-ago), supplier }))));
async function book(leadId, type, who, from, minutes, status = "programada") {
  for (let n = from; n < from + 10; n++) {
    const slots = ok(await sales.rpc("available_slots", { p_date: day(n), p_minutes: minutes, p_user: team[who].id }));
    if (!slots.length) continue;
    const s = slots[Math.min(slots.length - 1, slots.length >> 1)];
    ok(await sales.from("appointments").insert({ lead_id: leadId, type, assigned_to: status === "solicitada" ? null : team[who].id, status, starts_at: s.starts_at, ends_at: s.ends_at }));
    return;
  }
}

// 1. Cocina en acabados, próxima a vencer
let l = await lead("Carolina Vélez Ospina", "3105550101", "Bogotá", "Calle 127 # 15-42, apto 801", "cocina", "Cocina en L con isla. Quiere frentes claros, mesón oscuro y espacio para nevecón.", "referido", [["Muro principal", 320, 240, 60], ["Muro lateral", 210, 240, 60]], { document: "52.418.337", email: "carolina@example.com" });
let q = await quote(l, "Cocina integral Vélez", "premium", "Cocina en L con isla de 180 cm. Muebles altos y bajos con frentes lacados en blanco mate, mesón en sinterizado y cajones de extracción total.\nNo incluye electrodomésticos, grifería ni obras civiles.", [mat("Tablero enchapado en roble 18 mm", 9), mat("Frente lacado poliuretano", 14, 60, 90), mat("Mesón en sinterizado 12 mm", 2, 320, null, 60), mat("Bisagra oculta 110° regulable", 28), mat("Corredera oculta extracción total", 9), labor(16), freight(320000)], 60, 40);
await approve(q, "Carolina Vélez Ospina", "52.418.337");
let p = await pay(q, "anticipo", 1, 30);
await produce(p, l, [["Muro principal", 318.5, 239, 60], ["Muro lateral", 208, 239, 60], ["Isla", 180, 92, 90]], 3, { start: -30, due: 4 });
await spend(p, [["material", "Tableros de roble y frentes", 6120000, 27, "Maderas del Centro"], ["herraje", "Bisagras y correderas", 1690000, 26, "Herrajes Bogotá"], ["mano_obra", "Nómina de taller, dos semanas", 2100000, 12]]);
await book(l, "instalacion", "tecnico", 4, 480);
const plan = readFileSync(new URL("./demo/plano-cocina.png", import.meta.url));
const planPath = `plano/${l}/${crypto.randomUUID()}.png`;
ok(await sales.storage.from("archivos").upload(planPath, plan, { contentType: "image/png" }));
ok(await sales.from("documents").insert({ lead_id: l, kind: "plano", name: "Plano cocina Vélez.png", storage_path: planPath, mime_type: "image/png", size_bytes: plan.length, visible_to_client: true }));

// 2. Clóset atrasado
l = await lead("Andrés Felipe Quintero", "3115550102", "Chía", "Vereda Bojacá, casa 12", "closet", "Vestier para la habitación principal con zapatero y cajones.", "redes", [["Muro del vestier", 280, 245, 60]], { document: "80.123.456" });
q = await quote(l, "Vestier Quintero", "media", "Vestier de piso a techo con seis cajones, zapatero y barra doble. Acabado nogal.", [mat("Tablero melamina 18 mm nogal", 8), mat("Fondo MDF 3 mm", 3), mat("Canto PVC 22 mm", 1, 6200), mat("Corredera telescópica 45 cm", 6), mat("Manija perfil aluminio", 6), labor(8), freight(180000)], 50, 25);
await approve(q, "Andrés Felipe Quintero", "80.123.456");
p = await pay(q, "anticipo", 1, 32);
await produce(p, l, [["Muro del vestier", 279, 244, 58]], 2, { start: -31, due: -3, who: "tecnico2" });
await spend(p, [["material", "Tableros nogal y fondos", 1905000, 29, "Maderas del Centro"], ["herraje", "Correderas y manijas", 246000, 29, "Herrajes Bogotá"], ["mano_obra", "Nómina de taller", 960000, 15]]);

// 3. Biblioteca a tiempo, pendiente de corte
l = await lead("Fundación Casa Lectora", "3125550103", "Bogotá", "Carrera 7 # 45-10", "estudio", "Biblioteca para sala de lectura, con puertas en la parte baja.", "web", [["Muro de sala", 420, 260, 35]], { document: "901.234.567-8" });
q = await quote(l, "Biblioteca sala de lectura", "premium", "Biblioteca de piso a techo en roble con módulos cerrados en la base.", [mat("Tablero enchapado en roble 18 mm", 11), mat("Bisagra oculta 110° regulable", 16), labor(12), freight(260000)], 50, 35);
await approve(q, "Marta Lucía Ríos", "41.777.010");
p = await pay(q, "anticipo", 1, 2);
await produce(p, l, null, 0, { start: 0, due: 33 });
await book(l, "medicion", "tecnico", 1, 90);

// 4. Puertas entregadas, con saldo por cobrar
l = await lead("Inversiones El Nogal SAS", "3135550104", "Bogotá", "Calle 93 # 11-26, oficina 502", "puerta", "Seis puertas interiores para oficina.", "referido", [["Vano tipo", 90, 215, 12]], { document: "900.555.321-4" });
q = await quote(l, "Puertas oficina 502", "premium", "Seis puertas en cedro macizo con sistema corredizo oculto.", [mat("Madera maciza de cedro", 6, 90, 215), mat("Sistema corredizo oculto para puerta", 6), labor(9), freight(210000)], 60, 30);
await approve(q, "Hernán Nogal", "19.345.678");
p = await pay(q, "anticipo", 1, 45);
await pay(q, "saldo", 0.5, 3);
await produce(p, l, [["Vanos 1 a 6", 89.5, 214, 12]], 6, { start: -45, due: 1 });
await spend(p, [["material", "Cedro macizo", 3510000, 42, "Aserrío San José"], ["herraje", "Sistemas corredizos", 3240000, 41, "Herrajes Bogotá"], ["mano_obra", "Nómina de taller", 1720000, 20], ["transporte", "Acarreo a oficina", 230000, 4]]);

// 5. Mueble de baño: contrato firmado, anticipo por validar
l = await lead("Luisa Fernanda Barrera", "3145550105", "Bogotá", "Avenida 19 # 104-37", "bano", "Mueble flotante para baño principal con dos cajones.", "whatsapp", [["Espacio lavamanos", 120, 85, 50]]);
q = await quote(l, "Mueble de baño Barrera", "media", "Mueble flotante de 120 cm con dos cajones y mesón en quarztone.", [mat("Tablero melamina 18 mm nogal", 2), mat("Mesón en quarztone 15 mm", 1, 120, null, 50), mat("Corredera telescópica 45 cm", 2), labor(3), freight(90000)], 50, 18);
await approve(q, "Luisa Fernanda Barrera", "1.020.304.050");
await pay(q, "anticipo", 1, 0, false);

// 6. Cocina con dos opciones enviadas
l = await lead("Santiago y Paula Moreno", "3155550106", "Cajicá", "Conjunto Hacienda Fontanar, casa 38", "cocina", "Cocina lineal para casa nueva. Quieren comparar las dos gamas.", "web", [["Muro cocina", 360, 250, 60]]);
await quote(l, "Cocina Moreno", "media", "Cocina lineal con torre de hornos, frentes en melamina y mesón en quarztone.", [mat("Tablero melamina 18 mm blanco", 9), mat("MDF 15 mm para frentes", 4), mat("Mesón en quarztone 15 mm", 1, 360, null, 60), mat("Bisagra cierre suave", 24), mat("Corredera telescópica 45 cm", 6), mat("Manija perfil aluminio", 18), labor(11), freight(280000)], 50, 35);
await quote(l, "Cocina Moreno", "premium", "Cocina lineal con torre de hornos, frentes lacados y mesón en sinterizado.", [mat("Tablero enchapado en roble 18 mm", 8), mat("Frente lacado poliuretano", 12, 60, 80), mat("Mesón en sinterizado 12 mm", 1, 360, null, 60), mat("Bisagra oculta 110° regulable", 24), mat("Corredera oculta extracción total", 6), labor(14), freight(280000)], 60, 45);

// 7. Molduras decorativas, cotización enviada
l = await lead("Patricia Londoño", "3195550110", "Bogotá", "Calle 106 # 19-30, apto 402", "moldura", "Tres marcos de moldura en la pared principal de la sala, para pintar del color del muro.", "web", [["Marcos laterales", 90, 200, null], ["Marco central", 240, 130, null]]);
await quote(l, "Molduras sala Londoño", "media", "Tres marcos de moldura en pino con esquinas a inglete, instalados y listos para pintar.\nNo incluye pintura del muro.", [mat("Moldura de pino 6 cm", 2, 580), mat("Moldura de pino 6 cm", 1, 740), labor(2), freight(70000)], 50, 10);

// 8 a 10. Prospectos
l = await lead("Gloria Inés Pardo", "3165550107", "Bogotá", "Transversal 60 # 115-58", "closet", "Dos clósets para habitaciones de los niños.", "local", [["Habitación 1", 180, 240, 60], ["Habitación 2", 160, 240, 60]]);
await book(l, "visita", "tecnico2", 1, 60);
l = await lead("Camilo Herrera", "3175550108", "La Calera", "Kilómetro 4 vía La Calera", "personalizado", "Mesa de comedor para diez personas en madera maciza.", "redes", [["Comedor", 280, null, 110]]);
await book(l, "visita", "tecnico", 2, 60, "solicitada");
await lead("Natalia Suárez", "3185550109", "Bogotá", "Calle 80 # 69-15", "estudio", "Escritorio empotrado para trabajar en casa.", "web", []);

console.log("Datos de demostración cargados. Cuentas: admin, comercial, tecnico, tecnico2 y contabilidad, con correo @demo.maderarte.test y la contraseña de DEMO_PASSWORD.");
