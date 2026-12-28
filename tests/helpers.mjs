import { createClient } from "@supabase/supabase-js";

export const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!/127\.0\.0\.1|localhost/.test(URL_)) throw new Error("Las pruebas solo corren contra Supabase local: crean y modifican datos");
const opts = { auth: { persistSession: false } };
export const root = createClient(URL_, process.env.SUPABASE_SECRET_KEY, opts);
export const anon = createClient(URL_, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, opts);
export const ok = ({ data, error }) => { if (error) throw new Error(`${error.code}: ${error.message}`); return data; };
export async function login(who) {
  const db = createClient(URL_, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, opts);
  const { user } = ok(await db.auth.signInWithPassword({ email: `${who}@demo.maderarte.test`, password: process.env.DEMO_PASSWORD }));
  return Object.assign(db, { uid: user.id });
}
export const phone = () => `57399${Math.floor(1e6 + Math.random() * 8.9e6)}`;
export const items = (over = {}) => [
  { kind: "material", material_id: null, description: "Tablero", width_cm: 100, height_cm: 200, depth_cm: null, quantity: 2, unit: "m2", unit_cost: 100000, ...over },
  { kind: "mano_obra", material_id: null, description: "Taller", width_cm: null, height_cm: null, depth_cm: null, quantity: 3, unit: "dia", unit_cost: 200000 },
];
export const quote = (over = {}) => ({ tier: "media", project_name: "Proyecto de prueba", scope: "", margin_percent: 50, tax_rate: 19, deposit_percent: 50, delivery_days: 20, items: items(), ...over });
export async function newLead(db) {
  const c = ok(await db.from("clients").insert({ name: "Cliente de prueba", phone: phone() }).select().single());
  return { client: c, lead: ok(await db.from("leads").insert({ code: "", client_id: c.id, furniture_type: "closet" }).select().single()) };
}
export const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
export const day = (n = 0) => new Date(Date.now() - 5 * 36e5 + n * 864e5).toISOString().slice(0, 10);
