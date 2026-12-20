-- Paste into the Supabase SQL editor once.
create table if not exists passports (
  code        text primary key,
  status      text not null check (status in ('pending', 'returned', 'verified')),
  created_at  timestamptz not null default now(),
  owner_hash  text not null,
  scans       integer not null default 0,
  data        jsonb not null
);
create index if not exists passports_by_status on passports (status, created_at desc);

-- Only the server (service role) touches this table. No policies means no public access.
alter table passports enable row level security;

create or replace function count_scan(p_code text) returns integer
language sql security definer set search_path = public as $$
  update passports set scans = scans + 1 where code = p_code and status = 'verified' returning scans;
$$;
revoke execute on function count_scan(text) from public, anon, authenticated;
grant execute on function count_scan(text) to service_role;

insert into storage.buckets (id, name, public) values ('media', 'media', true)
on conflict (id) do nothing;
