"use client";
import { registerDocument } from "./actions/operations";
import type { Enums } from "./db";
import { browserClient } from "./supabase/browser";

const TYPES: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", pdf: "application/pdf", ogg: "audio/ogg", mp3: "audio/mpeg", m4a: "audio/mp4", webm: "audio/webm" };

/** Reduce las fotos del celular para que suban rápido con datos móviles. */
async function shrink(file: File): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp|heic)$/.test(file.type) || file.size < 600_000) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    return blob && blob.size < file.size ? blob : file;
  } catch { return file; }
}

export async function uploadFile(file: File, to: { leadId: string; kind: Enums<"document_kind">; stageId?: string; paymentId?: string; expenseId?: string; visible?: boolean }) {
  const body = await shrink(file);
  const ext = body === file ? (file.name.split(".").pop() ?? "").toLowerCase() : "jpg";
  const mime = TYPES[ext];
  if (!mime) throw new Error(`${file.name}: solo se aceptan fotos, PDF y audios`);
  if (body.size > 15 * 1024 * 1024) throw new Error(`${file.name}: el archivo supera 15 MB`);
  const path = `${to.kind}/${to.leadId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await browserClient().storage.from("archivos").upload(path, body, { contentType: mime });
  if (error) throw new Error(`${file.name}: no se pudo subir. Revisa tu conexión`);
  const result = await registerDocument({ ...to, name: file.name.slice(0, 200), path, mime, size: body.size });
  if (!result?.ok) throw new Error(result?.message ?? "No se pudo guardar el archivo");
}
