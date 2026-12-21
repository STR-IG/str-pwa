create table public.str_card_readers (
 user_id uuid primary key references auth.users(id) on delete cascade,
 active boolean not null default false
);
create table public.str_card_codes (
 holder uuid primary key references public.str_discount_pilot(user_id) on delete cascade,
 session_id uuid not null references auth.sessions(id) on delete cascade,
 token uuid unique not null,
 expires_at timestamptz not null
);
alter table public.str_card_codes enable row level security;
alter table public.str_card_readers enable row level security;
revoke all on public.str_card_codes,public.str_card_readers from public,anon,authenticated;

create function public.issue_str_card()
returns table(card_number text,display_name text,qr_token uuid)
language plpgsql security definer set search_path='' as $$
declare
  pass record;
  nonce uuid := gen_random_uuid();
begin
  select * into pass from public.my_str_discount_pilot();
  if not found then return; end if;
  insert into public.str_card_codes as codes(holder,session_id,token,expires_at)
  values(auth.uid(),(auth.jwt()->>'session_id')::uuid,nonce,clock_timestamp()+interval '30 seconds')
  on conflict(holder) do update set token=excluded.token,expires_at=excluded.expires_at,session_id=excluded.session_id;
  return query select pass.card_number,pass.display_name,nonce;
end $$;

create function public.validate_str_card(p_token uuid) returns text
language plpgsql security definer set search_path='' as $$
declare result text;
begin
  if not exists (
    select 1 from public.str_card_readers r join auth.sessions s on s.user_id=r.user_id
    where r.user_id=auth.uid() and r.active and s.id::text=auth.jwt()->>'session_id'
  ) then return null; end if;
  delete from public.str_card_codes q using public.str_discount_pilot c,auth.users u,
    public.private_access_allowlist p, public.committee_admins a
  where q.token=p_token and q.expires_at>clock_timestamp() and q.holder=c.user_id
    and c.active and u.id=c.user_id and lower(p.email)=lower(u.email) and p.active
    and lower(a.email)=lower(u.email) and a.active
  returning c.card_number into result;
  return result;
end $$;
revoke all on function public.issue_str_card(),public.validate_str_card(uuid) from public,anon;
grant execute on function public.issue_str_card(),public.validate_str_card(uuid) to authenticated;
