// src/lib/orders.ts
// Consultas de pedidos para seguimiento y cocina. Solo se usan en el servidor.
import { getAdminClient } from "./supabase/admin";
import type { KitchenOrderView, OrderItemView, TrackingView } from "./order-types";
import { ACTIVE_STATUSES, type OrderStatus, type OrderType } from "./order-status";

interface OrderRow {
  id: string;
  tracking_code: string;
  type: OrderType;
  status: OrderStatus;
  customer_name: string;
  reference: string | null;
  subtotal_cents: number;
  delivery_fee_cents: number;
  total_cents: number;
  created_at: string;
  colonias: { name: string; zones: { label: string; eta_min: number; eta_max: number } | null } | null;
  order_items: { item_name: string; quantity: number; options: { label: string }[] }[];
}

const ORDER_SELECT =
  "id, tracking_code, type, status, customer_name, reference, subtotal_cents, delivery_fee_cents, total_cents, created_at, colonias(name, zones(label, eta_min, eta_max)), order_items(item_name, quantity, options)";

function toItems(row: OrderRow): OrderItemView[] {
  return row.order_items.map((i) => ({
    name: i.item_name,
    quantity: i.quantity,
    labels: (i.options ?? []).map((o) => o.label),
  }));
}

export async function findOrderByTracking(code: string): Promise<OrderRow | null> {
  const { data, error } = await getAdminClient()
    .from("orders")
    .select(ORDER_SELECT)
    .eq("tracking_code", code)
    .maybeSingle()
    .returns<OrderRow | null>();
  if (error) throw new Error(error.message);
  return data;
}

export async function listActiveOrders(): Promise<OrderRow[]> {
  const { data, error } = await getAdminClient()
    .from("orders")
    .select(ORDER_SELECT)
    .in("status", ACTIVE_STATUSES)
    .order("created_at", { ascending: true })
    .returns<OrderRow[]>();
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getOrderStatus(id: string): Promise<{ id: string; type: OrderType; status: OrderStatus } | null> {
  const { data, error } = await getAdminClient()
    .from("orders")
    .select("id, type, status")
    .eq("id", id)
    .maybeSingle()
    .returns<{ id: string; type: OrderType; status: OrderStatus } | null>();
  if (error) throw new Error(error.message);
  return data;
}

// Cambia el estado solo si nadie lo cambió antes (evita sobrescribir una actualización concurrente).
export async function setOrderStatus(id: string, from: OrderStatus, to: OrderStatus): Promise<boolean> {
  const { data, error } = await getAdminClient()
    .from("orders")
    .update({ status: to })
    .eq("id", id)
    .eq("status", from)
    .select("id")
    .returns<{ id: string }[]>();
  if (error) throw new Error(error.message);
  return (data ?? []).length > 0;
}

export function toTrackingView(row: OrderRow): TrackingView {
  const zone = row.colonias?.zones ?? null;
  return {
    trackingCode: row.tracking_code,
    type: row.type,
    status: row.status,
    customerName: row.customer_name,
    coloniaName: row.colonias?.name ?? null,
    etaMinutes: zone ? { min: zone.eta_min, max: zone.eta_max } : null,
    items: toItems(row),
    subtotalCents: row.subtotal_cents,
    deliveryFeeCents: row.delivery_fee_cents,
    totalCents: row.total_cents,
    createdAt: row.created_at,
  };
}

export function toKitchenView(row: OrderRow): KitchenOrderView {
  return {
    id: row.id,
    trackingCode: row.tracking_code,
    type: row.type,
    status: row.status,
    customerName: row.customer_name,
    coloniaName: row.colonias?.name ?? null,
    reference: row.reference,
    items: toItems(row),
    totalCents: row.total_cents,
    createdAt: row.created_at,
  };
}
