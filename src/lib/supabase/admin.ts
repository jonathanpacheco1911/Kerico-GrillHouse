// src/lib/supabase/admin.ts
// Cliente de Supabase con service role key. Solo se usa en el servidor.
import { createClient } from "@supabase/supabase-js";

export function getAdminClient() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
}
