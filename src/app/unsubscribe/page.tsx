import { supabaseAdmin } from '@/lib/supabase/admin';
export const metadata = { title: 'Unsubscribe | WIWA', robots: { index: false } };
const valid = (t?: string) => !!t && /^[a-f0-9]{48}$/.test(t);

async function confirm(fd: FormData) {
  'use server';
  const t = String(fd.get('t') ?? '');
  if (valid(t)) await supabaseAdmin().from('subscribers').update({ unsubscribed_at: new Date().toISOString() }).eq('unsubscribe_token', t);
}

export default async function Unsubscribe(props: { searchParams: Promise<{ t?: string; done?: string }> }) {
  const { t } = await props.searchParams;
  async function go(fd: FormData) { 'use server'; await confirm(fd); const { redirect } = await import('next/navigation'); redirect(`/unsubscribe?done=1`); }
  const { done } = await props.searchParams;
  if (done) return <main className="wrap" style={{ maxWidth: 560, textAlign: 'center' }}><div className="bb"><a href="/" aria-label="WIWA home"><img className="lm" src="/logo.png" alt="" width="46" height="46" /><img className="wm" src="/wordmark-letters.png" alt="WIWA" width="100" height="27" /></a></div><h1>You are unsubscribed</h1><p>You will not get recruitment emails from WIWA any more.</p><p><a href="/">Back to WIWA</a></p></main>;
  if (!valid(t)) return <main className="wrap" style={{ maxWidth: 560, textAlign: 'center' }}><div className="bb"><a href="/" aria-label="WIWA home"><img className="lm" src="/logo.png" alt="" width="46" height="46" /><img className="wm" src="/wordmark-letters.png" alt="WIWA" width="100" height="27" /></a></div><h1>Link not valid</h1><p><a href="/">Back to WIWA</a></p></main>;
  return <main className="wrap" style={{ maxWidth: 560, textAlign: 'center' }}><div className="bb"><a href="/" aria-label="WIWA home"><img className="lm" src="/logo.png" alt="" width="46" height="46" /><img className="wm" src="/wordmark-letters.png" alt="WIWA" width="100" height="27" /></a></div><h1>Unsubscribe</h1>
    <p>Stop recruitment emails from WIWA?</p>
    <form action={go}><input type="hidden" name="t" value={t} /><button className="btn">Yes, unsubscribe me</button></form></main>;
}
