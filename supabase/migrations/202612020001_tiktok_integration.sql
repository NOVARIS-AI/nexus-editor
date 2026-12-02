-- Private TikTok OAuth credentials and per-user publish jobs.
-- Only trusted server-role requests may access these tables.
begin;

create table if not exists public.tiktok_connections (
  user_id uuid primary key references auth.users(id) on delete cascade,
  open_id text not null,
  display_name text not null default '',
  avatar_url text not null default '',
  token_ciphertext text not null,
  token_iv text not null,
  token_key_version integer not null default 1,
  granted_scopes text[] not null default '{}',
  access_expires_at timestamptz,
  refresh_expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(open_id)
);
alter table public.tiktok_connections enable row level security;
-- Intentionally no anon/authenticated policies. Service role only.

create table if not exists public.tiktok_oauth_states (
  state_hash text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists tiktok_oauth_states_expiry_idx on public.tiktok_oauth_states(expires_at);
alter table public.tiktok_oauth_states enable row level security;
-- Intentionally no anon/authenticated policies. Service role only.

create table if not exists public.tiktok_publish_jobs (
  publish_id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('direct','draft')),
  status text not null default 'uploading',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tiktok_publish_jobs_user_created_idx on public.tiktok_publish_jobs(user_id, created_at desc);
alter table public.tiktok_publish_jobs enable row level security;
-- Intentionally no anon/authenticated policies. Service role only.

commit;
