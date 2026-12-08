-- 20261256_wpisy_zdjecia_e2.sql — paczka E2 „Wpisy”: zdejmowanie zdjęcia przez admina i sprzątanie kubełka wpisy-zdjecia (baza pod EF z E2).
--
-- 1. wpis_zdjecie_zdejmij(id wpisu): „zdejmij zdjęcie” po zgłoszeniu. Tylko Filip (SQL jako właściciel; bez uprawnień dla anon, authenticated
--    i service_role). Wpis zostaje, ścieżka = null, status 'odrzucone', ocenił 'admin'; plik trafia do kolejki wyzwalaczem z 20261254.
-- 2. wpisy_zdjecia_osierocone(): pliki w kubełku starsze niż 1 h, których nie wskazuje żaden wpis (np. EF padła między zapisem pliku
--    a wpisem), idą do kolejki jako 'osierocony'. Godzina zapasu, żeby nie złapać pliku, do którego wpis właśnie powstaje.
-- 3. cron 'wpisy-zdjecia-sprzatanie' co 15 min: najpierw wpisy_zdjecia_osierocone(), potem EF wpisy-zdjecia-sprzatanie (Storage API kasuje
--    pliki z kolejki; SQL nie może, storage.protect_delete). Sekret x-push-secret z Vault (push_hook_secret), jak miesiac-cron.
--    Przed wdrożeniem EF wywołanie kończy się 404 bez skutków (kolejka czeka).
-- Test po skutku (wycofana transakcja): tools/wpisy-e2-test.sh (przed wdrożeniem z WE2_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-wpisy-e2/supabase/migrations/20261256_wpisy_zdjecia_e2.sql" ; echo "kod: $?"
-- Wycofanie: 20261256_WYCOFANIE_wpisy_zdjecia_e2.sql.

begin;

do $$
begin
  if to_regclass('public.pliki_do_usuniecia') is null or to_regprocedure('public.wpis_zdjecie_widoczne(text)') is null
     or not exists (select 1 from storage.buckets where id = 'wpisy-zdjecia') then
    raise exception '20261256: brak obiektów z 20261254 (E1); nic nie zmienione';
  end if;
  if not exists (select 1 from vault.secrets where name = 'push_hook_secret') then
    raise exception '20261256: brak sekretu push_hook_secret w Vault; nic nie zmienione';
  end if;
end $$;

create or replace function public.wpis_zdjecie_zdejmij(p_wpis_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_sciezka text; v_jest boolean;
begin
  select true, w.zdjecie_sciezka into v_jest, v_sciezka from public.wpisy w where w.id = p_wpis_id for update;
  if v_jest is null then
    raise exception 'WPIS_NIE_ISTNIEJE: nie ma wpisu o tym id';
  end if;
  if v_sciezka is null then
    raise exception 'WPIS_BEZ_ZDJECIA: ten wpis nie ma zdjęcia do zdjęcia';
  end if;
  update public.wpisy
     set zdjecie_sciezka = null, zdjecie_status = 'odrzucone', zdjecie_ocenil = 'admin', zdjecie_ocena_at = now()
   where id = p_wpis_id;
  return jsonb_build_object('wpis_id', p_wpis_id, 'zdjecie_zdjete', true, 'plik_w_kolejce', exists (
    select 1 from public.pliki_do_usuniecia q where q.kubelek = 'wpisy-zdjecia' and q.sciezka = v_sciezka));
end $$;
comment on function public.wpis_zdjecie_zdejmij(uuid) is 'Wpisy E2 (20261256): admin zdejmuje zdjęcie z wpisu (wpis zostaje). Tylko SQL właściciela.';

create or replace function public.wpisy_zdjecia_osierocone()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare v_ile integer;
begin
  insert into public.pliki_do_usuniecia (kubelek, sciezka, powod)
  select 'wpisy-zdjecia', o.name, 'osierocony'
    from storage.objects o
   where o.bucket_id = 'wpisy-zdjecia'
     and o.created_at < now() - interval '1 hour'
     and not exists (select 1 from public.wpisy w where w.zdjecie_sciezka = o.name)
  on conflict (kubelek, sciezka) do nothing;
  get diagnostics v_ile = row_count;
  return v_ile;
end $$;
comment on function public.wpisy_zdjecia_osierocone() is 'Wpisy E2 (20261256): pliki kubełka wpisy-zdjecia bez wpisu, starsze niż 1 h, do kolejki pliki_do_usuniecia. Woła cron.';

revoke all on function public.wpis_zdjecie_zdejmij(uuid) from public, anon, authenticated, service_role;
revoke all on function public.wpisy_zdjecia_osierocone() from public, anon, authenticated, service_role;

select cron.schedule('wpisy-zdjecia-sprzatanie', '*/15 * * * *', $job$
  select public.wpisy_zdjecia_osierocone();
  select net.http_post(
    url     := 'https://afqojgkaveykxbltxzwm.supabase.co/functions/v1/wpisy-zdjecia-sprzatanie',
    headers := jsonb_build_object('Content-Type','application/json',
               'x-push-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'push_hook_secret')),
    body    := '{}'::jsonb,
    timeout_milliseconds := 30000);
$job$);

do $$
declare f text; r text;
begin
  foreach f in array array['public.wpis_zdjecie_zdejmij(uuid)', 'public.wpisy_zdjecia_osierocone()'] loop
    foreach r in array array['anon', 'authenticated', 'service_role'] loop
      if has_function_privilege(r, f, 'EXECUTE') then raise exception 'wpisy E2: % wykonywalna przez %', f, r; end if;
    end loop;
    if not (select p.prosecdef and 'search_path=""' = any (coalesce(p.proconfig, array[]::text[])) from pg_proc p where p.oid = f::regprocedure) then
      raise exception 'wpisy E2: % bez security definer albo search_path', f;
    end if;
  end loop;
  if (select count(*) from cron.job where jobname = 'wpisy-zdjecia-sprzatanie' and schedule = '*/15 * * * *') <> 1 then
    raise exception 'wpisy E2: brak crona wpisy-zdjecia-sprzatanie';
  end if;
end $$;

select 'wpisy E2: wpis_zdjecie_zdejmij (tylko właściciel), wpisy_zdjecia_osierocone, cron wpisy-zdjecia-sprzatanie co 15 min' as komunikat;
commit;
