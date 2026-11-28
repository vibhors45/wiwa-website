import './admin.css';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import AdminNav from './AdminNav';
export const metadata = { title: 'WIWA admin', robots: { index: false, follow: false } };
const FONTS = 'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,600;0,9..144,800;1,9..144,500&family=Figtree:wght@400;500;600;700&display=swap';
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Look up the signed-in admin. A failed lookup (network or database hiccup) shows a clear message instead of crashing the page.
  let user: { id: string; email?: string | null } | null = null;
  let role: string | null = null;
  let failed = false;
  try {
    const sb = await supabaseServer();
    const { data } = await sb.auth.getUser();
    user = data.user;
    if (user) {
      const r = await sb.from('admin_profiles').select('role').eq('user_id', user.id).maybeSingle();
      role = (r.data?.role ?? null) as string | null;
    }
  } catch {
    failed = true;
  }
  if (failed) return <main className="wrap"><h1>Could not load the admin</h1><p>The server could not reach the database just now. <a href="/admin">Try again</a>, or <a href="/login">sign in again</a>.</p></main>;
  if (!user) { redirect('/login'); return null; }
  if (!role) return <main className="wrap"><h1>No access</h1><p>This account is not an admin. Ask a super admin to add you.</p></main>;
  async function out() { 'use server'; await (await supabaseServer()).auth.signOut(); redirect('/login'); }
  return <div className="adm">
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
    <link rel="stylesheet" href={FONTS} />
    <header className="adm-top">
      <a className="adm-logo" href="/admin"><img src="/logo.png" width={46} height={46} alt="WIWA SRMCEM logo" />WIWA</a>
      <span className="adm-badge">Admin</span>
      <div className="adm-top-r">
        <div className="adm-who"><b>{user.email}</b>{role.replace('_', ' ')}</div>
        <a className="btn gold sm" href="/" target="_blank" rel="noopener">View site ↗</a>
        <form action={out}><button className="btn ghost sm">Sign out</button></form>
      </div>
    </header>
    <div className="adm-body">
      <aside className="adm-side"><AdminNav /></aside>
      <main className="adm-main">{children}</main>
    </div>
    <footer className="adm-foot"><div className="adm-foot-in">
      <div><div className="adm-fbrand"><img className="fl" src="/logo.png" width={54} height={54} alt="WIWA SRMCEM logo" />
        <img className="fw" src="/wordmark.png" width={758} height={184} alt="WIWA – The Compering Cell" /></div>We Interact With Audience · SRMCEM, Lucknow</div>
      <div><a href="/admin">Dashboard</a><a href="/" target="_blank" rel="noopener">View site</a></div>
    </div></footer>
  </div>;
}
