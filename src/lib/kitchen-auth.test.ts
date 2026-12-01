// src/lib/kitchen-auth.test.ts
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { isKitchenAuthorized } from "./kitchen-auth";

function requestWith(token?: string) {
  const headers = new Headers();
  if (token !== undefined) headers.set("x-kitchen-token", token);
  return new Request("http://localhost/api/kitchen/orders", { headers });
}

describe("isKitchenAuthorized", () => {
  beforeEach(() => vi.stubEnv("KITCHEN_TOKEN", "clave-secreta-123"));
  afterEach(() => vi.unstubAllEnvs());

  it("acepta la clave correcta", () => {
    expect(isKitchenAuthorized(requestWith("clave-secreta-123"))).toBe(true);
  });

  it("rechaza una clave incorrecta", () => {
    expect(isKitchenAuthorized(requestWith("otra-clave-456"))).toBe(false);
  });

  it("rechaza una clave con longitud distinta", () => {
    expect(isKitchenAuthorized(requestWith("clave"))).toBe(false);
  });

  it("rechaza la petición sin encabezado", () => {
    expect(isKitchenAuthorized(requestWith())).toBe(false);
  });

  it("niega el acceso si la variable no está configurada", () => {
    vi.stubEnv("KITCHEN_TOKEN", "");
    expect(isKitchenAuthorized(requestWith("cualquiera"))).toBe(false);
  });
});
