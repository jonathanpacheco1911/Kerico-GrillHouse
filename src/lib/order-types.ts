// src/lib/order-types.ts
// Contrato entre el checkout y POST /api/orders.
export interface OrderRequest {
  type: "pickup" | "delivery";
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
