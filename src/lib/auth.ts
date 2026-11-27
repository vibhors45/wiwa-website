import { supabaseServer } from '@/lib/supabase/server';
// Personal data (applications, subscribers, messages) is for super admins only. RLS enforces it too; this gives a clear message.
export async function currentRole() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { sb, role: null as string | null };
  const { data } = await sb.from('admin_profiles').select('role').eq('user_id', user.id).maybeSingle();
  return { sb, role: (data?.role ?? null) as string | null };
}
export async function requireSuper() {
  const { sb, role } = await currentRole();
  if (role !== 'super_admin') throw new Error('Only super admins can do this.');
  return sb;
}
