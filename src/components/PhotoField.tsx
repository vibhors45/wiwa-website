'use client';
import { useRef, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';

// Shrinks the photo in the browser, uploads it straight to Supabase Storage (not through Vercel),
// and puts the stored path in a hidden field. The form then only sends that short path.
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * s)), h = Math.max(1, Math.round(bmp.height * s));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not process this image'))), 'image/jpeg', 0.82));
}

export default function PhotoField({ name, folder, label }: { name: string; folder: string; label: string }) {
  const [path, setPath] = useState('');
  const [msg, setMsg] = useState('');
  const ref = useRef<HTMLInputElement>(null);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setPath('');
    if (!file) { setMsg(''); return; }
    if (!file.type.startsWith('image/')) { setMsg('Please choose an image file.'); return; }
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) { setMsg('Supabase keys are missing in the Vercel settings.'); return; }
    ref.current?.setCustomValidity('Please wait, the photo is still uploading.');
    setMsg('Uploading…');
    try {
      let blob: Blob = file, type = file.type;
      try { blob = await shrink(file); type = 'image/jpeg'; }
      catch { if (file.size > 3_000_000) throw new Error('This photo could not be resized. Try a JPG or PNG.'); }
      const ext = type === 'image/jpeg' ? 'jpg' : type === 'image/png' ? 'png' : 'webp';
      const p = `${folder}/${crypto.randomUUID()}.${ext}`;
      const sb = createBrowserClient(url, key);
      const { error } = await sb.storage.from('media').upload(p, blob, { contentType: type });
      if (error) throw new Error(error.message);
      setPath(p);
      setMsg('Photo uploaded ✓ (' + Math.round(blob.size / 1024) + ' KB)');
      ref.current?.setCustomValidity('');
    } catch (err) {
      setMsg('Upload failed: ' + (err instanceof Error ? err.message : 'unknown error'));
      ref.current?.setCustomValidity('Upload failed. Choose the photo again.');
    }
  }

  return (
    <label>{label}
      <input ref={ref} type="file" accept="image/*" onChange={onPick} />
      <input type="hidden" name={name} value={path} />
      {msg && <small role="status" style={{ display: 'block', marginTop: 4 }}>{msg}</small>}
    </label>
  );
}
