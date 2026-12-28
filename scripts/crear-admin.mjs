// Crea la primera cuenta de administrador.
// Uso: npm run crear-admin -- "Nombre Apellido" correo@empresa.com
import { createInterface } from "node:readline/promises";
import { createClient } from "@supabase/supabase-js";

const [name, email] = process.argv.slice(2);
if (!name || !email) { console.error('Uso: npm run crear-admin -- "Nombre Apellido" correo@empresa.com'); process.exit(1); }
const rl = createInterface({ input: process.stdin, output: process.stdout });
const password = await rl.question("Contraseña (mínimo 10 caracteres): ");
rl.close();
if (password.length < 10) { console.error("La contraseña debe tener al menos 10 caracteres"); process.exit(1); }

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
if (error) { console.error("No se pudo crear la cuenta:", error.message); process.exit(1); }
const { error: e2 } = await db.from("users").insert({ id: data.user.id, full_name: name, email, role: "admin" });
if (e2) { await db.auth.admin.deleteUser(data.user.id); console.error("No se pudo crear el perfil:", e2.message); process.exit(1); }
console.log(`Listo. ${email} ya puede ingresar.`);
