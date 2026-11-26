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
const TEAM_CATS = ['leadership', 'head', 'coordinator'];
// Hierarchy on the landing page: Secretary, Joint Secretary, Cell Management, Finance, Social Media.
function rank(d: string | null) {
  const t = (d ?? '').toLowerCase();
  if (t.includes('joint')) return 1;
  if (t.includes('secr')) return 0;
  if (t.includes('cell') || t.includes('management')) return 2;
  if (t.includes('finance')) return 3;
  if (t.includes('social')) return 4;
  return 50;
}
const ALUMNI_LABEL: Record<string, string> = { placed_senior: 'Placed senior', alumni: 'Alumni' };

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
  const label = ALUMNI_LABEL[p.category] ?? 'Alumni';
  const role = [p.designation, p.company].filter(Boolean).join(', ');
  const ln = safeUrl(p.linkedin_url);
  // A passed-out senior who is placed belongs to both filters, so one record is enough.
  const tags = p.category === 'alumni' && p.company ? 'Alumni|Placed senior' : label;
  return `<article class="pc rv" data-c="${esc(tags)}">${avatar(p, i, base)}<h3>${esc(p.name)}</h3><div class="r">${esc(role) || '&nbsp;'}</div><div class="y">${esc([label, p.batch].filter(Boolean).join(' · '))}</div>` +
    (ln ? `<div class="y"><a class="ln" href="${esc(ln)}" target="_blank" rel="noopener noreferrer">LinkedIn</a></div>` : '') + `</article>`;
}

function reachCard(p: Person, i: number, base: string) {
  return `<div class="rc">${avatar(p, i, base)}<div><b>${esc(p.name)}</b><small>${esc(p.designation)}</small></div></div>`;
}

function fill(html: string, marker: string, inner: string) {
  if (!inner) return html; // nothing in the database: keep the built-in placeholders
  if (!html.includes(marker)) throw new Error('Landing marker not found: ' + marker);
  return html.replace(marker, marker.replace('></div>', '>' + inner + '</div>'));
}

export function renderLanding(html: string, people: Person[], storageBase: string) {
  const team = people.filter((p) => TEAM_CATS.includes(p.category)).sort((a, b) => rank(a.designation) - rank(b.designation));
  const alumni = people.filter((p) => p.category in ALUMNI_LABEL);
  let out = html;
  // Top tier (Secretary, Joint Secretary) on its own row, then the heads below.
  const cut = team.filter((p) => rank(p.designation) <= 1).length;
  const cards = team.map((p, i) => teamCard(p, i, storageBase) + (i === cut - 1 && cut < team.length ? '<div class="brk"></div>' : ''));
  out = fill(out, '<div class="team" id="people"></div>', cards.join(''));
  out = fill(out, '<div class="team" id="alum"></div>', alumni.map((p, i) => alumniCard(p, i, storageBase)).join(''));
  out = fill(out, '<div class="reach" id="reach"></div>', team.slice(0, 9).map((p, i) => reachCard(p, i, storageBase)).join(''));
  return out;
}