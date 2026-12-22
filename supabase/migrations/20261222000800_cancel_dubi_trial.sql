create function public.cancel_dubi_trial(p_revision integer)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not public.can_manage_str_partners() or not exists(select from public.my_str_discount_pilot()) then
   raise insufficient_privilege;
 end if;
 update public.dubi_group_trial
 set orders='{}'::jsonb,revision=revision+1,group_token=null,scan_ticket=null,
     scanner=null,scan_session=null,expires_at=null,payer=owner_id
 where owner_id=auth.uid() and revision=p_revision and not closed and not delivered and orders<>'{}'::jsonb;
 if not found then raise exception 'order_changed';end if;
 return public.dubi_group();
end $$;
revoke all on function public.cancel_dubi_trial(integer) from public,anon;
grant execute on function public.cancel_dubi_trial(integer) to authenticated;
