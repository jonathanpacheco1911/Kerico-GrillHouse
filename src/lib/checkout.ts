// src/lib/checkout.ts
// Reglas del checkout como funciones puras. La validación del servidor es la definitiva.
import type { CartLine } from "./cart";
import type { ColoniaView } from "./colonia-types";
import type { OrderRequest } from "./order-types";

export interface CheckoutForm {
  type: "pickup" | "delivery";
  customerName: string;
  coloniaId: number | null;
  reference: string;
}

export type CheckoutErrors = Partial<Record<keyof CheckoutForm, string>>;

export const MAX_NAME_LENGTH = 60;
export const MAX_REFERENCE_LENGTH = 200;

export function validateCheckout(form: CheckoutForm): CheckoutErrors {
  const errors: CheckoutErrors = {};
  const name = form.customerName.trim();

  if (!name) errors.customerName = "Escribe tu nombre";
  else if (name.length > MAX_NAME_LENGTH) errors.customerName = `Máximo ${MAX_NAME_LENGTH} caracteres`;

  if (form.type === "delivery") {
    if (!form.coloniaId) errors.coloniaId = "Elige tu colonia";

    const reference = form.reference.trim();
    if (!reference) errors.reference = "Escribe referencias para encontrar tu casa";
    else if (reference.length > MAX_REFERENCE_LENGTH)
      errors.reference = `Máximo ${MAX_REFERENCE_LENGTH} caracteres`;
  }

  return errors;
}

// Envío mostrado en pantalla. Es informativo: el servidor calcula el envío real desde la colonia.
export function deliveryFeeFor(form: CheckoutForm, colonias: ColoniaView[]): number {
  if (form.type !== "delivery" || !form.coloniaId) return 0;
  return colonias.find((c) => c.id === form.coloniaId)?.feeCents ?? 0;
}

export function buildOrderRequest(form: CheckoutForm, lines: CartLine[]): OrderRequest {
  const isDelivery = form.type === "delivery";
  return {
    type: form.type,
    customerName: form.customerName.trim(),
    coloniaId: isDelivery && form.coloniaId ? form.coloniaId : undefined,
    reference: isDelivery ? form.reference.trim() : undefined,
    lines: lines.map((line) => ({
      menuItemId: line.menuItemId,
      quantity: line.quantity,
      options: line.selections,
    })),
  };
}
