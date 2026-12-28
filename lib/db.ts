import type { Database } from "./database.types";
export type { Database };
export type Enums<K extends keyof Database["public"]["Enums"]> = Database["public"]["Enums"][K];
export type Row<K extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][K]["Row"];
export type View<K extends keyof Database["public"]["Views"]> = Database["public"]["Views"][K]["Row"];
export type Role = Enums<"user_role">;
export type Measure = { label: string; width: number | null; height: number | null; depth: number | null };
