# Kerico Grillhouse

Aplicación web de pedidos para domicilio y pick-up de **Kerico Grillhouse** (San Salvador).
El cliente elige su colonia, el sistema calcula el envío por zona y el total, y el pedido
queda registrado con un código de seguimiento.

> Proyecto académico desarrollado con el flujo de **Vibe Coding**. El proceso completo
> (prompts, iteraciones y decisiones) está en [VIBE_CODING.md](./VIBE_CODING.md).

**Demo en producción:** https://kerico-grill-house.vercel.app/

## Stack

- Next.js 16 (App Router) con TypeScript
- Tailwind CSS
- Supabase (PostgreSQL) como base de datos
- Zod para validación de entradas
- Vitest para pruebas unitarias

## Requisitos

- Node.js 22 o superior
- Una cuenta de Supabase (plan gratuito)

## Instalación

```bash
# 1. Clonar el repositorio
git clone https://github.com/<usuario>/kerico-grillhouse.git
cd kerico-grillhouse

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env.local
# Completar SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env.local
```

## Base de datos

1. En Supabase, abrir el **SQL Editor** y ejecutar el contenido de `supabase/schema.sql`.
2. Cargar el menú, zonas y colonias de ejemplo:

```bash
npm run db:seed
```

El comando es idempotente: se puede ejecutar varias veces sin duplicar registros.

## Uso

```bash
npm run dev      # servidor de desarrollo en http://localhost:3000
npm test         # pruebas unitarias
npm run lint     # linter
npm run build    # build de producción
```

## API

### `GET /api/menu`

Devuelve los productos activos con sus opciones y precios, además de `isOpen` (si el restaurante
está abierto en este momento) y `hoursLabel` (el horario de atención).

### `GET /api/colonias`

Devuelve las colonias con su zona, tarifa de envío y tiempo estimado de entrega.

### `GET /api/orders/[code]`

Devuelve el estado de un pedido por su código de seguimiento. No incluye la referencia de la
dirección. Responde `404` si el código no existe o no es un UUID válido.

### `GET /api/kitchen/orders` y `PATCH /api/kitchen/orders/[id]`

Uso interno de cocina. Requieren el encabezado `x-kitchen-token` con el valor de
`KITCHEN_TOKEN`. Sin token o con token incorrecto responden `401`. El `PATCH` acepta
`{ "status": "preparing" }` y valida que la transición sea permitida (`422` si no lo es).

### `POST /api/orders`

Crea un pedido. El total se calcula en el servidor: los precios y envíos que envíe el
cliente se ignoran.

```json
{
  "type": "delivery",
  "customerName": "Ana",
  "coloniaId": 3,
  "reference": "Casa verde, portón negro",
  "lines": [
    {
      "menuItemId": "tacos-res-6",
      "quantity": 1,
      "options": { "tacos-res-6:doble-tortilla": "tacos-res-6:doble-tortilla:si" }
    }
  ]
}
```

Respuesta `201`:

```json
{ "trackingCode": "3f2c8e1a-...", "totalCents": 1025 }
```

Errores: `400` (datos inválidos, por ejemplo domicilio sin referencias), `422` (fuera de
horario, producto no disponible, opción inválida o colonia no válida) y `500` (error del servidor).

El horario de atención se evalúa en la zona horaria de El Salvador (`America/El_Salvador`) y se
configura en `src/lib/data/seed.ts`.

## Estructura

```
src/
  app/
    api/menu/route.ts     # GET: menú activo
    api/colonias/route.ts # GET: colonias con tarifa
    api/orders/route.ts   # POST: crea pedidos
    carrito/page.tsx      # Carrito
    checkout/page.tsx     # Confirmación del pedido
    menu/page.tsx         # Menú
    pedido/[codigo]/page.tsx  # Seguimiento del pedido
    cocina/page.tsx       # Vista de cocina (protegida con clave)
    layout.tsx
    page.tsx
  lib/
    data/seed.ts          # Datos de ejemplo: menú, zonas y colonias
    pricing.ts            # Cálculo de precios (función pura)
    pricing.test.ts       # Pruebas de pricing.ts
scripts/
  seed.ts                 # Carga seed.ts en Supabase
supabase/
  schema.sql              # Esquema de la base de datos
```

## Seguridad

- La service role key de Supabase solo se usa en el servidor.
- Las tablas de pedidos tienen RLS activado y no son accesibles desde el navegador.
- La vista de cocina requiere la clave `KITCHEN_TOKEN`. Es una protección simple, no un sistema de roles.
- El código de seguimiento es un UUID aleatorio, no secuencial.
- Los precios y envíos se calculan siempre en el backend.

## Despliegue

La aplicación está desplegada en Vercel: https://kerico-grill-house.vercel.app/

Las variables de entorno (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` y `KITCHEN_TOKEN`) se configuran en el panel de Vercel, en Settings → Environment Variables.

## Notas

- Las colonias y sus distancias son de ejemplo y deben validarse antes de usarse en producción.
- Los datos del menú provienen de las imágenes promocionales del restaurante.
