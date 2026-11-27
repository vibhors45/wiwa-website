import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';

async function change(fd: FormData) {
  'use server';
  const a = String(fd.get('password') ?? ''), b = String(fd.get('confirm') ?? '');
  if (a.length < 10 || a.length > 72 || a !== b) redirect('/admin/account?e=1');
  const { error } = await (await supabaseServer()).auth.updateUser({ password: a });
  redirect(error ? '/admin/account?e=2' : '/admin/account?ok=1');
}

export default async function Account(props: { searchParams: Promise<{ ok?: string; e?: string }> }) {
  const q = await props.searchParams;
  return <><h1>Account</h1><p><small>Change your own password. Use at least 10 characters.</small></p>
    {q.ok && <p style={{ color: 'var(--gold)' }}>Password changed.</p>}
    {q.e === '1' && <p style={{ color: 'var(--rose)' }}>Passwords must match and be at least 10 characters.</p>}
    {q.e === '2' && <p style={{ color: 'var(--rose)' }}>Could not change the password. Sign out, sign in again and retry.</p>}
    <form action={change} className="card" style={{ display: 'grid', gap: 10, maxWidth: 420 }}>
      <input name="password" type="password" placeholder="New password" minLength={10} autoComplete="new-password" required />
      <input name="confirm" type="password" placeholder="Repeat new password" minLength={10} autoComplete="new-password" required />
      <button className="btn" style={{ justifySelf: 'start' }}>Change password</button></form></>;
}
