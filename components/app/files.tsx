import { FileText, Volume2 } from "lucide-react";
import { Form } from "@/components/form";
import { documentAction } from "@/lib/actions/operations";
import type { Row } from "@/lib/db";
import { date } from "@/lib/format";
import { DOCUMENT_KIND } from "@/lib/labels";
import type { getSession } from "@/lib/session";

type Db = NonNullable<Awaited<ReturnType<typeof getSession>>>["db"];
export type FileItem = Row<"documents"> & { url: string | null };

/** Agrega a cada documento un enlace temporal (una hora) al almacenamiento privado. */
export async function withUrls(db: Db, docs: Row<"documents">[] | null): Promise<FileItem[]> {
  if (!docs?.length) return [];
  const { data } = await db.storage.from("archivos").createSignedUrls(docs.map((d) => d.storage_path), 3600);
  const urls = new Map((data ?? []).map((u) => [u.path, u.signedUrl]));
  return docs.map((d) => ({ ...d, url: urls.get(d.storage_path) ?? null }));
}

export function Files({ files, manage = true }: { files: FileItem[]; manage?: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
      {files.map((d) => (
        <li key={d.id} className="overflow-hidden rounded-lg border border-line text-xs">
          <a href={d.url ?? undefined} target="_blank" rel="noreferrer" className="block">
            {d.mime_type.startsWith("image/") && d.url
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={d.url} alt={d.name} loading="lazy" className="aspect-[4/3] w-full bg-cream object-cover" />
              : <span className="grid aspect-[4/3] place-items-center bg-cream">{d.mime_type.startsWith("audio/") ? <Volume2 /> : <FileText />}</span>}
            <span className="block truncate px-3 pt-2 font-semibold">{d.name}</span>
          </a>
          <p className="px-3 pb-2 text-slate">{DOCUMENT_KIND[d.kind]}, {date(d.created_at)}</p>
          {manage && (
            <div className="flex justify-between border-t border-line px-3">
              <Form action={documentAction} submit={d.visible_to_client ? "Ocultar al cliente" : "Mostrar al cliente"} submitClass="min-h-11 text-left font-medium" className="contents">
                <input type="hidden" name="id" value={d.id} /><input type="hidden" name="do" value={d.visible_to_client ? "ocultar" : "mostrar"} />
              </Form>
              <Form action={documentAction} submit="Eliminar" submitClass="min-h-11 font-medium text-bad" className="contents">
                <input type="hidden" name="id" value={d.id} /><input type="hidden" name="do" value="eliminar" />
              </Form>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
