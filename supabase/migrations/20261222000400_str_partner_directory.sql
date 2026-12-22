create function public.my_str_partner_directory() returns table(partner uuid,category text,name text,has_menu boolean)
language sql stable security definer set search_path='' as $$
 select p.id,p.category,p.name,exists(select from public.str_menu_preview m where m.partner_id=p.id)
 from public.str_partners p where p.status='En pruebas' and public.can_manage_str_partners()
 and exists(select from public.my_str_discount_pilot()) order by p.category,p.name
$$;
revoke all on function public.my_str_partner_directory() from public,anon;
grant execute on function public.my_str_partner_directory() to authenticated;
create or replace function public.my_str_menu_preview() returns jsonb language sql stable security definer set search_path='' as $$
 select m.menu || jsonb_build_object('partner',p.partner,'restaurant',p.name)
 from public.my_str_partner_directory() p join public.str_menu_preview m on m.partner_id=p.partner
 order by p.partner limit 1
$$;
