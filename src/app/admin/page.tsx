import { supabaseServer } from '@/lib/supabase/server';
export default async function Overview() {
  const sb = (await supabaseServer());
  const count = async (t: string) => (await sb.from(t).select('*', { count: 'exact', head: true })).count ?? 0;
  const [people, events, subs, apps] = await Promise.all([count('people'), count('events'), count('subscribers'), count('applications')]);
  const stats: [string, number, string][] = [['People', people, '/admin/team'], ['Events', events, '/admin/events'], ['Subscribers', subs, '/admin/recruitment'], ['Applications', apps, '/admin/recruitment']];
  const quick: [string, string][] = [['+ Add person', '/admin/team'], ['+ Add former leader', '/admin/former'], ['+ Add event', '/admin/events'], ['+ Upload to gallery', '/admin/gallery']];
  return <>
    <span className="tag">Welcome back</span><h1>Dashboard</h1><p className="lead">A quick look at the club website. Pick a section from the menu to manage it.</p>
    <div className="grid">{stats.map(([k, v, href]) => <a className="card stat" href={href} key={k}><small>{k}</small><b>{v}</b></a>)}</div>
    <p><small>Subscribers and applications show 0 for editors; only super admins can read personal data.</small></p>
    <div className="adm-sec"><h2>Quick actions</h2></div>
    <div className="quick">{quick.map(([l, h]) => <a className="btn ghost" href={h} key={h}>{l}</a>)}</div>
  </>;
}
