import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

// Called once a day by Vercel Cron. A tiny database read keeps the free Supabase project from pausing after a quiet week.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) return new Response('Unauthorized', { status: 401 });
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const { error } = await sb.from('site_settings').select('key').limit(1);
  if (error) { console.error('keepalive failed', error); return new Response('error', { status: 500 }); }
  return new Response('ok');
}
