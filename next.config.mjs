
// "/" is now built by src/app/route.ts, which reads src/content/wiwa-static.html
// and fills the Team and Alumni sections from Supabase.
export default {
  outputFileTracingIncludes: { '/': ['./src/content/wiwa-static.html'] },
};
