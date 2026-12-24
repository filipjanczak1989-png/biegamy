-- 20261292_zgoda_trenera_egzekwowanie.sql (blizna 652, Privacy Shield II): trener czyta wellness i injuries zawodnika TYLKO przy zgodzie nr 4.
-- ⚠️ TA MIGRACJA ODBIERA DOSTĘP. Od jej zastosowania trener nie widzi tętna spoczynkowego, HRV, snu, gotowości ani zgłoszeń bólu zawodnika,
--   który nie włączył zgody. Wdrażać dopiero, gdy karta zgody (js/zgoda-trenera.mjs) jest na produkcji i zawodnicy mieli czas odpowiedzieć.
-- BEZPIECZNIK: migracja odmawia, gdy żaden zawodnik z trenerem nie ma aktywnej zgody nr 4 (znak, że karta jeszcze nie zbiera). Świadome obejście
--   bezpiecznika: przed plikiem wykonać w tej samej sesji   set bm.egzekwuj_bez_zgod = 'tak';   (decyzja Dyrektora, nie odruch).
-- ZAKRES: tylko dwie tabele w całości zdrowotne. W training_logs zdrowie leży w kolumnach obok kilometrów (tętno, samopoczucie, komentarz), a reguła
--   wierszowa kolumn nie ukrywa; to osobny etap ze zmianą w trener.html (docs/prywatnosc/zgoda-trenera-projekt.md). Właściciel czyta swoje jak dotąd.
--   Funkcje Edge (rola serwera) omijają RLS: raport, brief i plan muszą pytać ma_zgode(konto, 4) w kodzie (ten sam dokument, etap 2).
-- Test bez produkcji: node --test tests/blizna-652-zgoda-trenera-baza.test.js.
-- Ręcznie (tylko po zgodzie Dyrektora na produkcję): supabase db query --linked --workdir ~/.cache/sb-audit -f "<ścieżka bezwzględna>/supabase/migrations/20261292_zgoda_trenera_egzekwowanie.sql"
-- Wycofanie: 20261292_WYCOFANIE_zgoda_trenera_egzekwowanie.sql (trener znów czyta po samej relacji).
begin;
set local lock_timeout = '5s';

do $s92$
declare
  n integer;
begin
  if to_regprocedure('public.trener_ma_zgode_zdrowie(uuid)') is null then
    raise exception '20261292: brak funkcji trener_ma_zgode_zdrowie (najpierw 20261291); nic nie zapisane';
  end if;
  if not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = 'wellness' and p.policyname = 'wellness_coach' and p.cmd = 'SELECT')
     or not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = 'injuries' and p.policyname = 'injuries_trener_select' and p.cmd = 'SELECT') then
    raise exception '20261292: nie ma znanych polityk wellness_coach albo injuries_trener_select; nic nie zapisane';
  end if;
  select count(*) into n from public.athletes a
    where a.coach_id is not null and exists (select 1 from public.zgody z where z.konto = a.user_id and z.nr = 4 and z.wycofana is null);
  if n = 0 and coalesce(current_setting('bm.egzekwuj_bez_zgod', true), '') <> 'tak' then
    raise exception '20261292: żaden zawodnik z trenerem nie ma zgody nr 4; migracja odebrałaby trenerom cały wgląd. Najpierw karta zgody na produkcji; nic nie zapisane';
  end if;
end $s92$;

drop policy wellness_coach on public.wellness;
create policy wellness_coach on public.wellness for select to authenticated
  using (public.trener_ma_zgode_zdrowie(athlete_id));

drop policy injuries_trener_select on public.injuries;
create policy injuries_trener_select on public.injuries for select to authenticated
  using (public.trener_ma_zgode_zdrowie(athlete_id));

do $s92$
begin
  if (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename in ('wellness', 'injuries') and p.policyname in ('wellness_coach', 'injuries_trener_select')
        and p.cmd = 'SELECT' and p.roles = array['authenticated']::name[] and p.qual like '%trener_ma_zgode_zdrowie(athlete_id)%') is distinct from 2 then
    raise exception '20261292: polityki trenera nie pytają o zgodę; nic nie zapisane';
  end if;
  if exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename in ('wellness', 'injuries') and p.cmd in ('SELECT', 'ALL')
               and p.policyname not in ('wellness_coach', 'injuries_trener_select') and p.qual like '%coach_id%') then
    raise exception '20261292: inna polityka odczytu wellness albo injuries nadal wpuszcza trenera po samej relacji; nic nie zapisane';
  end if;
end $s92$;

commit;

select 'ZASTOSOWANO 20261292: trener czyta wellness i injuries tylko przy zgodzie nr 4. Zawodników z trenerem: '
       || (select count(*) from public.athletes where coach_id is not null) || ', w tym ze zgodą: '
       || (select count(*) from public.athletes a where a.coach_id is not null and exists (select 1 from public.zgody z where z.konto = a.user_id and z.nr = 4 and z.wycofana is null)) as wynik;
