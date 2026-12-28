import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Database } from "../db";

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL!;

/** Cliente con la sesión de la persona: todas las consultas pasan por RLS. */
export async function userClient() {
  const jar = await cookies();
  return createServerClient<Database>(url(), process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (all) => {
        try {
          all.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          // Los Server Components no escriben cookies; proxy.ts renueva la sesión.
        }
      },
    },
  });
}

/** Cliente de servicio: omite RLS. Solo para el enlace del cliente, el formulario público, n8n y la gestión de cuentas. */
export function serviceClient(actor: string) {
  return createClient<Database>(url(), process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    // La base de datos solo acepta encabezados ASCII
    global: { headers: { "x-actor": actor.normalize("NFD").replace(/[^\x20-\x7e]/g, "") } },
  });
}
