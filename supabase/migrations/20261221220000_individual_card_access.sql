alter table public.str_discount_pilot add column requires_admin boolean not null default true;
create or replace function public.my_str_discount_pilot() returns table(card_number text,display_name text)
language sql stable security definer set search_path='' as $$
 select c.card_number,c.display_name from public.str_discount_pilot c
 join auth.users u on u.id=c.user_id
 where (not c.requires_admin or exists (select 1 from public.committee_admins a where lower(a.email)=lower(u.email) and a.active)) and c.user_id=auth.uid() and c.active and lower(u.email)=lower(auth.jwt()->>'email')
 and public.is_current_user_private_access_allowed()
 and exists(select 1 from auth.sessions s where s.user_id=c.user_id and s.id::text=auth.jwt()->>'session_id')
$$;
create or replace function public.validate_str_card(p_token uuid) returns text
language plpgsql security definer set search_path='' as $$
declare result text;
begin
  if not exists (
    select 1 from public.str_card_readers r join auth.sessions s on s.user_id=r.user_id
    where r.user_id=auth.uid() and r.active and s.id::text=auth.jwt()->>'session_id'
  ) then return null; end if;
  delete from public.str_card_codes q using public.str_discount_pilot c,auth.users u,
    public.private_access_allowlist p
  where q.token=p_token and q.expires_at>clock_timestamp() and q.holder=c.user_id
    and c.active and u.id=c.user_id and lower(p.email)=lower(u.email) and p.active
    and (not c.requires_admin or exists (select 1 from public.committee_admins a where lower(a.email)=lower(u.email) and a.active))
  returning c.card_number into result;
  return result;
end $$;
