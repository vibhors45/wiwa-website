import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { renderLanding, type Person, type EventRow, type MemoryRow } from '@/lib/landing';

export const dynamic = 'force-dynamic';

export async function GET() {
  const html = await readFile(path.join(process.cwd(), 'src/content/wiwa-static.html'), 'utf8');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const base = `${url}/storage/v1/object/public/media/`;
  let out = html;
  try {
    const sb = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const [p, e, m] = await Promise.all([
      sb.from('people').select('id,name,designation,category,academic_year,department,batch,company,photo_path,linkedin_url').eq('status', 'active').order('display_order').order('name'),
      sb.from('events').select('title,status,starts_at,venue,description,wiwa_contribution,registration_url,poster_path,event_categories(name)').neq('status', 'archived').order('starts_at', { ascending: false }),
      sb.from('media_items').select('path,caption,category,taken_on').order('created_at', { ascending: false }).limit(60),
    ]);
    if (p.error) throw p.error;
    const events: EventRow[] = (e.data ?? []).map((r: any) => ({ ...r, category: r.event_categories?.name ?? null }));
    out = renderLanding(html, (p.data ?? []) as Person[], base, e.error ? [] : events, m.error ? [] : ((m.data ?? []) as MemoryRow[]));
    if (e.error) console.error('events query failed', e.error);
    if (m.error) console.error('gallery query failed', m.error);
  } catch (err) {
    console.error('landing: database read failed, serving placeholders', err);
  }
  return new Response(out, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' },
  });
}
