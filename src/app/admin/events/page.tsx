import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { STATUSES, parseEvent, makeSlug } from '@/lib/events';
import { uploadPhoto } from '@/lib/people';

async function add(fd: FormData) {
  'use server';
  const sb = await supabaseServer();
  const data = parseEvent(fd);
  if (!data) return;
  const poster_path = await uploadPhoto(sb, fd.get('poster'));
  await sb.from('events').insert({ ...data, slug: makeSlug(data.title), poster_path });
  revalidatePath('/admin/events'); revalidatePath('/');
}
async function setStatus(fd: FormData) {
  'use server';
  const status = STATUSES.find((s) => s === fd.get('status')) ?? 'archived';
  await (await supabaseServer()).from('events').update({ status }).eq('id', String(fd.get('id')));
  revalidatePath('/admin/events'); revalidatePath('/');
}

export default async function AdminEvents() {
  const sb = await supabaseServer();
  const [{ data: events }, { data: cats }] = await Promise.all([
    sb.from('events').select('*').order('starts_at', { ascending: false, nullsFirst: false }),
    sb.from('event_categories').select('id,name').order('id'),
  ]);
  return <><h1>Events</h1>
    <form action={add} className="card" style={{ display: 'grid', gap: 10, marginBottom: 24 }}>
      <div className="row"><input name="title" placeholder="Event title *" required />
        <select name="category_id">{(cats ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select name="status" defaultValue="upcoming">{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
      <div className="row"><label>Date and time (IST)<input name="starts_at" type="datetime-local" /></label><input name="venue" placeholder="Venue" /></div>
      <textarea name="description" rows={3} placeholder="Description" />
      <textarea name="wiwa_contribution" rows={2} placeholder="WIWA's contribution (anchoring, hosting, etc.)" />
      <div className="row"><input name="registration_url" placeholder="Registration link (https://...)" /><label>Poster (max 3 MB)<input name="poster" type="file" accept="image/*" /></label></div>
      <button className="btn" style={{ justifySelf: 'start' }}>Add event</button></form>
    <div className="grid">{(events ?? []).map((e) => <div className="card" key={e.id} style={{ opacity: e.status === 'archived' ? 0.5 : 1 }}>
      <strong>{e.title}</strong><div style={{ color: 'var(--rose)' }}>{e.status}</div>
      <small>{e.starts_at ? new Date(e.starts_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) : 'No date'}{e.venue ? ' · ' + e.venue : ''}</small>
      <div className="row" style={{ marginTop: 10 }}>
        <a href={`/admin/events/${e.id}`} className="btn ghost" style={{ textAlign: 'center', textDecoration: 'none' }}>Edit</a>
        <form action={setStatus}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="status" value={e.status === 'archived' ? 'past' : 'archived'} />
          <button className="btn ghost" style={{ width: '100%' }}>{e.status === 'archived' ? 'Restore' : 'Archive'}</button></form></div></div>)}</div>
    {!events?.length && <p>No events yet. Add the first one above.</p>}</>;
}
