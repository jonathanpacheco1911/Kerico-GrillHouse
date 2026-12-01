// src/lib/whatsapp.test.ts
import { describe, it, expect } from "vitest";
import { buildOrderMessage, buildWhatsAppUrl } from "./whatsapp";

describe("buildWhatsAppUrl", () => {
  it("codifica el mensaje en la URL", () => {
    const url = buildWhatsAppUrl("50374845673", "Hola & gracias");
    expect(url).toBe("https://wa.me/50374845673?text=Hola%20%26%20gracias");
  });
});

describe("buildOrderMessage", () => {
  const base = {
    trackingCode: "3f2c8e1a-0000-4000-8000-000000000000",
    customerName: "Ana",
    coloniaName: "Flor Blanca",
    totalCents: 1025,
    trackingUrl: "https://kerico.example/pedido/3f2c",
  };

  it("incluye la colonia en domicilio", () => {
    const msg = buildOrderMessage({ ...base, type: "delivery" });
    expect(msg).toContain("Entrega: Domicilio (Flor Blanca)");
    expect(msg).toContain("Total: $10.25");
  });

  it("indica recoger en local sin colonia", () => {
    const msg = buildOrderMessage({ ...base, type: "pickup", coloniaName: null });
    expect(msg).toContain("Entrega: Recoger en local");
  });

  it("incluye el código y el enlace de seguimiento", () => {
    const msg = buildOrderMessage({ ...base, type: "delivery" });
    expect(msg).toContain(base.trackingCode);
    expect(msg).toContain(base.trackingUrl);
  });
});
