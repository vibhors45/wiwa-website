import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { uploadPhoto } from '@/lib/people';

const LABEL: Record<string, string> = { male_anchor: 'Best Male Anchor', female_anchor: 'Best Female Anchor' };
const done = () => { revalidatePath('/admin/hall-of-fame'); revalidatePath('/'); };

async function save(fd: FormData) {
  'use server';
  const sb = await supabaseServer();
  const id = String(fd.get('id'));
  const clean = (k: string, max: number) => String(fd.get(k) ?? '').trim().slice(0, max);
  const { data: old } = await sb.from('awards').select('photo_path').eq('id', id).maybeSingle();
  const photo = await uploadPhoto(sb, fd.get('photo'));
  await sb.from('awards').update({
    winner_name: clean('winner_name', 100) || 'To be announced',
    description: clean('description', 500) || null,
    quote: clean('quote', 300) || null,
    ...(photo ? { photo_path: photo } : {}),
  }).eq('id', id);
  if (photo && old?.photo_path) await sb.storage.from('media').remove([old.photo_path]);
  done();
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

export default async function AdminHall() {
  const { data: awards } = await (await supabaseServer()).from('awards').select('*').order('year', { ascending: false }).order('category', { ascending: false });
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/`;
  const years = [...new Set((awards ?? []).map((a) => a.year))];
  return <><h1>Hall of Fame</h1>
    <form action={addYear} className="row" style={{ marginBottom: 24 }}>
      <input name="year" type="number" placeholder="Add a year, e.g. 2027" required /><button className="btn" style={{ flex: '0 0 auto' }}>Add year</button></form>
    {years.map((y) => <section key={y}><h2 style={{ marginTop: 28 }}>{y}</h2>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))' }}>
        {(awards ?? []).filter((a) => a.year === y).map((a) => <form action={save} className="card" key={a.id} style={{ display: 'grid', gap: 10 }}>
          <input type="hidden" name="id" value={a.id} />
          <strong style={{ color: 'var(--gold)' }}>{LABEL[a.category] ?? a.category} {a.year}</strong>
          <input name="winner_name" defaultValue={a.winner_name ?? ''} placeholder="Winner name" />
          <textarea name="description" rows={2} defaultValue={a.description ?? ''} placeholder="Achievement (optional)" />
          <input name="quote" defaultValue={a.quote ?? ''} placeholder="Quote (optional)" />
          <div className="row" style={{ alignItems: 'center' }}>
            {a.photo_path && <img src={base + a.photo_path} alt="" style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover', flex: '0 0 56px', minWidth: 56 }} />}
            <label>Photo (max 3 MB)<input name="photo" type="file" accept="image/*" /></label></div>
          <button className="btn" style={{ justifySelf: 'start' }}>Save</button></form>)}</div></section>)}</>;
}
