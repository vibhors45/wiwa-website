
// "/" is now built by src/app/route.ts, which reads src/content/wiwa-static.html
// and fills the Team and Alumni sections from Supabase.
export default {
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  outputFileTracingIncludes: { '/': ['./src/content/wiwa-static.html'] },
};
