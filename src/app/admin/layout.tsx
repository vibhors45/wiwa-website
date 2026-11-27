import './admin.css';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import AdminNav from './AdminNav';
export const metadata = { title: 'WIWA admin', robots: { index: false, follow: false } };
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');
  const { data: prof } = await sb.from('admin_profiles').select('role').eq('user_id', user.id).maybeSingle();
  if (!prof) return <main className="wrap"><h1>No access</h1><p>This account is not an admin. Ask a super admin to add you.</p></main>;
  async function out() { 'use server'; await (await supabaseServer()).auth.signOut(); redirect('/login'); }
  return <div className="adm">
    <aside className="adm-side">
      <div className="adm-brand"><span>W</span><div>WIWA<small>Admin</small></div></div>
      <AdminNav />
      <div className="adm-foot"><div className="mail"><b>{user.email}</b>{prof.role.replace('_', ' ')}</div>
        <form action={out}><button className="btn ghost">Sign out</button></form></div>
    </aside>
    <main className="adm-main">{children}</main>
  </div>;
}
