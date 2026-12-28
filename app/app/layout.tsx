import type { Metadata } from "next";
import { Shell } from "@/components/app/nav";
import { Toaster } from "@/components/toast";
import { publishableKey, supabaseUrl } from "@/lib/env";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { robots: { index: false } };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { user } = await requireSession();
  return <><Shell role={user.role} name={user.full_name}>{children}</Shell><Toaster /><div id="supabase" hidden data-url={supabaseUrl()} data-key={publishableKey()} /></>;
}
