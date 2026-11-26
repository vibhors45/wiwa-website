# WIWA website (Phase 1 foundation)
Next.js 14 + Supabase. Free tiers: Vercel + Supabase.

## Setup
1. Create a free project at supabase.com. Open SQL Editor, paste and run `supabase/schema.sql`.
2. Supabase > Authentication > Users > Add user (your email + password).
3. In the SQL Editor run: `insert into admin_profiles(user_id,role) select id,'super_admin' from auth.users where email='YOUR-EMAIL';`
4. Copy `.env.example` to `.env.local` and fill the three keys (Project Settings > API).
5. `npm install` then `npm run dev`. Open /login, then /admin/team to add people. /team shows them publicly.
6. Deploy: push to GitHub, import in Vercel, add the same env vars.

## What works now
- `/` the finished landing page (served from public/wiwa-static.html)
- `/team` live from the database (leadership, heads, coordinators, members, veterans, placed seniors, alumni)
- `/login`, `/admin`, `/admin/team` (add with photo, archive, restore). Roles: super_admin, editor.
- Full database + Row Level Security for events, awards, recruitment, subscribers, applications, email log.

## Next phases
Events + gallery admin, Hall of Fame admin, Join form + double opt-in email (Brevo/Resend), recruitment drives, port landing sections to React.
