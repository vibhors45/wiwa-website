import { z } from 'zod';

export const STATUSES = ['upcoming', 'past', 'archived'] as const;
const text = (max: number) => z.string().trim().max(max);
const Schema = z.object({
  title: z.string().trim().min(2).max(150),
  status: z.enum(STATUSES),
  category_id: z.coerce.number().int().min(1).max(999),
  starts_at: text(30),
  venue: text(150),
  description: text(2000),
  wiwa_contribution: text(1000),
  registration_url: text(300).refine((v) => v === '' || /^https?:\/\//i.test(v), 'Must start with http(s)://'),
});
const FIELDS = ['title', 'status', 'category_id', 'starts_at', 'venue', 'description', 'wiwa_contribution', 'registration_url'] as const;

// The date box gives "2026-12-01T18:00". The club is in India, so it is stored as IST.
export const toIso = (v: string) => { if (!v) return null; const d = new Date(v + ':00+05:30'); return isNaN(d.getTime()) ? null : d.toISOString(); };
export const toInput = (iso: string | null) => iso ? new Date(iso).toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }).replace(' ', 'T').slice(0, 16) : '';

export function parseEvent(fd: FormData) {
  const raw: Record<string, string> = {};
  FIELDS.forEach((k) => { raw[k] = String(fd.get(k) ?? '').trim(); });
  const r = Schema.safeParse(raw);
  if (!r.success) return null;
  const d = r.data;
  return {
    title: d.title, status: d.status, category_id: d.category_id, starts_at: toIso(d.starts_at),
    venue: d.venue || null, description: d.description || null,
    wiwa_contribution: d.wiwa_contribution || null, registration_url: d.registration_url || null,
  };
}
export const makeSlug = (title: string) =>
  (title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'event') + '-' + crypto.randomUUID().slice(0, 6);
