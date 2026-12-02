-- Private, authenticated account-deletion requests for the NEXUS support workflow.
begin;
create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  account_email text not null default '',
  status text not null default 'pending' check (status in ('pending','in_review','completed','rejected','cancelled')),
  requested_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  processed_at timestamptz,
  operator_note text
);
create index if not exists account_deletion_requests_status_requested_idx
  on public.account_deletion_requests(status, requested_at);
create unique index if not exists account_deletion_one_pending_per_user_idx
  on public.account_deletion_requests(user_id)
  where status in ('pending','in_review');
alter table public.account_deletion_requests enable row level security;
-- No client policies: requests are created/read only by the trusted server role.
commit;
