create table public.partner_login_otp(
 id uuid primary key default gen_random_uuid(),email text not null unique,
 created_at timestamptz not null default now(),expires_at timestamptz not null,
 code_hash text not null,attempts int not null default 0,max_attempts int not null default 5,
 consumed_at timestamptz
);
alter table public.partner_login_otp enable row level security;
revoke all on public.partner_login_otp from public,anon,authenticated;
grant select,insert,update,delete on public.partner_login_otp to service_role;
grant select(uid,login,active) on public.dubi_test_reader to service_role;
create or replace function public.is_dubi_tester() returns boolean language sql stable security definer set search_path='' as $$
 select exists(
 select from public.dubi_test_reader r join auth.users u on u.id=r.uid
 join auth.sessions s on s.user_id=r.uid
 where r.active and r.uid=auth.uid() and s.id::text=auth.jwt()->>'session_id'
 and r.login=lower(u.email) and r.login=lower(auth.jwt()->>'email')
 and u.email_confirmed_at is not null and coalesce(u.banned_until<=now(),true))
$$;
