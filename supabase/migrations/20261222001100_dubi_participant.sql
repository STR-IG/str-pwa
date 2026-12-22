create function public.is_dubi_participant() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.dubi_group_trial where auth.uid()=any(allowed))
 and exists(select from public.my_str_discount_pilot())
$$;
revoke all on function public.is_dubi_participant() from public,anon;
grant execute on function public.is_dubi_participant() to authenticated;
create or replace function public.my_dubi_stamps() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('number',c.card_number,'stamps',b.stamps)
 from public.dubi_test_balance b
 cross join public.my_str_discount_pilot() c
 where b.holder=auth.uid() and public.is_dubi_participant()
 and exists(select from public.str_menu_preview m join public.str_partners p on p.id=m.partner_id where p.status='En pruebas')
$$;
revoke all on function public.my_dubi_stamps() from public,anon;
grant execute on function public.my_dubi_stamps() to authenticated;

create or replace function public.my_str_partner_directory() returns table(partner uuid,category text,name text,has_menu boolean)
language sql stable security definer set search_path='' as $$
 select p.id,p.category,p.name,exists(select from public.str_menu_preview m where m.partner_id=p.id)
 from public.str_partners p where p.status='En pruebas' and public.is_dubi_participant()
 and exists(select from public.my_str_discount_pilot()) order by p.category,p.name
$$;
revoke all on function public.my_str_partner_directory() from public,anon;
grant execute on function public.my_str_partner_directory() to authenticated;
create or replace function public.my_str_menu_preview() returns jsonb language sql stable security definer set search_path='' as $$
 select m.menu || jsonb_build_object('partner',p.partner,'restaurant',p.name)
 from public.my_str_partner_directory() p join public.str_menu_preview m on m.partner_id=p.partner
 order by p.partner limit 1
$$;

create or replace function public.dubi_room(p_room uuid,p_action text default 'read',p_items jsonb default null,p_revision int default null,p_value text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 g public.dubi_named_group;
 me uuid:=auth.uid();
 mine text;
 bill int;
 price_list jsonb;
 members jsonb;
 target uuid;
begin
 if not public.is_dubi_participant() then raise insufficient_privilege;end if;
 select card_number into mine from public.my_str_discount_pilot();
 if mine is null then raise insufficient_privilege;end if;
 select m.menu->'prices' into price_list from public.str_menu_preview m join public.str_partners p on p.id=m.partner_id where p.status='En pruebas' limit 1;
 if price_list is null then raise insufficient_privilege;end if;
 if not exists(select from public.dubi_group_trial where me=any(allowed)) then raise insufficient_privilege;end if;
 if p_action='list' then
 return jsonb_build_object('rooms',(select coalesce(jsonb_agg(jsonb_build_object('room',room_id,'title',title,'invited',me=any(invited),'owner',owner_id=me,'closed',closed,'pending',not delivered and orders->me::text->>'state'='pending') order by title),'[]') from public.dubi_named_group where me=any(allowed) or me=any(invited)));
 end if;
 if p_action in ('create','rename') then
 p_value:=trim(regexp_replace(p_value,'[[:space:]]+',' ','g'));
 if p_value is null or length(p_value) not between 1 and 60 then raise exception 'invalid_title';end if;
 end if;
 if p_action='create' then
 insert into public.dubi_named_group(allowed,owner_id,payer,title) select array[me],me,me,p_value from public.dubi_group_trial where me=any(allowed) returning room_id into p_room;
 p_action:='join';
 end if;
 if p_action in ('enter','decline') then
 update public.dubi_named_group set invited=array_remove(invited,me),revision=revision+1,
 allowed=case when p_action='enter' then array_append(allowed,me) else allowed end
 where room_id=p_room and me=any(invited) and not closed;
 if not found then raise exception 'invite_missing';end if;
 if p_action='decline' then return '{"declined":true}'::jsonb;end if;
 p_action:='join';
 end if;
 select * into g from public.dubi_named_group where room_id=p_room and me=any(allowed) for update;
 if not found then raise insufficient_privilege;end if;
 if p_action <> 'read' then
   if p_action in ('accept','reject') then
     if g.delivered or p_value is null or g.orders->me::text->>'request' is distinct from p_value
       or g.orders->me::text->>'state'<>'pending' then raise exception 'order_changed';end if;
     g.orders:=jsonb_set(g.orders,array[me::text,'state'],to_jsonb(case when p_action='accept' then 'accepted'::text else 'rejected'::text end));
   elsif g.closed and p_action<>'reset' then raise exception 'closed';
   elsif p_action='join' then
     if not g.orders ? me::text then g.orders:=g.orders||jsonb_build_object(me::text,jsonb_build_object('items',null,'amount',0));end if;
   elsif p_action in ('save','confirm') then
     target:=me;
     if p_action='save' then
       select c.user_id into target from public.str_discount_pilot c
       join auth.users u on u.id=c.user_id
       join public.private_access_allowlist p on lower(p.email)=lower(u.email) and p.active

       where (not c.requires_admin or exists(select from public.committee_admins a where lower(a.email)=lower(u.email) and a.active)) and c.card_number=(p_value::jsonb->>'card') and c.active and c.user_id=any(g.allowed)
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
     g.orders:=g.orders||jsonb_build_object(target::text,jsonb_build_object('items',p_items,'amount',bill,'delegated',target<>me,'state','pending','request',gen_random_uuid()));
   elsif me=g.owner_id and p_revision=g.revision then
     if p_action='invite' then
       delete from public.str_card_codes q using public.str_discount_pilot c,auth.users u,
       public.private_access_allowlist p,public.dubi_group_trial t
       where q.token=p_value::uuid and q.expires_at>clock_timestamp() and q.holder=c.user_id
       and q.holder=any(t.allowed) and c.active and u.id=c.user_id and lower(p.email)=lower(u.email) and p.active
       and (not c.requires_admin or exists(select from public.committee_admins a where lower(a.email)=lower(u.email) and a.active)) returning q.holder into target;
       if not found then raise exception 'invalid_pass';end if;
       if target=any(g.allowed) or target=any(g.invited) then raise exception 'already_added';end if;
       g.invited:=array_append(g.invited,target);
     elsif p_action='withdraw' then g.invited:='{}';
     elsif p_action='cancel' then g.orders:='{}';
     elsif p_action='close' then
       if cardinality(g.allowed)<2 or cardinality(g.invited)>0 then raise exception 'pending';end if;
       if exists(select from unnest(g.allowed) as u where coalesce((g.orders->u::text->>'amount')::int,0)<1200) then raise exception 'pending';end if;
       g.closed:=true;
     elsif p_action='rename' and length(trim(p_value)) between 1 and 60 then g.title:=trim(p_value);
     elsif p_action='reset' and g.closed then g.orders:='{}';g.closed:=false;g.payer:=me;g.delivered:=false;
     else raise exception 'action';end if;
   else raise exception 'refresh';end if;
   update public.dubi_named_group set invited=g.invited,delivered=g.delivered,group_token=case when p_action='reset' then null else group_token end,scan_ticket=case when p_action='reset' then null else scan_ticket end,orders=g.orders,revision=g.revision+1,closed=g.closed,title=g.title,payer=g.payer where room_id=g.room_id;
   g.revision:=g.revision+1;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('card',c.card_number,'state',g.orders->c.user_id::text->>'state','delegated',coalesce(g.orders->c.user_id::text->'delegated','false'::jsonb),'items',g.orders->c.user_id::text->'items','amount',g.orders->c.user_id::text->'amount','payer',g.payer=c.user_id) order by c.card_number),'[]') into members from public.str_discount_pilot c where g.orders ? c.user_id::text;
 return jsonb_build_object('room',g.room_id,'waiting',cardinality(g.invited),'delivered',g.delivered,'request',g.orders->me::text->>'request','creator',(select card_number from public.str_discount_pilot where user_id=g.owner_id),'roster',case when me=g.owner_id then (select jsonb_agg(card_number order by user_id=me desc,card_number) from public.str_discount_pilot where user_id=any(g.allowed) and active) end,'title',g.title,'mine',mine,'owner',me=g.owner_id,'closed',g.closed,'revision',g.revision,'members',members,'size',cardinality(g.allowed));
end $$;
revoke all on function public.dubi_room(uuid,text,jsonb,int,text) from public,anon;
grant execute on function public.dubi_room(uuid,text,jsonb,int,text) to authenticated;


create or replace function public.dubi_invite() returns boolean language sql stable security definer set search_path='' as $$
 select public.is_dubi_participant() and exists(select from public.my_str_discount_pilot())
 and exists(select from public.dubi_named_group where auth.uid()=any(invited) or not delivered and orders->auth.uid()::text->>'state'='pending')
$$;

create or replace function public.dubi_room_pickup(p_room uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare t uuid;
begin
 if not public.is_dubi_participant() or not exists(select from public.my_str_discount_pilot()) then raise insufficient_privilege;end if;
 update public.dubi_named_group set group_token=gen_random_uuid(),expires_at=clock_timestamp()+interval '30 seconds'
 where room_id=p_room and owner_id=auth.uid() and (scan_ticket is null or expires_at<=clock_timestamp()) and closed and not delivered returning group_token into t;
 return t;
end $$;
create or replace function public.dubi_scan_group(p_token uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare g public.dubi_named_group;
begin
 if not public.is_dubi_tester() then raise insufficient_privilege;end if;
 update public.dubi_named_group set group_token=null,scan_ticket=gen_random_uuid(),scanner=auth.uid(),
 scan_session=(auth.jwt()->>'session_id')::uuid,expires_at=clock_timestamp()+interval '60 seconds'
 where group_token=p_token and expires_at>clock_timestamp() and closed and not delivered
 returning * into g;
 if not found then return null;end if;
 return jsonb_build_object('ticket',g.scan_ticket,'number',(select card_number from public.str_discount_pilot where user_id=g.owner_id));
end $$;
create or replace function public.dubi_deliver(p_ticket uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare g public.dubi_named_group;
begin
 if not public.is_dubi_tester() then raise insufficient_privilege; end if;
 update public.dubi_named_group set delivered=true,revision=revision+1,scan_ticket=null,group_token=null
 where scan_ticket=p_ticket and scanner=auth.uid() and scan_session::text=auth.jwt()->>'session_id'
 and expires_at>clock_timestamp() and closed and not delivered
 and exists(select from public.str_discount_pilot c join auth.users u on u.id=c.user_id
 join public.private_access_allowlist p on lower(u.email)=lower(p.email) and p.active

 where (not c.requires_admin or exists(select from public.committee_admins a where lower(a.email)=lower(u.email) and a.active)) and c.user_id=owner_id and c.active)
 returning * into g;
 if not found then return false;end if;
 update public.dubi_test_balance b set stamps=stamps+1
 from public.str_discount_pilot c join auth.users u on u.id=c.user_id
 join public.private_access_allowlist p on lower(u.email)=lower(p.email) and p.active

 where (not c.requires_admin or exists(select from public.committee_admins a where lower(a.email)=lower(u.email) and a.active)) and b.holder=any(g.allowed) and c.active and c.user_id=b.holder
 and g.orders->b.holder::text->>'state'='accepted' and (g.orders->b.holder::text->>'amount')::int>=1200;
 return true;
end $$;
revoke all on function public.dubi_invite(),public.dubi_room_pickup(uuid),public.dubi_scan_group(uuid),public.dubi_deliver(uuid) from public,anon;
grant execute on function public.dubi_invite(),public.dubi_room_pickup(uuid),public.dubi_scan_group(uuid),public.dubi_deliver(uuid) to authenticated;
