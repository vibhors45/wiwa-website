import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { CATS, parsePerson, okPath } from '@/lib/people';
import PhotoField from '@/components/PhotoField';
import PersonCard from '../PersonCard';

const LABEL: Record<string, string> = { leadership: 'Leadership', head: 'Heads', coordinator: 'Coordinators', member: 'Club members', veteran: 'Former leaders', placed_senior: 'Placed seniors', alumni: 'Alumni' };
function refresh() { ['/admin/team', '/admin/former', '/team', '/team/former', '/team/members', '/team/coordinators', '/'].forEach((p) => revalidatePath(p)); }

async function add(fd: FormData) {
  'use server';
  const sb = await supabaseServer();
  const data = parsePerson(fd);
  if (!data) redirect('/admin/team?error=' + encodeURIComponent('Please check the form: the name, LinkedIn link (https://) and order need valid values.'));
  const { error } = await sb.from('people').insert({ ...data, photo_path: okPath(fd.get('photo_path'), 'people') });
  if (error) redirect('/admin/team?error=' + encodeURIComponent('Could not save: ' + error.message.slice(0, 140)));
  refresh();
  redirect('/admin/team');
}
async function setStatus(fd: FormData) {
  'use server';
  const status = fd.get('status') === 'archived' ? 'archived' : 'active';
  const sb = await supabaseServer();
  await sb.from('people').update({ status }).eq('id', String(fd.get('id')));
  refresh();
}

// Permanent delete for any person, and the stored photo goes with them.
async function remove(fd: FormData) {
  'use server';
  const id = String(fd.get('id'));
  const sb = await supabaseServer();
  const { data: old } = await sb.from('people').select('photo_path').eq('id', id).maybeSingle();
  if (!old) return;
  const { error } = await sb.from('people').delete().eq('id', id);
  if (!error && old.photo_path) await sb.storage.from('media').remove([old.photo_path]);
  refresh();
}

export default async function AdminTeam({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const sb = await supabaseServer();
  const { data } = await sb.from('people').select('*').order('display_order').order('name');
  const people = data ?? [];
  const groups = CATS.map((c) => ({ c, rows: people.filter((p) => p.category === c) })).filter((g) => g.rows.length);
  return <>
    <span className="tag">People</span><h1>Team</h1><p className="lead">Everyone shown on the website: leadership, heads, coordinators, members, former leaders, placed seniors and alumni.</p>
    {error && <p className="card" role="alert" style={{ marginBottom: 16 }}>{error}</p>}
    <details className="panel" style={{ marginBottom: 22 }}><summary>Add a person</summary>
      <form action={add}>
        <div className="row"><label>Full name *<input name="name" placeholder="e.g. Anant Joshi" required /></label>
          <label>Designation<input name="designation" placeholder="e.g. Secretary" /></label>
          <label>Category<select name="category" defaultValue="member">{CATS.map((c) => <option key={c} value={c}>{LABEL[c]}</option>)}</select></label></div>
        <div className="row"><label>Batch<input name="batch" placeholder="2023-2027" /></label><label>Company<input name="company" placeholder="Placed / alumni only" /></label>
          <label>Department<input name="department" placeholder="e.g. CSE" /></label><label>Display order<input name="display_order" type="number" placeholder="100" /></label></div>
        <div className="row"><label>Academic year<input name="academic_year" placeholder="e.g. 3rd Year" /></label><label>LinkedIn URL<input name="linkedin_url" placeholder="https://…" /></label>
          <PhotoField name="photo_path" folder="people" label="Photo (any size)" /></div>
        <button className="btn" style={{ justifySelf: 'start' }}>Add person</button>
      </form></details>
    {groups.length > 0 && <div className="jump">{groups.map((g) => <a key={g.c} href={`#c-${g.c}`}>{LABEL[g.c]} · {g.rows.length}</a>)}</div>}
    {groups.length === 0 && <div className="empty">No people yet. Add the first person above.</div>}
    {groups.map((g) => <section key={g.c} id={`c-${g.c}`}>
      <div className="adm-sec"><h2>{LABEL[g.c]}</h2><span>{g.rows.length} {g.rows.length === 1 ? 'person' : 'people'}</span></div>
      <div className="grid">{g.rows.map((p) => <PersonCard key={p.id} p={p} setStatus={setStatus} remove={remove} />)}</div>
    </section>)}
  </>;
}
