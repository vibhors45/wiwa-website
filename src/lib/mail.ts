export const siteUrl = () => (process.env.SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
export const mailConfigured = () => !!(process.env.BREVO_API_KEY && process.env.MAIL_FROM_EMAIL);

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const nl = (v: unknown) => esc(v).replace(/\n/g, '<br>');

// Sends one email through Brevo. Throws on failure and returns the provider message id.
export async function sendMail(m: { to: string; name?: string | null; subject: string; html: string; unsubscribeUrl?: string; replyTo?: string }) {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY!, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { email: process.env.MAIL_FROM_EMAIL, name: process.env.MAIL_FROM_NAME || 'WIWA SRMCEM' },
      to: [{ email: m.to, ...(m.name ? { name: m.name } : {}) }],
      subject: m.subject,
      htmlContent: m.html,
      ...(m.replyTo ? { replyTo: { email: m.replyTo } } : {}),
      ...(m.unsubscribeUrl ? { headers: { 'List-Unsubscribe': `<${m.unsubscribeUrl}>` } } : {}),
    }),
  });
  if (!res.ok) throw new Error(`Mail API ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const j = (await res.json().catch(() => ({}))) as { messageId?: string };
  return String(j.messageId ?? '');
}

const wrap = (body: string, footer: string) => `<!doctype html><html><body style="margin:0;background:#f4eef8;font-family:Arial,Helvetica,sans-serif;color:#2a1038">
<div style="max-width:560px;margin:0 auto;padding:24px"><div style="background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e6d9ee">
<div style="background:linear-gradient(135deg,#150a22,#6e0b24);padding:22px 26px;color:#f8e6c4;font-size:22px;font-weight:bold;letter-spacing:1px">WIWA</div>
<div style="padding:26px;line-height:1.6;font-size:15px">${body}</div></div>
<p style="font-size:12px;color:#6e5a7e;text-align:center;margin-top:14px">${footer}</p></div></body></html>`;
const btn = (href: string, label: string) => `<p style="margin:22px 0"><a href="${esc(href)}" style="background:#6e0b24;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:bold;display:inline-block">${esc(label)}</a></p>`;

export function verifyEmailHtml(link: string) {
  return wrap(`<h2 style="margin:0 0 10px">Confirm your email</h2><p>Thanks for your interest in WIWA, the anchoring and public-speaking club of SRMCEM. Please confirm your email so we can tell you when recruitment opens.</p>${btn(link, 'Confirm my email')}<p style="font-size:13px;color:#6e5a7e">If you did not sign up, you can ignore this email.</p>`, 'WIWA – We Interact With Audience · SRMCEM, Lucknow');
}

export type DriveMail = { title: string; announcement: string | null; deadline: string | null; eligibility: string | null; selection_process: string | null };
export function announcementHtml(d: DriveMail, unsubUrl: string) {
  const row = (k: string, v: string | null) => v ? `<p style="margin:6px 0"><b>${k}:</b> ${nl(v)}</p>` : '';
  const dl = d.deadline ? new Date(d.deadline).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'long', timeStyle: 'short' }) : null;
  return wrap(`<h2 style="margin:0 0 10px">${esc(d.title)}</h2>${d.announcement ? `<p>${nl(d.announcement)}</p>` : ''}${row('Deadline', dl)}${row('Eligibility', d.eligibility)}${row('Selection process', d.selection_process)}${btn(siteUrl() + '/#join', 'Apply now')}`,
    `You are receiving this because you asked WIWA to notify you about recruitment.<br><a href="${esc(unsubUrl)}" style="color:#6e5a7e">Unsubscribe</a>`);
}

export function contactAlertHtml(name: string, email: string, subject: string, message: string) {
  return wrap(`<h2 style="margin:0 0 10px">New message on the WIWA website</h2><p><b>${esc(name)}</b> (${esc(email)})<br><b>Reason:</b> ${esc(subject)}</p><p style="background:#f4eef8;border-radius:10px;padding:14px">${nl(message)}</p><p style="font-size:13px;color:#6e5a7e">Reply to this email to answer ${esc(name)} directly.</p>${btn(siteUrl() + '/admin/enquiries', 'Open in admin')}`, 'WIWA admin notification');
}
