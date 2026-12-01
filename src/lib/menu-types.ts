// src/lib/menu-types.ts
// Tipos compartidos entre servidor y cliente. Sin imports para poder usarse en el navegador.

export interface MenuChoiceView {
  id: string;
  label: string;
  priceDeltaCents: number;
}

export interface MenuOptionView {
  id: string;
  label: string;
  required: boolean;
  choices: MenuChoiceView[];
}

export interface MenuItemView {
  id: string;
  name: string;
  category: string;
  description: string | null;
  imageUrl: string | null;
  priceCents: number;
  options: MenuOptionView[];
}


// Estado del horario, para avisar en pantalla antes de que el cliente arme su pedido.
export interface MenuResponse {
  items: MenuItemView[];
  isOpen: boolean;
  hoursLabel: string;
}
