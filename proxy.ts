import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Renueva la sesión y envía a /ingresar a quien no la tenga. Los permisos se validan
// de nuevo en cada página y en la base de datos.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (all) => {
          all.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          all.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    const target = request.nextUrl.clone();
    target.pathname = "/ingresar";
    target.search = "";
    if (request.nextUrl.pathname !== "/app") target.searchParams.set("ir", request.nextUrl.pathname);
    return NextResponse.redirect(target);
  }
  return response;
}

export const config = { matcher: ["/app/:path*"] };
