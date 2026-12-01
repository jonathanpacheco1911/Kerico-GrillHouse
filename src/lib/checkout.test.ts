// src/lib/checkout.test.ts
import { describe, it, expect } from "vitest";
import { buildOrderRequest, deliveryFeeFor, validateCheckout, type CheckoutForm } from "./checkout";
import { buildCartLine } from "./cart";
import type { ColoniaView } from "./colonia-types";
import type { MenuItemView } from "./menu-types";

const base: CheckoutForm = { type: "delivery", customerName: "Ana", coloniaId: 3, reference: "Casa verde" };

const colonias: ColoniaView[] = [
  { id: 3, name: "Flor Blanca", zoneLabel: "Zona 3", feeCents: 350, etaMinutes: { min: 40, max: 55 } },
];

const burrito: MenuItemView = {
  id: "mega-burrito",
  name: "Mega Burrito",
  category: "tacos",
  description: null,
  imageUrl: null,
  priceCents: 599,
  options: [],
};

describe("validateCheckout", () => {
  it("acepta un domicilio completo", () => {
    expect(validateCheckout(base)).toEqual({});
  });

  it("pide nombre", () => {
    expect(validateCheckout({ ...base, customerName: "   " }).customerName).toBeDefined();
  });

  it("rechaza nombres de más de 60 caracteres", () => {
    expect(validateCheckout({ ...base, customerName: "a".repeat(61) }).customerName).toBeDefined();
  });

  it("exige colonia y referencias para domicilio", () => {
    const errors = validateCheckout({ ...base, coloniaId: null, reference: "" });
    expect(errors.coloniaId).toBeDefined();
    expect(errors.reference).toBeDefined();
  });

  it("no exige colonia ni referencias para pick-up", () => {
    expect(validateCheckout({ ...base, type: "pickup", coloniaId: null, reference: "" })).toEqual({});
  });
});

describe("deliveryFeeFor", () => {
  it("devuelve la tarifa de la colonia elegida", () => {
    expect(deliveryFeeFor(base, colonias)).toBe(350);
  });

  it("devuelve 0 para pick-up", () => {
    expect(deliveryFeeFor({ ...base, type: "pickup" }, colonias)).toBe(0);
  });

  it("devuelve 0 si la colonia no existe en la lista", () => {
    expect(deliveryFeeFor({ ...base, coloniaId: 999 }, colonias)).toBe(0);
  });
});

describe("buildOrderRequest", () => {
  it("convierte las selecciones del carrito en opciones del pedido", () => {
    const line = buildCartLine(burrito, {}, 2);
    const request = buildOrderRequest(base, [line]);
    expect(request.lines).toEqual([{ menuItemId: "mega-burrito", quantity: 2, options: {} }]);
    expect(request.coloniaId).toBe(3);
    expect(request.reference).toBe("Casa verde");
  });

  it("omite colonia y referencias en pick-up", () => {
    const request = buildOrderRequest({ ...base, type: "pickup" }, [buildCartLine(burrito, {}, 1)]);
    expect(request.coloniaId).toBeUndefined();
    expect(request.reference).toBeUndefined();
  });

  it("limpia espacios del nombre y la referencia", () => {
    const request = buildOrderRequest(
      { ...base, customerName: "  Ana  ", reference: "  Casa verde  " },
      [buildCartLine(burrito, {}, 1)],
    );
    expect(request.customerName).toBe("Ana");
    expect(request.reference).toBe("Casa verde");
  });
});
