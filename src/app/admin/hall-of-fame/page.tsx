import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { okPath } from '@/lib/people';
import PhotoField from '@/components/PhotoField';

const LABEL: Record<string, string> = { male_anchor: 'Best Male Anchor', female_anchor: 'Best Female Anchor' };
const done = () => { revalidatePath('/admin/hall-of-fame'); revalidatePath('/'); };

async function save(fd: FormData) {
  'use server';
  const sb = await supabaseServer();
  const id = String(fd.get('id'));
  const clean = (k: string, max: number) => String(fd.get(k) ?? '').trim().slice(0, max);
  const { data: old } = await sb.from('awards').select('photo_path').eq('id', id).maybeSingle();
  const photo = okPath(fd.get('photo_path'), 'awards');
  const { error } = await sb.from('awards').update({
    winner_name: clean('winner_name', 100) || 'To be announced',
    description: clean('description', 500) || null,
    quote: clean('quote', 300) || null,
    ...(photo ? { photo_path: photo } : {}),
  }).eq('id', id);
  if (error) redirect('/admin/hall-of-fame?error=' + encodeURIComponent('Could not save: ' + error.message.slice(0, 140)));
  if (photo && old?.photo_path) await sb.storage.from('media').remove([old.photo_path]);
  done();
  redirect('/admin/hall-of-fame');
}
async function addYear(fd: FormData) {
  'use server';
  const year = Number(fd.get('year'));
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return;
  await (await supabaseServer()).from('awards').upsert(
    [{ year, category: 'male_anchor' }, { year, category: 'female_anchor' }],
    { onConflict: 'year,category', ignoreDuplicates: true });
  done();
}
async function removeYear(fd: FormData) {
  'use server';
  const year = Number(fd.get('year'));
  if (!Number.isInteger(year) || year < 2000 || year > 2100) redirect('/admin/hall-of-fame?error=' + encodeURIComponent('That year is not valid.'));
  const sb = await supabaseServer();
  const { data: rows } = await sb.from('awards').select('photo_path').eq('year', year);
  const { error } = await sb.from('awards').delete().eq('year', year);
  if (error) redirect('/admin/hall-of-fame?error=' + encodeURIComponent('Could not remove ' + year + ': ' + error.message.slice(0, 140)));
  // The year is gone, so its photos are no longer needed in storage.
  const paths = (rows ?? []).map((r) => r.photo_path).filter((x): x is string => !!x);
  if (paths.length) await sb.storage.from('media').remove(paths);
  done();
  redirect('/admin/hall-of-fame');
}

export default async function AdminHall({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { data: awards } = await (await supabaseServer()).from('awards').select('*').order('year', { ascending: false }).order('category', { ascending: false });
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/`;
  const years = [...new Set((awards ?? []).map((a) => a.year))];
  return <><h1>Hall of Fame</h1>
    {error && <p className="card" role="alert" style={{ marginBottom: 16 }}>{error}</p>}
    <form action={addYear} className="row" style={{ marginBottom: 24 }}>
      <input name="year" type="number" placeholder="Add a year, e.g. 2027" required /><button className="btn" style={{ flex: '0 0 auto' }}>Add year</button></form>
    {years.map((y) => <section key={y}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginTop: 28 }}>
        <h2 style={{ margin: 0 }}>{y}</h2>
        <details>
          <summary className="btn ghost" style={{ cursor: 'pointer', listStyle: 'none' }}>Remove year</summary>
          <form action={removeYear} className="card" style={{ marginTop: 8, maxWidth: 360 }}>
            <input type="hidden" name="year" value={y} />
            <p style={{ margin: '0 0 10px' }}>This deletes both {y} winners with their names, photos and quotes from the website. It cannot be undone.</p>
            <button className="btn" style={{ background: '#b4163a' }}>Yes, remove {y}</button>
          </form>
        </details>
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))' }}>
        {(awards ?? []).filter((a) => a.year === y).map((a) => <form action={save} className="card" key={a.id} style={{ display: 'grid', gap: 10 }}>
          <input type="hidden" name="id" value={a.id} />
          <strong style={{ color: 'var(--gold)' }}>{LABEL[a.category] ?? a.category} {a.year}</strong>
          <input name="winner_name" defaultValue={a.winner_name ?? ''} placeholder="Winner name" />
          <textarea name="description" rows={2} defaultValue={a.description ?? ''} placeholder="Achievement (optional)" />
          <input name="quote" defaultValue={a.quote ?? ''} placeholder="Quote (optional)" />
          <div className="row" style={{ alignItems: 'center' }}>
            {a.photo_path && <img src={base + a.photo_path} alt="" style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover', flex: '0 0 56px', minWidth: 56 }} />}
            <PhotoField name="photo_path" folder="awards" label="Photo (any size)" /></div>
          <button className="btn" style={{ justifySelf: 'start' }}>Save</button></form>)}</div></section>)}</>;
}
