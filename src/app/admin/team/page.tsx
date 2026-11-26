import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { supabaseServer } from '@/lib/supabase/server';
const CATS = ['leadership','head','coordinator','member','veteran','placed_senior','alumni'] as const;
const Person = z.object({ name: z.string().trim().min(2).max(100), designation: z.string().trim().max(100).optional(), category: z.enum(CATS),
  batch: z.string().trim().max(20).optional(), company: z.string().trim().max(100).optional(), department: z.string().trim().max(100).optional(),
  linkedin_url: z.string().trim().url().max(300).optional().or(z.literal('')), display_order: z.coerce.number().int().min(0).max(9999).default(100) });
async function add(fd: FormData) {
  'use server';
  const sb = (await supabaseServer());
  const raw: Record<string, string> = {};
  fd.forEach((v, k) => { if (typeof v === "string" && v !== "") raw[k] = v; });
  const parsed = Person.safeParse(raw);
  if (!parsed.success) return;
  const file = fd.get('photo');
  let photo_path: string | undefined;
  if (file instanceof File && file.size > 0 && file.size < 3_000_000 && file.type.startsWith('image/')) {
    photo_path = `people/${crypto.randomUUID()}.${file.type.split('/')[1].replace('jpeg','jpg')}`;
    const up = await sb.storage.from('media').upload(photo_path, file, { contentType: file.type });
    if (up.error) photo_path = undefined;
  }
  await sb.from('people').insert({ ...parsed.data, linkedin_url: parsed.data.linkedin_url || null, photo_path });
  revalidatePath('/admin/team'); revalidatePath('/team');
}
async function setStatus(fd: FormData) {
  'use server';
  const status = fd.get('status') === 'archived' ? 'archived' : 'active';
  await (await supabaseServer()).from('people').update({ status }).eq('id', String(fd.get('id')));
  revalidatePath('/admin/team'); revalidatePath('/team');
}
export default async function AdminTeam() {
  const { data: people } = await (await supabaseServer()).from('people').select('*').order('category').order('display_order');
  return <><h1>Team, alumni & placed seniors</h1>
    <form action={add} className="card" style={{display:'grid',gap:10,marginBottom:24}}>
      <div className="row"><input name="name" placeholder="Full name *" required /><input name="designation" placeholder="Designation / role" />
        <select name="category" defaultValue="member">{CATS.map(c => <option key={c}>{c}</option>)}</select></div>
      <div className="row"><input name="batch" placeholder="Batch (e.g. 2024)" /><input name="company" placeholder="Company (placed/alumni)" />
        <input name="department" placeholder="Department" /><input name="display_order" type="number" placeholder="Order" /></div>
      <div className="row"><input name="linkedin_url" placeholder="LinkedIn URL (optional)" /><input name="photo" type="file" accept="image/*" /></div>
      <button className="btn" style={{justifySelf:'start'}}>Add person</button></form>
    <div className="grid">{(people ?? []).map(p => <div className="card" key={p.id} style={{opacity:p.status==='archived'?.5:1}}>
      <strong>{p.name}</strong><div style={{color:'var(--rose)'}}>{p.designation}</div><small>{p.category}{p.batch ? ' · ' + p.batch : ''}</small>
      <form action={setStatus} style={{marginTop:10}}><input type="hidden" name="id" value={p.id} />
        <input type="hidden" name="status" value={p.status === 'active' ? 'archived' : 'active'} />
        <button className="btn ghost">{p.status === 'active' ? 'Archive' : 'Restore'}</button></form></div>)}</div></>;
}
