import { supabaseAdmin } from '@/lib/supabase/admin';
export const metadata = { title: 'Verify email | WIWA', robots: { index: false } };
export default async function Verify(props: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await props.searchParams;
  let ok = false;
  if (t && /^[a-f0-9]{48}$/.test(t)) {
    const { data } = await supabaseAdmin().from('subscribers').update({ verified: true }).eq('verify_token', t).select('id');
    ok = !!data?.length;
  }
  return <main className="wrap" style={{ maxWidth: 560, textAlign: 'center' }}><div className="bb"><a href="/" aria-label="WIWA home"><img className="lm" src="/logo.png" alt="" width="46" height="46" /><img className="wm" src="/wordmark-letters.png" alt="WIWA" width="100" height="27" /></a></div>
    <h1>{ok ? 'Email verified' : 'Link not valid'}</h1>
    <p>{ok ? 'Thank you! We will email you when WIWA recruitment opens.' : 'This verification link is invalid or has already been replaced. Please sign up again from the website.'}</p>
    <p><a href="/">Back to WIWA</a></p></main>;
}
