// Requiere la aplicación en marcha en APP_URL.
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { createServer } from "node:http";
import { test } from "node:test";
import { login, newLead, ok, phone, quote, root } from "./helpers.mjs";

const base = process.env.APP_URL;
const call = async (path, { method = "GET", body, key = process.env.N8N_API_KEY } = {}) => {
  const form = body instanceof FormData;
  const res = await fetch(`${base}/api/v1${path}`, { method, headers: { authorization: `Bearer ${key}`, ...(body && !form ? { "content-type": "application/json" } : {}) }, body: form ? body : body && JSON.stringify(body) });
  return { status: res.status, data: await res.json() };
};

test("sin la clave correcta no hay acceso", async () => {
  for (const p of ["/empresa", "/pendientes", "/disponibilidad", "/clientes/573105550101"]) assert.equal((await call(p, { key: "otra" })).status, 401);
  assert.equal((await call("/tareas", { method: "POST", key: "" })).status, 401);
});

test("el asistente registra un prospecto, adjunta una foto y solicita una visita", async () => {
  const telefono = phone();
  const bad = await call("/prospectos", { method: "POST", body: { nombre: "A", telefono, tipo_mueble: "sofa" } });
  assert.equal(bad.status, 422); assert.ok(bad.data.detalles.length);
  const { status, data } = await call("/prospectos", { method: "POST", body: { nombre: "Prueba WhatsApp", telefono, tipo_mueble: "cocina", descripcion: "Cocina pequeña", medidas: [{ nombre: "Muro", ancho: 250, alto: 240 }] } });
  assert.equal(status, 200);
  const id = data.oportunidad.id;
  const lead = ok(await root.from("leads").select("source, initial_measures").eq("id", id).single());
  assert.equal(lead.source, "whatsapp"); assert.equal(lead.initial_measures[0].width, 250);

  const form = (who) => { const f = new FormData(); f.set("telefono", who); f.set("archivo", new File([Uint8Array.from([0xff, 0xd8, 0xff])], "cocina.jpg", { type: "image/jpeg" })); return f; };
  assert.equal((await call(`/prospectos/${id}/archivos`, { method: "POST", body: form(telefono) })).data.archivo.tipo, "foto");
  assert.equal((await call(`/prospectos/${id}/archivos`, { method: "POST", body: form("573000000000") })).status, 404, "otro teléfono no puede adjuntar");

  const free = await call("/disponibilidad?dias=14");
  const slot = free.data.dias.at(-1).horarios[0].inicio;
  const ask = (over) => call("/citas", { method: "POST", body: { telefono, oportunidad_id: id, tipo: "visita", inicio: slot, ...over } });
  assert.equal((await ask({ telefono: "573000000000" })).status, 404);
  assert.equal((await ask({ tipo: "entrega" })).status, 422, "la IA no compromete entregas");
  assert.equal((await ask({ inicio: slot.replace(/T.*/, "T03:10:00-05:00") })).status, 409);
  const made = await ask();
  assert.equal(made.data.cita.estado, "por confirmar");
  assert.equal(ok(await root.from("appointments").select("status").eq("id", made.data.cita.id).single()).status, "solicitada");
  assert.equal((await ask()).status, 409, "una sola solicitud a la vez");

  const c = await call(`/clientes/${telefono}`);
  assert.equal(c.data.proyectos[0].proximas_citas[0].confirmada, false);
});

test("el resumen del cliente no expone costos ni utilidades", async () => {
  const { status, data } = await call("/clientes/3105550101");
  assert.equal(status, 200); assert.ok(data.proyectos[0].pagos.saldo > 0); assert.match(data.cliente.enlace, /\/c\/[a-f0-9]{48}$/);
  assert.doesNotMatch(JSON.stringify(data), /cost|margen|margin|profit|utilidad/i);
  assert.equal((await call("/clientes/573999999999")).status, 404);
  assert.equal((await call("/pendientes")).status, 200); assert.equal((await call("/empresa")).data.muebles.cocina, "Cocina integral");
});

test("los eventos llegan firmados a n8n y se reintentan si falla", async () => {
  const port = Number(new URL(process.env.N8N_WEBHOOK_URL).port);
  // Si el flujo se interrumpe, n8n responde 200 con el cuerpo vacío: debe contar como fallo.
  const got = []; let broken = true;
  const server = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { got.push({ h: req.headers, b }); res.end(broken ? "" : '{"ok":true}'); }); });
  await new Promise((r) => server.listen(port, "127.0.0.1", r));
  try {
    ok(await root.from("outbox_events").update({ delivered_at: new Date().toISOString() }).is("delivered_at", null));
    const comercial = await login("comercial");
    const { lead } = await newLead(comercial);
    const first = await call("/tareas", { method: "POST" });
    assert.ok(first.data.avisos.fallidos >= 1);
    broken = false;
    ok(await root.from("outbox_events").update({ next_attempt_at: new Date().toISOString() }).is("delivered_at", null));
    const second = await call("/tareas", { method: "POST" });
    assert.ok(second.data.avisos.enviados >= 1); assert.equal(second.data.avisos.fallidos, 0);
    ok(await root.from("outbox_events").insert({ type: "contrato.firmado", payload: { marca: "viejo" }, created_at: new Date(Date.now() - 3 * 864e5).toISOString() }));
    await call("/tareas", { method: "POST" });
    assert.ok(!got.some((g) => g.b.includes("viejo")), "un aviso de hace tres días ya no se envía");
    const mine = got.filter((g) => g.b.includes(lead.id));
    assert.equal(mine.length, 2, "un intento fallido y uno exitoso");
    const { h, b } = mine[1];
    assert.equal(h["x-maderarte-signature"], createHmac("sha256", process.env.N8N_WEBHOOK_SECRET).update(`${h["x-maderarte-timestamp"]}.${b}`).digest("hex"));
    const e = JSON.parse(b);
    assert.equal(e.tipo, "prospecto.creado"); assert.match(e.datos.enlace_cliente, /\/c\//); assert.equal(e.datos.portal_token, undefined);
  } finally { server.close(); }
});

test("el enlace privado solo muestra documentos de su cliente", async () => {
  const comercial = await login("comercial");
  const a = await newLead(comercial), b = await newLead(comercial);
  const id = ok(await comercial.rpc("save_quote", { p_quote: null, p_lead: a.lead.id, p: quote() }));
  const token = async (c) => ok(await comercial.from("client_portals").select("token").eq("client_id", c.id).single()).token;
  const [ta, tb] = [await token(a.client), await token(b.client)];
  const pdf = (t) => fetch(`${base}/c/${t}/pdf/cotizacion/${id}`);
  assert.equal((await pdf(ta)).status, 404, "un borrador no se muestra");
  ok(await comercial.rpc("send_quote", { p_quote: id }));
  const mine = await pdf(ta);
  assert.equal(mine.status, 200); assert.equal(Buffer.from(await mine.arrayBuffer()).subarray(0, 4).toString(), "%PDF");
  assert.equal((await pdf(tb)).status, 404); assert.equal((await fetch(`${base}/c/${"0".repeat(48)}`)).status, 404);
  assert.equal((await fetch(`${base}/api/pdf/cotizacion/${id}`)).status, 401);
  assert.equal((await fetch(`${base}/api/exportar/pagos`)).status, 401);
});

test("el chat del sitio firma los mensajes y rechaza otros orígenes", async () => {
  const port = Number(new URL(process.env.N8N_CHAT_WEBHOOK_URL).port);
  let got;
  const server = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { got = { h: req.headers, b }; res.end('{"respuesta":"Hola"}'); }); });
  await new Promise((r) => server.listen(port, "127.0.0.1", r));
  const ask = (origin, mensaje = "Hola") => fetch(`${base}/api/chat`, { method: "POST", headers: { "content-type": "application/json", origin }, body: JSON.stringify({ sesion: "a".repeat(32), mensaje }) });
  try {
    assert.equal((await ask("https://otro.test")).status, 403);
    assert.equal((await ask(base, "")).status, 422);
    assert.equal(got, undefined);
    assert.deepEqual(await (await ask(base)).json(), { respuesta: "Hola" });
    assert.equal(got.h["x-maderarte-signature"], createHmac("sha256", process.env.N8N_WEBHOOK_SECRET).update(`${got.h["x-maderarte-timestamp"]}.${got.b}`).digest("hex"));
  } finally { server.close(); }
});
