// src/lib/hours.ts
// Horario de atención. La hora se evalúa en la zona del restaurante, no en la del servidor.

export const RESTAURANT_TZ = "America/El_Salvador";

export function minutesOfDay(date: Date, timeZone: string = RESTAURANT_TZ): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const hour = Number(parts.find((p) => p.type === "hour")?.value);
  const minute = Number(parts.find((p) => p.type === "minute")?.value);
  return hour * 60 + minute;
}

function parseHHMM(value: string): number {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

// Apertura incluida, cierre excluido: a las 22:00 ya no se aceptan pedidos.
export function isOpenAt(date: Date, hours: { open: string; close: string }): boolean {
  const now = minutesOfDay(date);
  return now >= parseHHMM(hours.open) && now < parseHHMM(hours.close);
}

// "18:00" -> "6:00 p. m."
export function formatHour(value: string): string {
  const [h, m] = value.split(":").map(Number);
  const suffix = h >= 12 ? "p. m." : "a. m.";
  const hour12 = h % 12 || 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}
