// src/lib/data/seed.ts
// Datos semilla de Kerico Grillhouse.
// Precios en centavos de USD para evitar errores de punto flotante.
// Las distancias de las colonias son aproximadas (Haversine x 1.3) y deben validarse.

export type ZoneId = 1 | 2 | 3 | 4;

export interface RestaurantInfo {
  name: string;
  whatsappNumber: string; // formato internacional sin "+"
  location: { lat: number; lng: number };
  hours: { open: string; close: string }; // formato 24 h "HH:mm"
}

export interface DeliveryZone {
  id: ZoneId;
  label: string;
  maxDistanceKm: number | null; // null = sin límite
  feeCents: number;
  etaMinutes: { min: number; max: number };
}

export interface Colonia {
  name: string;
  zoneId: ZoneId;
  approxDistanceKm: number;
}

export interface OptionChoice {
  id: string;
  label: string;
  priceDeltaCents: number;
}

export interface MenuOption {
  id: string;
  label: string;
  required: boolean;
  choices: OptionChoice[];
}

export type MenuCategory = "tacos" | "tortas" | "nachos" | "platos" | "combos" | "bebidas";

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  priceCents: number;
  description?: string;
  image?: string; // ruta en /public
  options?: MenuOption[];
}

export const restaurant: RestaurantInfo = {
  name: "Kerico Grillhouse",
  whatsappNumber: "50374845673",
  location: { lat: 13.686744, lng: -89.183848 },
  hours: { open: "18:00", close: "22:00" },
};

export const deliveryZones: DeliveryZone[] = [
  {
    id: 1,
    label: "Zona 1",
    maxDistanceKm: 2,
    feeCents: 100,
    etaMinutes: { min: 20, max: 30 },
  },
  {
    id: 2,
    label: "Zona 2",
    maxDistanceKm: 4,
    feeCents: 250,
    etaMinutes: { min: 30, max: 40 },
  },
  {
    id: 3,
    label: "Zona 3",
    maxDistanceKm: 6,
    feeCents: 350,
    etaMinutes: { min: 40, max: 55 },
  },
  {
    id: 4,
    label: "Zona 4",
    maxDistanceKm: null,
    feeCents: 500,
    etaMinutes: { min: 55, max: 70 },
  },
];

// Colonias de ejemplo. Reemplazar con la lista real del restaurante.
export const colonias: Colonia[] = [
  { name: "Centro de San Salvador", zoneId: 1, approxDistanceKm: 1.9 },
  { name: "San Jacinto", zoneId: 2, approxDistanceKm: 2.2 },
  { name: "Colonia Médica", zoneId: 2, approxDistanceKm: 2.3 },
  { name: "Flor Blanca", zoneId: 3, approxDistanceKm: 4.5 },
  { name: "Miramonte", zoneId: 3, approxDistanceKm: 4.8 },
  { name: "Soyapango (centro)", zoneId: 4, approxDistanceKm: 6.8 },
  { name: "Mejicanos (centro)", zoneId: 4, approxDistanceKm: 7.8 },
  { name: "San Benito", zoneId: 4, approxDistanceKm: 7.7 },
  { name: "Escalón", zoneId: 4, approxDistanceKm: 8.0 },
  { name: "Santa Tecla", zoneId: 4, approxDistanceKm: 13.6 },
];

const DOBLE_TORTILLA: MenuOption = {
  id: "doble-tortilla",
  label: "Doble tortilla",
  required: false,
  choices: [{ id: "si", label: "Sí", priceDeltaCents: 25 }],
};

export const menu: MenuItem[] = [
  {
    id: "mega-burrito",
    image: "/menu/mega-burrito.webp",
    name: "Mega Burrito",
    category: "tacos",
    priceCents: 599,
  },
  {
    id: "tacos-res-4",
    image: "/menu/tacos-de-res.webp",
    name: "Tacos de res (4 uds)",
    category: "tacos",
    priceCents: 425,
    description: "Presentación de 4 tacos de res",
    options: [DOBLE_TORTILLA],
  },
  {
    id: "tacos-res-6",
    image: "/menu/tacos-de-res.webp",
    name: "Tacos de res (6 uds)",
    category: "tacos",
    priceCents: 600,
    description: "Presentación de 6 tacos de res",
    options: [DOBLE_TORTILLA],
  },
  {
    id: "torta-mexicana",
    image: "/menu/torta-mexicana.webp",
    name: "Torta Mexicana",
    category: "tortas",
    priceCents: 699,
    options: [
      {
        id: "costra-queso",
        label: "Costra de queso",
        required: false,
        choices: [{ id: "si", label: "Sí", priceDeltaCents: 100 }],
      },
    ],
  },
  {
    id: "chili-nacho-grande",
    image: "/menu/chili-nacho-grande.webp",
    name: "Chili Nacho Grande",
    category: "nachos",
    priceCents: 600,
  },
  {
    id: "nachos-chili-carne",
    image: "/menu/nachos-chili-carne.webp",
    name: "Nachos Chili con Carne",
    category: "nachos",
    priceCents: 350,
  },
  {
    id: "nachos-carne",
    image: "/menu/nachos-carne.webp",
    name: "Nachos con Carne",
    category: "nachos",
    priceCents: 450,
  },
  {
    id: "super-plato-mixto",
    image: "/menu/super-plato-mixto.webp",
    name: "Super Plato Mixto (res y pollo)",
    category: "platos",
    priceCents: 800,
    options: [
      {
        id: "cambiar-pollo-por-res",
        label: "Cambiar pollo por res",
        required: false,
        choices: [{ id: "si", label: "Sí", priceDeltaCents: 50 }],
      },
    ],
  },
  {
    id: "super-plato-carne-asada",
    image: "/menu/super-plato-carne-asada.webp",
    name: "Super Plato de Carne Asada",
    category: "platos",
    priceCents: 500,
  },
  {
    id: "super-plato-pollo-asado",
    image: "/menu/super-plato-pollo-asado.webp",
    name: "Super Plato de Pollo Asado",
    category: "platos",
    priceCents: 500,
  },
  {
    id: "promo-mega-combo",
    image: "/menu/promo-mega-combo.webp",
    name: "Promo Mega Combo",
    category: "combos",
    priceCents: 999,
    description: "1 Mega Burrito, 1 sopa de tortilla 16 oz, 1 soda lata",
  },
  {
    id: "promo-dia-tacos-sopa",
    image: "/menu/promo-dia-tacos-sopa.webp",
    name: "Promo del Día: tacos de res + sopa de tortilla",
    category: "combos",
    priceCents: 550,
    options: [
      {
        id: "soda",
        label: "Agregar soda",
        required: false,
        choices: [
          { id: "coca-cola", label: "Coca-Cola", priceDeltaCents: 100 },
          { id: "fanta", label: "Fanta", priceDeltaCents: 100 },
          { id: "sprite", label: "Sprite", priceDeltaCents: 100 },
        ],
      },
    ],
  },
];

export function getDeliveryFeeCents(zoneId: ZoneId): number {
  const zone = deliveryZones.find((z) => z.id === zoneId);
  if (!zone) throw new Error(`Zona desconocida: ${zoneId}`);
  return zone.feeCents;
}

export function findColonia(name: string): Colonia | undefined {
  const normalized = name.trim().toLowerCase();
  return colonias.find((c) => c.name.toLowerCase() === normalized);
}
