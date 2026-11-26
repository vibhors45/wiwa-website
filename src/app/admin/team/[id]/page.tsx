import { revalidatePath } from 'next/cache';
import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';
import { CATS, parsePerson, uploadPhoto } from '@/lib/people';

async function add(fd: FormData) {
  'use server';
  const sb = await supabaseServer();
  const data = parsePerson(fd);
  if (!data) return;
  const photo_path = await uploadPhoto(sb, fd.get('photo'));
  await sb.from('people').insert({ ...data, photo_path });
  revalidatePath('/admin/team'); revalidatePath('/team'); revalidatePath('/');
}
async function setStatus(fd: FormData) {
  'use server';
  const status = fd.get('status') === 'archived' ? 'archived' : 'active';
  const sb = await supabaseServer();
  await sb.from('people').update({ status }).eq('id', String(fd.get('id')));
  revalidatePath('/admin/team'); revalidatePath('/team'); revalidatePath('/');
}

export default async function AdminTeam() {
  const sb = await supabaseServer();
  const { data: people } = await sb.from('people').select('*').order('category').order('display_order').order('name');
  return <><h1>Team, alumni & placed seniors</h1>
    <form action={add} className="card" style={{ display: 'grid', gap: 10, marginBottom: 24 }}>
      <div className="row"><input name="name" placeholder="Full name *" required /><input name="designation" placeholder="Designation / role" />
        <select name="category" defaultValue="member">{CATS.map((c) => <option key={c}>{c}</option>)}</select></div>
      <div className="row"><input name="batch" placeholder="Batch (e.g. 2023-2027)" /><input name="company" placeholder="Company (placed/alumni)" />
        <input name="department" placeholder="Department" /><input name="display_order" type="number" placeholder="Order" /></div>
      <div className="row"><input name="academic_year" placeholder="Academic year" /><input name="linkedin_url" placeholder="LinkedIn URL (optional)" /><input name="photo" type="file" accept="image/*" /></div>
      <button className="btn" style={{ justifySelf: 'start' }}>Add person</button></form>
    <div className="grid">{(people ?? []).map((p) => <div className="card" key={p.id} style={{ opacity: p.status === 'archived' ? 0.5 : 1 }}>
      <strong>{p.name}</strong><div style={{ color: 'var(--rose)' }}>{p.designation}</div><small>{p.category}{p.batch ? ' · ' + p.batch : ''}</small>
      <div className="row" style={{ marginTop: 10 }}>
        <Link href={`/admin/team/${p.id}`} className="btn ghost" style={{ textAlign: 'center', textDecoration: 'none' }}>Edit</Link>
        <form action={setStatus}><input type="hidden" name="id" value={p.id} />
          <input type="hidden" name="status" value={p.status === 'active' ? 'archived' : 'active'} />
          <button className="btn ghost" style={{ width: '100%' }}>{p.status === 'active' ? 'Archive' : 'Restore'}</button></form></div></div>)}</div></>;
}
