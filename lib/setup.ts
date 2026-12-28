import "server-only";
import { missingEnv, publishableKey, secretKey, supabaseUrl } from "./env";

/** Revisa la instalación y explica en una frase qué falta. Devuelve null si todo está bien. */
export async function setupProblem(): Promise<string | null> {
  const missing = missingEnv();
  if (missing.length) return `Falta definir en el servidor: ${missing.join(", ")}. Agrégalas y reinicia la aplicación.`;
  const get = (path: string, key: string) => fetch(`${supabaseUrl()}${path}`, { headers: { apikey: key }, cache: "no-store", signal: AbortSignal.timeout(4000) });
  try {
    const [pub, tables] = await Promise.all([get("/auth/v1/settings", publishableKey()), get("/rest/v1/leads?select=id&furniture_type=eq.moldura&limit=1", secretKey())]);
    if (pub.status === 401 || pub.status === 403) return "Supabase no acepta NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Cópiala de nuevo desde API Keys.";
    if (tables.status === 401 || tables.status === 403) return "Supabase no acepta SUPABASE_SECRET_KEY. Debe ser la clave secreta, la que empieza por sb_secret_.";
    if (tables.status === 404) return "La conexión con Supabase funciona, pero faltan las tablas. Ejecuta las migraciones (npm run migrar).";
    if (tables.status === 400) return "La base de datos es de una versión anterior. Ejecuta las migraciones pendientes (npm run migrar).";
    if (!tables.ok) return `Supabase respondió con un error (${tables.status}). Revisa que el proyecto esté activo.`;
    return null;
  } catch {
    return "No se pudo conectar con Supabase. Revisa NEXT_PUBLIC_SUPABASE_URL y que el proyecto esté activo.";
  }
}
