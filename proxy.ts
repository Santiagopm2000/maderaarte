import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasSupabase, publishableKey, supabaseUrl } from "@/lib/env";

const dev = process.env.NODE_ENV === "development";
// Se arma en cada respuesta porque la dirección de Supabase se conoce al ejecutar, no al construir.
const csp = () => [
  "default-src 'self'",
  `img-src 'self' data: blob: ${supabaseUrl()}`,
  `media-src 'self' ${supabaseUrl()}`,
  `connect-src 'self' ${supabaseUrl()}${dev ? " ws:" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "font-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export async function proxy(request: NextRequest) {
  const response = /^\/app(\/|$)/.test(request.nextUrl.pathname) ? await withSession(request) : NextResponse.next();
  response.headers.set("Content-Security-Policy", csp());
  return response;
}

// Renueva la sesión y envía a /ingresar a quien no la tenga. Los permisos se validan
// de nuevo en cada página y en la base de datos.
async function withSession(request: NextRequest) {
  const login = () => {
    const target = request.nextUrl.clone();
    target.pathname = "/ingresar";
    target.search = "";
    if (request.nextUrl.pathname !== "/app") target.searchParams.set("ir", request.nextUrl.pathname);
    return NextResponse.redirect(target);
  };
  if (!hasSupabase()) return login();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl(), publishableKey(), {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (all) => {
        all.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        all.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  return data.user ? response : login();
}

export const config = { matcher: ["/((?!_next/|api/|sitio/|.*\\.[a-z0-9]+$).*)"] };
