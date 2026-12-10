-- Jedzenie, cel bez deficytu: test migracji 20261259 (runner: tools/jedzenie-cel-test.sh), jedna transakcja, zawsze wycofana.
create or replace function pg_temp.zakladam(p_ok boolean, p_opis text) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception 'FAIL %', p_opis; end if;
  perform set_config('test.n', (coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1)::text, true);
end $f$;
create or replace function pg_temp.wlasciciel(p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  begin execute p_sql; w := 'ok';
  exception when others then w := 'ERR ' || sqlstate; end;
  return w;
end $f$;
create or replace function pg_temp.jako_anon(p_sql text) returns text language plpgsql as $f$
declare w text;
begin
  execute 'set local role anon';
  begin execute p_sql into w; w := coalesce(w, 'NULL');
  exception when others then w := 'ERR ' || sqlstate; end;
  execute 'reset role';
  return w;
end $f$;

do $T$
declare
  v_uid uuid; w text; n_def integer; n_kopia integer; n_maint integer; v_wycofane boolean := current_setting('test.wycofane', true) = '1';
begin
  if to_regclass('public.nutrition_profiles_cel_deficyt_kopia') is null and not v_wycofane then
    raise exception 'FAIL 0: brak tabeli kopii (bez wdrożenia: JCEL_Z_MIGRACJA=1)';
  end if;
  select u.id into v_uid from auth.users u where not exists (select 1 from public.nutrition_profiles p where p.athlete_id = u.id) limit 1;
  if v_uid is null then raise exception 'FAIL 0: brak konta bez profilu do wstawień testowych'; end if;

  if v_wycofane then
    /* po wycofaniu CHECK musi znów przyjmować deficit: asercja poniżej ma wtedy paść na FAIL 0 */
    w := pg_temp.wlasciciel(format($q$insert into public.nutrition_profiles (athlete_id, goal) values (%L, 'deficit')$q$, v_uid));
    if w = 'ok' then raise exception 'FAIL 0: po wycofaniu baza znów przyjmuje deficit (oczekiwane po wycofaniu); kopia usunięta: %, deficit przywrócony kontom: %', to_regclass('public.nutrition_profiles_cel_deficyt_kopia') is null, (select count(*) from public.nutrition_profiles where goal = 'deficit') - (case when w = 'ok' then 1 else 0 end); end if;
  end if;

  select count(*) into n_def from public.nutrition_profiles where goal = 'deficit';
  perform pg_temp.zakladam(n_def = 0, 'po migracji nikt nie ma celu deficit');
  select count(*) into n_kopia from public.nutrition_profiles_cel_deficyt_kopia;
  select count(*) into n_maint from public.nutrition_profiles where goal = 'maintain';
  /* porównanie z licznikiem sprzed migracji ma sens tylko wtedy, gdy baza miała jeszcze profile z celem deficit; na bazie już po wdrożeniu (0 takich profili) kopia jest stanem trwałym i nie ma z czym jej porównać (bug 10.12: kontrola końcowa łańcucha 561b dawała kod 1) */
  perform pg_temp.zakladam(coalesce(nullif(current_setting('test.deficit_przed', true), ''), '0')::int = 0 or n_kopia = current_setting('test.deficit_przed', true)::int, 'kopia ma tyle kont, ile było z celem deficit przed migracją (gdy takie były)');
  perform pg_temp.zakladam(n_maint >= n_kopia, 'wszyscy z kopii mają teraz maintain');
  perform pg_temp.zakladam(not exists (select 1 from public.nutrition_profiles_cel_deficyt_kopia k join public.nutrition_profiles p on p.athlete_id = k.athlete_id where p.goal is distinct from 'maintain'), 'każdy przeniesiony ma maintain');

  w := pg_temp.wlasciciel(format($q$insert into public.nutrition_profiles (athlete_id, goal) values (%L, 'deficit')$q$, v_uid));
  perform pg_temp.zakladam(w = 'ERR 23514', 'wstawienie celu deficit odrzucone przez CHECK, było: ' || w);
  w := pg_temp.wlasciciel(format($q$insert into public.nutrition_profiles (athlete_id, goal) values (%L, 'maintain')$q$, v_uid));
  perform pg_temp.zakladam(w = 'ok', 'cel maintain przyjęty, było: ' || w);
  w := pg_temp.wlasciciel(format($q$update public.nutrition_profiles set goal = 'deficit' where athlete_id = %L$q$, v_uid));
  perform pg_temp.zakladam(w = 'ERR 23514', 'zmiana na deficit odrzucona, było: ' || w);
  w := pg_temp.wlasciciel(format($q$update public.nutrition_profiles set goal = 'surplus' where athlete_id = %L$q$, v_uid));
  perform pg_temp.zakladam(w = 'ok', 'cel surplus przyjęty, było: ' || w);
  w := pg_temp.wlasciciel(format($q$update public.nutrition_profiles set goal = null where athlete_id = %L$q$, v_uid));
  perform pg_temp.zakladam(w = 'ok', 'brak celu (null) nadal dozwolony, było: ' || w);

  w := pg_temp.jako_anon('select count(*)::text from public.nutrition_profiles_cel_deficyt_kopia');
  perform pg_temp.zakladam(w like 'ERR%', 'anon nie czyta tabeli kopii, było: ' || w);
  w := pg_temp.jako_anon('select count(*)::text from public.nutrition_profiles');
  perform pg_temp.zakladam(w like 'ERR%' or w = '0', 'anon nie widzi profili, było: ' || w);

  /* kopia nie przeżywa usunięcia profilu (a delete_my_account kasuje profil): klucz obcy z kaskadą + zachowanie */
  perform pg_temp.zakladam(exists (select 1 from pg_constraint c where c.conrelid = 'public.nutrition_profiles_cel_deficyt_kopia'::regclass and c.contype = 'f'
    and c.confrelid = 'public.nutrition_profiles'::regclass and c.confdeltype = 'c'), 'kopia ma klucz obcy do profilu z kaskadą przy usunięciu');
  select k.athlete_id into v_uid from public.nutrition_profiles_cel_deficyt_kopia k order by k.athlete_id limit 1;
  if v_uid is null then
    insert into public.nutrition_profiles (athlete_id, goal) select u.id, 'maintain' from auth.users u where not exists (select 1 from public.nutrition_profiles p where p.athlete_id = u.id) limit 1 returning athlete_id into v_uid;
    insert into public.nutrition_profiles_cel_deficyt_kopia (athlete_id) values (v_uid);
  end if;
  delete from public.nutrition_profiles where athlete_id = v_uid;
  perform pg_temp.zakladam(not exists (select 1 from public.nutrition_profiles_cel_deficyt_kopia k where k.athlete_id = v_uid), 'po usunięciu profilu (jak w delete_my_account) wiersz kopii znika');
  w := pg_temp.wlasciciel('insert into public.nutrition_profiles_cel_deficyt_kopia (athlete_id) values (gen_random_uuid())');
  perform pg_temp.zakladam(w = 'ERR 23503', 'kopia bez profilu odrzucona przez klucz obcy, było: ' || w);

  perform pg_temp.zakladam((select c.relrowsecurity from pg_class c where c.oid = 'public.nutrition_profiles_cel_deficyt_kopia'::regclass), 'kopia ma włączone RLS');

  perform set_config('test.wynik', format('TESTY CEL ZIELONE: %s asercji, przeniesiono %s kont, maintain teraz %s', current_setting('test.n'), n_kopia, n_maint), true);
end $T$;
select current_setting('test.wynik') as wynik;
