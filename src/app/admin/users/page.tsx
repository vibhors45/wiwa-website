import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { currentRole, requireSuper } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase/admin';

const ROLES = ['editor', 'super_admin'] as const;
const Add = z.object({ email: z.string().trim().toLowerCase().email().max(254), role: z.enum(ROLES), password: z.string().min(10).max(72) });
const Pw = z.object({ password: z.string().min(10).max(72) });
const back = (q: string) => redirect('/admin/users?' + q);

async function findUser(email: string) {
  const a = supabaseAdmin();
  for (let page = 1; page <= 5; page++) {
    const { data } = await a.auth.admin.listUsers({ page, perPage: 200 });
    const u = data?.users.find((x) => x.email?.toLowerCase() === email);
    if (u) return u;
    if (!data || data.users.length < 200) break;
  }
  return null;
}
async function superCount() {
  const sb = await requireSuper();
  const { count } = await sb.from('admin_profiles').select('*', { count: 'exact', head: true }).eq('role', 'super_admin');
  return count ?? 0;
}

async function addAdmin(fd: FormData) {
  'use server';
  const sb = await requireSuper();
  const p = Add.safeParse({ email: fd.get('email'), role: fd.get('role'), password: fd.get('password') });
  if (!p.success) back('e=input');
  else {
    const a = supabaseAdmin();
    const created = await a.auth.admin.createUser({ email: p.data.email, password: p.data.password, email_confirm: true });
    let id = created.data?.user?.id;
    let existed = false;
    if (!id) { const u = await findUser(p.data.email); if (!u) back('e=create'); else { id = u.id; existed = true; } }
    const { error } = await sb.from('admin_profiles').upsert({ user_id: id!, role: p.data.role });
    revalidatePath('/admin/users');
    back(error ? 'e=save' : existed ? 'ok=existing' : 'ok=created');
  }
}
async function setRole(fd: FormData) {
  'use server';
  const sb = await requireSuper();
  const role = ROLES.find((r) => r === fd.get('role'));
  const id = String(fd.get('id'));
  if (!role) back('e=input');
  else {
    const { data: cur } = await sb.from('admin_profiles').select('role').eq('user_id', id).maybeSingle();
    if (cur?.role === 'super_admin' && role !== 'super_admin' && (await superCount()) <= 1) back('e=last');
    else { await sb.from('admin_profiles').update({ role }).eq('user_id', id); revalidatePath('/admin/users'); back('ok=role'); }
  }
}
async function removeAdmin(fd: FormData) {
  'use server';
  const sb = await requireSuper();
  const id = String(fd.get('id'));
  const { data: { user } } = await sb.auth.getUser();
  if (user?.id === id) { back('e=self'); return; }
  const { data: cur } = await sb.from('admin_profiles').select('role').eq('user_id', id).maybeSingle();
  if (cur?.role === 'super_admin' && (await superCount()) <= 1) { back('e=last'); return; }
  await sb.from('admin_profiles').delete().eq('user_id', id);
  revalidatePath('/admin/users');
  back('ok=removed');
}
async function setPassword(fd: FormData) {
  'use server';
  await requireSuper();
  const p = Pw.safeParse({ password: fd.get('password') });
  if (!p.success) { back('e=input'); return; }
  const { error } = await supabaseAdmin().auth.admin.updateUserById(String(fd.get('id')), { password: p.data.password });
  back(error ? 'e=pwfail' : 'ok=pw');
}

const NOTE: Record<string, string> = {
  created: 'Admin created. Share the temporary password privately and ask them to change it at Account.',
  existing: 'That email already had an account, so access was given and the password was left unchanged.',
  role: 'Role updated.', removed: 'Admin access removed.', pw: 'Password updated. Share it privately.',
  input: 'Check the email and use a password of at least 10 characters.', create: 'Could not create the account.',
  save: 'Could not save the admin role.', last: 'There must always be at least one super admin.',
  self: 'You cannot remove your own access.', pwfail: 'Could not update the password.',
};

export default async function Users(props: { searchParams: Promise<{ ok?: string; e?: string }> }) {
  const q = await props.searchParams;
  const { sb, role } = await currentRole();
  if (role !== 'super_admin') return <><h1>Admins</h1><p>Only super admins can manage admins.</p></>;
  const [{ data: profiles }, { data: { user: me } }, list] = await Promise.all([
    sb.from('admin_profiles').select('user_id,role'), sb.auth.getUser(), supabaseAdmin().auth.admin.listUsers({ page: 1, perPage: 200 }),
  ]);
  const email = new Map((list.data?.users ?? []).map((u) => [u.id, u.email ?? '']));
  const rows = (profiles ?? []).map((p) => ({ ...p, email: email.get(p.user_id) ?? '(unknown)' })).sort((a, b) => a.email.localeCompare(b.email));
  const msg = q.ok ? NOTE[q.ok] : q.e ? NOTE[q.e] : null;
  return <><h1>Admins</h1>
    <p><small>Super admins can do everything, including seeing applications and messages. Editors manage content only.</small></p>
    {msg && <p style={{ color: q.e ? 'var(--rose)' : 'var(--gold)' }}>{msg}</p>}
    <form action={addAdmin} className="card" style={{ display: 'grid', gap: 10, marginBottom: 24, maxWidth: 720 }}>
      <strong>Add an admin</strong>
      <div className="row"><input name="email" type="email" placeholder="Email *" required />
        <select name="role" defaultValue="editor">{ROLES.map((r) => <option key={r}>{r}</option>)}</select></div>
      <input name="password" type="text" minLength={10} placeholder="Temporary password (at least 10 characters) *" autoComplete="off" required />
      <button className="btn" style={{ justifySelf: 'start' }}>Add admin</button></form>
    <div style={{ display: 'grid', gap: 12 }}>{rows.map((r) => <details className="card" key={r.user_id}>
      <summary><strong>{r.email}</strong> · {r.role}{r.user_id === me?.id ? ' (you)' : ''}</summary>
      <div className="row" style={{ marginTop: 12 }}>
        <form action={setRole} className="row" style={{ flex: 2 }}><input type="hidden" name="id" value={r.user_id} />
          <select name="role" defaultValue={r.role}>{ROLES.map((x) => <option key={x}>{x}</option>)}</select><button className="btn ghost" style={{ flex: '0 0 auto' }}>Change role</button></form>
        <form action={setPassword} className="row" style={{ flex: 3 }}><input type="hidden" name="id" value={r.user_id} />
          <input name="password" type="text" minLength={10} placeholder="New password" autoComplete="off" required /><button className="btn ghost" style={{ flex: '0 0 auto' }}>Set password</button></form>
        {r.user_id !== me?.id && <form action={removeAdmin} style={{ flex: '0 0 auto' }}><input type="hidden" name="id" value={r.user_id} /><button className="btn ghost">Remove access</button></form>}</div></details>)}</div></>;
}
