-- 20261273_bol_powiadomienie_trenera.sql (paczka 605, blizna 605): zgłoszenie bólu od razu powiadamia trenera zawodnika.
-- Po co: zwiad 14.12 wykazał, że trener o bólu zawodnika nie dowiadywał się wcale, dopiero znacznik na liście po otwarciu panelu.
-- Co robi: trigger AFTER INSERT na injuries dopisuje wiersz do notifications (typ bol_zgloszony, odbiorca: konto trenera jako zawodnik),
-- a istniejący trigger notifications_send_push wysyła push. Bez modelu językowego. Treść: imię, miejsce, poziom, bez diagnozy i bez notatki zawodnika.
-- Brak trenera albo trener bez wiersza w athletes = bez powiadomienia, zgłoszenie bólu zawsze się zapisuje (wyjątek w triggerze jest połykany).
-- Nie zmienia tabel, granty ani polityk. Wycofanie: 20261273_WYCOFANIE_bol_powiadomienie_trenera.sql.
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-bol-605/supabase/migrations/20261273_bol_powiadomienie_trenera.sql"
begin;

create or replace function public.bol_powiadom_trenera()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_coach_user uuid;
  v_coach_ath uuid;
  v_imie text;
  v_miejsce text;
  v_poziom text;
begin
  select a.coach_id, nullif(split_part(btrim(coalesce(a.full_name, '')), ' ', 1), '')
    into v_coach_user, v_imie
    from public.athletes a where a.id = new.athlete_id;
  if v_coach_user is null then return new; end if;

  select c.id into v_coach_ath from public.athletes c where c.user_id = v_coach_user order by c.created_at limit 1;
  if v_coach_ath is null then return new; end if;

  if exists (
    select 1 from public.notifications n
    where n.type = 'bol_zgloszony' and n.from_athlete_id = new.athlete_id and n.athlete_id = v_coach_ath
      and n.created_at > now() - interval '1 hour'
  ) then return new; end if;

  v_miejsce := case new.miejsce
    when 'stopa' then 'stopa' when 'achilles' then 'ścięgno Achillesa' when 'lydka' then 'łydka'
    when 'kolano' then 'kolano' when 'udo' then 'udo' when 'inne' then 'inne miejsce'
    else 'miejsce nieokreślone' end;
  v_poziom := case new.poziom when 1 then 'boli lekko' when 2 then 'boli mocno' when 3 then 'nie może biegać'
    else 'poziom ' || new.poziom end;

  insert into public.notifications (athlete_id, from_athlete_id, type, message, read, created_at, klucz)
  values (v_coach_ath, new.athlete_id, 'bol_zgloszony',
          coalesce(v_imie, 'Zawodnik') || ' zgłosił ból: ' || v_miejsce || ', ' || v_poziom,
          false, now(), 'bol:' || new.id::text);
  return new;
exception when others then
  return new;
end;
$fn$;

revoke all on function public.bol_powiadom_trenera() from public, anon, authenticated;

drop trigger if exists injuries_powiadom_trenera on public.injuries;
create trigger injuries_powiadom_trenera
  after insert on public.injuries
  for each row execute function public.bol_powiadom_trenera();

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'injuries_powiadom_trenera' and tgrelid = 'public.injuries'::regclass and not tgisinternal) then
    raise exception '20261273: brak triggera injuries_powiadom_trenera; nic nie zapisane';
  end if;
end $$;

commit;
