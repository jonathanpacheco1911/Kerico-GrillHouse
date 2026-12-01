// src/lib/order-status.test.ts
import { describe, it, expect } from "vitest";
import { canTransition, isFinal, nextActions, timelineFor } from "./order-status";

describe("canTransition", () => {
  it("permite el flujo normal de un domicilio", () => {
    expect(canTransition("pending", "preparing", "delivery")).toBe(true);
    expect(canTransition("preparing", "ready", "delivery")).toBe(true);
    expect(canTransition("ready", "out_for_delivery", "delivery")).toBe(true);
    expect(canTransition("out_for_delivery", "delivered", "delivery")).toBe(true);
  });

  it("permite el flujo normal de un pick-up", () => {
    expect(canTransition("pending", "preparing", "pickup")).toBe(true);
    expect(canTransition("ready", "delivered", "pickup")).toBe(true);
  });

  it("no permite saltar pasos", () => {
    expect(canTransition("pending", "ready", "delivery")).toBe(false);
    expect(canTransition("pending", "delivered", "pickup")).toBe(false);
  });

  it("un domicilio no se marca entregado sin pasar por 'En camino'", () => {
    expect(canTransition("ready", "delivered", "delivery")).toBe(false);
  });

  it("un pick-up nunca pasa a 'En camino'", () => {
    expect(canTransition("ready", "out_for_delivery", "pickup")).toBe(false);
  });

  it("no permite retroceder", () => {
    expect(canTransition("ready", "preparing", "delivery")).toBe(false);
    expect(canTransition("delivered", "pending", "delivery")).toBe(false);
  });

  it("los estados finales no tienen salida", () => {
    expect(nextActions("delivered", "delivery")).toEqual([]);
    expect(nextActions("cancelled", "pickup")).toEqual([]);
  });

  it("permite cancelar mientras el pedido está activo", () => {
    expect(canTransition("pending", "cancelled", "delivery")).toBe(true);
    expect(canTransition("out_for_delivery", "cancelled", "delivery")).toBe(true);
  });
});

describe("nextActions", () => {
  it("ofrece solo las acciones válidas para cada tipo", () => {
    expect(nextActions("ready", "delivery")).toEqual(["out_for_delivery", "cancelled"]);
    expect(nextActions("ready", "pickup")).toEqual(["delivered", "cancelled"]);
  });
});

describe("isFinal y timelineFor", () => {
  it("marca como finales solo entregado y cancelado", () => {
    expect(isFinal("delivered")).toBe(true);
    expect(isFinal("cancelled")).toBe(true);
    expect(isFinal("preparing")).toBe(false);
  });

  it("omite 'En camino' en el seguimiento de pick-up", () => {
    const steps = timelineFor("pickup").map((s) => s.status);
    expect(steps).not.toContain("out_for_delivery");
  });
});
