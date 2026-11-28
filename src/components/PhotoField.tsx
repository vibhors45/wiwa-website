'use client';
import { useEffect, useRef, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';

// Shrinks each photo in the browser until it is small (about 300 KB), uploads it to Supabase Storage
// through this site (not through the server action), and puts the stored path(s) in hidden fields.
const TARGET = 300_000;
const kb = (n: number) => Math.max(1, Math.round(n / 1024)) + ' KB';

async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  let dim = 1600, q = 0.8, blob: Blob | null = null;
  for (let i = 0; i < 6; i++) {
    const s = Math.min(1, dim / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * s)); c.height = Math.max(1, Math.round(bmp.height * s));
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/jpeg', q));
    if (!blob) throw new Error('Could not process this image');
    if (blob.size <= TARGET) return blob;
    q = Math.max(0.5, q - 0.1); dim = Math.max(900, dim - 200);
  }
  return blob!;
}

// A client that gives up after 20 seconds instead of hanging. isSingleton:false lets us hold two (via the site, and direct).
function makeClient(base: string, key: string, cookieName: string) {
  return createBrowserClient(base, key, {
    isSingleton: false,
    cookieOptions: { name: cookieName },
    global: {
      fetch: (input, init) => {
        const ctl = new AbortController();
        const t = setTimeout(() => ctl.abort(), 20000);
        return fetch(input, { ...init, signal: ctl.signal }).finally(() => clearTimeout(t));
      },
    },
  });
}

// Gives up on a step that takes too long, so one stuck step can never freeze the whole upload.
const within = <T,>(p: Promise<T>, ms: number, what: string) =>
  Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error(what + ' took too long')), ms))]);
const secs = (t0: number) => ((Date.now() - t0) / 1000).toFixed(1) + 's';

const friendly = (m: string) => /load failed|failed to fetch|network|connection/i.test(m)
  ? 'the network dropped during upload. Try again, or use another network.' : m;

export default function PhotoField({ name, folder, label, multiple = false, required = false }: {
  name: string; folder: string; label: string; multiple?: boolean; required?: boolean;
}) {
  const [paths, setPaths] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const ref = useRef<HTMLInputElement>(null);

  // Shows how many seconds the current upload has been running, so a stuck step is easy to spot.
  useEffect(() => {
    if (!busy) return;
    const t0 = Date.now();
    const id = setInterval(() => setTick(Math.floor((Date.now() - t0) / 1000)), 500);
    return () => { clearInterval(id); setTick(0); };
  }, [busy]);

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
    setBusy(true);
    // Route 1: through this site (/sb), because some Indian networks block supabase.co.
    // Route 2: direct to Supabase, in case the first route stalls. The cookie name matches the server's so the admin login is found.
    const cookieName = `sb-${new URL(url).hostname.split('.')[0]}-auth-token`;
    const routes = [
      { label: 'via site', sb: makeClient(window.location.origin + '/sb', key, cookieName) },
      { label: 'direct', sb: makeClient(url, key, cookieName) },
    ];
    const done: string[] = [];
    const notes: string[] = [];
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const tag = files.length > 1 ? `${i + 1} of ${files.length}: ` : '';
        setMsg(`${tag}Resizing the photo (original ${kb(file.size)})…`);
        let blob: Blob = file, type = file.type, resized = true;
        const tR = Date.now();
        try { blob = await within(shrink(file), 10000, 'Resizing'); type = 'image/jpeg'; }
        catch (ex) { console.warn('resize skipped:', ex); resized = false; if (file.size > 3_000_000) throw new Error(`${file.name} could not be resized. Try a JPG or PNG.`); }
        const ext = type === 'image/jpeg' ? 'jpg' : type === 'image/png' ? 'png' : 'webp';
        const p = `${folder}/${crypto.randomUUID()}.${ext}`;
        const resizeTime = secs(tR);
        let lastErr = '', used = '';
        const tU = Date.now();
        for (const r of routes) {
          setMsg(`${tag}Uploading ${kb(blob.size)} (${r.label})…`);
          try {
            const { error } = await r.sb.storage.from('media').upload(p, blob, { contentType: type, upsert: true });
            lastErr = error ? error.message : '';
          } catch (ex) {
            lastErr = ex instanceof Error ? (ex.name === 'AbortError' ? 'timed out after 20 seconds' : ex.message) : 'network error';
          }
          if (!lastErr) { used = r.label; break; }
        }
        if (lastErr) throw new Error(`${friendly(lastErr)} (tried to send ${kb(blob.size)}${resized ? '' : ', not resized'})`);
        done.push(p);
        notes.push((resized ? `${kb(file.size)} → ${kb(blob.size)} in ${resizeTime}` : `${kb(blob.size)}, not resized`) + `, ${used} in ${secs(tU)}`);
      }
      setPaths(done);
      setMsg((done.length > 1 ? `${done.length} photos uploaded ✓` : 'Photo uploaded ✓') + ` (${notes.join(', ')})`);
      ref.current?.setCustomValidity('');
      setBusy(false);
    } catch (err) {
      setMsg('Upload failed: ' + (err instanceof Error ? err.message : 'unknown error'));
      ref.current?.setCustomValidity('Upload failed. Choose the photo again.');
      setBusy(false);
    }
  }

  return (
    <label>{label}
      <input ref={ref} type="file" accept="image/*" multiple={multiple} required={required} onChange={onPick} />
      {paths.length ? paths.map((p) => <input key={p} type="hidden" name={name} value={p} />) : <input type="hidden" name={name} value="" />}
      {msg && <small role="status" style={{ display: 'block', marginTop: 4 }}>{msg}{busy ? ` · ${tick}s` : ''}</small>}
    </label>
  );
}
