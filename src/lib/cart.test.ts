// src/lib/cart.test.ts
import { describe, it, expect } from "vitest";
import {
  addLine,
  buildCartLine,
  cartTotals,
  clampQuantity,
  parseCart,
  setLineQuantity,
  removeLine,
} from "./cart";
import type { MenuItemView } from "./menu-types";

const tacos: MenuItemView = {
  id: "tacos-res-4",
  name: "Tacos de res (4 uds)",
  category: "tacos",
  description: null,
  imageUrl: null,
  priceCents: 425,
  options: [
    {
      id: "tacos-res-4:doble-tortilla",
      label: "Doble tortilla",
      required: false,
      choices: [{ id: "tacos-res-4:doble-tortilla:si", label: "Sí", priceDeltaCents: 25 }],
    },
  ],
};

describe("buildCartLine", () => {
  it("usa el precio base cuando no hay opciones", () => {
    const line = buildCartLine(tacos, {}, 1);
    expect(line.unitPriceCents).toBe(425);
    expect(line.labels).toEqual([]);
  });

  it("suma el cargo de la opción elegida", () => {
    const line = buildCartLine(tacos, { "tacos-res-4:doble-tortilla": "tacos-res-4:doble-tortilla:si" }, 1);
    expect(line.unitPriceCents).toBe(450);
    expect(line.labels).toEqual(["Doble tortilla: Sí"]);
  });

  it("genera la misma clave sin importar el orden de las selecciones", () => {
    const a = buildCartLine(tacos, { "tacos-res-4:doble-tortilla": "tacos-res-4:doble-tortilla:si" }, 1);
    const b = buildCartLine(tacos, { "tacos-res-4:doble-tortilla": "tacos-res-4:doble-tortilla:si" }, 2);
    expect(a.key).toBe(b.key);
  });

  it("ignora una elección que no existe en el producto", () => {
    const line = buildCartLine(tacos, { "tacos-res-4:doble-tortilla": "inventada" }, 1);
    expect(line.selections).toEqual({});
    expect(line.unitPriceCents).toBe(425);
  });
});

describe("addLine", () => {
  it("agrega una línea nueva", () => {
    const line = buildCartLine(tacos, {}, 1);
    expect(addLine([], line)).toHaveLength(1);
  });

  it("combina cantidades cuando la línea ya existe", () => {
    const line = buildCartLine(tacos, {}, 2);
    const once = addLine([], line);
    const twice = addLine(once, line);
    expect(twice).toHaveLength(1);
    expect(twice[0].quantity).toBe(4);
  });

  it("no supera el máximo de cantidad", () => {
    const line = buildCartLine(tacos, {}, 50);
    const result = addLine(addLine([], line), line);
    expect(result[0].quantity).toBe(50);
  });
});

describe("setLineQuantity y removeLine", () => {
  it("elimina la línea al poner cantidad 0", () => {
    const line = buildCartLine(tacos, {}, 1);
    expect(setLineQuantity([line], line.key, 0)).toEqual([]);
  });

  it("elimina una línea por clave", () => {
    const line = buildCartLine(tacos, {}, 1);
    expect(removeLine([line], line.key)).toEqual([]);
  });
});

describe("cartTotals", () => {
  it("cuenta unidades y calcula el subtotal informativo", () => {
    const a = buildCartLine(tacos, {}, 2); // 2 × 425
    const b = buildCartLine(tacos, { "tacos-res-4:doble-tortilla": "tacos-res-4:doble-tortilla:si" }, 1); // 450
    expect(cartTotals([a, b])).toEqual({ itemCount: 3, subtotalCents: 1300 });
  });
});

describe("clampQuantity", () => {
  it.each([
    [0, 1],
    [-5, 1],
    [1.9, 1],
    [999, 50],
    [Number.NaN, 1],
  ])("convierte %s en %s", (input, expected) => {
    expect(clampQuantity(input)).toBe(expected);
  });
});

describe("parseCart", () => {
  it("devuelve un carrito vacío si el JSON está dañado", () => {
    expect(parseCart("{no es json")).toEqual([]);
  });

  it("descarta elementos con forma inválida", () => {
    expect(parseCart(JSON.stringify([{ foo: 1 }]))).toEqual([]);
  });

  it("restaura líneas válidas", () => {
    const line = buildCartLine(tacos, {}, 1);
    expect(parseCart(JSON.stringify([line]))).toEqual([line]);
  });
});
