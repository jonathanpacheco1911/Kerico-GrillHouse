// src/lib/colonia-types.ts
// Tipos compartidos entre servidor y cliente.
export interface ColoniaView {
  id: number;
  name: string;
  zoneLabel: string;
  feeCents: number;
  etaMinutes: { min: number; max: number };
}

export interface ColoniasResponse {
  colonias: ColoniaView[];
}
