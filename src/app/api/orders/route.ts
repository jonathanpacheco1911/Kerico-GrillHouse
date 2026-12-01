// src/app/api/orders/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminClient } from "@/lib/supabase/admin";
import { priceCart, PricingError, type CatalogItem } from "@/lib/pricing";
import { isOpenAt, formatHour } from "@/lib/hours";
import { restaurant } from "@/lib/data/seed";

const bodySchema = z
  .object({
    type: z.enum(["pickup", "delivery"]),
    customerName: z.string().trim().min(1).max(60),
    coloniaId: z.number().int().positive().optional(),
    reference: z.string().trim().max(200).optional(),
    lines: z
      .array(
        z.object({
          menuItemId: z.string().min(1).max(60),
          quantity: z.number().int().min(1).max(50),
          options: z.record(z.string().max(60), z.string().max(60)).default({}),
        }),
      )
      .min(1)
      .max(30),
  })
  .superRefine((data, ctx) => {
    if (data.type === "delivery" && !data.coloniaId) {
      ctx.addIssue({
        code: "custom",
        path: ["coloniaId"],
        message: "La colonia es obligatoria para domicilio",
      });
    }
    if (data.type === "delivery" && !data.reference) {
      ctx.addIssue({
        code: "custom",
        path: ["reference"],
        message: "Las referencias son obligatorias para domicilio",
      });
    }
  });

// Forma de las filas que devuelve Supabase con los joins
interface MenuRow {
  id: string;
  name: string;
  price_cents: number;
  active: boolean;
  menu_options: {
    id: string;
    label: string;
    required: boolean;
    menu_option_choices: { id: string; label: string; price_delta_cents: number }[];
  }[];
}

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }
  // El horario se valida en el servidor: la pantalla solo informa, no impone.
  if (!isOpenAt(new Date(), restaurant.hours)) {
    const { open, close } = restaurant.hours;
    return NextResponse.json(
      { error: `Estamos cerrados. Atendemos de ${formatHour(open)} a ${formatHour(close)}.` },
      { status: 422 },
    );
  }

  const data = parsed.data;
  const db = getAdminClient();

  // 1. Catálogo desde la base de datos (nunca desde el cliente)
  const { data: menuRows, error: menuError } = await db
    .from("menu_items")
    .select(
      "id, name, price_cents, active, menu_options(id, label, required, menu_option_choices(id, label, price_delta_cents))",
    )
    .returns<MenuRow[]>();

  if (menuError) {
    console.error("Error cargando menú", menuError.message);
    return NextResponse.json({ error: "No se pudo cargar el menú" }, { status: 500 });
  }

  const catalog: CatalogItem[] = (menuRows ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    priceCents: row.price_cents,
    active: row.active,
    options: (row.menu_options ?? []).map((o) => ({
      id: o.id,
      label: o.label,
      required: o.required,
      choices: (o.menu_option_choices ?? []).map((c) => ({
        id: c.id,
        label: c.label,
        priceDeltaCents: c.price_delta_cents,
      })),
    })),
  }));

  // 2. Envío según la zona de la colonia (también desde la base de datos)
  let deliveryFeeCents: number | null = null;
  let coloniaId: number | null = null;

  if (data.type === "delivery") {
    const { data: colonia, error: coloniaError } = await db
      .from("colonias")
      .select("id, zones(fee_cents)")
      .eq("id", data.coloniaId!)
      .maybeSingle();

    if (coloniaError || !colonia) {
      return NextResponse.json({ error: "Colonia no válida" }, { status: 422 });
    }

    const zone = colonia.zones as unknown as { fee_cents: number };
    deliveryFeeCents = zone.fee_cents;
    coloniaId = colonia.id;
  }

  // 3. Cálculo de totales
  let priced;
  try {
    priced = priceCart({ lines: data.lines, catalog, deliveryFeeCents });
  } catch (err) {
    if (err instanceof PricingError) {
      return NextResponse.json({ error: err.message }, { status: 422 });
    }
    throw err;
  }

  // 4. Guardar pedido y líneas
  const { data: order, error: orderError } = await db
    .from("orders")
    .insert({
      type: data.type,
      status: "pending",
      customer_name: data.customerName,
      colonia_id: coloniaId,
      reference: data.reference ?? null,
      subtotal_cents: priced.subtotalCents,
      delivery_fee_cents: priced.deliveryFeeCents,
      total_cents: priced.totalCents,
    })
    .select("id, tracking_code")
    .single();

  if (orderError || !order) {
    console.error("Error creando pedido", orderError?.message);
    return NextResponse.json({ error: "No se pudo crear el pedido" }, { status: 500 });
  }

  const { error: itemsError } = await db.from("order_items").insert(
    priced.lines.map((line) => ({
      order_id: order.id,
      menu_item_id: line.menuItemId,
      item_name: line.name,
      quantity: line.quantity,
      unit_price_cents: line.unitPriceCents,
      line_total_cents: line.lineTotalCents,
      options: line.options,
    })),
  );

  if (itemsError) {
    // Sin transacciones en supabase-js: se revierte el encabezado para no dejar pedidos vacíos.
    // Lo ideal a largo plazo es una función SQL (RPC) que haga todo en una transacción.
    console.error("Error guardando líneas", itemsError.message);
    await db.from("orders").delete().eq("id", order.id);
    return NextResponse.json({ error: "No se pudo guardar el pedido" }, { status: 500 });
  }

  return NextResponse.json(
    { trackingCode: order.tracking_code, totalCents: priced.totalCents },
    { status: 201 },
  );
}
