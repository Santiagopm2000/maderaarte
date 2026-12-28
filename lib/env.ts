// Lee la configuración al ejecutar, no al construir: así basta con definir las variables en el
// alojamiento y reiniciar. El nombre se pasa como variable para que Next.js no fije el valor en la imagen.
const read = (name: string) => (process.env[name] ?? "").trim().replace(/^(["'])(.*)\1$/, "$2").trim();

/** Acepta direcciones sin https:// o con una ruta de más, y devuelve solo el origen. */
function origin(name: string) {
  const value = read(name);
  if (!value) return "";
  const url = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  return URL.canParse(url) ? new URL(url).origin : "";
}

export const supabaseUrl = () => origin("NEXT_PUBLIC_SUPABASE_URL");
export const publishableKey = () => read("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
export const secretKey = () => read("SUPABASE_SECRET_KEY");
export const appUrl = () => origin("APP_URL");
export const siteWhatsapp = () => read("NEXT_PUBLIC_WHATSAPP");

/** Nombres (nunca valores) de las variables obligatorias que faltan o no se pueden leer. */
export const missingEnv = () =>
  Object.entries({ NEXT_PUBLIC_SUPABASE_URL: supabaseUrl(), NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey(), SUPABASE_SECRET_KEY: secretKey(), APP_URL: appUrl() })
    .filter(([, value]) => !value).map(([name]) => name);
export const hasSupabase = () => !!(supabaseUrl() && publishableKey() && secretKey());
