-- 20261269_przepisy_zdjecia_kolejka.sql: kolejka zdjęć przepisów (paczka 585, blizna 585).
-- Praca w tle w generate-recipe (waitUntil) nie dochodziła do końca: przepis "Pierogi ruskie" 10.12 nie dostał zdjęcia, w logach brak jakiejkolwiek linii o zdjęciu.
-- Zamiast tego: pg_cron co 2 minuty woła EF zdjecia-przepisow-kolejka, ale TYLKO gdy jest przepis do obsłużenia (warunek w SQL: zdjecia_kolejka_jest_praca()),
-- a EF bierze po jednym przepisie przez zdjecia_kolejka_zajmij() (najstarszy bez zdjęcia, blokada FOR UPDATE SKIP LOCKED + okno 10 minut, maks. 3 próby, dzienny limit 40 prób).
-- 1) recipes: zdjecie_proby smallint (liczba podjętych prób), zdjecie_proba_at (ostatnia próba = blokada przed podwójnym przetwarzaniem), zdjecie_blad (powód ostatniej porażki, do odczytu bez logów EF).
-- 2) public.przepisy_zdjecia_licznik (dzien, proby): dzienny licznik prób, RLS bez polityk, bez uprawnień dla ról API (dostęp tylko z funkcji security definer).
-- 3) funkcje zdjecia_kolejka_zajmij() (tylko service_role, czyli EF) i zdjecia_kolejka_jest_praca() (nikt, wywołuje ją tylko cron), security definer, search_path pusty.
-- 4) cron 'zdjecia-przepisow-kolejka' */2, sekret x-push-secret z Vault (push_hook_secret) jak wpisy-zdjecia-sprzatanie.
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-zdjecia-przepisow/supabase/migrations/20261269_przepisy_zdjecia_kolejka.sql"
begin;

do $$
begin
  if to_regclass('public.recipes') is null or to_regclass('cron.job') is null or to_regclass('vault.decrypted_secrets') is null or not exists (select 1 from pg_namespace n where n.nspname = 'net') then
    raise exception '20261269: brak public.recipes, pg_cron, vault albo pg_net; nic nie zmienione';
  end if;
  if not exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'recipes' and c.column_name = 'zdjecie_sciezka') then
    raise exception '20261269: brak recipes.zdjecie_sciezka (najpierw 20261266); nic nie zmienione';
  end if;
  if not exists (select 1 from vault.secrets s where s.name = 'push_hook_secret') then
    raise exception '20261269: brak sekretu push_hook_secret w Vault; nic nie zmienione';
  end if;
end $$;

alter table public.recipes add column if not exists zdjecie_proby smallint not null default 0;
alter table public.recipes add column if not exists zdjecie_proba_at timestamptz;
alter table public.recipes add column if not exists zdjecie_blad text;

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.recipes'::regclass and conname = 'recipes_zdjecie_blad_ck') then
    alter table public.recipes add constraint recipes_zdjecie_blad_ck check (zdjecie_blad is null or char_length(zdjecie_blad) <= 300);
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.recipes'::regclass and conname = 'recipes_zdjecie_proby_ck') then
    alter table public.recipes add constraint recipes_zdjecie_proby_ck check (zdjecie_proby between 0 and 3);
  end if;
end $$;

create table if not exists public.przepisy_zdjecia_licznik (
  dzien date primary key,
  proby int not null default 0 check (proby >= 0)
);
alter table public.przepisy_zdjecia_licznik enable row level security;
revoke all on table public.przepisy_zdjecia_licznik from public, anon, authenticated, service_role;

create or replace function public.zdjecia_kolejka_zajmij()
returns table (id uuid, title text, description text, ingredients jsonb)
language plpgsql security definer set search_path = ''
as $f$
declare
  v_dzis date := (now() at time zone 'utc')::date;
  v_n int;
  v_id uuid;
begin
  insert into public.przepisy_zdjecia_licznik (dzien, proby) values (v_dzis, 0) on conflict (dzien) do nothing;
  select l.proby into v_n from public.przepisy_zdjecia_licznik l where l.dzien = v_dzis for update;
  if v_n >= 40 then return; end if;
  select r.id into v_id from public.recipes r
   where r.zdjecie_sciezka is null and r.zdjecie_proby < 3
     and (r.zdjecie_proba_at is null or r.zdjecie_proba_at < now() - interval '10 minutes')
   order by r.created_at, r.id
   limit 1 for update skip locked;
  if v_id is null then return; end if;
  update public.recipes set zdjecie_proby = zdjecie_proby + 1, zdjecie_proba_at = now() where recipes.id = v_id;
  update public.przepisy_zdjecia_licznik set proby = proby + 1 where dzien = v_dzis;
  return query select r.id, r.title, r.description, r.ingredients from public.recipes r where r.id = v_id;
end
$f$;

create or replace function public.zdjecia_kolejka_jest_praca()
returns boolean
language sql stable security definer set search_path = ''
as $f$
  select coalesce((select l.proby from public.przepisy_zdjecia_licznik l where l.dzien = (now() at time zone 'utc')::date), 0) < 40
     and exists (select 1 from public.recipes r
                  where r.zdjecie_sciezka is null and r.zdjecie_proby < 3
                    and (r.zdjecie_proba_at is null or r.zdjecie_proba_at < now() - interval '10 minutes'));
$f$;

revoke all on function public.zdjecia_kolejka_zajmij() from public, anon, authenticated;
revoke all on function public.zdjecia_kolejka_jest_praca() from public, anon, authenticated, service_role;
grant execute on function public.zdjecia_kolejka_zajmij() to service_role;

select cron.schedule('zdjecia-przepisow-kolejka', '*/2 * * * *', $job$
  select net.http_post(
    url     := 'https://afqojgkaveykxbltxzwm.supabase.co/functions/v1/zdjecia-przepisow-kolejka',
    headers := jsonb_build_object('Content-Type','application/json',
               'x-push-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'push_hook_secret')),
    body    := '{}'::jsonb,
    timeout_milliseconds := 150000)
  where public.zdjecia_kolejka_jest_praca();
$job$);

do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated'] loop
    if has_function_privilege(r, 'public.zdjecia_kolejka_zajmij()', 'EXECUTE') then raise exception '20261269: zdjecia_kolejka_zajmij wykonywalna przez %', r; end if;
    if has_function_privilege(r, 'public.zdjecia_kolejka_jest_praca()', 'EXECUTE') then raise exception '20261269: zdjecia_kolejka_jest_praca wykonywalna przez %', r; end if;
    if has_table_privilege(r, 'public.przepisy_zdjecia_licznik', 'SELECT') then raise exception '20261269: licznik czytelny dla %', r; end if;
  end loop;
  if not has_function_privilege('service_role', 'public.zdjecia_kolejka_zajmij()', 'EXECUTE') then raise exception '20261269: service_role nie wywoła zdjecia_kolejka_zajmij'; end if;
  if has_function_privilege('service_role', 'public.zdjecia_kolejka_jest_praca()', 'EXECUTE') then raise exception '20261269: zdjecia_kolejka_jest_praca wykonywalna przez service_role'; end if;
  if (select count(*) from cron.job where jobname = 'zdjecia-przepisow-kolejka' and schedule = '*/2 * * * *' and command like '%zdjecia_kolejka_jest_praca%') <> 1 then
    raise exception '20261269: brak crona zdjecia-przepisow-kolejka';
  end if;
end $$;

notify pgrst, 'reload schema';

commit;
