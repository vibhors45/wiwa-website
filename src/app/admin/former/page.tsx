import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { parsePerson, uploadPhoto } from '@/lib/people';

function refresh() {
  ['/admin/former', '/admin/team', '/team', '/team/former', '/team/members', '/team/coordinators', '/'].forEach((p) => revalidatePath(p));
}

// Category is always "veteran" here, so a person added on this page appears on /team/former.
async function add(fd: FormData) {
  'use server';
  fd.set('category', 'veteran');
  const data = parsePerson(fd);
  if (!data) return;
  const sb = await supabaseServer();
  const photo_path = await uploadPhoto(sb, fd.get('photo'));
  await sb.from('people').insert({ ...data, photo_path });
  refresh();
}
async function setStatus(fd: FormData) {
  'use server';
  const status = fd.get('status') === 'archived' ? 'archived' : 'active';
  const sb = await supabaseServer();
  await sb.from('people').update({ status }).eq('id', String(fd.get('id'))).eq('category', 'veteran');
  refresh();
}
// Permanent delete. Only works on former leaders from this page, and removes the stored photo too.
async function remove(fd: FormData) {
  'use server';
  const id = String(fd.get('id'));
  const sb = await supabaseServer();
  const { data: old } = await sb.from('people').select('photo_path').eq('id', id).eq('category', 'veteran').maybeSingle();
  if (!old) return;
  const { error } = await sb.from('people').delete().eq('id', id).eq('category', 'veteran');
  if (!error && old.photo_path) await sb.storage.from('media').remove([old.photo_path]);
  refresh();
}

export default async function AdminFormer() {
  const sb = await supabaseServer();
  const { data: people } = await sb.from('people').select('*').eq('category', 'veteran').order('display_order').order('name');
  return <><h1>Former leaders</h1>
    <p><small>People added here appear on the public page <a href="/team/former" target="_blank">/team/former</a>. Use Archive to hide someone without losing their details.</small></p>
    <form action={add} className="card" style={{ display: 'grid', gap: 10, marginBottom: 24 }}>
      <div className="row"><input name="name" placeholder="Full name *" required /><input name="designation" placeholder="Former role (e.g. Former Secretary)" /></div>
      <div className="row"><input name="batch" placeholder="Batch (e.g. 2019-2023)" /><input name="company" placeholder="Company (optional)" />
        <input name="department" placeholder="Department" /><input name="display_order" type="number" placeholder="Order" /></div>
      <div className="row"><input name="academic_year" placeholder="Academic year" /><input name="linkedin_url" placeholder="LinkedIn URL (optional)" /><input name="photo" type="file" accept="image/*" /></div>
      <button className="btn" style={{ justifySelf: 'start' }}>Add former leader</button></form>
    {(people ?? []).length === 0 && <p>No former leaders yet. Add the first one above.</p>}
    <div className="grid">{(people ?? []).map((p) => <div className="card" key={p.id} style={{ opacity: p.status === 'archived' ? 0.5 : 1 }}>
      <strong>{p.name}</strong><div style={{ color: 'var(--rose)' }}>{p.designation}</div><small>{[p.batch, p.department].filter(Boolean).join(' · ')}{p.status === 'archived' ? ' · archived' : ''}</small>
      <div className="row" style={{ marginTop: 10 }}>
        <a href={`/admin/team/${p.id}?from=former`} className="btn ghost" style={{ textAlign: 'center', textDecoration: 'none' }}>Edit</a>
        <form action={setStatus}><input type="hidden" name="id" value={p.id} />
          <input type="hidden" name="status" value={p.status === 'active' ? 'archived' : 'active'} />
          <button className="btn ghost" style={{ width: '100%' }}>{p.status === 'active' ? 'Archive' : 'Restore'}</button></form></div>
      <details style={{ marginTop: 10 }}><summary style={{ cursor: 'pointer', color: 'var(--rose)' }}>Delete</summary>
        <form action={remove} style={{ marginTop: 8 }}><input type="hidden" name="id" value={p.id} />
          <small>This permanently removes {p.name} and their photo.</small>
          <button className="btn ghost" style={{ width: '100%', marginTop: 6 }}>Yes, delete permanently</button></form></details>
    </div>)}</div></>;
}
