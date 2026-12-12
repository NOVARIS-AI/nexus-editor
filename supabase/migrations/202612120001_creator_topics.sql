-- NEXUS creator profile topics
-- The profile UI and social feed read/write public.profiles.creator_topics.
-- Keep this additive so existing creator accounts and profile policies are preserved.
begin;

alter table public.profiles
  add column if not exists creator_topics text[] not null default '{}'::text[];

comment on column public.profiles.creator_topics is
  'Creator-selected topics used for profile display and community discovery.';

-- Refresh PostgREST's schema cache so the new field is immediately available to Supabase clients.
notify pgrst, 'reload schema';

commit;
