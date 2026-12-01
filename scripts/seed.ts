// scripts/seed.ts
// Carga los datos de src/lib/data/seed.ts en Supabase.
// Es idempotente: se puede ejecutar varias veces sin duplicar registros.
// Uso: npm run db:seed

import { createClient } from "@supabase/supabase-js";
import { colonias, deliveryZones, menu } from "../src/lib/data/seed";

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error("Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local");
  process.exit(1);
}

const db = createClient(url, serviceKey, { auth: { persistSession: false } });

type SupabaseResult = { error: { message: string } | null };

async function must(label: string, query: PromiseLike<SupabaseResult>) {
  const { error } = await query;
  if (error) throw new Error(`${label}: ${error.message}`);
}

function assertUnique(label: string, ids: string[]) {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) throw new Error(`Id duplicado en ${label}: ${id}`);
    seen.add(id);
  }
}

// Las opciones y opciones "Sí" se repiten entre productos en seed.ts,
// así que los ids en la base de datos se componen con el id del padre.
const optionDbId = (itemId: string, optionId: string) => `${itemId}:${optionId}`;
const choiceDbId = (optionDbIdValue: string, choiceId: string) => `${optionDbIdValue}:${choiceId}`;

async function main() {
  // 1. Zonas (primero, porque las colonias dependen de ellas)
  await must(
    "zonas",
    db.from("zones").upsert(
      deliveryZones.map((z) => ({
        id: z.id,
        label: z.label,
        max_distance_km: z.maxDistanceKm,
        fee_cents: z.feeCents,
        eta_min: z.etaMinutes.min,
        eta_max: z.etaMinutes.max,
      })),
      { onConflict: "id" },
    ),
  );
  console.log(`✔ ${deliveryZones.length} zonas`);

  // 2. Colonias
  assertUnique("colonias", colonias.map((c) => c.name));
  await must(
    "colonias",
    db.from("colonias").upsert(
      colonias.map((c) => ({
        name: c.name,
        zone_id: c.zoneId,
        approx_distance_km: c.approxDistanceKm,
      })),
      { onConflict: "name" },
    ),
  );
  console.log(`✔ ${colonias.length} colonias`);

  // 3. Productos
  assertUnique("menú", menu.map((m) => m.id));
  await must(
    "productos",
    db.from("menu_items").upsert(
      menu.map((m) => ({
        id: m.id,
        name: m.name,
        category: m.category,
        price_cents: m.priceCents,
        description: m.description ?? null,
        image_url: m.image ?? null,
        active: true,
      })),
      { onConflict: "id" },
    ),
  );
  console.log(`✔ ${menu.length} productos`);

  // 4. Opciones y sus elecciones
  const optionRows = menu.flatMap((item) =>
    (item.options ?? []).map((opt) => ({
      id: optionDbId(item.id, opt.id),
      menu_item_id: item.id,
      label: opt.label,
      required: opt.required,
    })),
  );

  const choiceRows = menu.flatMap((item) =>
    (item.options ?? []).flatMap((opt) => {
      const parentId = optionDbId(item.id, opt.id);
      return opt.choices.map((choice) => ({
        id: choiceDbId(parentId, choice.id),
        option_id: parentId,
        label: choice.label,
        price_delta_cents: choice.priceDeltaCents,
      }));
    }),
  );

  assertUnique("opciones", optionRows.map((o) => o.id));
  assertUnique("elecciones", choiceRows.map((c) => c.id));

  if (optionRows.length > 0) {
    await must("opciones", db.from("menu_options").upsert(optionRows, { onConflict: "id" }));
  }
  if (choiceRows.length > 0) {
    await must(
      "elecciones",
      db.from("menu_option_choices").upsert(choiceRows, { onConflict: "id" }),
    );
  }
  console.log(`✔ ${optionRows.length} opciones y ${choiceRows.length} elecciones`);

  console.log("Seed completado.");
}

main().catch((err) => {
  console.error("Error en el seed:", err.message);
  process.exit(1);
});
