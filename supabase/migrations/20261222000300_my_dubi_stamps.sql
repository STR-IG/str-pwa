create function public.my_dubi_stamps() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('number',c.card_number,'stamps',b.stamps)
 from public.dubi_test_balance b
 cross join public.my_str_discount_pilot() c
 where b.holder=auth.uid() and public.can_manage_str_partners()
 and exists(select from public.str_menu_preview m join public.str_partners p on p.id=m.partner_id where p.status='En pruebas')
$$;
revoke all on function public.my_dubi_stamps() from public,anon;
grant execute on function public.my_dubi_stamps() to authenticated;
