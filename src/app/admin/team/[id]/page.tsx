import { notFound, redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';
import { CATS, parsePerson, uploadPhoto } from '@/lib/people';

async function save(fd: FormData) {
  'use server';
  const id = String(fd.get('id'));
  const data = parsePerson(fd);
  if (!data) redirect(`/admin/team/${id}?e=1`);
  const sb = await supabaseServer();
  const { data: old } = await sb.from('people').select('photo_path').eq('id', id).maybeSingle();
  const newPhoto = await uploadPhoto(sb, fd.get('photo'));
  const { error } = await sb.from('people').update({ ...data, ...(newPhoto ? { photo_path: newPhoto } : {}) }).eq('id', id);
  if (error) redirect(`/admin/team/${id}?e=1`);
  if (newPhoto && old?.photo_path) await sb.storage.from('media').remove([old.photo_path]);
  revalidatePath('/admin/team'); revalidatePath('/team'); revalidatePath('/');
  redirect('/admin/team');
}

export default async function EditPerson(props: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string }> }) {
  const { id } = await props.params;
  const { e } = await props.searchParams;
  const sb = await supabaseServer();
  const { data: p } = await sb.from('people').select('*').eq('id', id).maybeSingle();
  if (!p) notFound();
  const photo = p.photo_path ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${p.photo_path}` : null;
  return <><p><Link href="/admin/team">← Back to team</Link></p><h1>Edit {p.name}</h1>
    <form action={save} className="card" style={{ display: 'grid', gap: 10, maxWidth: 720 }}>
      <input type="hidden" name="id" value={p.id} />
      <div className="row"><input name="name" defaultValue={p.name} placeholder="Full name *" required />
        <input name="designation" defaultValue={p.designation ?? ''} placeholder="Designation / role" />
        <select name="category" defaultValue={p.category}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></div>
      <div className="row"><input name="batch" defaultValue={p.batch ?? ''} placeholder="Batch (e.g. 2023-2027)" />
        <input name="company" defaultValue={p.company ?? ''} placeholder="Company" />
        <input name="department" defaultValue={p.department ?? ''} placeholder="Department" /></div>
      <div className="row"><input name="academic_year" defaultValue={p.academic_year ?? ''} placeholder="Academic year" />
        <input name="display_order" type="number" defaultValue={p.display_order ?? 100} placeholder="Order" />
        <input name="linkedin_url" defaultValue={p.linkedin_url ?? ''} placeholder="LinkedIn URL" /></div>
      <div className="row" style={{ alignItems: 'center' }}>
        <div className="av" style={{ margin: 0, flex: '0 0 72px', minWidth: 72 }}>{photo ? <img src={photo} alt={p.name} /> : p.name.slice(0, 2).toUpperCase()}</div>
        <label>Replace photo (optional, max 3 MB)<input name="photo" type="file" accept="image/*" /></label></div>
      {e && <small style={{ color: 'var(--rose)' }}>Could not save. Check the name, LinkedIn link (must start with https://) and try again.</small>}
      <button className="btn" style={{ justifySelf: 'start' }}>Save changes</button></form></>;
}
