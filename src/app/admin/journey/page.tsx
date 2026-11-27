import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';

const done = () => { revalidatePath('/admin/journey'); revalidatePath('/'); };
function read(fd: FormData) {
  const title = String(fd.get('title') ?? '').trim().slice(0, 150);
  const description = String(fd.get('description') ?? '').trim().slice(0, 1000) || null;
  const y = Number(fd.get('year'));
  const year = Number.isInteger(y) && y >= 1990 && y <= 2100 ? y : null;
  return title.length >= 2 ? { title, description, year } : null;
}
async function add(fd: FormData) {
  'use server';
  const d = read(fd); if (!d) return;
  await (await supabaseServer()).from('timeline_entries').insert(d); done();
}
async function update(fd: FormData) {
  'use server';
  const d = read(fd); if (!d) return;
  await (await supabaseServer()).from('timeline_entries').update(d).eq('id', String(fd.get('id'))); done();
}
async function remove(fd: FormData) {
  'use server';
  await (await supabaseServer()).from('timeline_entries').delete().eq('id', String(fd.get('id'))); done();
}

export default async function AdminJourney() {
  const { data: items } = await (await supabaseServer()).from('timeline_entries').select('*').order('year', { ascending: true, nullsFirst: false });
  return <><h1>Our Journey (timeline)</h1>
    <form action={add} className="card" style={{ display: 'grid', gap: 10, marginBottom: 24 }}>
      <div className="row"><input name="year" type="number" placeholder="Year, e.g. 2023" /><input name="title" placeholder="Milestone title *" required style={{ flex: 3 }} /></div>
      <textarea name="description" rows={3} placeholder="Description" />
      <button className="btn" style={{ justifySelf: 'start' }}>Add milestone</button></form>
    <div style={{ display: 'grid', gap: 12 }}>{(items ?? []).map((t) => <details className="card" key={t.id}>
      <summary><strong>{t.year ?? '—'}</strong> · {t.title}</summary>
      <form action={update} style={{ display: 'grid', gap: 10, marginTop: 12 }}>
        <input type="hidden" name="id" value={t.id} />
        <div className="row"><input name="year" type="number" defaultValue={t.year ?? ''} /><input name="title" defaultValue={t.title} required style={{ flex: 3 }} /></div>
        <textarea name="description" rows={3} defaultValue={t.description ?? ''} />
        <button className="btn" style={{ justifySelf: 'start' }}>Save</button></form>
      <form action={remove} style={{ marginTop: 8 }}><input type="hidden" name="id" value={t.id} /><button className="btn ghost">Delete</button></form></details>)}</div>
    {!items?.length && <p>No milestones yet. Add the first one above.</p>}</>;
}
