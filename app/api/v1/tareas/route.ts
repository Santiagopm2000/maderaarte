import { api, unwrap } from "@/lib/api";
import { dispatchEvents } from "@/lib/events";

export const maxDuration = 60;
/** Marca vencimientos, genera recordatorios y reintenta avisos pendientes. n8n la llama cada 10 minutos. */
export const POST = api(async (_, db) => ({ tareas: unwrap(await db.rpc("run_jobs")), avisos: await dispatchEvents() }));
