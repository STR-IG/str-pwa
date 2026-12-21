create function public.asturianu_test_scan(p_token uuid) returns text
language plpgsql security definer set search_path='' as $$
declare result text;
begin
  if not exists (
    select 1 from auth.sessions s join auth.users u on u.id=s.user_id
    join public.committee_admins a on lower(a.email)=lower(u.email) and a.active
    where u.id=auth.uid() and s.id::text=auth.jwt()->>'session_id'
      and lower(u.email)=lower(auth.jwt()->>'email')
  ) then raise insufficient_privilege; end if;
  delete from public.str_card_codes q using public.str_discount_pilot c,auth.users u,
    public.private_access_allowlist p
  where q.token=p_token and q.expires_at>clock_timestamp() and q.holder=c.user_id
    and c.active and u.id=c.user_id and lower(p.email)=lower(u.email) and p.active
    and (not c.requires_admin or exists (select 1 from public.committee_admins a where lower(a.email)=lower(u.email) and a.active))
  returning c.card_number into result;
  return result;
end $$;
revoke all on function public.asturianu_test_scan(uuid) from public,anon;
grant execute on function public.asturianu_test_scan(uuid) to authenticated;
