create or replace function public.my_str_menu_preview() returns jsonb language sql stable security definer set search_path='' as $$
 select m.menu from public.str_menu_preview m join public.str_partners p on p.id=m.partner_id
 where p.status='En pruebas' and public.can_manage_str_partners()
 and exists(select from public.my_str_discount_pilot()) limit 1
$$;
