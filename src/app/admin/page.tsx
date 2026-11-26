import { supabaseServer } from '@/lib/supabase/server';
export default async function Overview() {
  const sb = (await supabaseServer());
  const count = async (t: string) => (await sb.from(t).select('*', { count: 'exact', head: true })).count ?? 0;
  const [people, events, subs, apps] = await Promise.all([count('people'), count('events'), count('subscribers'), count('applications')]);
  return <><h1>Dashboard</h1><div className="grid">{[['People',people],['Events',events],['Subscribers',subs],['Applications',apps]].map(([k,v]) =>
    <div className="card" key={String(k)}><small>{k}</small><h2>{v}</h2></div>)}</div>
    <p><small>Subscribers and applications show 0 for editors; only super admins can read personal data.</small></p></>;
}
