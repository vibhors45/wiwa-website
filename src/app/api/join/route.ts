import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { sendMail, verifyEmailHtml, siteUrl, mailConfigured } from '@/lib/mail';
import { limited, sameOrigin } from '@/lib/guard';

const DEPTS = ['CSE', 'IT', 'ECE', 'EE', 'ME', 'CE', 'MBA', 'Other'];
const YEARS = ['1st year', '2nd year', '3rd year', '4th year'];
const Join = z.object({
  n: z.string().trim().min(2).max(100),
  e: z.string().trim().toLowerCase().email().max(254),
  p: z.string().trim().max(20).regex(/^[0-9+()\-\s]*$/).optional().default(''),
  d: z.enum(DEPTS as [string, ...string[]]),
  y: z.enum(YEARS as [string, ...string[]]),
  s: z.string().trim().max(200).optional().default(''),
  w: z.string().trim().min(5).max(1000),
  x: z.string().trim().max(1000).optional().default(''),
  c: z.literal(true),
});

const MSG: Record<string, string> = { n: 'Please enter your full name.', e: 'Please enter a valid email address.', p: 'Phone can only have digits, spaces and + - ( ).', d: 'Please choose your department.', y: 'Please choose your academic year.', w: 'Please write at least 5 characters about why you want to join.', c: 'Please tick the consent box.' };

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Bad request.' }, { status: 403 });
  if (limited(req, 'join')) return NextResponse.json({ error: 'Too many attempts. Please try again in a few minutes.' }, { status: 429 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request.' }, { status: 400 }); }
  if (body.website) return NextResponse.json({ ok: true, message: 'Thank you!' }); // honeypot: bots fill this hidden field
  const parsed = Join.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: MSG[String(parsed.error.issues[0]?.path[0])] ?? 'Please check the form and try again.' }, { status: 400 });
  const f = parsed.data;

  try {
    const sb = supabaseAdmin();
    const { data: drive } = await sb.from('recruitment_drives').select('id').eq('status', 'open').eq('form_visible', true)
      .order('deadline', { ascending: true, nullsFirst: false }).limit(1).maybeSingle();
    const driveId: string | null = drive?.id ?? null;

    let dup = sb.from('applications').select('id').eq('email', f.e);
    dup = driveId ? dup.eq('drive_id', driveId) : dup.is('drive_id', null);
    const { data: existing } = await dup.limit(1).maybeSingle();
    if (!existing) {
      const { error } = await sb.from('applications').insert({
        drive_id: driveId, name: f.n, email: f.e, phone: f.p || null, department: f.d, academic_year: f.y,
        interest: f.s || null, message: f.w, experience: f.x || null, consent: true,
      });
      if (error) throw error;
    }

    const { data: sub } = await sb.from('subscribers').select('id,verified,unsubscribed_at').eq('email', f.e).maybeSingle();
    let token: string | null = null;
    if (!sub) {
      token = randomBytes(24).toString('hex');
      const { error } = await sb.from('subscribers').insert({ email: f.e, name: f.n, consent: true, verified: false, verify_token: token });
      if (error) throw error;
    } else if (!sub.verified || sub.unsubscribed_at) {
      token = randomBytes(24).toString('hex'); // asking again reconfirms the address
      await sb.from('subscribers').update({ name: f.n, consent: true, verified: false, unsubscribed_at: null, verify_token: token }).eq('id', sub.id);
    }

    let mailed = false;
    if (token && mailConfigured()) {
      try {
        await sendMail({ to: f.e, name: f.n, subject: 'Confirm your email for WIWA', html: verifyEmailHtml(`${siteUrl()}/verify-email?t=${token}`) });
        mailed = true;
      } catch (err) { console.error('verification email failed', err); }
    }
    const message = driveId
      ? (mailed ? 'Application received. Please check your inbox to verify your email.' : 'Application received. We will contact you soon.')
      : (mailed ? 'You are on the list. Please check your inbox to verify your email.' : 'You are on the list. We will notify you when recruitment opens.');
    return NextResponse.json({ ok: true, message });
  } catch (err) {
    console.error('join failed', err);
    return NextResponse.json({ error: 'Something went wrong. Please try again later.' }, { status: 500 });
  }
}
