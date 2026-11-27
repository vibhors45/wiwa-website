-- Phase 4: run once in Supabase > SQL Editor (safe to run again).
alter table subscribers add column if not exists verify_token text unique;
alter table applications add column if not exists experience text;
alter table applications add column if not exists consent boolean default false;
