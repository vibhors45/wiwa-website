import type { Metadata } from 'next';
import { supabaseServer } from '@/lib/supabase/server';
import { rank } from '@/lib/landing';

export const revalidate = 60;
export const metadata: Metadata = {
  title: 'Our Team | WIWA – We Interact With Audience',
  description: 'Meet the individuals who lead, manage and strengthen WIWA, the anchoring and public-speaking club of SRMCEM.',
};

// One flat list, no category headings. Remove 'placed_senior' and 'alumni' from this list to hide them here.
const ORDER = ['leadership', 'head', 'coordinator', 'member', 'veteran', 'placed_senior', 'alumni'];
const PALETTE: [string, string][] = [['#9b3fd1', '#d9264f'], ['#6e0b24', '#d98a4a'], ['#b4163a', '#9b3fd1'], ['#1f6f78', '#6b2a8f'], ['#7a2a8f', '#c2415f'], ['#a3173a', '#d98a4a']];
const safeUrl = (u: string | null) => (u && /^https?:\/\//i.test(u.trim()) ? u.trim() : null);
const initials = (n: string) => n.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

const CSS = `
.tp{--gold:#e9c98f;--pur:#9b3fd1;--crim:#d9264f;--red:#b4163a;--link:#2a1038;--lmut:#6e5a7e;--serif:'Fraunces',Georgia,serif;--sans:'Figtree',system-ui,sans-serif;min-height:100vh;background:#f8f3fa;color:var(--link);font:400 1.05rem/1.65 var(--sans)}
.tp *,.tp *::before,.tp *::after{box-sizing:border-box}
.tp a{color:inherit}
.tp-in{max-width:1180px;margin:0 auto;padding:0 22px}
.tp-nav{position:sticky;top:0;z-index:50;background:rgba(8,5,17,.85);backdrop-filter:blur(14px);border-bottom:1px solid rgba(255,255,255,.12)}
.tp-nav .tp-in{height:70px;display:flex;align-items:center;justify-content:space-between}
.tp-logo{display:flex;align-items:center;gap:10px;text-decoration:none;color:#fff;font:800 1.5rem var(--serif)}
.tp-logo img{width:46px;height:46px;border-radius:50%;box-shadow:0 0 0 2px var(--gold),0 0 20px rgba(233,201,143,.45),0 0 42px rgba(217,38,79,.28)}
.tp-back{font-weight:700;font-size:.92rem;text-decoration:none;background:var(--gold);color:#1a1230!important;padding:9px 18px;border-radius:99px}
.tp-hero{background:radial-gradient(70% 90% at 50% 120%,rgba(192,23,47,.5),transparent 70%),radial-gradient(120% 120% at 50% 130%,#3d1042 0%,#080511 62%);color:#f6eefc;padding:64px 0 70px;text-align:center;border-bottom:2px solid var(--red)}
.tp-hero img{display:block;margin:0 auto 22px;width:clamp(180px,30vw,300px);height:auto;filter:drop-shadow(0 0 14px rgba(233,201,143,.38)) drop-shadow(0 0 38px rgba(217,38,79,.42))}
.tp-tag{display:inline-block;font-size:.8rem;font-weight:700;letter-spacing:.06em;color:var(--gold);border:1px solid rgba(233,201,143,.4);padding:4px 12px;border-radius:99px;margin-bottom:14px}
.tp-hero h1{font:800 clamp(2rem,5vw,3.4rem)/1.08 var(--serif);margin:0;letter-spacing:-.01em}
.tp-hero p{color:#bba9cc;max-width:56ch;margin:14px auto 0}
.tp-main{padding:64px 0 90px}
.tp-count{color:var(--lmut);font-weight:600;margin:0 0 22px}
.tp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:22px}
.tp-card{background:#fff;border-radius:24px;padding:34px 22px 26px;text-align:center;border:1px solid rgba(23,26,69,.09);transition:transform .35s,box-shadow .35s}
.tp-card:hover{transform:translateY(-6px);box-shadow:0 30px 60px -32px rgba(120,15,60,.5)}
.tp-av{position:relative;overflow:hidden;width:116px;height:116px;border-radius:50%;margin:0 auto 18px;display:grid;place-items:center;font:800 2.1rem var(--serif);color:#fff;background:linear-gradient(135deg,var(--c1),var(--c2));border:4px solid #fff;box-shadow:0 0 0 2px var(--c1)}
.tp-av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 20%}
.tp-card h2{font:600 1.3rem/1.2 var(--serif);margin:0;color:var(--link)}
.tp-r{color:var(--pur);font-weight:700;margin:4px 0}
.tp-y{font-size:.9rem;color:var(--lmut)}
.tp-ln{color:var(--pur);font-weight:700;font-size:.9rem;text-decoration:none}.tp-ln:hover{text-decoration:underline}
.tp-foot{background:#03040e;border-top:2px solid var(--red);padding:40px 0;color:#bba9cc;font-size:.92rem}
.tp-foot .tp-in{display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between}
.tp-foot img{height:44px;width:auto;filter:drop-shadow(0 0 12px rgba(217,38,79,.45))}
.tp-foot a{text-decoration:none}
@media(max-width:560px){.tp-grid{grid-template-columns:1fr}}
`;

export default async function Team() {
  const sb = await supabaseServer();
  const { data } = await sb.from('people').select('*').eq('status', 'active').order('display_order').order('name');
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL + '/storage/v1/object/public/media/';
  const people = (data ?? [])
    .filter((p) => ORDER.includes(p.category))
    .sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category) || rank(a.designation) - rank(b.designation));

  return (
    <div className="tp">
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,800&family=Figtree:wght@400;600;700&display=swap" />
      <style>{CSS}</style>
      <nav className="tp-nav" aria-label="Main"><div className="tp-in">
        <a className="tp-logo" href="/" aria-label="WIWA home"><img src="/logo.png" width={46} height={46} alt="WIWA SRMCEM logo" />WIWA</a>
        <a className="tp-back" href="/">← Back to home</a>
      </div></nav>
      <header className="tp-hero"><div className="tp-in">
        <img src="/wordmark.png" width={758} height={184} alt="WIWA – The Compering Cell" />
        <span className="tp-tag">Our Team</span>
        <h1>The people behind WIWA</h1>
        <p>Meet the individuals who lead, manage and strengthen our community.</p>
      </div></header>
      <main className="tp-main"><div className="tp-in">
        {people.length ? <>
          <p className="tp-count">{people.length} {people.length === 1 ? 'member' : 'members'}</p>
          <div className="tp-grid">
            {people.map((p, i) => {
              const [c1, c2] = PALETTE[i % PALETTE.length];
              const info = [p.batch, p.department, p.academic_year].filter(Boolean).join(' · ');
              const ln = safeUrl(p.linkedin_url);
              const tag = p.category === 'alumni' || p.category === 'placed_senior' ? 'Alumni' : null;
              const role = /^(alumni|alumnus|alumna|placed senior)$/i.test((p.designation ?? '').trim()) ? null : p.designation;
              return (
                <article className="tp-card" key={p.id}>
                  <div className="tp-av" style={{ ['--c1' as string]: c1, ['--c2' as string]: c2 }}>
                    {p.photo_path ? <img src={base + encodeURI(p.photo_path)} alt={p.name} loading="lazy" /> : initials(p.name)}
                  </div>
                  <h2>{p.name}</h2>
                  {role && <div className="tp-r">{role}</div>}
                  {info && <div className="tp-y">{info}</div>}
                  {tag && <div className="tp-y">{tag}</div>}
                  {ln && <div className="tp-y"><a className="tp-ln" href={ln} target="_blank" rel="noopener noreferrer">LinkedIn</a></div>}
                </article>
              );
            })}
          </div>
        </> : <p>No team members published yet.</p>}
      </div></main>
      <footer className="tp-foot"><div className="tp-in">
        <img src="/wordmark.png" width={758} height={184} alt="WIWA – The Compering Cell" loading="lazy" />
        <div>We Interact With Audience · SRMCEM, Lucknow · <a href="/">Home</a></div>
      </div></footer>
    </div>
  );
}
