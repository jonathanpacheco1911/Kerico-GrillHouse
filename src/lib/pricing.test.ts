// src/lib/pricing.test.ts
import { describe, it, expect } from "vitest";
import { priceCart, PricingError, type CatalogItem, type CartLineInput } from "./pricing";

// Catálogo de prueba: refleja el menú real con los ids compuestos que usa el seed.
const catalog: CatalogItem[] = [
  {
    id: "mega-burrito",
    name: "Mega Burrito",
    priceCents: 599,
    active: true,
    options: [],
  },
  {
    id: "tacos-res-4",
    name: "Tacos de res (4 uds)",
    priceCents: 425,
    active: true,
    options: [
      {
        id: "tacos-res-4:doble-tortilla",
        label: "Doble tortilla",
        required: false,
        choices: [{ id: "tacos-res-4:doble-tortilla:si", label: "Sí", priceDeltaCents: 25 }],
      },
    ],
  },
  {
    id: "tacos-res-6",
    name: "Tacos de res (6 uds)",
    priceCents: 600,
    active: true,
    options: [
      {
        id: "tacos-res-6:doble-tortilla",
        label: "Doble tortilla",
        required: false,
        choices: [{ id: "tacos-res-6:doble-tortilla:si", label: "Sí", priceDeltaCents: 25 }],
      },
    ],
  },
  {
    id: "torta-mexicana",
    name: "Torta Mexicana",
    priceCents: 699,
    active: true,
    options: [
      {
        id: "torta-mexicana:costra-queso",
        label: "Costra de queso",
        required: false,
        choices: [{ id: "torta-mexicana:costra-queso:si", label: "Sí", priceDeltaCents: 100 }],
      },
    ],
  },
  {
    id: "super-plato-mixto",
    name: "Super Plato Mixto (res y pollo)",
    priceCents: 800,
    active: true,
    options: [
      {
        id: "super-plato-mixto:cambiar-pollo-por-res",
        label: "Cambiar pollo por res",
        required: false,
        choices: [
          {
            id: "super-plato-mixto:cambiar-pollo-por-res:si",
            label: "Sí",
            priceDeltaCents: 50,
          },
        ],
      },
    ],
  },
  {
    id: "promo-dia-tacos-sopa",
    name: "Promo del Día",
    priceCents: 550,
    active: true,
    options: [
      {
        id: "promo-dia-tacos-sopa:soda",
        label: "Agregar soda",
        required: false,
        choices: [
          { id: "promo-dia-tacos-sopa:soda:coca-cola", label: "Coca-Cola", priceDeltaCents: 100 },
          { id: "promo-dia-tacos-sopa:soda:fanta", label: "Fanta", priceDeltaCents: 100 },
        ],
      },
    ],
  },
  {
    // Solo para probar opciones obligatorias (no existe en el menú real)
    id: "item-requerido",
    name: "Item de prueba",
    priceCents: 300,
    active: true,
    options: [
      {
        id: "item-requerido:tamano",
        label: "Tamaño",
        required: true,
        choices: [{ id: "item-requerido:tamano:grande", label: "Grande", priceDeltaCents: 100 }],
      },
    ],
  },
  {
    id: "producto-inactivo",
    name: "Producto inactivo",
    priceCents: 100,
    active: false,
    options: [],
  },
];

const line = (
  menuItemId: string,
  quantity = 1,
  options: Record<string, string> = {},
): CartLineInput => ({ menuItemId, quantity, options });

describe("priceCart: tacos", () => {
  it("cobra 4 uds de tacos a $4.25 sin doble tortilla", () => {
    const cart = priceCart({ lines: [line("tacos-res-4")], catalog, deliveryFeeCents: null });
    expect(cart.subtotalCents).toBe(425);
  });

  it("cobra 6 uds con doble tortilla en $6.25 (cargo por presentación)", () => {
    const cart = priceCart({
      lines: [line("tacos-res-6", 1, { "tacos-res-6:doble-tortilla": "tacos-res-6:doble-tortilla:si" })],
      catalog,
      deliveryFeeCents: null,
    });
    expect(cart.lines[0].unitPriceCents).toBe(625);
    expect(cart.subtotalCents).toBe(625);
  });

  it("multiplica por cantidad: 2 presentaciones de 4 uds con doble tortilla", () => {
    const cart = priceCart({
      lines: [line("tacos-res-4", 2, { "tacos-res-4:doble-tortilla": "tacos-res-4:doble-tortilla:si" })],
      catalog,
      deliveryFeeCents: null,
    });
    expect(cart.lines[0].unitPriceCents).toBe(450);
    expect(cart.subtotalCents).toBe(900);
  });
});

describe("priceCart: opciones", () => {
  it("suma el cargo de la costra de queso a la torta", () => {
    const cart = priceCart({
      lines: [line("torta-mexicana", 1, { "torta-mexicana:costra-queso": "torta-mexicana:costra-queso:si" })],
      catalog,
      deliveryFeeCents: null,
    });
    expect(cart.subtotalCents).toBe(799);
  });

  it("suma el cambio de pollo por res al plato mixto", () => {
    const cart = priceCart({
      lines: [
        line("super-plato-mixto", 1, {
          "super-plato-mixto:cambiar-pollo-por-res": "super-plato-mixto:cambiar-pollo-por-res:si",
        }),
      ],
      catalog,
      deliveryFeeCents: null,
    });
    expect(cart.subtotalCents).toBe(850);
  });

  it("acepta una opción opcional de soda", () => {
    const cart = priceCart({
      lines: [line("promo-dia-tacos-sopa", 1, { "promo-dia-tacos-sopa:soda": "promo-dia-tacos-sopa:soda:coca-cola" })],
      catalog,
      deliveryFeeCents: null,
    });
    expect(cart.subtotalCents).toBe(650);
  });

  it("permite un producto sin elegir sus opciones opcionales", () => {
    const cart = priceCart({ lines: [line("promo-dia-tacos-sopa")], catalog, deliveryFeeCents: null });
    expect(cart.subtotalCents).toBe(550);
  });

  it("rechaza una opción obligatoria sin elegir", () => {
    expect(() =>
      priceCart({ lines: [line("item-requerido")], catalog, deliveryFeeCents: null }),
    ).toThrow(PricingError);
  });

  it("rechaza una opción que no existe en el producto", () => {
    expect(() =>
      priceCart({ lines: [line("mega-burrito", 1, { "inventada:opcion": "x" })], catalog, deliveryFeeCents: null }),
    ).toThrow(PricingError);
  });

  it("rechaza una elección que no pertenece a esa opción", () => {
    expect(() =>
      priceCart({
        lines: [line("tacos-res-4", 1, { "tacos-res-4:doble-tortilla": "torta-mexicana:costra-queso:si" })],
        catalog,
        deliveryFeeCents: null,
      }),
    ).toThrow(PricingError);
  });
});

describe("priceCart: productos y cantidades", () => {
  it("rechaza un producto que no existe", () => {
    expect(() => priceCart({ lines: [line("no-existe")], catalog, deliveryFeeCents: null })).toThrow(PricingError);
  });

  it("rechaza un producto inactivo", () => {
    expect(() => priceCart({ lines: [line("producto-inactivo")], catalog, deliveryFeeCents: null })).toThrow(
      PricingError,
    );
  });

  it("rechaza un pedido vacío", () => {
    expect(() => priceCart({ lines: [], catalog, deliveryFeeCents: null })).toThrow(PricingError);
  });

  it.each([0, -1, 51, 1.5, Number.NaN])("rechaza la cantidad %s", (quantity) => {
    expect(() =>
      priceCart({ lines: [line("mega-burrito", quantity)], catalog, deliveryFeeCents: null }),
    ).toThrow(PricingError);
  });
});

describe("priceCart: envío y total", () => {
  it("no suma envío en pickup", () => {
    const cart = priceCart({ lines: [line("mega-burrito")], catalog, deliveryFeeCents: null });
    expect(cart.deliveryFeeCents).toBe(0);
    expect(cart.totalCents).toBe(599);
  });

  it("suma el envío de Zona 4 ($5.00) al subtotal en domicilio", () => {
    const cart = priceCart({ lines: [line("mega-burrito")], catalog, deliveryFeeCents: 500 });
    expect(cart.subtotalCents).toBe(599);
    expect(cart.totalCents).toBe(1099);
  });

  it("el Mega Combo también paga envío en domicilio", () => {
    const cart = priceCart({ lines: [line("mega-burrito"), line("tacos-res-4")], catalog, deliveryFeeCents: 100 });
    expect(cart.subtotalCents).toBe(1024);
    expect(cart.totalCents).toBe(1124);
  });
});

describe("priceCart: seguridad", () => {
  it("ignora un precio enviado por el cliente", () => {
    const tampered = { ...line("mega-burrito"), priceCents: 1 } as unknown as CartLineInput;
    const cart = priceCart({ lines: [tampered], catalog, deliveryFeeCents: null });
    expect(cart.subtotalCents).toBe(599);
  });

  it("ignora un envío enviado por el cliente: el envío solo viene de la zona", () => {
    const tampered = { ...line("mega-burrito"), deliveryFeeCents: 0 } as unknown as CartLineInput;
    const cart = priceCart({ lines: [tampered], catalog, deliveryFeeCents: 500 });
    expect(cart.totalCents).toBe(1099);
  });
});
