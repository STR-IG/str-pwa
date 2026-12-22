create function public.str_public_offers()
returns table(partner uuid,category text,name text,logo_webp text,address text,phone text,website text,offer text,conditions text,valid_until date)
language sql stable security definer set search_path='' as $$
 select p.id,btrim(p.category),p.name,p.logo_webp,p.address,p.phone,p.website,p.offer,p.conditions,p.valid_until
 from public.str_partners p
 where not p.pilot and p.status='Activo' and p.visibility in ('Pública','Ambas')
 and btrim(p.offer)<>''
 and coalesce(p.valid_from,'-infinity'::date)<=(now() at time zone 'Europe/Madrid')::date
 and coalesce(p.valid_until,'infinity'::date)>=(now() at time zone 'Europe/Madrid')::date
 order by lower(p.category),lower(p.name)
$$;
revoke all on function public.str_public_offers() from public,anon;
grant execute on function public.str_public_offers() to anon,authenticated;
