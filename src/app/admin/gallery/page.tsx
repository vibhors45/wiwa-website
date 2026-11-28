import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { okPath } from '@/lib/people';
import PhotoField from '@/components/PhotoField';

const CATS = ['Anchoring', 'Celebrations', 'Workshops', 'Team', 'Behind the scenes'];

async function add(fd: FormData) {
  'use server';
  const sb = await supabaseServer();
  const paths = fd.getAll('photo_paths').map((p) => okPath(p, 'gallery')).filter((p): p is string => !!p).slice(0, 10);
  const category = CATS.includes(String(fd.get('category'))) ? String(fd.get('category')) : CATS[0];
  const caption = String(fd.get('caption') ?? '').trim().slice(0, 200) || null;
  const taken = String(fd.get('taken_on') ?? '');
  const taken_on = /^\d{4}-\d{2}-\d{2}$/.test(taken) ? taken : null;
  if (!paths.length) redirect('/admin/gallery?error=' + encodeURIComponent('Choose at least one photo and wait for it to finish uploading.'));
  const { error } = await sb.from('media_items').insert(paths.map((path) => ({ kind: 'image', path, caption, category, taken_on })));
  if (error) redirect('/admin/gallery?error=' + encodeURIComponent('Could not save: ' + error.message.slice(0, 140)));
  revalidatePath('/admin/gallery'); revalidatePath('/');
  redirect('/admin/gallery');
}
async function remove(fd: FormData) {
  'use server';
  const sb = await supabaseServer();
  const id = String(fd.get('id'));
  const { data: m } = await sb.from('media_items').select('path').eq('id', id).maybeSingle();
  await sb.from('media_items').delete().eq('id', id);
  if (m?.path) await sb.storage.from('media').remove([m.path]);
  revalidatePath('/admin/gallery'); revalidatePath('/');
}

export default async function AdminGallery({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { data: items } = await (await supabaseServer()).from('media_items').select('*').order('created_at', { ascending: false });
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/`;
  return <><h1>Core Memories (gallery)</h1>
    {error && <p className="card" role="alert" style={{ marginBottom: 16 }}>{error}</p>}
    <form action={add} className="card" style={{ display: 'grid', gap: 10, marginBottom: 24 }}>
      <div className="row"><PhotoField name="photo_paths" folder="gallery" label="Photos (up to 10 at once, any size)" multiple required />
        <select name="category">{CATS.map((c) => <option key={c}>{c}</option>)}</select>
        <label>Date<input name="taken_on" type="date" /></label></div>
      <input name="caption" placeholder="Caption (used for every photo in this upload)" />
      <button className="btn" style={{ justifySelf: 'start' }}>Upload</button></form>
    <div className="grid">{(items ?? []).map((m) => <div className="card" key={m.id}>
      <img src={base + m.path} alt={m.caption ?? ''} style={{ width: '100%', height: 150, objectFit: 'cover', borderRadius: 10 }} />
      <div style={{ marginTop: 8 }}><strong>{m.caption || 'No caption'}</strong><br /><small>{m.category}{m.taken_on ? ' · ' + m.taken_on : ''}</small></div>
      <form action={remove} style={{ marginTop: 8 }}><input type="hidden" name="id" value={m.id} /><button className="btn ghost">Delete</button></form></div>)}</div>
    {!items?.length && <p>No photos yet.</p>}</>;
}
