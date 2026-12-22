create table public.str_menu_preview(
 partner_id uuid primary key references public.str_partners(id) on delete cascade,
 menu jsonb not null
);
alter table public.str_menu_preview enable row level security;
revoke all on public.str_menu_preview from public,anon,authenticated;
create function public.my_str_menu_preview() returns jsonb language sql stable security definer set search_path='' as $$
 select m.menu from public.str_menu_preview m join public.str_partners p on p.id=m.partner_id
 where p.status='En pruebas' and exists(select from public.my_str_discount_pilot()) limit 1
$$;
revoke all on function public.my_str_menu_preview() from public,anon;
grant execute on function public.my_str_menu_preview() to authenticated;
