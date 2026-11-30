
// Fills the Team, Alumni and "Reach our team" sections of the landing page with people from Supabase.
export type Person = {
  id: string; name: string; designation: string | null; category: string;
  academic_year: string | null; department: string | null; batch: string | null;
  company: string | null; photo_path: string | null; linkedin_url: string | null;
};

const PALETTE: [string, string][] = [
  ['#9b3fd1', '#d9264f'], ['#6e0b24', '#d98a4a'], ['#b4163a', '#9b3fd1'],
  ['#1f6f78', '#6b2a8f'], ['#7a2a8f', '#c2415f'], ['#a3173a', '#d98a4a'],
];
const TEAM_CATS = ['leadership', 'head']; // coordinators, members and veterans appear only on /team
// Hierarchy on the landing page: Secretary, Joint Secretary, Cell Management, Finance, Social Media.
export function rank(d: string | null) {
  const t = (d ?? '').toLowerCase();
  if (t.includes('joint')) return 1;
  if (t.includes('secr')) return 0;
  if (t.includes('cell') || t.includes('management')) return 2;
  if (t.includes('finance')) return 3;
  if (t.includes('social')) return 4;
  return 50;
}
// Placed seniors are shown as alumni too: the site has one "Alumni" group, with the company shown when there is one.
const ALUMNI_CATS = ['alumni', 'placed_senior'];
const isRoleLabel = (d: string | null) => /^(alumni|alumnus|alumna|placed senior)$/i.test((d ?? '').trim());

// Names come from the database, so every value is escaped before it goes into HTML.
const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const initials = (n: string) => n.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
const safeUrl = (u: string | null) => (u && /^https?:\/\//i.test(u.trim()) ? u.trim() : null);

function avatar(p: Person, i: number, base: string) {
  const [c1, c2] = PALETTE[i % PALETTE.length];
  const style = `style="--c1:${c1};--c2:${c2}"`;
  if (p.photo_path) {
    return `<div class="av" ${style}><img src="${esc(base + encodeURI(p.photo_path))}" alt="${esc(p.name)}" loading="lazy"></div>`;
  }
  return `<div class="av" ${style} role="img" aria-label="${esc(p.name)}">${esc(initials(p.name))}</div>`;
}

function teamCard(p: Person, i: number, base: string) {
  const info = [p.batch, p.department, p.academic_year].filter(Boolean).join(' · ');
  const ln = safeUrl(p.linkedin_url);
  return `<article class="pc rv">${avatar(p, i, base)}<h3>${esc(p.name)}</h3><div class="r">${esc(p.designation)}</div><div class="y">${info ? esc(info) : '&nbsp;'}</div>` +
    (ln ? `<div class="y"><a class="ln" href="${esc(ln)}" target="_blank" rel="noopener noreferrer">LinkedIn</a></div>` : '') + `</article>`;
}

function alumniCard(p: Person, i: number, base: string) {
  const role = [isRoleLabel(p.designation) ? null : p.designation, p.company].filter(Boolean).join(', ');
  const ln = safeUrl(p.linkedin_url);
  return `<article class="pc rv" data-c="Alumni">${avatar(p, i, base)}<h3>${esc(p.name)}</h3><div class="r">${esc(role) || '&nbsp;'}</div><div class="y">${esc(['Alumni', p.batch].filter(Boolean).join(' · '))}</div>` +
    (ln ? `<div class="y"><a class="ln" href="${esc(ln)}" target="_blank" rel="noopener noreferrer">LinkedIn</a></div>` : '') + `</article>`;
}

function reachCard(p: Person, i: number, base: string) {
  return `<div class="rc">${avatar(p, i, base)}<div><b>${esc(p.name)}</b><small>${esc(p.designation)}</small></div></div>`;
}

function fill(html: string, marker: string, inner: string) {
  if (!inner) return html; // nothing in the database: keep the built-in placeholders
  if (!html.includes(marker)) throw new Error('Landing marker not found: ' + marker);
  return html.replace(marker, () => marker.replace('></div>', () => '>' + inner + '</div>'));
}

export type EventRow = {
  title: string; status: string; starts_at: string | null; venue: string | null; description: string | null;
  wiwa_contribution: string | null; registration_url: string | null; poster_path: string | null; category: string | null;
};
export type AwardRow = { year: number; category: string; winner_name: string | null; description: string | null; quote: string | null; photo_path: string | null };
export type TimelineRow = { year: number | null; title: string; description: string | null };
export type DriveRow = { title: string; announcement: string | null; deadline: string | null; eligibility: string | null; selection_process: string | null };
export type MemoryRow = { path: string; caption: string | null; category: string | null; taken_on: string | null };

// Events and gallery go to the page as JSON; the page script draws them. "<" is escaped so the JSON cannot close the script tag.
function dataScript(events: EventRow[], memories: MemoryRow[], awards: AwardRow[], timeline: TimelineRow[], drive: DriveRow | null, settings: Record<string, string>, base: string) {
  const data = {
    events: events.map((e) => ({ ...e, registration_url: safeUrl(e.registration_url), poster: e.poster_path ? base + encodeURI(e.poster_path) : null, poster_path: undefined })),
    awards: awards.map((a) => ({ year: a.year, category: a.category, name: a.winner_name, description: a.description, quote: a.quote, photo: a.photo_path ? base + encodeURI(a.photo_path) : null })),
    timeline,
    drive: drive ? { ...drive, announcement: undefined } : null,
    settings: Object.fromEntries(Object.entries(settings).map(([k, v]) => [k, k === 'contact_email' ? (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? v : '') : (safeUrl(v) ?? '')])),
    memories: memories.map((m) => ({ caption: m.caption, category: m.category, taken_on: m.taken_on, url: base + encodeURI(m.path) })),
  };
  return `<script>window.WIWA=${JSON.stringify(data).replace(/</g, '\\u003c')};</script>`;
}

// Search and share tags. Only facts already on the page go in; contact links come from the admin settings.
function seoHead(settings: Record<string, string>) {
  const base = (process.env.SITE_URL ?? '').replace(/\/$/, '');
  const title = 'WIWA – We Interact With Audience | SRMCEM';
  const desc = 'WIWA, the official anchoring and public-speaking club of SRMCEM, Lucknow. Where voices find confidence.';
  const same = [settings.instagram_url, settings.linkedin_url].map((u) => safeUrl(u ?? null)).filter(Boolean);
  const org: Record<string, unknown> = {
    '@context': 'https://schema.org', '@type': 'Organization', name: 'WIWA – We Interact With Audience', description: desc,
    parentOrganization: { '@type': 'CollegeOrUniversity', name: 'Shri Ramswaroop Memorial College of Engineering and Management' },
    address: { '@type': 'PostalAddress', addressLocality: 'Lucknow', addressCountry: 'IN' },
  };
  if (base) org.url = base;
  if (same.length) org.sameAs = same;
  if (settings.contact_email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(settings.contact_email)) org.email = settings.contact_email;
  return [
    '<meta name="theme-color" content="#080511">',
    '<link rel="icon" type="image/png" sizes="192x192" href="/icon.png">', '<link rel="apple-touch-icon" href="/icon.png">',
    base ? `<link rel="canonical" href="${esc(base)}/">` : '',
    '<meta property="og:type" content="website">', '<meta property="og:site_name" content="WIWA">',
    `<meta property="og:title" content="${esc(title)}">`, `<meta property="og:description" content="${esc(desc)}">`,
    base ? `<meta property="og:url" content="${esc(base)}/">` : '',
    base ? `<meta property="og:image" content="${esc(base)}/og.png">` : '', base ? '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' : '',
    '<meta property="og:image:alt" content="WIWA – The Compering Cell, SRMCEM">',
    `<meta name="twitter:card" content="${base ? 'summary_large_image' : 'summary'}">`, base ? `<meta name="twitter:image" content="${esc(base)}/og.png">` : '',
    `<script type="application/ld+json">${JSON.stringify(org).replace(/</g, '\\u003c')}</script>`,
  ].join('\n');
}

export function renderLanding(html: string, people: Person[], storageBase: string, events: EventRow[] = [], memories: MemoryRow[] = [], awards: AwardRow[] = [], timeline: TimelineRow[] = [], drive: DriveRow | null = null, settings: Record<string, string> = {}) {
  const team = people.filter((p) => TEAM_CATS.includes(p.category)).sort((a, b) => rank(a.designation) - rank(b.designation));
  const alumni = people.filter((p) => ALUMNI_CATS.includes(p.category));
  let out = html;
  // Top tier (Secretary, Joint Secretary) on its own row, then the heads below.
  const cut = team.filter((p) => rank(p.designation) <= 1).length;
  const cards = team.map((p, i) => teamCard(p, i, storageBase) + (i === cut - 1 && cut < team.length ? '<div class="brk"></div>' : ''));
  out = fill(out, '<div class="team" id="people"></div>', cards.join(''));
  out = fill(out, '<div class="team" id="alum"></div>', alumni.map((p, i) => alumniCard(p, i, storageBase)).join(''));
  out = fill(out, '<div class="reach" id="reach"></div>', team.slice(0, 9).map((p, i) => reachCard(p, i, storageBase)).join(''));
  // One Alumni group: hide the All / Placed seniors / Alumni buttons (hidden, not removed, so the page script keeps working) and fix the wording.
  out = out.replace('</head>', () => seoHead(settings) + '\n<style>#achips{display:none!important}</style>\n</head>');
  out = out.split('Placed Seniors and Alumni').join('Alumni').split('WIWA seniors who are placed and alumni who carry the stage with them.').join('WIWA alumni who carry the stage with them.');
  out = out.replace('<script>', () => dataScript(events, memories, awards, timeline, drive, settings, storageBase) + '<script>'); // must run before the page script
  return out;
}
