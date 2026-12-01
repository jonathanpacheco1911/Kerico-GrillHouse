// src/lib/order-status.ts
// Estados del pedido y reglas de transición. Función pura: el servidor la usa para validar
// cada cambio, y la vista de cocina la usa para mostrar solo las acciones permitidas.

export const ORDER_STATUSES = [
  "pending",
  "preparing",
  "ready",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type OrderType = "pickup" | "delivery";

export const ACTIVE_STATUSES: OrderStatus[] = ["pending", "preparing", "ready", "out_for_delivery"];

const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["out_for_delivery", "delivered", "cancelled"],
  out_for_delivery: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus, type: OrderType): boolean {
  if (!TRANSITIONS[from].includes(to)) return false;
  // Un pick-up nunca sale a entrega.
  if (type === "pickup" && to === "out_for_delivery") return false;
  // Un domicilio no se marca entregado sin pasar por "En camino".
  if (type === "delivery" && from === "ready" && to === "delivered") return false;
  return true;
}

export function nextActions(from: OrderStatus, type: OrderType): OrderStatus[] {
  return TRANSITIONS[from].filter((to) => canTransition(from, to, type));
}

export function isFinal(status: OrderStatus): boolean {
  return status === "delivered" || status === "cancelled";
}

export function statusLabel(status: OrderStatus, type: OrderType): string {
  switch (status) {
    case "pending":
      return "Recibido";
    case "preparing":
      return "En preparación";
    case "ready":
      return type === "pickup" ? "Listo para recoger" : "Listo";
    case "out_for_delivery":
      return "En camino";
    case "delivered":
      return type === "pickup" ? "Recogido" : "Entregado";
    case "cancelled":
      return "Cancelado";
  }
}

export function actionLabel(to: OrderStatus, type: OrderType): string {
  switch (to) {
    case "preparing":
      return "Empezar";
    case "ready":
      return "Marcar listo";
    case "out_for_delivery":
      return "Salió a entrega";
    case "delivered":
      return type === "pickup" ? "Recogido" : "Entregado";
    case "cancelled":
      return "Cancelar";
    default:
      return statusLabel(to, type);
  }
}

// Pasos que ve el cliente en su seguimiento.
export function timelineFor(type: OrderType): { status: OrderStatus; label: string }[] {
  const steps: OrderStatus[] =
    type === "pickup"
      ? ["pending", "preparing", "ready", "delivered"]
      : ["pending", "preparing", "ready", "out_for_delivery", "delivered"];
  return steps.map((status) => ({ status, label: statusLabel(status, type) }));
}
