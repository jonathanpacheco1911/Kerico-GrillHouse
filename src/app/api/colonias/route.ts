// src/app/api/colonias/route.ts
import { NextResponse } from "next/server";
import { connection } from "next/server";
import { loadColonias } from "@/lib/colonias";
import type { ColoniasResponse } from "@/lib/colonia-types";

export async function GET() {
  await connection();

  try {
    const colonias = await loadColonias();
    const body: ColoniasResponse = { colonias };
    return NextResponse.json(body);
  } catch (err) {
    console.error("GET /api/colonias", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "No se pudieron cargar las colonias" }, { status: 500 });
  }
}
