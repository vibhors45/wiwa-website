'use client';
import { useMemo, useState } from 'react';

export type P = {
  id: string; name: string; role: string | null; info: string;
  photo: string | null; linkedin: string | null; c1: string; c2: string; initials: string;
};

export default function PeopleGrid({ people, searchable, layout, noun, empty }: {
  people: P[]; searchable: boolean; layout: 'cards' | 'list'; noun: string; empty: string;
}) {
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? people.filter((p) => [p.name, p.role, p.info].join(' ').toLowerCase().includes(t)) : people;
  }, [q, people]);

  if (!people.length) return <p className="sp-empty">{empty}</p>;

  return (
    <>
      {searchable && (
        <div className="sp-search">
          <label htmlFor="sp-q">Search by name, role or department</label>
          <input id="sp-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Start typing…" autoComplete="off" />
        </div>
      )}
      <p className="sp-count" aria-live="polite">{q.trim() ? `${list.length} of ${people.length}` : people.length} {noun}</p>
      {list.length ? (
        <div className={layout === 'list' ? 'sp-list' : 'sp-grid'}>
          {list.map((p) => (
            <article className={layout === 'list' ? 'sp-row' : 'sp-card'} key={p.id}>
              <div className="sp-av" style={{ ['--c1' as string]: p.c1, ['--c2' as string]: p.c2 }}>
                {p.photo ? <img src={p.photo} alt={p.name} loading="lazy" /> : p.initials}
              </div>
              <div className="sp-tx">
                <h2>{p.name}</h2>
                {p.role && <div className="sp-r">{p.role}</div>}
                {p.info && <div className="sp-y">{p.info}</div>}
                {p.linkedin && <a className="sp-ln" href={p.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="sp-empty">No one matches “{q}”.</p>
      )}
    </>
  );
}
