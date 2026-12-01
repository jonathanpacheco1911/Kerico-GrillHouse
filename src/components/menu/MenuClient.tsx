"use client";

import { useEffect, useMemo, useState } from "react";
import { CartBar } from "@/components/cart/CartBar";
import { useCart } from "@/components/providers/CartProvider";
import type { MenuItemView, MenuResponse } from "@/lib/menu-types";
import { ProductCard } from "./ProductCard";

const CATEGORY_ORDER = ["tacos", "tortas", "nachos", "platos", "combos", "bebidas"];
const CATEGORY_LABELS: Record<string, string> = {
  tacos: "Tacos y burritos",
  tortas: "Tortas",
  nachos: "Nachos",
  platos: "Platos fuertes",
  combos: "Combos y promos",
  bebidas: "Bebidas",
};

function groupByCategory(items: MenuItemView[]) {
  const groups = new Map<string, MenuItemView[]>();
  for (const item of items) {
    groups.set(item.category, [...(groups.get(item.category) ?? []), item]);
  }
  return CATEGORY_ORDER.filter((c) => groups.has(c)).map((c) => ({
    category: c,
    label: CATEGORY_LABELS[c] ?? c,
    items: groups.get(c)!,
  }));
}

export function MenuClient() {
  const { addLine } = useCart();
  const [items, setItems] = useState<MenuItemView[] | null>(null);
  const [hours, setHours] = useState<{ isOpen: boolean; hoursLabel: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Cargar el menú desde la API. Se vuelve a ejecutar al pulsar "Reintentar".
  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/menu", { signal: controller.signal, cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("No pudimos cargar el menú. Intenta de nuevo.");
        return (await res.json()) as MenuResponse;
      })
      .then((data) => {
        setItems(data.items);
        setHours({ isOpen: data.isOpen, hoursLabel: data.hoursLabel });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Error inesperado");
      });

    return () => controller.abort();
  }, [attempt]);

  const groups = useMemo(() => (items ? groupByCategory(items) : []), [items]);

  function retry() {
    setError(null);
    setItems(null);
    setAttempt((n) => n + 1);
  }

  if (error) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <p className="text-white/80">{error}</p>
        <button
          type="button"
          onClick={retry}
          className="mt-4 rounded-full bg-orange-500 px-5 py-2 font-semibold text-white"
        >
          Reintentar
        </button>
      </div>
    );
  }

  if (!items) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Cargando menú">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-56 animate-pulse rounded-2xl bg-white/5" />
        ))}
      </div>
    );
  }

  return (
    <>
      {hours && !hours.isOpen && (
        <p role="status" className="mb-8 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 text-sm text-amber-100">
          Por ahora estamos cerrados. Puedes armar tu carrito y hacer tu pedido de {hours.hoursLabel}.
        </p>
      )}
      {groups.map((group) => (
        <section key={group.category} className="mb-10">
          <h2 className="mb-4 text-2xl font-bold text-white">{group.label}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {group.items.map((item) => (
              <ProductCard key={item.id} item={item} onAdd={addLine} />
            ))}
          </div>
        </section>
      ))}
      <CartBar />
    </>
  );
}
