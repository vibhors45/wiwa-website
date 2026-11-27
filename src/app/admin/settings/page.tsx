import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';

const KEYS = [['contact_email', 'Official email'], ['instagram_url', 'Instagram link'], ['linkedin_url', 'LinkedIn link'], ['maps_url', 'Google Maps link']] as const;
async function save(fd: FormData) {
  'use server';
  const sb = await supabaseServer();
  for (const [k] of KEYS) {
    const v = String(fd.get(k) ?? '').trim().slice(0, 300);
    const ok = k === 'contact_email' ? /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) : /^https?:\/\//i.test(v);
    if (!v) await sb.from('site_settings').delete().eq('key', k);
    else if (ok) await sb.from('site_settings').upsert({ key: k, value: v });
  }
  revalidatePath('/admin/settings'); revalidatePath('/');
}

export default async function Settings() {
  const { data } = await (await supabaseServer()).from('site_settings').select('key,value');
  const val = (k: string) => { const v = data?.find((r) => r.key === k)?.value; return typeof v === 'string' ? v : ''; };
  return <><h1>Contact details</h1><p><small>Shown in the Contact section. Leave a box empty to show the "to be added" placeholder. Links must start with https://</small></p>
    <form action={save} className="card" style={{ display: 'grid', gap: 10, maxWidth: 620 }}>
      {KEYS.map(([k, label]) => <label key={k}>{label}<input name={k} defaultValue={val(k)} /></label>)}
      <button className="btn" style={{ justifySelf: 'start' }}>Save</button></form></>;
}
