"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import {
  buildCartLine,
  clampQuantity,
  MAX_QUANTITY,
  type CartLine,
} from "@/lib/cart";
import type { MenuItemView } from "@/lib/menu-types";
import { formatCents } from "@/lib/money";

interface ProductCardProps {
  item: MenuItemView;
  onAdd: (line: CartLine) => void;
}

export function ProductCard({ item, onAdd }: ProductCardProps) {
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  // Mensaje "Agregado" que desaparece solo. El temporizador se limpia si el componente se desmonta.
  useEffect(() => {
    if (!justAdded) return;
    const timer = setTimeout(() => setJustAdded(false), 1500);
    return () => clearTimeout(timer);
  }, [justAdded]);

  const missingRequired = item.options.some(
    (o) => o.required && !selections[o.id],
  );

  const preview = buildCartLine(item, selections, quantity);
  const previewTotal = preview.unitPriceCents * quantity;

  function handleAdd() {
    onAdd(preview);
    setQuantity(1);
    setSelections({});
    setJustAdded(true);
  }

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/5">
      {item.imageUrl && (
        <div className="relative aspect-[4/3] w-full bg-black/40">
          <Image
            src={item.imageUrl}
            alt={item.name}
            fill
            sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <header className="mb-3">
          <h3 className="text-lg font-semibold text-white">{item.name}</h3>
          {item.description && (
            <p className="mt-1 text-sm text-white/60">{item.description}</p>
          )}
          <p className="mt-2 text-xl font-bold text-orange-400">
            {formatCents(item.priceCents)}
          </p>
        </header>

        {item.options.map((option) => (
          <fieldset key={option.id} className="mb-3">
            <legend className="mb-1 text-sm font-medium text-white/80">
              {option.label}
              <span className="ml-2 text-xs text-white/40">
                {option.required ? "obligatorio" : "opcional"}
              </span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {!option.required && (
                <label className="cursor-pointer rounded-full border border-white/20 px-3 py-1 text-sm has-[:checked]:border-orange-400 has-[:checked]:text-orange-300">
                  <input
                    type="radio"
                    name={option.id}
                    value=""
                    checked={!selections[option.id]}
                    onChange={() =>
                      setSelections((s) => ({ ...s, [option.id]: "" }))
                    }
                    className="sr-only"
                  />
                  Ninguna
                </label>
              )}
              {option.choices.map((choice) => (
                <label
                  key={choice.id}
                  className="cursor-pointer rounded-full border border-white/20 px-3 py-1 text-sm has-[:checked]:border-orange-400 has-[:checked]:text-orange-300"
                >
                  <input
                    type="radio"
                    name={option.id}
                    value={choice.id}
                    checked={selections[option.id] === choice.id}
                    onChange={() =>
                      setSelections((s) => ({ ...s, [option.id]: choice.id }))
                    }
                    className="sr-only"
                  />
                  {choice.label}
                  {choice.priceDeltaCents > 0 && (
                    <span className="ml-1 text-white/50">
                      +{formatCents(choice.priceDeltaCents)}
                    </span>
                  )}
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <div
            className="flex items-center gap-2"
            role="group"
            aria-label="Cantidad"
          >
            <button
              type="button"
              onClick={() => setQuantity((q) => clampQuantity(q - 1))}
              disabled={quantity <= 1}
              className="h-9 w-9 rounded-full border border-white/20 text-lg disabled:opacity-30"
              aria-label="Quitar una unidad"
            >
              −
            </button>
            <span className="w-8 text-center font-medium" aria-live="polite">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => clampQuantity(q + 1))}
              disabled={quantity >= MAX_QUANTITY}
              className="h-9 w-9 rounded-full border border-white/20 text-lg disabled:opacity-30"
              aria-label="Agregar una unidad"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={missingRequired}
            className="rounded-full bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/40"
          >
            {justAdded
              ? "¡Agregado!"
              : `Agregar · ${formatCents(previewTotal)}`}
          </button>
        </div>
        {missingRequired && (
          <p className="mt-2 text-xs text-amber-300">
            Elige una opción obligatoria para continuar.
          </p>
        )}
      </div>
    </article>
  );
}
