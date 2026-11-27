// Best-effort protection for the public forms. The memory is per server instance, so it slows bots down but is not a hard limit.
const hits = new Map<string, number[]>();
export function limited(req: Request, key: string, max = 5, windowMs = 10 * 60 * 1000) {
  const ip = (req.headers.get('x-forwarded-for') ?? 'unknown').split(',')[0].trim();
  const k = key + ':' + ip, now = Date.now();
  const arr = (hits.get(k) ?? []).filter((t) => now - t < windowMs);
  arr.push(now); hits.set(k, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > max;
}
export function sameOrigin(req: Request) {
  const o = req.headers.get('origin');
  if (!o) return true;
  try { return new URL(o).host === req.headers.get('host'); } catch { return false; }
}
