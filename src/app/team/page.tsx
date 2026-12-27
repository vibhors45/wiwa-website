import './team.css';
import { Fragment } from 'react';
import { supabaseServer } from '@/lib/supabase/server';
import { rank } from '@/lib/landing';

export const metadata = {
  title: 'Our Team | WIWA – We Interact With Audience',
  description: 'Meet the team of WIWA, the anchoring and public-speaking club of SRMCEM, Lucknow.',
  alternates: { canonical: '/team' },
};

type P = { id: string; name: string; designation: string | null; category: string; batch: string | null; department: string | null; academic_year: string | null; photo_path: string | null; linkedin_url: string | null };
const TEAM_CATS = ['leadership', 'head', 'coordinator', 'member', 'veteran']; // current team; placed seniors and alumni have their own section
const PALETTE: [string, string][] = [['#c9381f', '#c9381f'], ['#1f3a5f', '#1f3a5f'], ['#7a2f1f', '#7a2f1f'], ['#4e5b3a', '#4e5b3a'], ['#4a3a32', '#4a3a32'], ['#8a5a2b', '#8a5a2b']];
const initials = (n: string) => n.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
const safeUrl = (u: string | null) => (u && /^https?:\/\//i.test(u.trim()) ? u.trim() : null);

const SHOW: Record<string, { label: string; cats: string[] }> = {
  all: { label: 'Everyone', cats: TEAM_CATS },
  heads: { label: 'Heads & coordinators', cats: ['leadership', 'head', 'coordinator'] },
  members: { label: 'Members', cats: ['member'] },
  veterans: { label: 'Veterans', cats: ['veteran'] },
};

export default async function Team(props: { searchParams: Promise<{ show?: string }> }) {
  const q = await props.searchParams;
  const show = q.show && SHOW[q.show] ? q.show : 'all';
  const sb = await supabaseServer();
  const { data } = await sb.from('people').select('id,name,designation,category,batch,department,academic_year,photo_path,linkedin_url').eq('status', 'active').order('display_order').order('name');
  const team = ((data ?? []) as P[]).filter((p) => SHOW[show].cats.includes(p.category)).sort((a, b) => rank(a.designation) - rank(b.designation));
  const top = team.filter((p) => rank(p.designation) <= 1).length; // Secretary and Joint Secretary get their own row
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL + '/storage/v1/object/public/media/';
  return <>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="stylesheet" precedence="default" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=Hanken+Grotesk:wght@400..800&family=JetBrains+Mono:wght@400;500&display=swap" />
    <div className="tp">
      <header className="tp-bar"><a className="tp-logo" href="/" aria-label="WIWA home"><img className="tp-lm" src="/logo.png" alt="" width="46" height="46" /><img className="tp-wm" src="/wordmark-letters.png" alt="WIWA" width="100" height="27" /></a><a className="tp-back" href="/">← Back to home</a></header>
      <main>
        <section className="tp-hero"><span className="tp-tag">Our Team</span><h1>The people behind WIWA</h1>
          <p className="tp-sub">Meet the individuals who lead, manage and strengthen our community.</p></section>
        <nav className="tp-chips" aria-label="Filter team">{Object.entries(SHOW).map(([k, v]) => <a key={k} href={k === 'all' ? '/team' : '/team?show=' + k} aria-current={k === show ? 'page' : undefined} className={k === show ? 'on' : ''}>{v.label}</a>)}</nav>
        {team.length > 0 && <section className="tp-sec" aria-label="Team members">
          <div className="tp-grid">{team.map((p, i) => {
            const [c1, c2] = PALETTE[i % PALETTE.length];
            const info = [p.batch, p.department, p.academic_year].filter(Boolean).join(' · ');
            const ln = safeUrl(p.linkedin_url);
            return <Fragment key={p.id}><article className="tp-card">
              <div className="tp-av" style={{ ['--c1' as string]: c1, ['--c2' as string]: c2 }}>{p.photo_path ? <img src={base + encodeURI(p.photo_path)} alt={p.name} loading="lazy" /> : initials(p.name)}</div>
              <h3>{p.name}</h3><div className="tp-r">{p.designation}</div><div className="tp-y">{info || '\u00a0'}</div>
              {ln && <div className="tp-y"><a href={ln} target="_blank" rel="noopener noreferrer">LinkedIn</a></div>}</article>
              {top > 0 && top < team.length && i === top - 1 && <div className="tp-brk" />}</Fragment>;
          })}</div>
          <p className="tp-more"><a href="/#alumni">Placed seniors &amp; alumni →</a></p></section>}
        {!team.length && <p className="tp-empty">No one to show here yet.</p>}
      </main>
      <footer className="tp-foot"><a href="/" className="tp-fb" aria-label="WIWA home"><img className="tp-lm" src="/logo.png" alt="" width="52" height="52" /><img src="/wordmark.png" alt="WIWA – The Compering Cell" width="150" height="42" /></a><div>WIWA – We Interact With Audience · SRMCEM, Lucknow</div></footer>
    </div></>;
}
