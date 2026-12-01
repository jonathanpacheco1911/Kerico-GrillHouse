// src/lib/order-types.ts
// Contratos entre cliente y API para pedidos, seguimiento y cocina.
import type { OrderStatus, OrderType } from "./order-status";

// ---- Creación de pedidos (checkout) ----
export interface OrderRequest {
  type: OrderType;
  customerName: string;
  coloniaId?: number;
  reference?: string;
  lines: {
    menuItemId: string;
    quantity: number;
    options: Record<string, string>;
  }[];
}

export interface CreateOrderResponse {
  trackingCode: string;
  totalCents: number;
}

// ---- Seguimiento y cocina ----
export interface OrderItemView {
  name: string;
  quantity: number;
  labels: string[];
}

// Lo que ve el cliente: sin referencias de la dirección.
export interface TrackingView {
  trackingCode: string;
  type: OrderType;
  status: OrderStatus;
  customerName: string;
  coloniaName: string | null;
  etaMinutes: { min: number; max: number } | null;
  items: OrderItemView[];
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  createdAt: string;
}

// Lo que ve la cocina: incluye referencias para llegar.
export interface KitchenOrderView {
  id: string;
  trackingCode: string;
  type: OrderType;
  status: OrderStatus;
  customerName: string;
  coloniaName: string | null;
  reference: string | null;
  items: OrderItemView[];
  totalCents: number;
  createdAt: string;
}

export interface TrackingResponse {
  order: TrackingView;
}

export interface KitchenListResponse {
  orders: KitchenOrderView[];
}
