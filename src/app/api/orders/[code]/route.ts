// src/app/api/orders/[code]/route.ts
import { NextResponse } from "next/server";
import { connection } from "next/server";
import { z } from "zod";
import { findOrderByTracking, toTrackingView } from "@/lib/orders";
import type { TrackingResponse } from "@/lib/order-types";

export async function GET(_request: Request, ctx: { params: Promise<{ code: string }> }) {
  await connection();
  const { code } = await ctx.params;

  // El código es un UUID: cualquier otro valor se trata como "no encontrado" sin consultar la base.
  if (!z.uuid().safeParse(code).success) {
    return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
  }

  try {
    const row = await findOrderByTracking(code);
    if (!row) return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });

    const body: TrackingResponse = { order: toTrackingView(row) };
    return NextResponse.json(body);
  } catch (err) {
    console.error("GET /api/orders/[code]", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "No se pudo consultar el pedido" }, { status: 500 });
  }
}
