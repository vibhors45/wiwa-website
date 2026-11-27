import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { renderLanding, type Person, type EventRow, type MemoryRow, type AwardRow, type TimelineRow, type DriveRow } from '@/lib/landing';

export const dynamic = 'force-dynamic';

export async function GET() {
  const html = await readFile(path.join(process.cwd(), 'src/content/wiwa-static.html'), 'utf8');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const base = `${url}/storage/v1/object/public/media/`;
  let out = html;
  try {
    const sb = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const [p, e, m, a, t, d, st] = await Promise.all([
      sb.from('people').select('id,name,designation,category,academic_year,department,batch,company,photo_path,linkedin_url').eq('status', 'active').order('display_order').order('name'),
      sb.from('events').select('title,status,starts_at,venue,description,wiwa_contribution,registration_url,poster_path,event_categories(name)').neq('status', 'archived').order('starts_at', { ascending: false }),
      sb.from('media_items').select('path,caption,category,taken_on').order('created_at', { ascending: false }).limit(60),
      sb.from('awards').select('year,category,winner_name,description,quote,photo_path').order('year', { ascending: false }),
      sb.from('timeline_entries').select('year,title,description').order('year', { ascending: true, nullsFirst: false }),
      sb.from('recruitment_drives').select('title,announcement,deadline,eligibility,selection_process').eq('status', 'open').eq('form_visible', true).order('deadline', { ascending: true, nullsFirst: false }).limit(1),
      sb.from('site_settings').select('key,value'),
    ]);
    if (p.error) throw p.error;
    const events: EventRow[] = (e.data ?? []).map((r: any) => ({ ...r, category: r.event_categories?.name ?? null }));
    out = renderLanding(html, (p.data ?? []) as Person[], base, e.error ? [] : events, m.error ? [] : ((m.data ?? []) as MemoryRow[]), a.error ? [] : ((a.data ?? []) as AwardRow[]), t.error ? [] : ((t.data ?? []) as TimelineRow[]), d.error ? null : (((d.data ?? [])[0] ?? null) as DriveRow | null), st.error ? {} : Object.fromEntries((st.data ?? []).filter((x: any) => typeof x.value === 'string').map((x: any) => [x.key, x.value])));
    if (e.error) console.error('events query failed', e.error);
    if (m.error) console.error('gallery query failed', m.error);
  } catch (err) {
    console.error('landing: database read failed, serving placeholders', err);
  }
  return new Response(out, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' },
  });
}
