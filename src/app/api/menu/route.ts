// src/app/api/menu/route.ts
import { NextResponse } from "next/server";
import { connection } from "next/server";
import { loadMenu } from "@/lib/menu";
import type { MenuResponse } from "@/lib/menu-types";

export async function GET() {
  // Indica a Next que esta respuesta depende de la base de datos y no debe precargarse en el build
  await connection();

  try {
    const items = await loadMenu();
    const body: MenuResponse = { items };
    return NextResponse.json(body);
  } catch (err) {
    console.error("GET /api/menu", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "No se pudo cargar el menú" }, { status: 500 });
  }
}
