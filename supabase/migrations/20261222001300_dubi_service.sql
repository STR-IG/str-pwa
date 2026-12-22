alter table public.dubi_week add column modes jsonb not null default '{"grifols":true,"pickup":true,"table":false,"home":false}',
 add column hours jsonb not null default '{}';
update public.dubi_week set hours=(select jsonb_object_agg(k||d,case when d<5 then '[["12:30","15:00"]]'::jsonb else '[]'::jsonb end)
 from generate_series(0,6) d cross join unnest(array['open','lunch']) k);

create function public.dubi_service(p_action text default 'read',p_key text default null,p_value jsonb default null,p_revision integer default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare w public.dubi_week; entry jsonb; names jsonb; reader boolean:=public.is_dubi_tester() is true;
begin
 if not reader and (p_action is distinct from 'read' or public.is_dubi_participant() is not true) then raise insufficient_privilege;end if;
 select m.menu->'dishes' into strict names from public.str_menu_preview m join public.str_partners p on p.id=m.partner_id where p.status='En pruebas' limit 1;
 if p_action='read' then
  select * into strict w from public.dubi_week;
 else
  select * into strict w from public.dubi_week for update;
  if p_revision is distinct from w.revision then raise exception 'stale';end if;
  if p_action='mode' and w.modes ? p_key and jsonb_typeof(p_value)='boolean' then
   w.modes:=jsonb_set(w.modes,array[p_key],p_value);
  elsif p_action='day' and p_key ~ '^(open|lunch|pickup|table|home|dish[0-9]{1,3}_)[0-6]$' then
   if p_key like 'dish%' and substring(p_key from '[0-9]+')::int>=jsonb_array_length(names) then raise exception 'invalid_offer';end if;
   if p_value is null and p_key !~ '^(open|lunch)' then w.hours:=w.hours-p_key;
   else
    if jsonb_typeof(p_value) is distinct from 'array' or jsonb_array_length(p_value)>24 then raise exception 'invalid_hours';end if;
    for entry in select value from jsonb_array_elements(p_value) loop
     if jsonb_typeof(entry)<>'array' or jsonb_array_length(entry)<>2 or
      coalesce(entry->>0,'') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or
      coalesce(entry->>1,'') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or entry->>0 > entry->>1 then raise exception 'invalid_hours';end if;
    end loop;
    w.hours:=jsonb_set(w.hours,array[p_key],p_value);
   end if;
  else raise exception 'invalid_action';end if;
  update public.dubi_week set modes=w.modes,hours=w.hours,revision=revision+1 returning * into w;
 end if;
 return jsonb_build_object('modes',w.modes,'hours',w.hours,'week',w.schedule,'revision',w.revision,'names',names,'now',to_char(clock_timestamp() at time zone 'Europe/Madrid','YYYY-MM-DD"T"HH24:MI'));
end $$;
revoke all on function public.dubi_service(text,text,jsonb,integer) from public,anon;
grant execute on function public.dubi_service(text,text,jsonb,integer) to authenticated;
revoke execute on function public.dubi_slots() from authenticated;
