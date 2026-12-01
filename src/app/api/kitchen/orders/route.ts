// src/app/api/kitchen/orders/route.ts
import { NextResponse } from "next/server";
import { connection } from "next/server";
import { isKitchenAuthorized } from "@/lib/kitchen-auth";
import { listActiveOrders, toKitchenView } from "@/lib/orders";
import type { KitchenListResponse } from "@/lib/order-types";

export async function GET(request: Request) {
  await connection();

  if (!isKitchenAuthorized(request)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const rows = await listActiveOrders();
    const body: KitchenListResponse = { orders: rows.map(toKitchenView) };
    return NextResponse.json(body);
  } catch (err) {
    console.error("GET /api/kitchen/orders", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "No se pudieron cargar los pedidos" }, { status: 500 });
  }
}
