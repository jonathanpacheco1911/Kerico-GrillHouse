"use client";

import Link from "next/link";
import { useCart } from "@/components/providers/CartProvider";
import { formatCents } from "@/lib/money";

export function CartView() {
  const { lines, subtotalCents, itemCount, setQuantity, removeLine } = useCart();

  if (lines.length === 0) {
    return (
      <div className="py-20 text-center">
        <p className="text-white/70">Tu carrito está vacío.</p>
        <Link href="/menu" className="mt-4 inline-block font-semibold text-orange-400 underline">
          Ver el menú
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <ul className="space-y-3">
        {lines.map((line) => (
          <li key={line.key} className="flex items-start justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="min-w-0">
              <p className="font-semibold text-white">{line.name}</p>
              {line.labels.length > 0 && (
                <p className="text-sm text-white/60">{line.labels.join(" · ")}</p>
              )}
              <p className="mt-1 text-sm text-white/50">{formatCents(line.unitPriceCents)} c/u</p>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-2">
              <p className="font-bold text-orange-400">{formatCents(line.unitPriceCents * line.quantity)}</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQuantity(line.key, line.quantity - 1)}
                  className="h-8 w-8 rounded-full border border-white/20"
                  aria-label={`Quitar una unidad de ${line.name}`}
                >
                  −
                </button>
                <span className="w-6 text-center">{line.quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity(line.key, line.quantity + 1)}
                  className="h-8 w-8 rounded-full border border-white/20"
                  aria-label={`Agregar una unidad de ${line.name}`}
                >
                  +
                </button>
              </div>
              <button
                type="button"
                onClick={() => removeLine(line.key)}
                className="text-xs text-white/50 underline hover:text-white"
              >
                Quitar
              </button>
            </div>
          </li>
        ))}
      </ul>

      <aside className="h-fit rounded-2xl border border-white/10 bg-white/5 p-6">
        <h2 className="text-lg font-semibold text-white">Resumen</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-white/60">Productos ({itemCount})</dt>
            <dd>{formatCents(subtotalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-white/60">Envío</dt>
            <dd className="text-white/50">Se calcula según tu colonia</dd>
          </div>
        </dl>
        <p className="mt-4 text-xs text-white/40">
          El total final se confirma en el servidor al crear el pedido.
        </p>
        <Link
          href="/checkout"
          className="mt-6 block w-full rounded-full bg-orange-500 py-3 text-center font-semibold text-white hover:bg-orange-400"
        >
          Continuar al pedido
        </Link>
      </aside>
    </div>
  );
}
