"use client";
import { useEffect, useState } from "react";

type Item = { id: number; text: string; kind: "ok" | "error" };
export const toast = (text: string, kind: Item["kind"] = "ok") =>
  window.dispatchEvent(new CustomEvent("app-toast", { detail: { id: Date.now() + Math.random(), text, kind } }));

export function Toaster() {
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => {
    const add = (e: Event) => {
      const item = (e as CustomEvent<Item>).detail;
      setItems((all) => [...all, item]);
      setTimeout(() => setItems((all) => all.filter((i) => i.id !== item.id)), item.kind === "error" ? 7000 : 4000);
    };
    window.addEventListener("app-toast", add);
    return () => window.removeEventListener("app-toast", add);
  }, []);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex flex-col items-center gap-2 lg:bottom-6">
      {items.map((i) => (
        <p key={i.id} className={`max-w-md rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg ${i.kind === "ok" ? "bg-navy" : "bg-bad"}`}>{i.text}</p>
      ))}
    </div>
  );
}
