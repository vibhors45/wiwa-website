import { createClient } from '@supabase/supabase-js';
// Service-role client. Server code only: it bypasses Row Level Security, so use it only in the public form routes and token pages.
export function supabaseAdmin() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
}
