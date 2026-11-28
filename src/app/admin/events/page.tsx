import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { STATUSES, parseEvent, makeSlug } from '@/lib/events';
import PhotoField from '@/components/PhotoField';

// The poster is uploaded by the browser straight to Supabase. Only its stored path arrives here.
const posterPath = (v: FormDataEntryValue | null) => {
  const s = String(v ?? '');
  return /^events\/[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(s) ? s : null;
};
const back = (msg: string) => redirect('/admin/events?error=' + encodeURIComponent(msg.slice(0, 160)));

async function add(fd: FormData) {
  'use server';
  const sb = await supabaseServer();
  const data = parseEvent(fd);
  if (!data) back('Please check the form: the title, category and links need valid values.');
  else {
    const { error } = await sb.from('events').insert({ ...data, slug: makeSlug(data.title), poster_path: posterPath(fd.get('poster_path')) });
    if (error) back('Could not save the event: ' + error.message);
  }
  revalidatePath('/admin/events'); revalidatePath('/');
  redirect('/admin/events');
}
async function setStatus(fd: FormData) {
  'use server';
  const status = STATUSES.find((s) => s === fd.get('status')) ?? 'archived';
  await (await supabaseServer()).from('events').update({ status }).eq('id', String(fd.get('id')));
  revalidatePath('/admin/events'); revalidatePath('/');
}

export default async function AdminEvents({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const sb = await supabaseServer();
  const [{ data: events }, { data: cats }] = await Promise.all([
    sb.from('events').select('*').order('starts_at', { ascending: false, nullsFirst: false }),
    sb.from('event_categories').select('id,name').order('id'),
  ]);
  return <><h1>Events</h1>
    {error && <p className="card" role="alert" style={{ marginBottom: 16 }}>{error}</p>}
    <form action={add} className="card" style={{ display: 'grid', gap: 10, marginBottom: 24 }}>
      <div className="row"><input name="title" placeholder="Event title *" required />
        <select name="category_id">{(cats ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select name="status" defaultValue="upcoming">{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
      <div className="row"><label>Date and time (IST)<input name="starts_at" type="datetime-local" /></label><input name="venue" placeholder="Venue" /></div>
      <textarea name="description" rows={3} placeholder="Description" />
      <textarea name="wiwa_contribution" rows={2} placeholder="WIWA's contribution (anchoring, hosting, etc.)" />
      <div className="row"><input name="registration_url" placeholder="Registration link (https://...)" /><PhotoField name="poster_path" folder="events" label="Poster (any size, resized automatically)" /></div>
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
