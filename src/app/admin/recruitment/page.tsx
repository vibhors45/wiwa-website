import { revalidatePath } from 'next/cache';
import { currentRole, requireSuper } from '@/lib/auth';
import { toIso, toInput } from '@/lib/events';
import { announcementHtml, mailConfigured, sendMail, siteUrl, type DriveMail } from '@/lib/mail';

export const maxDuration = 60;
const STATUS = ['draft', 'open', 'closed'] as const;
const done = () => { revalidatePath('/admin/recruitment'); revalidatePath('/'); };

function readDrive(fd: FormData) {
  const t = (k: string, max: number) => String(fd.get(k) ?? '').trim().slice(0, max);
  const title = t('title', 150);
  if (title.length < 2) return null;
  const status = STATUS.find((s) => s === fd.get('status')) ?? 'draft';
  return {
    title, status, form_visible: fd.get('form_visible') === 'on',
    announcement: t('announcement', 2000) || null, eligibility: t('eligibility', 500) || null,
    selection_process: t('selection_process', 500) || null, deadline: toIso(t('deadline', 30)),
  };
}
async function createDrive(fd: FormData) {
  'use server';
  const sb = await requireSuper(); const d = readDrive(fd); if (!d) return;
  await sb.from('recruitment_drives').insert(d); done();
}
async function updateDrive(fd: FormData) {
  'use server';
  const sb = await requireSuper(); const d = readDrive(fd); if (!d) return;
  await sb.from('recruitment_drives').update(d).eq('id', String(fd.get('id'))); done();
}

async function removeApp(fd: FormData) {
  'use server';
  const sb = await requireSuper();
  await sb.from('applications').delete().eq('id', String(fd.get('id')));
  revalidatePath('/admin/recruitment');
}

// Sends the announcement to verified, consenting, not-unsubscribed people who have not had it yet.
async function sendBatch(fd: FormData) {
  'use server';
  const sb = await requireSuper();
  if (!mailConfigured()) return;
  const driveId = String(fd.get('id'));
  const { data: drive } = await sb.from('recruitment_drives').select('*').eq('id', driveId).maybeSingle();
  if (!drive || drive.status !== 'open') return;
  const limit = Math.max(1, Math.min(300, Number(process.env.MAIL_BATCH) || 100));
  const [{ data: subs }, { data: sent }] = await Promise.all([
    sb.from('subscribers').select('id,email,name,unsubscribe_token').eq('verified', true).eq('consent', true).is('unsubscribed_at', null).limit(5000),
    sb.from('email_notifications').select('subscriber_id').eq('drive_id', driveId),
  ]);
  const had = new Set((sent ?? []).map((r) => r.subscriber_id));
  const todo = (subs ?? []).filter((s) => !had.has(s.id)).slice(0, limit);
  for (let i = 0; i < todo.length; i += 10) {
    await Promise.all(todo.slice(i, i + 10).map(async (s) => {
      // The unique (drive, subscriber) row is claimed first, so a double click can never send twice.
      const claim = await sb.from('email_notifications').insert({ drive_id: driveId, subscriber_id: s.id, status: 'queued' }).select('id').maybeSingle();
      if (claim.error || !claim.data) return;
      const unsub = `${siteUrl()}/unsubscribe?t=${s.unsubscribe_token}`;
      try {
        const mid = await sendMail({ to: s.email, name: s.name, subject: drive.title, html: announcementHtml(drive as DriveMail, unsub), unsubscribeUrl: unsub });
        await sb.from('email_notifications').update({ status: 'sent', provider_message_id: mid, sent_at: new Date().toISOString() }).eq('id', claim.data.id);
      } catch (err) {
        console.error('announcement failed', err);
        await sb.from('email_notifications').update({ status: 'failed' }).eq('id', claim.data.id);
      }
    }));
  }
  done();
}

export default async function Recruitment() {
  const { sb, role } = await currentRole();
  if (role !== 'super_admin') return <><h1>Recruitment</h1><p>Only super admins can see applications and subscribers.</p></>;
  const cnt = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const [{ data: drives }, { data: apps }, total, verified, unsub] = await Promise.all([
    sb.from('recruitment_drives').select('*').order('deadline', { ascending: false, nullsFirst: true }),
    sb.from('applications').select('*').order('created_at', { ascending: false }).limit(100),
    cnt(sb.from('subscribers').select('*', { count: 'exact', head: true })),
    cnt(sb.from('subscribers').select('*', { count: 'exact', head: true }).eq('verified', true).is('unsubscribed_at', null)),
    cnt(sb.from('subscribers').select('*', { count: 'exact', head: true }).not('unsubscribed_at', 'is', null)),
  ]);
  const openDrive = (drives ?? []).find((d) => d.status === 'open');
  let pending = 0, sentCount = 0;
  if (openDrive) {
    const [{ data: subs }, { data: sent }] = await Promise.all([
      sb.from('subscribers').select('id').eq('verified', true).eq('consent', true).is('unsubscribed_at', null).limit(5000),
      sb.from('email_notifications').select('subscriber_id,status').eq('drive_id', openDrive.id),
    ]);
    const had = new Set((sent ?? []).map((r) => r.subscriber_id));
    pending = (subs ?? []).filter((s) => !had.has(s.id)).length;
    sentCount = (sent ?? []).filter((r) => r.status === 'sent').length;
  }
  const Fields = (d?: Record<string, any>) => <>
    <div className="row"><input name="title" defaultValue={d?.title ?? ''} placeholder="Drive title * (also the email subject)" required style={{ flex: 3 }} />
      <select name="status" defaultValue={d?.status ?? 'draft'}>{STATUS.map((s) => <option key={s}>{s}</option>)}</select></div>
    <textarea name="announcement" rows={3} defaultValue={d?.announcement ?? ''} placeholder="Announcement text (shown in the email)" />
    <div className="row"><label>Deadline (IST)<input name="deadline" type="datetime-local" defaultValue={toInput(d?.deadline ?? null)} /></label>
      <input name="eligibility" defaultValue={d?.eligibility ?? ''} placeholder="Eligibility" /><input name="selection_process" defaultValue={d?.selection_process ?? ''} placeholder="Selection process" /></div>
    <label><input type="checkbox" name="form_visible" defaultChecked={d ? d.form_visible : true} style={{ width: 'auto', marginRight: 8 }} />Show "Recruitment open" on the website when status is open</label></>;
  return <><h1>Recruitment</h1>
    <p><small>Subscribers: {total} total · {verified} verified and active · {unsub} unsubscribed. Applications: {apps?.length ?? 0} shown (latest 100).</small></p>
    {!mailConfigured() && <p style={{ color: 'var(--rose)' }}>Email is not set up yet (BREVO_API_KEY and MAIL_FROM_EMAIL are missing). Forms still save; no emails are sent.</p>}

    <h2 style={{ marginTop: 24 }}>New drive</h2>
    <form action={createDrive} className="card" style={{ display: 'grid', gap: 10, marginBottom: 24 }}>{Fields()}<button className="btn" style={{ justifySelf: 'start' }}>Create drive</button></form>

    {(drives ?? []).map((d) => <details className="card" key={d.id} style={{ marginBottom: 12 }} open={d.status === 'open'}>
      <summary><strong>{d.title}</strong> · {d.status}</summary>
      <form action={updateDrive} style={{ display: 'grid', gap: 10, marginTop: 12 }}><input type="hidden" name="id" value={d.id} />{Fields(d)}<button className="btn" style={{ justifySelf: 'start' }}>Save drive</button></form>
      {d.status === 'open' && <div style={{ marginTop: 16 }}>
        <h3>Email announcement</h3>
        <p><small>{sentCount} sent · {pending} waiting. Each click sends up to {Number(process.env.MAIL_BATCH) || 100}; the free Brevo plan allows about 300 a day, so click again tomorrow for the rest.</small></p>
        <iframe title="Email preview" sandbox="" srcDoc={announcementHtml(d as DriveMail, siteUrl() + '/unsubscribe')} style={{ width: '100%', maxWidth: 620, height: 380, border: '1px solid var(--line)', borderRadius: 12, background: '#fff' }} />
        <form action={sendBatch} style={{ marginTop: 10 }}><input type="hidden" name="id" value={d.id} />
          <button className="btn" disabled={!mailConfigured() || pending === 0}>Send next batch ({Math.min(pending, Number(process.env.MAIL_BATCH) || 100)})</button></form></div>}
    </details>)}

    <h2 style={{ marginTop: 28 }}>Applications and interest</h2>
    <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '.9rem' }}>
      <thead><tr style={{ textAlign: 'left', color: 'var(--gold)' }}><th>Date</th><th>Name</th><th>Email</th><th>Phone</th><th>Dept · Year</th><th>Type</th><th>Why join</th><th></th></tr></thead>
      <tbody>{(apps ?? []).map((a) => <tr key={a.id} style={{ borderTop: '1px solid var(--line)', verticalAlign: 'top' }}>
        <td>{new Date(a.created_at).toLocaleDateString('en-IN')}</td><td>{a.name}</td><td><a href={`mailto:${a.email}`}>{a.email}</a></td><td>{a.phone}</td>
        <td>{a.department} · {a.academic_year}</td><td>{a.drive_id ? 'Application' : 'Interest'}</td><td style={{ maxWidth: 320 }}>{a.message}</td>
        <td><form action={removeApp}><input type="hidden" name="id" value={a.id} /><button className="btn ghost">Delete</button></form></td></tr>)}</tbody></table></div>
    {!apps?.length && <p>No applications yet.</p>}</>;
}
