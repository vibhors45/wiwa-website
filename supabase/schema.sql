-- WIWA schema. Run once in Supabase > SQL Editor.
create extension if not exists pgcrypto;

create table admin_profiles(user_id uuid primary key references auth.users on delete cascade, role text not null check(role in('super_admin','editor')));
create or replace function is_admin() returns boolean language sql security definer stable as $$ select exists(select 1 from admin_profiles where user_id=auth.uid()) $$;
create or replace function is_super() returns boolean language sql security definer stable as $$ select exists(select 1 from admin_profiles where user_id=auth.uid() and role='super_admin') $$;

create table people(id uuid primary key default gen_random_uuid(), name text not null, designation text, category text not null check(category in('leadership','head','coordinator','member','veteran','placed_senior','alumni')),
 academic_year text, department text, batch text, company text, bio text, photo_path text, linkedin_url text, public_email text, email_public boolean default false,
 display_order int default 100, status text not null default 'active' check(status in('active','archived')), created_at timestamptz default now());
create table office_terms(id uuid primary key default gen_random_uuid(), person_id uuid references people on delete cascade, role text not null, session text not null, starts_on date, ends_on date);
create table awards(id uuid primary key default gen_random_uuid(), year int not null, category text not null check(category in('male_anchor','female_anchor')), winner_name text default 'To be announced', person_id uuid references people, photo_path text, description text, quote text, unique(year,category));
insert into awards(year,category) select y,c from generate_series(2024,2026) y, unnest(array['male_anchor','female_anchor']) c;
create table event_categories(id serial primary key, name text unique not null);
insert into event_categories(name) values('Club Event'),('College Event');
create table events(id uuid primary key default gen_random_uuid(), slug text unique not null, title text not null, category_id int references event_categories, status text not null default 'upcoming' check(status in('upcoming','past','archived')), starts_at timestamptz, venue text, description text, poster_path text, registration_url text, wiwa_contribution text);
create table albums(id uuid primary key default gen_random_uuid(), title text not null, event_id uuid references events, created_at timestamptz default now());
create table media_items(id uuid primary key default gen_random_uuid(), album_id uuid references albums on delete cascade, kind text check(kind in('image','video')), path text not null, caption text, taken_on date);
create table timeline_entries(id uuid primary key default gen_random_uuid(), year int, title text not null, description text);
create table site_settings(key text primary key, value jsonb not null);
create table recruitment_drives(id uuid primary key default gen_random_uuid(), title text not null, announcement text, deadline timestamptz, eligibility text, selection_process text, status text not null default 'draft' check(status in('draft','open','closed')), form_visible boolean default false);
create table subscribers(id uuid primary key default gen_random_uuid(), email text unique not null, name text, verified boolean default false, consent boolean default false, unsubscribe_token text unique default encode(gen_random_bytes(24),'hex'), unsubscribed_at timestamptz, created_at timestamptz default now());
create table applications(id uuid primary key default gen_random_uuid(), drive_id uuid references recruitment_drives, name text not null, email text not null, phone text, department text, academic_year text, interest text, message text, created_at timestamptz default now());
create table email_notifications(id uuid primary key default gen_random_uuid(), drive_id uuid references recruitment_drives, subscriber_id uuid references subscribers, status text default 'queued', provider_message_id text, sent_at timestamptz, unique(drive_id,subscriber_id));
create table contact_messages(id uuid primary key default gen_random_uuid(), name text not null, email text not null, subject text, message text not null, status text default 'new' check(status in('new','replied','resolved')), admin_notes text, created_at timestamptz default now());

-- Row Level Security
do $$ declare t text; begin
 foreach t in array array['admin_profiles','people','office_terms','awards','event_categories','events','albums','media_items','timeline_entries','site_settings','recruitment_drives','subscribers','applications','email_notifications','contact_messages'] loop
  execute format('alter table %I enable row level security',t); end loop; end $$;
-- public read of published content only
create policy pub_people on people for select using(status='active');
create policy pub_terms on office_terms for select using(true);
create policy pub_awards on awards for select using(true);
create policy pub_evcat on event_categories for select using(true);
create policy pub_events on events for select using(status<>'archived');
create policy pub_albums on albums for select using(true);
create policy pub_media on media_items for select using(true);
create policy pub_tl on timeline_entries for select using(true);
create policy pub_settings on site_settings for select using(true);
create policy pub_drives on recruitment_drives for select using(status<>'draft');
-- admins (editor or super) manage content
do $$ declare t text; begin
 foreach t in array array['people','office_terms','awards','event_categories','events','albums','media_items','timeline_entries','site_settings','recruitment_drives'] loop
  execute format('create policy adm_%1$s on %1$I for all using(is_admin()) with check(is_admin())',t); end loop; end $$;
-- personal data: super admins only. Public forms insert via server routes (service role), never from the browser.
create policy su_subs on subscribers for all using(is_super()) with check(is_super());
create policy su_apps on applications for all using(is_super()) with check(is_super());
create policy su_mail on email_notifications for all using(is_super()) with check(is_super());
create policy su_contact on contact_messages for all using(is_super()) with check(is_super());
create policy su_admins on admin_profiles for all using(is_super()) with check(is_super());
create policy self_admin on admin_profiles for select using(user_id=auth.uid());

-- photo storage (public read, admin write)
insert into storage.buckets(id,name,public) values('media','media',true) on conflict do nothing;
create policy media_read on storage.objects for select using(bucket_id='media');
create policy media_write on storage.objects for all using(bucket_id='media' and is_admin()) with check(bucket_id='media' and is_admin());

-- seed: the six office bearers are added from /admin/team (names not stored here).
-- After creating your first user in Supabase Auth, make them super admin:
-- insert into admin_profiles(user_id,role) select id,'super_admin' from auth.users where email='YOUR-EMAIL';
