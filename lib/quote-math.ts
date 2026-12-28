import type { Enums } from "./db";

export type Item = {
  kind: Enums<"cost_kind">; material_id: string | null; description: string;
  width_cm: number | null; height_cm: number | null; depth_cm: number | null;
  quantity: number; unit: Enums<"unit_kind">; unit_cost: number;
};
const round = (n: number, d = 0) => Math.round((n + Number.EPSILON) * 10 ** d) / 10 ** d;

/** Vista previa mientras se edita. Los valores definitivos los calcula la base de datos con la misma fórmula. */
export function lineCost(i: Item) {
  const q = i.unit === "m2" ? ((i.width_cm ?? 0) * (i.height_cm ?? 0)) / 1e4 * i.quantity : i.unit === "ml" ? ((i.width_cm ?? 0) / 100) * i.quantity : i.quantity;
  return round(round(q || 0, 4) * (i.unit_cost || 0), 2);
}
export function totals(items: Item[], margin: number, tax: number, deposit: number) {
  const cost = items.reduce((s, i) => s + lineCost(i), 0);
  const subtotal = round(cost / (1 - Math.min(margin || 0, 94.99) / 100));
  const iva = round((subtotal * (tax || 0)) / 100);
  const total = subtotal + iva;
  const anticipo = round((total * deposit) / 100);
  return { cost, subtotal, iva, total, anticipo, saldo: total - anticipo, profit: subtotal - cost };
}
