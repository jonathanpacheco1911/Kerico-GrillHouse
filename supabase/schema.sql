-- supabase/schema.sql
-- Ejecutar en el SQL Editor de Supabase.
-- Precios en centavos (integer). Nunca float.

-- ============ Catálogo ============

create table zones (
  id int primary key,
  label text not null,
  max_distance_km numeric(4,1),            -- null = sin límite
  fee_cents int not null check (fee_cents >= 0),
  eta_min int not null,
  eta_max int not null
);

create table colonias (
  id bigint generated always as identity primary key,
  name text not null unique,
  zone_id int not null references zones(id),
  approx_distance_km numeric(4,1) not null
);

create table menu_items (
  id text primary key,
  name text not null,
  category text not null,
  price_cents int not null check (price_cents >= 0),
  description text,
  image_url text,
  active boolean not null default true
);

create table menu_options (
  id text primary key,
  menu_item_id text not null references menu_items(id) on delete cascade,
  label text not null,
  required boolean not null default false
);

create table menu_option_choices (
  id text primary key,
  option_id text not null references menu_options(id) on delete cascade,
  label text not null,
  price_delta_cents int not null default 0
);

-- ============ Pedidos ============

create type order_type as enum ('pickup', 'delivery');
create type order_status as enum ('pending', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled');

create table orders (
  id uuid primary key default gen_random_uuid(),
  tracking_code uuid not null unique default gen_random_uuid(),  -- aleatorio, no secuencial (evita IDOR)
  type order_type not null,
  status order_status not null default 'pending',
  customer_name text not null,
  colonia_id bigint references colonias(id),
  reference text,                                                 -- referencias de la dirección
  subtotal_cents int not null check (subtotal_cents >= 0),
  delivery_fee_cents int not null default 0 check (delivery_fee_cents >= 0),
  total_cents int not null check (total_cents >= 0),
  created_at timestamptz not null default now(),
  constraint delivery_needs_colonia check (type = 'pickup' or colonia_id is not null)
);

create table order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references orders(id) on delete cascade,
  menu_item_id text references menu_items(id) on delete set null,
  item_name text not null,          -- copia del nombre al momento de la venta
  quantity int not null check (quantity between 1 and 50),
  unit_price_cents int not null check (unit_price_cents >= 0),
  line_total_cents int not null check (line_total_cents >= 0),
  options jsonb not null default '[]'::jsonb
);

create index orders_status_idx on orders (status, created_at);

-- ============ Seguridad ============
-- Permisos para el backend (service_role). Sin esto, el seed y la API fallan con
-- "permission denied for table". Las tablas creadas desde el SQL Editor no los heredan.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- RLS activado en todas las tablas. La app consulta el menú con la clave anon
-- (solo lectura) y crea pedidos desde Route Handlers con la service role key,
-- que nunca debe exponerse en el cliente.

alter table zones enable row level security;
alter table colonias enable row level security;
alter table menu_items enable row level security;
alter table menu_options enable row level security;
alter table menu_option_choices enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;

create policy "menu publico lectura" on menu_items for select using (active);
create policy "opciones publicas lectura" on menu_options for select using (true);
create policy "choices publicos lectura" on menu_option_choices for select using (true);
create policy "zonas publicas lectura" on zones for select using (true);
create policy "colonias publicas lectura" on colonias for select using (true);
-- orders y order_items no tienen políticas para anon: solo el backend los toca.
