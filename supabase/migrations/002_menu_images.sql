-- supabase/migrations/002_menu_images.sql
-- Agrega la columna de imagen a los productos. Ejecutar una vez en el SQL Editor de Supabase.
alter table menu_items add column if not exists image_url text;
