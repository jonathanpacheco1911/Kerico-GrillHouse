// src/lib/whatsapp.ts
// Enlaces wa.me con el pedido ya escrito. No requiere la API de Meta.

export function buildWhatsAppUrl(number: string, message: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export interface OrderMessageInput {
  trackingCode: string;
  customerName: string;
  type: "pickup" | "delivery";
  coloniaName: string | null;
  totalCents: number;
  trackingUrl: string;
}

export function buildOrderMessage(input: OrderMessageInput): string {
  const destination =
    input.type === "delivery"
      ? `Domicilio${input.coloniaName ? ` (${input.coloniaName})` : ""}`
      : "Recoger en local";

  return [
    "Hola Kerico Grillhouse, acabo de hacer un pedido en la web.",
    `Código: ${input.trackingCode}`,
    `Nombre: ${input.customerName}`,
    `Entrega: ${destination}`,
    `Total: $${(input.totalCents / 100).toFixed(2)}`,
    `Seguimiento: ${input.trackingUrl}`,
  ].join("\n");
}
