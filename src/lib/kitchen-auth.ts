// src/lib/kitchen-auth.ts
// Protege las rutas de cocina con una clave compartida (KITCHEN_TOKEN).
// Si la variable no está configurada, se niega el acceso (falla cerrado).
import { timingSafeEqual } from "node:crypto";

export function isKitchenAuthorized(request: Request): boolean {
  const expected = process.env.KITCHEN_TOKEN;
  const received = request.headers.get("x-kitchen-token");
  if (!expected || !received) return false;

  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  // Comparación en tiempo constante para no revelar la clave por tiempos de respuesta.
  return a.length === b.length && timingSafeEqual(a, b);
}
