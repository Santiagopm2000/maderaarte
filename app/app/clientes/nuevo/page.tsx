import { ClientForm } from "@/components/app/client-form";
import { PageHead } from "@/components/ui";
import { requireSession } from "@/lib/session";
export const metadata = { title: "Nuevo cliente" };
export default async function Page() {
  await requireSession("admin", "comercial");
  return <div className="max-w-3xl"><PageHead title="Nuevo cliente" back={{ href: "/app/clientes", label: "Clientes" }} /><div className="panel p-4 sm:p-6"><ClientForm /></div></div>;
}
