
// "/" is now built by src/app/route.ts, which reads src/content/wiwa-static.html
// and fills the Team and Alumni sections from Supabase.
// "/sb/..." forwards to Supabase so browsers never call supabase.co directly (it is blocked on some Indian networks).
export default {
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  outputFileTracingIncludes: { '/': ['./src/content/wiwa-static.html'] },
  async rewrites() {
    const u = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return u ? [{ source: '/sb/:path*', destination: u.replace(/\/$/, '') + '/:path*' }] : [];
  },
};
