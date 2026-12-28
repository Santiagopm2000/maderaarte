import "server-only";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { dispatchEvents } from "../events";
import { errorText, fail, type Result } from "../result";

type DbError = { code?: string; message: string } | null;

/** Cierra una acción: traduce el error o refresca las pantallas y entrega los eventos a n8n. */
export function finish(error: DbError, ok: Omit<NonNullable<Result>, "ok"> = {}): Result {
  if (error) return fail(errorText(error));
  revalidatePath("/", "layout");
  after(async () => { try { await dispatchEvents(); } catch (e) { console.error("[eventos]", e); } });
  return { ok: true, ...ok };
}
