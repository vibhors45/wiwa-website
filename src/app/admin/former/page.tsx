import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { parsePerson, uploadPhoto } from '@/lib/people';
import PersonCard from '../PersonCard';

function refresh() { ['/admin/former', '/admin/team', '/team', '/team/former', '/team/members', '/team/coordinators', '/'].forEach((p) => revalidatePath(p)); }

// Category is always "veteran" here, so a person added on this page appears on /team/former.
async function add(fd: FormData) {
  'use server';
  fd.set('category', 'veteran');
  const data = parsePerson(fd);
  if (!data) return;
  const sb = await supabaseServer();
  const photo_path = await uploadPhoto(sb, fd.get('photo'));
  await sb.from('people').insert({ ...data, photo_path });
  refresh();
}
async function setStatus(fd: FormData) {
  'use server';
  const status = fd.get('status') === 'archived' ? 'archived' : 'active';
  const sb = await supabaseServer();
  await sb.from('people').update({ status }).eq('id', String(fd.get('id'))).eq('category', 'veteran');
  refresh();
}
// Permanent delete. Only works on former leaders from this page, and removes the stored photo too.
async function remove(fd: FormData) {
  'use server';
  const id = String(fd.get('id'));
  const sb = await supabaseServer();
  const { data: old } = await sb.from('people').select('photo_path').eq('id', id).eq('category', 'veteran').maybeSingle();
  if (!old) return;
  const { error } = await sb.from('people').delete().eq('id', id).eq('category', 'veteran');
  if (!error && old.photo_path) await sb.storage.from('media').remove([old.photo_path]);
  refresh();
}

export default async function AdminFormer() {
  const sb = await supabaseServer();
  const { data } = await sb.from('people').select('*').eq('category', 'veteran').order('display_order').order('name');
  const people = data ?? [];
  return <>
    <span className="tag">People</span><h1>Former leaders</h1>
    <p className="lead">Shown on the public page <a href="/team/former" target="_blank">/team/former</a>. Archived people are hidden from the website but kept here.</p>
    <details className="panel" style={{ marginBottom: 22 }} open={people.length === 0}><summary>Add a former leader</summary>
      <form action={add}>
        <div className="row"><label>Full name *<input name="name" placeholder="Full name" required /></label>
          <label>Former role<input name="designation" placeholder="e.g. Former Secretary" /></label></div>
        <div className="row"><label>Batch<input name="batch" placeholder="2019-2023" /></label><label>Company<input name="company" placeholder="Optional" /></label>
          <label>Department<input name="department" placeholder="e.g. CSE" /></label><label>Display order<input name="display_order" type="number" placeholder="100" /></label></div>
        <div className="row"><label>Academic year<input name="academic_year" /></label><label>LinkedIn URL<input name="linkedin_url" placeholder="https://…" /></label>
          <label>Photo (max 3 MB)<input name="photo" type="file" accept="image/*" /></label></div>
        <button className="btn" style={{ justifySelf: 'start' }}>Add former leader</button>
      </form></details>
    <div className="adm-sec"><h2>All former leaders</h2><span>{people.length}</span></div>
    {people.length === 0 ? <div className="empty">No former leaders yet. Add the first one above.</div>
      : <div className="grid">{people.map((p) => <PersonCard key={p.id} p={p} setStatus={setStatus} remove={remove} from="former" />)}</div>}
  </>;
}
