// src/lib/pricing.ts
// Calcula el total SIEMPRE en el servidor. Los precios que envía el navegador se ignoran.
// Función pura, sin acceso a base de datos: fácil de probar con Vitest.

export interface CatalogChoice {
  id: string;
  label: string;
  priceDeltaCents: number;
}

export interface CatalogOption {
  id: string;
  label: string;
  required: boolean;
  choices: CatalogChoice[];
}

export interface CatalogItem {
  id: string;
  name: string;
  priceCents: number;
  active: boolean;
  options: CatalogOption[];
}

export interface CartLineInput {
  menuItemId: string;
  quantity: number;
  options: Record<string, string>; // { optionId: choiceId }
}

export interface PricedOption {
  optionId: string;
  choiceId: string;
  label: string;
  priceDeltaCents: number;
}

export interface PricedLine {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  options: PricedOption[];
}

export interface PricedCart {
  lines: PricedLine[];
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
}

export class PricingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PricingError";
  }
}

const MAX_QUANTITY = 50;

export function priceCart(input: {
  lines: CartLineInput[];
  catalog: CatalogItem[];
  deliveryFeeCents: number | null; // null = pickup
}): PricedCart {
  if (input.lines.length === 0) {
    throw new PricingError("El pedido está vacío");
  }

  const itemsById = new Map(input.catalog.map((item) => [item.id, item]));

  const lines = input.lines.map((line): PricedLine => {
    const item = itemsById.get(line.menuItemId);
    if (!item || !item.active) {
      throw new PricingError(`Producto no disponible: ${line.menuItemId}`);
    }

    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > MAX_QUANTITY) {
      throw new PricingError(`Cantidad inválida para ${item.name}`);
    }

    const optionsById = new Map(item.options.map((option) => [option.id, option]));
    for (const key of Object.keys(line.options)) {
      if (!optionsById.has(key)) {
        throw new PricingError(`Opción desconocida para ${item.name}: ${key}`);
      }
    }

    const selected: PricedOption[] = [];
    for (const option of item.options) {
      const choiceId = line.options[option.id];

      if (!choiceId) {
        if (option.required) {
          throw new PricingError(`Falta elegir: ${option.label} en ${item.name}`);
        }
        continue;
      }

      const choice = option.choices.find((c) => c.id === choiceId);
      if (!choice) {
        throw new PricingError(`Opción inválida en ${option.label}`);
      }

      selected.push({
        optionId: option.id,
        choiceId: choice.id,
        label: `${option.label}: ${choice.label}`,
        priceDeltaCents: choice.priceDeltaCents,
      });
    }

    // El cargo de cada opción se aplica por presentación (cada unidad de la línea).
    const unitPriceCents =
      item.priceCents + selected.reduce((sum, o) => sum + o.priceDeltaCents, 0);

    return {
      menuItemId: item.id,
      name: item.name,
      quantity: line.quantity,
      unitPriceCents,
      lineTotalCents: unitPriceCents * line.quantity,
      options: selected,
    };
  });

  const subtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  const deliveryFeeCents = input.deliveryFeeCents ?? 0;

  return {
    lines,
    subtotalCents,
    deliveryFeeCents,
    totalCents: subtotalCents + deliveryFeeCents,
  };
}
