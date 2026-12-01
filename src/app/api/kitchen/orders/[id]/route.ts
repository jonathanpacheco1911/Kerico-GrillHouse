// src/app/api/kitchen/orders/[id]/route.ts
import { NextResponse } from "next/server";
import { connection } from "next/server";
import { z } from "zod";
import { isKitchenAuthorized } from "@/lib/kitchen-auth";
import { getOrderStatus, setOrderStatus } from "@/lib/orders";
import { canTransition, ORDER_STATUSES } from "@/lib/order-status";

const bodySchema = z.object({ status: z.enum(ORDER_STATUSES) });

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  await connection();

  if (!isKitchenAuthorized(request)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
  }

  try {
    const current = await getOrderStatus(id);
    if (!current) return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });

    if (!canTransition(current.status, parsed.data.status, current.type)) {
      return NextResponse.json({ error: "Cambio de estado no permitido" }, { status: 422 });
    }

    const updated = await setOrderStatus(id, current.status, parsed.data.status);
    if (!updated) {
      // Otro dispositivo cambió el estado al mismo tiempo: la cocina debe recargar.
      return NextResponse.json({ error: "El pedido cambió. Actualiza la lista." }, { status: 409 });
    }

    return NextResponse.json({ ok: true, status: parsed.data.status });
  } catch (err) {
    console.error("PATCH /api/kitchen/orders/[id]", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "No se pudo actualizar el pedido" }, { status: 500 });
  }
}
