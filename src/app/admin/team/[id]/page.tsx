import { notFound, redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { CATS, parsePerson, okPath } from '@/lib/people';
import PhotoField from '@/components/PhotoField';

async function save(fd: FormData) {
  'use server';
  const id = String(fd.get('id'));
  const from = fd.get('from') === 'former' ? 'former' : 'team';
  const data = parsePerson(fd);
  if (!data) redirect(`/admin/team/${id}?e=1&from=${from}`);
  const sb = await supabaseServer();
  const { data: old } = await sb.from('people').select('photo_path').eq('id', id).maybeSingle();
  const newPhoto = okPath(fd.get('photo_path'), 'people');
  const { error } = await sb.from('people').update({ ...data, ...(newPhoto ? { photo_path: newPhoto } : {}) }).eq('id', id);
  if (error) redirect(`/admin/team/${id}?e=1&from=${from}`);
  if (newPhoto && old?.photo_path) await sb.storage.from('media').remove([old.photo_path]);
  revalidatePath('/admin/team'); revalidatePath('/admin/former'); revalidatePath('/team'); revalidatePath('/team/former'); revalidatePath('/team/members'); revalidatePath('/team/coordinators'); revalidatePath('/');
  redirect(from === 'former' ? '/admin/former' : '/admin/team');
}

async function remove(fd: FormData) {
  'use server';
  const id = String(fd.get('id'));
  const from = fd.get('from') === 'former' ? 'former' : 'team';
  const sb = await supabaseServer();
  const { data: old } = await sb.from('people').select('photo_path').eq('id', id).maybeSingle();
  if (old) {
    const { error } = await sb.from('people').delete().eq('id', id);
    if (!error && old.photo_path) await sb.storage.from('media').remove([old.photo_path]);
  }
  revalidatePath('/admin/team'); revalidatePath('/admin/former'); revalidatePath('/team'); revalidatePath('/team/former'); revalidatePath('/team/members'); revalidatePath('/team/coordinators'); revalidatePath('/');
  redirect(from === 'former' ? '/admin/former' : '/admin/team');
}

export default async function EditPerson(props: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string; from?: string }> }) {
  const { id } = await props.params;
  const { e, from: fromQ } = await props.searchParams;
  const from = fromQ === 'former' ? 'former' : 'team';
  const sb = await supabaseServer();
  const { data: p } = await sb.from('people').select('*').eq('id', id).maybeSingle();
  if (!p) notFound();
  const photo = p.photo_path ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${p.photo_path}` : null;
  return <><p><a href={from === 'former' ? '/admin/former' : '/admin/team'}>{from === 'former' ? '← Back to former leaders' : '← Back to team'}</a></p><h1>Edit {p.name}</h1>
    <form action={save} className="card" style={{ display: 'grid', gap: 10, maxWidth: 720 }}>
      <input type="hidden" name="id" value={p.id} /><input type="hidden" name="from" value={from} />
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
        <PhotoField name="photo_path" folder="people" label="Replace photo (optional, any size)" /></div>
      {e && <small style={{ color: 'var(--rose)' }}>Could not save. Check the name, LinkedIn link (must start with https://) and try again.</small>}
      <button className="btn" style={{ justifySelf: 'start' }}>Save changes</button></form>
    <details className="card" style={{ maxWidth: 720, marginTop: 18 }}><summary style={{ cursor: 'pointer', color: 'var(--rose)', fontWeight: 700 }}>Delete this person</summary>
      <form action={remove} style={{ marginTop: 12, display: 'grid', gap: 10 }}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="from" value={from} />
        <small>This permanently removes {p.name} and their photo. To hide them from the website without losing the details, use Archive instead.</small>
        <button className="btn danger" style={{ justifySelf: 'start' }}>Yes, delete permanently</button></form></details></>;
}
