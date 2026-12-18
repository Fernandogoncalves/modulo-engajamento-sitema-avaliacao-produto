import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/server/env";

// Cliente com a chave secreta: uso exclusivo do servidor (ignora RLS).
export const supabaseAdmin = createClient(
  env.supabaseUrl,
  env.supabaseSecretKey,
  {
    auth: { persistSession: false, autoRefreshToken: false },
  },
);
