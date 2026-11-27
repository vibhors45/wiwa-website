import { supabaseServer } from '@/lib/supabase/server';
import { rank } from '@/lib/landing';
import PeopleGrid, { type P } from './PeopleGrid';

const PALETTE: [string, string][] = [['#9b3fd1', '#d9264f'], ['#6e0b24', '#d98a4a'], ['#b4163a', '#9b3fd1'], ['#1f6f78', '#6b2a8f'], ['#7a2a8f', '#c2415f'], ['#a3173a', '#d98a4a']];
const safeUrl = (u: string | null) => (u && /^https?:\/\//i.test(u.trim()) ? u.trim() : null);
const initials = (n: string) => n.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

const CSS = `
.sp{--gold:#e9c98f;--pur:#9b3fd1;--crim:#d9264f;--red:#b4163a;--serif:'Fraunces',Georgia,serif;--sans:'Figtree',system-ui,sans-serif;min-height:100vh;background:#080511;color:#f6eefc;font:400 1.05rem/1.65 var(--sans)}
.sp *,.sp *::before,.sp *::after{box-sizing:border-box}
.sp a{color:inherit}
.sp-in{max-width:1180px;margin:0 auto;padding:0 22px}
.sp-nav{position:sticky;top:0;z-index:50;background:rgba(8,5,17,.85);backdrop-filter:blur(14px);border-bottom:1px solid rgba(255,255,255,.12)}
.sp-nav .sp-in{height:70px;display:flex;align-items:center;justify-content:space-between;gap:12px}
.sp-logo{display:flex;align-items:center;gap:10px;text-decoration:none;color:#fff;font:800 1.5rem var(--serif)}
.sp-logo img{width:46px;height:46px;border-radius:50%;box-shadow:0 0 0 2px var(--gold),0 0 20px rgba(233,201,143,.45),0 0 42px rgba(217,38,79,.28)}
.sp-back{font-weight:700;font-size:.92rem;text-decoration:none;background:var(--gold);color:#1a1230!important;padding:9px 18px;border-radius:99px;white-space:nowrap}
.sp-hero{position:relative;overflow:hidden;padding:72px 0 44px}
.sp-hero::before{content:"";position:absolute;width:620px;height:620px;right:-180px;top:-260px;background:radial-gradient(circle,rgba(217,38,79,.38),transparent 66%)}
.sp-hero::after{content:"";position:absolute;width:520px;height:520px;left:-200px;top:-240px;background:radial-gradient(circle,rgba(155,63,209,.3),transparent 66%)}
.sp-hero .sp-in{position:relative;z-index:1}
.sp-tag{display:inline-block;font-size:.8rem;font-weight:700;letter-spacing:.06em;color:var(--gold);border:1px solid rgba(233,201,143,.4);padding:4px 12px;border-radius:99px;margin-bottom:16px}
.sp-hero h1{font:800 clamp(2.2rem,6vw,4rem)/1.05 var(--serif);margin:0;letter-spacing:-.01em;background:linear-gradient(100deg,#fff 20%,#e0c3fc 55%,var(--crim));-webkit-background-clip:text;background-clip:text;color:transparent}
.sp-hero p{color:#bba9cc;max-width:56ch;margin:16px 0 0}
.sp-main{padding:20px 0 90px}
.sp-search{max-width:520px;margin:0 0 18px}
.sp-search label{display:block;font-size:.9rem;font-weight:600;margin-bottom:6px;color:#e0c3fc}
.sp-search input{width:100%;font:inherit;color:#fff;background:rgba(255,255,255,.06);border:1.5px solid rgba(255,255,255,.18);border-radius:14px;padding:13px 16px}
.sp-search input:focus{outline:none;border-color:var(--gold)}
.sp-count{color:#bba9cc;font-weight:600;margin:0 0 20px}
.sp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:22px}
.sp-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:14px}
.sp-card,.sp-row{background:linear-gradient(170deg,rgba(255,255,255,.08),rgba(255,255,255,.02));border:1px solid rgba(233,201,143,.26);transition:transform .3s,border-color .3s}
.sp-card:hover,.sp-row:hover{transform:translateY(-4px);border-color:rgba(233,201,143,.6)}
.sp-card{border-radius:26px;padding:34px 22px 26px;text-align:center}
.sp-row{border-radius:20px;padding:14px 16px;display:flex;align-items:center;gap:14px}
.sp-av{position:relative;overflow:hidden;flex:none;display:grid;place-items:center;font:800 2.1rem var(--serif);color:#fff;background:linear-gradient(135deg,var(--c1),var(--c2));border-radius:50%}
.sp-card .sp-av{width:116px;height:116px;margin:0 auto 18px;border:3px solid var(--gold);box-shadow:0 0 40px -8px rgba(233,201,143,.5)}
.sp-row .sp-av{width:62px;height:62px;font-size:1.2rem;border:2px solid var(--gold)}
.sp-av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 20%}
.sp-tx{min-width:0}
.sp-tx h2{font:600 1.25rem/1.2 var(--serif);margin:0;color:#fff}
.sp-row .sp-tx h2{font-size:1.08rem}
.sp-r{color:var(--gold);font-weight:700;margin:4px 0 0}
.sp-row .sp-r{font-size:.9rem;margin:2px 0 0}
.sp-y{font-size:.88rem;color:#bba9cc}
.sp-ln{display:inline-block;margin-top:4px;color:#e0c3fc;font-weight:700;font-size:.88rem;text-decoration:none}.sp-ln:hover{text-decoration:underline}
.sp-empty{color:#bba9cc;padding:30px 0}
.sp-foot{background:#03040e;border-top:2px solid var(--red);padding:40px 0;color:#bba9cc;font-size:.92rem}
.sp-foot .sp-in{display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between}
.sp-foot img{height:44px;width:auto;filter:drop-shadow(0 0 12px rgba(217,38,79,.45))}
.sp-foot a{text-decoration:none}
@media(max-width:560px){.sp-grid,.sp-list{grid-template-columns:1fr}.sp-hero{padding-top:48px}}
`;

type Props = {
  categories: string[]; title: string; tag: string; blurb: string; noun: string;
  layout: 'cards' | 'list'; searchable: boolean; empty: string; includeArchived?: boolean;
};

export default async function SubTeamPage(p: Props) {
  const sb = await supabaseServer();
  let query = sb.from('people').select('*').in('category', p.categories);
  if (!p.includeArchived) query = query.eq('status', 'active');
  const { data } = await query.order('display_order').order('name');
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL + '/storage/v1/object/public/media/';

  const rows = (data ?? []).slice().sort((a, b) => rank(a.designation) - rank(b.designation));
  const people: P[] = rows.map((r, i) => {
    const [c1, c2] = PALETTE[i % PALETTE.length];
    return {
      id: String(r.id),
      name: r.name,
      role: r.designation || null,
      info: [r.batch, r.department, r.academic_year].filter(Boolean).join(' · '),
      photo: r.photo_path ? base + encodeURI(r.photo_path) : null,
      linkedin: safeUrl(r.linkedin_url),
      c1, c2, initials: initials(r.name),
    };
  });

  return (
    <div className="sp">
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,800&family=Figtree:wght@400;600;700&display=swap" />
      <style>{CSS}</style>
      <nav className="sp-nav" aria-label="Main"><div className="sp-in">
        <a className="sp-logo" href="/" aria-label="WIWA home"><img src="/logo.png" width={46} height={46} alt="WIWA SRMCEM logo" />WIWA</a>
        <a className="sp-back" href="/#team">← Back to Our Team</a>
      </div></nav>
      <header className="sp-hero"><div className="sp-in">
        <span className="sp-tag">{p.tag}</span>
        <h1>{p.title}</h1>
        <p>{p.blurb}</p>
      </div></header>
      <main className="sp-main"><div className="sp-in">
        <PeopleGrid people={people} searchable={p.searchable} layout={p.layout} noun={p.noun} empty={p.empty} />
      </div></main>
      <footer className="sp-foot"><div className="sp-in">
        <img src="/wordmark.png" width={758} height={184} alt="WIWA – The Compering Cell" loading="lazy" />
        <div>We Interact With Audience · SRMCEM, Lucknow · <a href="/">Home</a></div>
      </div></footer>
    </div>
  );
}
