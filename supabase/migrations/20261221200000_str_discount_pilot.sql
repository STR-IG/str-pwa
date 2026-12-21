create table public.str_discount_pilot (
 user_id uuid primary key references auth.users(id) on delete cascade,
 card_number text not null unique check (card_number ~ '^[0-9]{4}$'),
 display_name text not null,
 active boolean not null default true
);
alter table public.str_discount_pilot enable row level security;
revoke all on public.str_discount_pilot from public, anon, authenticated;
create function public.my_str_discount_pilot() returns table(card_number text,display_name text)
language sql stable security definer set search_path='' as $$
 select c.card_number,c.display_name from public.str_discount_pilot c
 join auth.users u on u.id=c.user_id
 join public.committee_admins a on lower(a.email)=lower(u.email) and a.active
 where c.user_id=auth.uid() and c.active and lower(u.email)=lower(auth.jwt()->>'email')
 and public.is_current_user_private_access_allowed()
 and exists(select 1 from auth.sessions s where s.user_id=c.user_id and s.id::text=auth.jwt()->>'session_id')
$$;
revoke all on function public.my_str_discount_pilot() from public,anon;
grant execute on function public.my_str_discount_pilot() to authenticated;
