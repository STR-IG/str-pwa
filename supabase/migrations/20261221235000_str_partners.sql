create table public.str_partners(
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(btrim(name)) between 1 and 120),
 category text not null check(length(btrim(category)) between 1 and 60),
 address text not null default '' check(length(address)<=200),
 phone text not null default '' check(length(phone)<=40),
 website text not null default '' check(length(website)<=300 and (website='' or website ~ '^https?://')),
 offer text not null default '' check(length(offer)<=1000),
 conditions text not null default '' check(length(conditions)<=1500),
 status text not null default 'Borrador' check(status in ('Borrador','En pruebas','Inactivo')),
 created_at timestamptz not null default now()
);
create unique index str_partners_location on public.str_partners(lower(btrim(name)),lower(btrim(address)));
alter table public.str_partners enable row level security;
revoke all on public.str_partners from public,anon,authenticated;
grant select,insert(name,category,address,phone,website,offer,conditions,status),
 update(name,category,address,phone,website,offer,conditions,status) on public.str_partners to authenticated;
create function public.can_manage_str_partners() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from auth.sessions s join auth.users u on u.id=s.user_id
 join public.committee_admins a on lower(a.email)=lower(u.email) and a.active
 where u.id=auth.uid() and s.id::text=auth.jwt()->>'session_id' and lower(u.email)=lower(auth.jwt()->>'email'))
$$;
revoke all on function public.can_manage_str_partners() from public,anon;
grant execute on function public.can_manage_str_partners() to authenticated;
create policy manage_str_partners on public.str_partners for all to authenticated
 using ((select public.can_manage_str_partners())) with check ((select public.can_manage_str_partners()));
insert into public.str_partners(name,category,status) values ('Restaurante Asturianu Dubi','Restauración','En pruebas');
