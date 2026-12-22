-- Konta usunięte, zanim delete_my_account zaczęło kasować ślady w Społeczności. Uruchamiać po usuwanie_konta_wpisy.sql i po obejrzeniu wyniku kontrola.sql.
-- Bierze wyłącznie konta z account_deletions_audit, których profil jest już zanonimizowany. Nieodwracalne.
begin;
set local lock_timeout = '5s';
do $z$
declare
  r record;
  ile integer := 0;
begin
  if to_regprocedure('public.usun_slady_spolecznosci(uuid, uuid)') is null then
    raise exception 'zaległości: najpierw usuwanie_konta_wpisy.sql; nic nie zmienione';
  end if;
  for r in
    select distinct a.id as athlete, d.uid
      from public.account_deletions_audit d
      join auth.users u on u.id = d.uid and u.email = 'deleted+' || d.uid::text || '@deleted.invalid'
      left join public.athletes a on a.user_id = d.uid
     where a.id is null or a.full_name = 'Usunięty użytkownik'
  loop
    perform public.usun_slady_spolecznosci(r.athlete, r.uid);
    ile := ile + 1;
  end loop;
  raise notice 'zaległości: sprawdzonych kont %', ile;
end $z$;
commit;
select 'ZALEGŁOŚCI usunięte' as wynik;
