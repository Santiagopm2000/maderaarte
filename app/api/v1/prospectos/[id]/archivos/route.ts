import { randomUUID } from "node:crypto";
import { z } from "zod";
import { api, ApiError, ownLead, unwrap } from "@/lib/api";

const TYPES = { "image/jpeg": ["jpg", "foto"], "image/png": ["png", "foto"], "image/webp": ["webp", "foto"], "application/pdf": ["pdf", "plano"], "audio/ogg": ["ogg", "audio"], "audio/mpeg": ["mp3", "audio"], "audio/mp4": ["m4a", "audio"] } as const;

export const POST = api(async (request, db, { params }: RouteContext<"/api/v1/prospectos/[id]/archivos">) => {
  const id = z.uuid().parse((await params).id);
  const form = await request.formData().catch(() => { throw new ApiError(400, "Envía el archivo como multipart/form-data"); });
  const file = form.get("archivo");
  await ownLead(db, id, z.string("Falta el campo telefono").parse(form.get("telefono")));
  if (!(file instanceof File) || !file.size) throw new ApiError(422, "Falta el campo archivo");
  if (file.size > 15 * 1024 * 1024) throw new ApiError(413, "El archivo supera 15 MB");
  const mime = file.type.split(";")[0] as keyof typeof TYPES;
  if (!Object.hasOwn(TYPES, mime)) throw new ApiError(415, "Solo se aceptan fotos, PDF y audios");
  const [ext, kind] = TYPES[mime];
  const path = `${kind}/${id}/${randomUUID()}.${ext}`;
  const { error } = await db.storage.from("archivos").upload(path, file, { contentType: mime });
  if (error) throw new ApiError(502, "No se pudo guardar el archivo");
  const row = unwrap(await db.from("documents").insert({ lead_id: id, kind, name: (file.name || `whatsapp.${ext}`).slice(0, 200), storage_path: path, mime_type: mime, size_bytes: file.size }).select("id").single());
  return { archivo: { id: row.id, tipo: kind } };
});
