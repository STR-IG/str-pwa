create table public.dubi_test_reader(
 uid uuid primary key references auth.users on delete cascade,
 login text not null, active boolean not null default true,
 pending uuid references public.str_discount_pilot(user_id) on delete set null,
 ticket uuid, until_at timestamptz, sid uuid
);
create table public.dubi_test_balance(
 holder uuid primary key references public.str_discount_pilot(user_id) on delete cascade,
 stamps integer not null default 0 check(stamps>=0)
);
alter table public.dubi_test_reader enable row level security;
alter table public.dubi_test_balance enable row level security;
revoke all on public.dubi_test_reader,public.dubi_test_balance from public,anon,authenticated;

create function public.is_dubi_tester() returns boolean language sql stable security definer set search_path='' as $$
 select public.is_current_user_private_access_allowed() and exists(
 select from public.dubi_test_reader r join auth.users u on u.id=r.uid
 join auth.sessions s on s.user_id=r.uid
 where r.active and r.uid=auth.uid() and s.id::text=auth.jwt()->>'session_id'
 and r.login=lower(u.email) and r.login=lower(auth.jwt()->>'email')
 and u.email_confirmed_at is not null and coalesce(u.banned_until<=now(),true))
$$;

create function public.dubi_demo_scan(p_token uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare h uuid; n text; t uuid:=gen_random_uuid();
begin
 if not public.is_dubi_tester() then raise insufficient_privilege; end if;
 delete from public.str_card_codes q using public.str_discount_pilot c,auth.users u,
 public.private_access_allowlist p, public.dubi_test_balance b
 where q.token=p_token and q.expires_at>clock_timestamp() and q.holder=c.user_id
 and c.active and b.holder=c.user_id and u.id=c.user_id and lower(p.email)=lower(u.email) and p.active
 and (not c.requires_admin or exists(select from public.committee_admins a where lower(a.email)=lower(u.email) and a.active))
 returning c.user_id,c.card_number into h,n;
 if not found then return null; end if;
 update public.dubi_test_reader set pending=h,ticket=t,until_at=clock_timestamp()+interval '60 seconds',
 sid=(auth.jwt()->>'session_id')::uuid where uid=auth.uid();
 return jsonb_build_object('number',n,'ticket',t);
end $$;

create function public.dubi_demo_action(p_ticket uuid,p_action text) returns boolean language plpgsql security definer set search_path='' as $$
declare h uuid;
begin
 if not public.is_dubi_tester() then raise insufficient_privilege; end if;
 update public.dubi_test_reader r set ticket=null
 where r.uid=auth.uid() and r.ticket=p_ticket and r.sid::text=auth.jwt()->>'session_id'
 and r.until_at>clock_timestamp() and r.active returning pending into h;
 if h is null then return false; end if;
 update public.dubi_test_balance b set stamps=stamps+case when p_action='stamp' then 1 else -10 end
 from public.str_discount_pilot c,auth.users u,public.private_access_allowlist p
 where b.holder=h and c.user_id=h and c.active and u.id=h and lower(p.email)=lower(u.email) and p.active
 and (not c.requires_admin or exists(select from public.committee_admins a where lower(a.email)=lower(u.email) and a.active))
 and (p_action='stamp' or (p_action='redeem' and stamps>=10));
 return found;
end $$;
revoke all on function public.is_dubi_tester(),public.dubi_demo_scan(uuid),public.dubi_demo_action(uuid,text) from public,anon;
grant execute on function public.is_dubi_tester(),public.dubi_demo_scan(uuid),public.dubi_demo_action(uuid,text) to authenticated;
