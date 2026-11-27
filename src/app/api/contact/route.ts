import { NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { limited, sameOrigin } from '@/lib/guard';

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
  if (!parsed.success) return NextResponse.json({ error: 'Please check the form and try again.' }, { status: 400 });
  const f = parsed.data;
  const { error } = await supabaseAdmin().from('contact_messages').insert({ name: f.n, email: f.e, subject: f.s, message: f.m });
  if (error) { console.error('contact failed', error); return NextResponse.json({ error: 'Something went wrong. Please try again later.' }, { status: 500 }); }
  return NextResponse.json({ ok: true });
}
