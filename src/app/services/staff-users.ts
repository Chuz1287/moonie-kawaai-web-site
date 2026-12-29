import "server-only";
import { createClient } from "@supabase/supabase-js";
import { authConfig } from "@/lib/auth-config";

export function staffUserAdmin() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const config = authConfig();
  if (!key || !config) throw new Error("La gestión de usuarios no está configurada.");
  return createClient(config.url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }).auth.admin;
}
