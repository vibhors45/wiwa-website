import { NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { limited, sameOrigin } from '@/lib/guard';
import { sendMail, contactAlertHtml, mailConfigured } from '@/lib/mail';

const MSG: Record<string, string> = { n: 'Please enter your full name.', e: 'Please enter a valid email address.', s: 'Please choose a reason for contact.', m: 'Please write at least 5 characters in your message.' };

const SUBJECTS = ['General Enquiry', 'Collaboration Opportunities', 'Event Invitations', 'Anchoring Opportunities', 'Recruitment Enquiry', 'Other'];
const Contact = z.object({
  n: z.string().trim().min(2).max(100),
  e: z.string().trim().toLowerCase().email().max(254),
  s: z.enum(SUBJECTS as [string, ...string[]]),
  m: z.string().trim().min(5).max(2000),
});

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Bad request.' }, { status: 403 });
  if (limited(req, 'contact')) return NextResponse.json({ error: 'Too many messages. Please try again in a few minutes.' }, { status: 429 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request.' }, { status: 400 }); }
  if (body.website) return NextResponse.json({ ok: true }); // honeypot
  const parsed = Contact.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: MSG[String(parsed.error.issues[0]?.path[0])] ?? 'Please check the form and try again.' }, { status: 400 });
  const f = parsed.data;
  const { error } = await supabaseAdmin().from('contact_messages').insert({ name: f.n, email: f.e, subject: f.s, message: f.m });
  if (error) { console.error('contact failed', error); return NextResponse.json({ error: 'Something went wrong. Please try again later.' }, { status: 500 }); }
  if (mailConfigured()) {
    try {
      await sendMail({ to: process.env.CONTACT_NOTIFY_EMAIL || process.env.MAIL_FROM_EMAIL!, subject: `New WIWA message: ${f.s}`, html: contactAlertHtml(f.n, f.e, f.s, f.m), replyTo: f.e });
    } catch (err) { console.error('contact alert failed', err); } // the message is already saved, so this never fails the form
  }
  return NextResponse.json({ ok: true });
}
