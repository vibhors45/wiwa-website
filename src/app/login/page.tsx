import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
async function login(fd: FormData) {
  'use server';
  const { error } = await (await supabaseServer()).auth.signInWithPassword({ email: String(fd.get('email')), password: String(fd.get('password')) });
  if (error) redirect('/login?e=1');
  redirect('/admin');
}
export default async function Login(props: { searchParams: Promise<{ e?: string }> }) {
  const searchParams = await props.searchParams;
  return <main className="wrap" style={{maxWidth:420}}><h1>Admin login</h1>
    <form action={login} className="card" style={{display:'grid',gap:12}}>
      <input name="email" type="email" placeholder="Email" required autoComplete="email" />
      <input name="password" type="password" placeholder="Password" required autoComplete="current-password" />
      {searchParams.e && <small style={{color:'var(--rose)'}}>Wrong email or password.</small>}
      <button className="btn">Sign in</button></form></main>;
}
