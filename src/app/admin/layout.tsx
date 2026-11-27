import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
export const metadata = { title: 'WIWA admin', robots: { index: false, follow: false } };
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');
  const { data: prof } = await sb.from('admin_profiles').select('role').eq('user_id', user.id).maybeSingle();
  if (!prof) return <main className="wrap"><h1>No access</h1><p>This account is not an admin. Ask a super admin to add you.</p></main>;
  async function out() { 'use server'; await (await supabaseServer()).auth.signOut(); redirect('/login'); }
  return <div className="wrap"><div className="row" style={{ justifyContent: 'space-between', marginBottom: 20 }}>
    <div><a href="/admin">Overview</a> · <a href="/admin/team">Team</a> · <a href="/admin/former">Former leaders</a> · <a href="/admin/events">Events</a> · <a href="/admin/gallery">Gallery</a> · <a href="/admin/hall-of-fame">Hall of Fame</a> · <a href="/admin/journey">Journey</a> · <a href="/admin/recruitment">Recruitment</a> · <a href="/admin/enquiries">Enquiries</a> · <a href="/admin/settings">Contact details</a> · <a href="/admin/users">Admins</a> · <a href="/admin/account">Account</a> · <a href="/" target="_blank">View site</a></div>
    <form action={out} style={{ flex: '0 0 auto' }}><small>{user.email} ({prof.role}) </small><button className="btn ghost">Sign out</button></form></div>{children}</div>;
}
