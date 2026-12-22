alter table public.str_partners
 drop constraint str_partners_status_check,
 add constraint partner_status check(status in ('Borrador','En pruebas','Activo','Suspendido','Inactivo','Baja')),
 add column pilot boolean not null default false,
 add column revision integer not null default 1,
 add column contact_email text not null default '' check(length(contact_email)<=254 and (contact_email='' or contact_email ~ '^[^@[:space:]]+@[^@[:space:]]+$')),
 add column whatsapp text not null default '' check(whatsapp='' or whatsapp ~ '^[+]?[0-9]{9,15}$'),
 add column logo_webp text not null default '' check(logo_webp='' or (length(logo_webp)<=180000 and logo_webp ~ '^data:image/webp;base64,UklGR[A-Za-z0-9+/]+=*$')),
 add column visibility text not null default 'Interna' check(visibility in ('Interna','Privada','Pública','Ambas')),
 add column promo_type text not null default 'Carné' check(promo_type in ('Carné','Porcentaje','Importe fijo','Precio especial','Fidelización','Otra')),
 add column valid_from date,add column valid_until date,
 add constraint partner_dates check(valid_until>=valid_from),
 add column loyalty boolean not null default false,
 add column stamp_min numeric(9,2) check(stamp_min>=0),
 add column stamp_goal integer check(stamp_goal between 1 and 999),
 add column reward text not null default '' check(length(reward)<=200),
 add constraint loyalty_rules check(not loyalty or (stamp_min is not null and stamp_goal is not null and btrim(reward)<>'')),
 add column individual_orders boolean not null default false,
 add column group_orders boolean not null default false,
 add column delivery_grifols boolean not null default false,
 add column pickup boolean not null default false,
 add column home_delivery boolean not null default false,
 add column delivery_points text not null default '' check(length(delivery_points)<=500),
 add column lead_minutes integer check(lead_minutes between 0 and 10080),
 add column cutoff time,
 add column delivery_min numeric(9,2) check(delivery_min>=0),
 add constraint partner_order_methods check(not (individual_orders or group_orders) or delivery_grifols or pickup or home_delivery),
 add constraint pilot_private check(not pilot or (status='En pruebas' and visibility='Interna'));
create unique index str_one_pilot on public.str_partners(pilot) where pilot;
update public.str_partners p set pilot=true,whatsapp=phone,loyalty=true,promo_type='Fidelización',stamp_min=12,stamp_goal=10,reward='Un menú gratis',individual_orders=true,group_orders=true,
 delivery_grifols=(w.modes->>'grifols')::boolean,pickup=(w.modes->>'pickup')::boolean,home_delivery=(w.modes->>'home')::boolean
 from public.dubi_week w where p.name='Restaurante Asturianu Dubi' and p.status='En pruebas' and exists(select from public.str_menu_preview m where m.partner_id=p.id);
grant insert(contact_email,whatsapp,logo_webp,visibility,promo_type,valid_from,valid_until,loyalty,stamp_min,stamp_goal,reward,individual_orders,group_orders,delivery_grifols,pickup,home_delivery,delivery_points,lead_minutes,cutoff,delivery_min),update(contact_email,whatsapp,logo_webp,visibility,promo_type,valid_from,valid_until,loyalty,stamp_min,stamp_goal,reward,individual_orders,group_orders,delivery_grifols,pickup,home_delivery,delivery_points,lead_minutes,cutoff,delivery_min) on public.str_partners to authenticated;
create function public.partner_revision() returns trigger language plpgsql set search_path='' as $$
begin new.revision:=old.revision+1;return new;end $$;
revoke all on function public.partner_revision() from public,anon,authenticated;
create trigger str_partner_revision before update on public.str_partners for each row execute function public.partner_revision();

-- Limit existing pilot queries to the designated fixture, regardless of other test records.
do $$ declare f record; definition text;
begin
 if not exists(select from public.str_partners where pilot) then raise exception 'Missing Dubi pilot';end if;
 for f in select oid from pg_proc where pronamespace='public'::regnamespace and proname in ('my_str_partner_directory','dubi_room','dubi_service','my_dubi_stamps') loop
  definition:=pg_get_functiondef(f.oid);
  if strpos(definition,'where p.status=''En pruebas''')=0 then raise exception 'Unexpected pilot function';end if;
  execute replace(definition,'where p.status=''En pruebas''','where p.pilot and p.status=''En pruebas''');
 end loop;
end $$;
