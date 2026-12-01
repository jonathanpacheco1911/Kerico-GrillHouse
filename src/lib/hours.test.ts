// src/lib/hours.test.ts
import { describe, it, expect } from "vitest";
import { formatHour, isOpenAt, minutesOfDay } from "./hours";

const HOURS = { open: "18:00", close: "22:00" };

// El Salvador es UTC-6 todo el año, así que 18:00 local son las 00:00 UTC.
const at = (utcIso: string) => new Date(utcIso);

describe("isOpenAt", () => {
  it("abre exactamente a las 6:00 p. m. (hora de El Salvador)", () => {
    expect(isOpenAt(at("2026-12-01T00:00:00Z"), HOURS)).toBe(true);
    expect(isOpenAt(at("2026-12-01T23:59:00Z"), HOURS)).toBe(false);
  });

  it("sigue abierto hasta un minuto antes de las 10:00 p. m.", () => {
    expect(isOpenAt(at("2026-12-02T03:59:00Z"), HOURS)).toBe(true);
  });

  it("cierra a las 10:00 p. m. exactas", () => {
    expect(isOpenAt(at("2026-12-02T04:00:00Z"), HOURS)).toBe(false);
  });

  it("evalúa la hora local aunque el servidor esté en UTC", () => {
    // 20:00 UTC = 14:00 en El Salvador: cerrado, aunque en UTC ya sea de noche
    expect(minutesOfDay(at("2026-12-01T20:00:00Z"))).toBe(14 * 60);
    expect(isOpenAt(at("2026-12-01T20:00:00Z"), HOURS)).toBe(false);
  });
});

describe("formatHour", () => {
  it.each([
    ["18:00", "6:00 p. m."],
    ["22:00", "10:00 p. m."],
    ["00:30", "12:30 a. m."],
    ["12:05", "12:05 p. m."],
  ])("formatea %s como %s", (input, expected) => {
    expect(formatHour(input)).toBe(expected);
  });
});
