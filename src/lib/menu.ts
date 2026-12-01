// src/lib/menu.ts
// Carga el menú activo desde Supabase. Solo se importa desde el servidor.
import { getAdminClient } from "./supabase/admin";
import type { MenuItemView } from "./menu-types";

interface MenuRow {
  id: string;
  name: string;
  category: string;
  description: string | null;
  image_url: string | null;
  price_cents: number;
  menu_options: {
    id: string;
    label: string;
    required: boolean;
    menu_option_choices: { id: string; label: string; price_delta_cents: number }[];
  }[];
}

export async function loadMenu(): Promise<MenuItemView[]> {
  const db = getAdminClient();

  const { data, error } = await db
    .from("menu_items")
    .select(
      "id, name, category, description, image_url, price_cents, menu_options(id, label, required, menu_option_choices(id, label, price_delta_cents))",
    )
    .eq("active", true)
    .order("name")
    .returns<MenuRow[]>();

  if (error) throw new Error(`No se pudo cargar el menú: ${error.message}`);

  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    imageUrl: row.image_url,
    priceCents: row.price_cents,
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
}
