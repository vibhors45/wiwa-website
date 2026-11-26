
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { renderLanding, type Person } from '@/lib/landing';

export const dynamic = 'force-dynamic';

export async function GET() {
  let html = await readFile(path.join(process.cwd(), 'src', 'content', 'wiwa-static.html'), 'utf8');
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const sb = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await sb
      .from('people')
      .select('id,name,designation,category,academic_year,department,batch,company,photo_path,linkedin_url')
      .eq('status', 'active')
      .order('display_order')
      .order('name');
    if (error) throw error;
    html = renderLanding(html, (data ?? []) as Person[], url + '/storage/v1/object/public/media/');
  } catch (e) {
    // If Supabase is down or misconfigured, the page still loads with its built-in placeholders.
    console.error('Landing: could not load people', e);
  }
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
    },
  });
}
