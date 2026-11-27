-- Phase 2: run once in Supabase > SQL Editor (safe to run again).
alter table media_items add column if not exists category text;
alter table media_items add column if not exists created_at timestamptz default now();
