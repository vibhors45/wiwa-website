import { revalidatePath } from 'next/cache';
import { currentRole, requireSuper } from '@/lib/auth';

const STATUS = ['new', 'replied', 'resolved'] as const;
async function update(fd: FormData) {
  'use server';
  const sb = await requireSuper();
  const status = STATUS.find((s) => s === fd.get('status')) ?? 'new';
  await sb.from('contact_messages').update({ status, admin_notes: String(fd.get('notes') ?? '').trim().slice(0, 1000) || null }).eq('id', String(fd.get('id')));
  revalidatePath('/admin/enquiries');
}

async function remove(fd: FormData) {
  'use server';
  const sb = await requireSuper();
  await sb.from('contact_messages').delete().eq('id', String(fd.get('id')));
  revalidatePath('/admin/enquiries');
}

export default async function Enquiries() {
  const { sb, role } = await currentRole();
  if (role !== 'super_admin') return <><h1>Enquiries</h1><p>Only super admins can read contact messages.</p></>;
  const { data } = await sb.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(200);
  return <><h1>Enquiries</h1>
    <div style={{ display: 'grid', gap: 14 }}>{(data ?? []).map((m) => <div className="card" key={m.id} style={{ opacity: m.status === 'resolved' ? 0.6 : 1 }}>
      <strong>{m.name}</strong> · <a href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject ?? 'Your message to WIWA')}`}>{m.email}</a>
      <div><small>{m.subject} · {new Date(m.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</small></div>
      <p style={{ whiteSpace: 'pre-wrap' }}>{m.message}</p>
      <form action={update} className="row"><input type="hidden" name="id" value={m.id} />
        <select name="status" defaultValue={m.status}>{STATUS.map((s) => <option key={s}>{s}</option>)}</select>
        <input name="notes" defaultValue={m.admin_notes ?? ''} placeholder="Private note" style={{ flex: 3 }} />
        <button className="btn ghost" style={{ flex: '0 0 auto' }}>Save</button></form>
      <div className="row" style={{ marginTop: 8 }}>
        <a className="btn ghost" style={{ textAlign: 'center', textDecoration: 'none', flex: '0 0 auto' }} target="_blank" rel="noopener noreferrer"
          href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(m.email)}&su=${encodeURIComponent('Re: ' + (m.subject ?? 'Your message to WIWA'))}`}>Reply in Gmail</a>
        <form action={remove} style={{ flex: '0 0 auto' }}><input type="hidden" name="id" value={m.id} /><button className="btn ghost">Delete</button></form></div></div>)}</div>
    {!data?.length && <p>No messages yet.</p>}</>;
}
