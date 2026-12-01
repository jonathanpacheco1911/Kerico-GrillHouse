"use client";

// Estado global del carrito, persistido en localStorage.
// Usa useSyncExternalStore para leer el almacenamiento del navegador sin efectos ni renders en cascada.
// En el servidor el carrito siempre se renderiza vacío, así que no hay diferencias de hidratación.
import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import {
  addLine as addLineToCart,
  cartTotals,
  parseCart,
  removeLine as removeLineFromCart,
  setLineQuantity,
  type CartLine,
} from "@/lib/cart";

const STORAGE_KEY = "kerico-carrito-v1";

const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  window.addEventListener("storage", callback); // sincroniza entre pestañas
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

function readRaw(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return ""; // almacenamiento bloqueado: carrito vacío durante la sesión
  }
}

function writeLines(lines: CartLine[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // Sin almacenamiento el carrito sigue en memoria mientras la página esté abierta.
  }
  listeners.forEach((notify) => notify());
}

function getServerSnapshot() {
  return "";
}

interface CartContextValue {
  lines: CartLine[];
  itemCount: number;
  subtotalCents: number;
  addLine: (line: CartLine) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeLine: (key: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const raw = useSyncExternalStore(subscribe, readRaw, getServerSnapshot);
  const lines = useMemo(() => (raw ? parseCart(raw) : []), [raw]);

  const value = useMemo<CartContextValue>(() => {
    const totals = cartTotals(lines);
    // Las acciones leen el estado actual al ejecutarse, así no dependen de un valor desactualizado.
    const current = () => (readRaw() ? parseCart(readRaw()) : []);
    return {
      lines,
      itemCount: totals.itemCount,
      subtotalCents: totals.subtotalCents,
      addLine: (line) => writeLines(addLineToCart(current(), line)),
      setQuantity: (key, quantity) => writeLines(setLineQuantity(current(), key, quantity)),
      removeLine: (key) => writeLines(removeLineFromCart(current(), key)),
      clear: () => writeLines([]),
    };
  }, [lines]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart debe usarse dentro de CartProvider");
  return ctx;
}
