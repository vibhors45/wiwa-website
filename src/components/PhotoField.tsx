'use client';
import { useEffect, useRef, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';

// Shrinks each photo in the browser, uploads it straight to Supabase Storage (not through Vercel),
// and puts the stored path(s) in hidden fields. The form then only sends those short paths.
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * s)), h = Math.max(1, Math.round(bmp.height * s));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not process this image'))), 'image/jpeg', 0.82));
}

export default function PhotoField({ name, folder, label, multiple = false, required = false }: {
  name: string; folder: string; label: string; multiple?: boolean; required?: boolean;
}) {
  const [paths, setPaths] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  const ref = useRef<HTMLInputElement>(null);

  // After the form is saved and reset, forget the old uploads so they are not saved twice.
  useEffect(() => {
    const form = ref.current?.form;
    if (!form) return;
    const clear = () => { setPaths([]); setMsg(''); ref.current?.setCustomValidity(''); };
    form.addEventListener('reset', clear);
    return () => form.removeEventListener('reset', clear);
  }, []);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, multiple ? 10 : 1);
    setPaths([]);
    if (!files.length) { setMsg(''); return; }
    if (files.some((f) => !f.type.startsWith('image/'))) { setMsg('Please choose image files only.'); ref.current?.setCustomValidity('Please choose image files only.'); return; }
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) { setMsg('Supabase keys are missing in the Vercel settings.'); return; }
    ref.current?.setCustomValidity('Please wait, the photo is still uploading.');
    // Talk to Supabase through this site (/sb), not directly. Some Indian networks block supabase.co.
    // The cookie name is kept the same as the server's so the browser finds the admin login.
    const projectRef = new URL(url).hostname.split('.')[0];
    const sb = createBrowserClient(window.location.origin + '/sb', key, { cookieOptions: { name: `sb-${projectRef}-auth-token` } });
    const done: string[] = [];
    try {
      for (let i = 0; i < files.length; i++) {
        setMsg(files.length > 1 ? `Uploading ${i + 1} of ${files.length}…` : 'Uploading…');
        const file = files[i];
        let blob: Blob = file, type = file.type;
        try { blob = await shrink(file); type = 'image/jpeg'; }
        catch { if (file.size > 3_000_000) throw new Error(`${file.name} could not be resized. Try a JPG or PNG.`); }
        const ext = type === 'image/jpeg' ? 'jpg' : type === 'image/png' ? 'png' : 'webp';
        const p = `${folder}/${crypto.randomUUID()}.${ext}`;
        const { error } = await sb.storage.from('media').upload(p, blob, { contentType: type });
        if (error) throw new Error(error.message);
        done.push(p);
      }
      setPaths(done);
      setMsg(done.length > 1 ? `${done.length} photos uploaded ✓` : 'Photo uploaded ✓');
      ref.current?.setCustomValidity('');
    } catch (err) {
      setMsg('Upload failed: ' + (err instanceof Error ? err.message : 'unknown error'));
      ref.current?.setCustomValidity('Upload failed. Choose the photo again.');
    }
  }

  return (
    <label>{label}
      <input ref={ref} type="file" accept="image/*" multiple={multiple} required={required} onChange={onPick} />
      {paths.length ? paths.map((p) => <input key={p} type="hidden" name={name} value={p} />) : <input type="hidden" name={name} value="" />}
      {msg && <small role="status" style={{ display: 'block', marginTop: 4 }}>{msg}</small>}
    </label>
  );
}
