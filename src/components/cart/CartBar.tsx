"use client";

import Link from "next/link";
import { useCart } from "@/components/providers/CartProvider";
import { formatCents } from "@/lib/money";

export function CartBar() {
  const { itemCount, subtotalCents } = useCart();
  if (itemCount === 0) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t border-white/10 bg-neutral-950/95 px-4 py-3 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
        <p className="text-sm text-white/80">
          {itemCount} {itemCount === 1 ? "producto" : "productos"} · {formatCents(subtotalCents)}
          <span className="ml-1 text-white/40">sin envío</span>
        </p>
        <Link
          href="/carrito"
          className="rounded-full bg-orange-500 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-400"
        >
          Ver carrito
        </Link>
      </div>
    </div>
  );
}
