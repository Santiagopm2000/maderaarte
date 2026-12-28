"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "../db";

/** La dirección y la clave pública llegan en la página (app/app/layout.tsx), no fijas en el JavaScript. */
export const browserClient = () => {
  const { url, key } = document.getElementById("supabase")!.dataset;
  return createBrowserClient<Database>(url!, key!);
};
