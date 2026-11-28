import { notFound, redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { STATUSES, parseEvent, toInput } from '@/lib/events';
import { okPath } from '@/lib/people';
import PhotoField from '@/components/PhotoField';

async function save(fd: FormData) {
  'use server';
  const id = String(fd.get('id'));
  const data = parseEvent(fd);
  if (!data) redirect(`/admin/events/${id}?e=1`);
  const sb = await supabaseServer();
  const { data: old } = await sb.from('events').select('poster_path').eq('id', id).maybeSingle();
  const poster = okPath(fd.get('poster_path'), 'events');
  const { error } = await sb.from('events').update({ ...data, ...(poster ? { poster_path: poster } : {}) }).eq('id', id);
  if (error) redirect(`/admin/events/${id}?e=1`);
  if (poster && old?.poster_path) await sb.storage.from('media').remove([old.poster_path]);
  revalidatePath('/admin/events'); revalidatePath('/');
  redirect('/admin/events');
}

export default async function EditEvent(props: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string }> }) {
  const { id } = await props.params;
  const { e } = await props.searchParams;
  const sb = await supabaseServer();
  const [{ data: ev }, { data: cats }] = await Promise.all([
    sb.from('events').select('*').eq('id', id).maybeSingle(),
    sb.from('event_categories').select('id,name').order('id'),
  ]);
  if (!ev) notFound();
  const poster = ev.poster_path ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${ev.poster_path}` : null;
  return <><p><a href="/admin/events">← Back to events</a></p><h1>Edit {ev.title}</h1>
    <form action={save} className="card" style={{ display: 'grid', gap: 10, maxWidth: 720 }}>
      <input type="hidden" name="id" value={ev.id} />
      <div className="row"><input name="title" defaultValue={ev.title} required />
        <select name="category_id" defaultValue={ev.category_id ?? ''}>{(cats ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select name="status" defaultValue={ev.status}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
      <div className="row"><label>Date and time (IST)<input name="starts_at" type="datetime-local" defaultValue={toInput(ev.starts_at)} /></label>
        <input name="venue" defaultValue={ev.venue ?? ''} placeholder="Venue" /></div>
      <textarea name="description" rows={3} defaultValue={ev.description ?? ''} placeholder="Description" />
      <textarea name="wiwa_contribution" rows={2} defaultValue={ev.wiwa_contribution ?? ''} placeholder="WIWA's contribution" />
      <input name="registration_url" defaultValue={ev.registration_url ?? ''} placeholder="Registration link (https://...)" />
      <div className="row" style={{ alignItems: 'center' }}>
        {poster && <img src={poster} alt="Poster" style={{ maxWidth: 140, borderRadius: 10, flex: '0 0 auto' }} />}
        <PhotoField name="poster_path" folder="events" label="Replace poster (optional, any size)" /></div>
      {e && <small style={{ color: 'var(--rose)' }}>Could not save. Check the title and that the registration link starts with https://.</small>}
      <button className="btn" style={{ justifySelf: 'start' }}>Save changes</button></form></>;
}
