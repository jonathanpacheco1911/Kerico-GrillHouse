// src/lib/cart.ts
// Lógica pura del carrito. Los totales mostrados aquí son solo informativos:
// el servidor recalcula el total al crear el pedido.
import type { MenuItemView } from "./menu-types";

export const MAX_QUANTITY = 50;

export interface CartLine {
  key: string;
  menuItemId: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
  selections: Record<string, string>; // { optionId: choiceId }
  labels: string[];
}

export function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_QUANTITY, Math.max(1, Math.floor(value)));
}

export function buildCartLine(
  item: MenuItemView,
  selections: Record<string, string>,
  quantity: number,
): CartLine {
  const labels: string[] = [];
  const chosen: Record<string, string> = {};
  let extraCents = 0;

  for (const option of item.options) {
    const choiceId = selections[option.id];
    if (!choiceId) continue;
    const choice = option.choices.find((c) => c.id === choiceId);
    if (!choice) continue;
    chosen[option.id] = choice.id;
    labels.push(`${option.label}: ${choice.label}`);
    extraCents += choice.priceDeltaCents;
  }

  const key = [item.id, ...Object.keys(chosen).sort().map((k) => `${k}=${chosen[k]}`)].join("|");

  return {
    key,
    menuItemId: item.id,
    name: item.name,
    unitPriceCents: item.priceCents + extraCents,
    quantity: clampQuantity(quantity),
    selections: chosen,
    labels,
  };
}

export function addLine(lines: CartLine[], line: CartLine): CartLine[] {
  const existing = lines.find((l) => l.key === line.key);
  if (!existing) return [...lines, line];
  return lines.map((l) =>
    l.key === line.key ? { ...l, quantity: clampQuantity(l.quantity + line.quantity) } : l,
  );
}

export function setLineQuantity(lines: CartLine[], key: string, quantity: number): CartLine[] {
  if (quantity < 1) return removeLine(lines, key);
  return lines.map((l) => (l.key === key ? { ...l, quantity: clampQuantity(quantity) } : l));
}

export function removeLine(lines: CartLine[], key: string): CartLine[] {
  return lines.filter((l) => l.key !== key);
}

export function cartTotals(lines: CartLine[]): { itemCount: number; subtotalCents: number } {
  return lines.reduce(
    (acc, l) => ({
      itemCount: acc.itemCount + l.quantity,
      subtotalCents: acc.subtotalCents + l.unitPriceCents * l.quantity,
    }),
    { itemCount: 0, subtotalCents: 0 },
  );
}

// Lee el carrito guardado en el navegador. Si el dato está dañado, devuelve un carrito vacío.
export function parseCart(raw: string): CartLine[] {
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter(
      (l): l is CartLine =>
        typeof l === "object" &&
        l !== null &&
        typeof (l as CartLine).key === "string" &&
        typeof (l as CartLine).menuItemId === "string" &&
        typeof (l as CartLine).name === "string" &&
        typeof (l as CartLine).unitPriceCents === "number" &&
        typeof (l as CartLine).quantity === "number" &&
        typeof (l as CartLine).selections === "object" &&
        Array.isArray((l as CartLine).labels),
    );
  } catch {
    return [];
  }
}
