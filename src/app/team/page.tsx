import { supabaseServer } from '@/lib/supabase/server';
export const revalidate = 60;
const GROUPS: [string, string][] = [['leadership','The People Behind WIWA'],['head','Heads'],['coordinator','Coordinators'],['member','Members'],['veteran','Veterans'],['placed_senior','Placed Seniors'],['alumni','Alumni']];
export default async function Team() {
  const sb = (await supabaseServer());
  const { data: people } = await sb.from('people').select('*').eq('status','active').order('display_order').order('name');
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL + '/storage/v1/object/public/media/';
  return <main className="wrap"><h1>Our Team</h1><p>Meet the individuals who lead, manage and strengthen our community.</p>
    {GROUPS.map(([cat, title]) => { const list = (people ?? []).filter(p => p.category === cat); if (!list.length) return null;
      return <section key={cat}><h2 style={{marginTop:32}}>{title}</h2><div className="grid">{list.map(p => <div className="card" key={p.id}>
        <div className="av">{p.photo_path ? <img src={base + p.photo_path} alt={p.name} /> : p.name.split(' ').map((w: string) => w[0]).join('').slice(0,2)}</div>
        <strong>{p.name}</strong><div style={{color:'var(--rose)'}}>{p.designation}</div>
        <small style={{color:'var(--mut)'}}>{[p.company, p.batch, p.department, p.academic_year].filter(Boolean).join(' · ')}</small>
        {p.linkedin_url && <div><a href={p.linkedin_url} rel="noopener noreferrer">LinkedIn</a></div>}</div>)}</div></section>; })}
    {!people?.length && <p>No team members published yet.</p>}</main>;
}
