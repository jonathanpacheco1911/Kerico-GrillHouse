// src/lib/colonias.ts
// Carga las colonias con su zona y tarifa desde Supabase. Solo se usa en el servidor.
import { getAdminClient } from "./supabase/admin";
import type { ColoniaView } from "./colonia-types";

interface ColoniaRow {
  id: number;
  name: string;
  zones: { label: string; fee_cents: number; eta_min: number; eta_max: number } | null;
}

export async function loadColonias(): Promise<ColoniaView[]> {
  const db = getAdminClient();

  const { data, error } = await db
    .from("colonias")
    .select("id, name, zones(label, fee_cents, eta_min, eta_max)")
    .order("name")
    .returns<ColoniaRow[]>();

  if (error) throw new Error(`No se pudieron cargar las colonias: ${error.message}`);

  return (data ?? [])
    .filter((row) => row.zones !== null)
    .map((row) => ({
      id: row.id,
      name: row.name,
      zoneLabel: row.zones!.label,
      feeCents: row.zones!.fee_cents,
      etaMinutes: { min: row.zones!.eta_min, max: row.zones!.eta_max },
    }));
}
