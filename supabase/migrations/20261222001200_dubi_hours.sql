create table public.dubi_week (
 singleton boolean primary key default true check(singleton),
 schedule jsonb not null, revision integer not null default 1
);
alter table public.dubi_week enable row level security;
revoke all on public.dubi_week from public,anon,authenticated;
insert into public.dubi_week(schedule)
select jsonb_agg(case when d<=5 then '{"12:30":true,"13:00":true,"13:30":true,"14:00":true,"14:30":true,"15:00":true}'::jsonb else '{}'::jsonb end order by d)
from generate_series(1,7) d;

create function public.dubi_hours(p_revision integer default null,p_day integer default null,p_time text default null,p_action text default 'read')
returns jsonb language plpgsql security definer set search_path='' as $$
declare w public.dubi_week; path text[];
begin
 if public.is_dubi_tester() is not true then raise insufficient_privilege; end if;
 select * into strict w from public.dubi_week for update;
 if p_action <> 'read' then
  if p_revision is distinct from w.revision then raise exception 'stale';end if;
  if p_day is null or p_day not between 0 and 6 or p_time is null or p_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
  or p_action not in ('enable','disable','remove') then raise exception 'invalid_slot';end if;
  path:=array[p_day::text,p_time];
  update public.dubi_week set schedule=case when p_action='remove' then schedule #- path
   else jsonb_set(schedule,path,to_jsonb(p_action='enable')) end,revision=revision+1 returning * into w;
 end if;
 return jsonb_build_object('week',w.schedule,'revision',w.revision);
end $$;

create function public.dubi_slots() returns jsonb language plpgsql security definer set search_path='' as $$
declare local_now timestamp:=clock_timestamp() at time zone 'Europe/Madrid'; result jsonb;
begin
 if public.is_dubi_participant() is not true then raise insufficient_privilege;end if;
 select coalesce(jsonb_agg(jsonb_build_object('date',d,'time',s.key) order by d,s.key),'[]'::jsonb) into result
 from public.dubi_week cross join (select local_now::date+n as d from generate_series(0,7) n) days
 cross join lateral jsonb_each(schedule->(extract(isodow from d)::int-1)) s
 where s.value='true'::jsonb and d+s.key::time>local_now;
 return result;
end $$;
revoke all on function public.dubi_hours(integer,integer,text,text),public.dubi_slots() from public,anon;
grant execute on function public.dubi_hours(integer,integer,text,text),public.dubi_slots() to authenticated;
