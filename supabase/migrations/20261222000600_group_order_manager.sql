create or replace function public.dubi_group(p_action text default 'read',p_items jsonb default null,p_revision int default null,p_value text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 g public.dubi_group_trial;
 me uuid:=auth.uid();
 mine text;
 bill int;
 price_list jsonb;
 members jsonb;
 target uuid;
begin
 if not public.can_manage_str_partners() then raise insufficient_privilege;end if;
 select card_number into mine from public.my_str_discount_pilot();
 if mine is null then raise insufficient_privilege;end if;
 select m.menu->'prices' into price_list from public.str_menu_preview m join public.str_partners p on p.id=m.partner_id where p.status='En pruebas' limit 1;
 if price_list is null then raise insufficient_privilege;end if;
 select * into g from public.dubi_group_trial where me=any(allowed) for update;
 if not found then raise insufficient_privilege;end if;
 if p_action <> 'read' then
   if g.closed and p_action<>'reset' then raise exception 'closed';end if;
   if p_action='join' then
     if not g.orders ? me::text then g.orders:=g.orders||jsonb_build_object(me::text,jsonb_build_object('items',null,'amount',0));end if;
   elsif p_action in ('save','confirm') then
     target:=me;
     if p_action='save' then
       select c.user_id into target from public.str_discount_pilot c
       join auth.users u on u.id=c.user_id
       join public.private_access_allowlist p on lower(p.email)=lower(u.email) and p.active
       join public.committee_admins a on lower(a.email)=lower(u.email) and a.active
       where c.card_number=(p_value::jsonb->>'card') and c.active and c.user_id=any(g.allowed)
       and (c.user_id=me or g.owner_id=me);
       if not found then raise insufficient_privilege;end if;
       if coalesce(g.orders->target::text->'items','null'::jsonb) is distinct from (p_value::jsonb->'expected')
       then raise exception 'order_changed';end if;
     elsif p_revision is distinct from g.revision then raise exception 'order_changed';
     end if;
     if not g.orders ? me::text or jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items)<>jsonb_array_length(price_list) then raise exception 'items';end if;
     if exists(select from jsonb_array_elements(p_items) x where jsonb_typeof(x)<>'number' or x::text !~ '^[0-9]{1,2}$') then raise exception 'items';end if;
     select sum((v::text)::int*(price_list->>(idx::int-1))::int) into bill from jsonb_array_elements(p_items) with ordinality as x(v,idx);
     if bill<1200 then raise exception 'minimum';end if;
     g.orders:=g.orders||jsonb_build_object(target::text,jsonb_build_object('items',p_items,'amount',bill,'delegated',target<>me));
   elsif me=g.owner_id and p_revision=g.revision then
     if p_action='close' then
       if exists(select from unnest(g.allowed) as u where coalesce((g.orders->u::text->>'amount')::int,0)<1200) then raise exception 'pending';end if;
       g.closed:=true;
     elsif p_action='payer' then
       select user_id into target from public.str_discount_pilot where card_number=p_value and user_id=any(g.allowed) and g.orders ? user_id::text;
       if not found then raise exception 'payer';end if;
       g.payer:=target;
     elsif p_action='rename' and length(trim(p_value)) between 1 and 60 then g.title:=trim(p_value);
     elsif p_action='reset' and g.closed then g.orders:='{}';g.closed:=false;g.payer:=me;
     else raise exception 'action';end if;
   else raise exception 'refresh';end if;
   update public.dubi_group_trial set orders=g.orders,revision=g.revision+1,closed=g.closed,title=g.title,payer=g.payer where id;
   g.revision:=g.revision+1;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('card',c.card_number,'delegated',coalesce(g.orders->c.user_id::text->'delegated','false'::jsonb),'items',g.orders->c.user_id::text->'items','amount',g.orders->c.user_id::text->'amount','payer',g.payer=c.user_id) order by c.card_number),'[]') into members from public.str_discount_pilot c where g.orders ? c.user_id::text;
 return jsonb_build_object('roster',case when me=g.owner_id then (select jsonb_agg(card_number order by user_id=me desc,card_number) from public.str_discount_pilot where user_id=any(g.allowed) and active) end,'title',g.title,'mine',mine,'owner',me=g.owner_id,'closed',g.closed,'revision',g.revision,'members',members,'size',cardinality(g.allowed));
end $$;
revoke all on function public.dubi_group(text,jsonb,int,text) from public,anon;
grant execute on function public.dubi_group(text,jsonb,int,text) to authenticated;
