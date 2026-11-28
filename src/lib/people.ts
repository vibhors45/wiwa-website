import { z } from 'zod';

export const CATS = ['leadership', 'head', 'coordinator', 'member', 'veteran', 'placed_senior', 'alumni'] as const;

const text = (max: number) => z.string().trim().max(max);
const PersonSchema = z.object({
  name: z.string().trim().min(2).max(100),
  designation: text(100),
  category: z.enum(CATS),
  batch: text(20),
  company: text(100),
  department: text(100),
  academic_year: text(40),
  linkedin_url: text(300).refine((v) => v === '' || /^https?:\/\//i.test(v), 'Must start with http(s)://'),
  display_order: z.coerce.number().int().min(0).max(9999),
});

const FIELDS = ['name', 'designation', 'category', 'batch', 'company', 'department', 'academic_year', 'linkedin_url', 'display_order'] as const;

// Reads the form and returns clean values. Empty text fields become null so they clear the column.
export function parsePerson(fd: FormData) {
  const raw: Record<string, string> = {};
  FIELDS.forEach((k) => { raw[k] = String(fd.get(k) ?? '').trim(); });
  if (raw.display_order === '') raw.display_order = '100';
  const r = PersonSchema.safeParse(raw);
  if (!r.success) return null;
  const d = r.data;
  return {
    name: d.name,
    category: d.category,
    display_order: d.display_order,
    designation: d.designation || null,
    batch: d.batch || null,
    company: d.company || null,
    department: d.department || null,
    academic_year: d.academic_year || null,
    linkedin_url: d.linkedin_url || null,
  };
}

type Storage = { storage: { from: (b: string) => { upload: (p: string, f: File, o: { contentType: string }) => Promise<{ error: unknown }>; remove: (p: string[]) => Promise<unknown> } } };

// Uploads a photo (image, under 3 MB) to the public "media" bucket. Returns the stored path or undefined.
export async function uploadPhoto(sb: Storage, file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0 || file.size > 3_000_000 || !file.type.startsWith('image/')) return undefined;
  const ext = file.type.split('/')[1].replace('jpeg', 'jpg').replace(/[^a-z0-9]/gi, '');
  const path = `people/${crypto.randomUUID()}.${ext}`;
  const up = await sb.storage.from('media').upload(path, file, { contentType: file.type });
  return up.error ? undefined : path;
}

// Photos are uploaded by the browser straight to Supabase. The server only receives the stored path, so check its shape.
export function okPath(v: FormDataEntryValue | null, folder: string) {
  const s = String(v ?? '');
  return new RegExp('^' + folder + '/[0-9a-f-]{36}\\.(jpg|png|webp)$', 'i').test(s) ? s : null;
}
