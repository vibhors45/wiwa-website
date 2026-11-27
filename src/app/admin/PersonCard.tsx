type Row = { id: string; name: string; designation: string | null; category: string; batch: string | null; department: string | null; company: string | null; photo_path: string | null; status: string };

const initials = (n: string) => n.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

// One person card used on the Team and Former leaders admin pages.
export default function PersonCard({ p, setStatus, remove, from }: { p: Row; setStatus: (fd: FormData) => Promise<void>; remove?: (fd: FormData) => Promise<void>; from?: 'former' }) {
  const photo = p.photo_path ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${p.photo_path}` : null;
  const meta = [p.batch, p.department, p.company].filter(Boolean);
  const archived = p.status === 'archived';
  return <div className="card person" style={{ opacity: archived ? 0.6 : 1 }}>
    <div className="person-top">
      <div className="av">{photo ? <img src={photo} alt={p.name} /> : initials(p.name)}</div>
      <div><strong>{p.name}</strong><div className="role">{p.designation || <small>No designation</small>}</div></div>
    </div>
    <div className="chips"><span className="chip">{p.category.replace('_', ' ')}</span>{meta.map((m) => <span className="chip" key={m}>{m}</span>)}{archived && <span className="chip warn">archived · hidden from site</span>}</div>
    <div className="acts">
      <a href={`/admin/team/${p.id}${from ? '?from=' + from : ''}`} className="btn ghost">Edit</a>
      <form action={setStatus}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value={archived ? 'active' : 'archived'} />
        <button className="btn ghost">{archived ? 'Restore' : 'Archive'}</button></form>
    </div>
    {remove && <details><summary style={{ cursor: 'pointer', color: 'var(--rose)', fontSize: '.85rem' }}>Delete</summary>
      <form action={remove} style={{ marginTop: 8, display: 'grid', gap: 6 }}><input type="hidden" name="id" value={p.id} />
        <small>This permanently removes {p.name} and their photo.</small><button className="btn danger">Yes, delete permanently</button></form></details>}
  </div>;
}
