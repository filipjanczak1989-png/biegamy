-- 20261285_wizytowka_relacji.sql — blizna-642 (28.12.2026)
-- Po co: zaproszenie do znajomych od osoby z profilem prywatnym (is_public = false) pokazywało adresatowi pusty profil („?”, kreski),
-- a w zakładce Znajomi wiersz zaproszenia znikał. public_athletes oddaje tylko profile publiczne i tak ma zostać.
-- Co odsłania: WYŁĄCZNIE id, full_name, avatar_url i WYŁĄCZNIE osób, z którymi wołający ma wiersz w friendships o statusie pending albo accepted
-- (zaproszenie w dowolną stronę albo znajomość), z pominięciem kont zablokowanych w którąkolwiek stronę (kontakt_zablokowani_moje z paczki C3, 20261252).
-- Imię i tak trafia do adresata w treści powiadomienia. Nic więcej (bez miasta, życiówek, treningów, maila).
-- Wymaga: public.kontakt_zablokowani_moje() (20261252) i public.friendships; bez nich wyjątek i nic nie zmienione.
-- Test po skutku (wycofana transakcja): tools/wizytowka-relacji-test.sh (przed wdrożeniem z WWR_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261285_wizytowka_relacji.sql"
-- Wycofanie: 20261285_WYCOFANIE_wizytowka_relacji.sql (zdejmuje funkcję; front bez niej pokazuje „Biegacz”).

begin;

do $$
begin
  if to_regprocedure('public.kontakt_zablokowani_moje()') is null or to_regclass('public.friendships') is null then
    raise exception '20261285: brak public.kontakt_zablokowani_moje() (paczka C3, 20261252) albo public.friendships; nic nie zmienione';
  end if;
end $$;

create or replace function public.wizytowka_relacji(p_ids uuid[])
returns table (id uuid, full_name text, avatar_url text)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.full_name, a.avatar_url
  from public.athletes a
  where a.id = any (p_ids)
    and not (a.id = any ((select public.kontakt_zablokowani_moje())::uuid[]))
    and exists (
      select 1
      from public.friendships f
      join public.athletes ja on ja.user_id = (select auth.uid())
      where f.status in ('pending', 'accepted')
        and ((f.requester_id = ja.id and f.addressee_id = a.id)
          or (f.addressee_id = ja.id and f.requester_id = a.id))
    );
$$;

revoke all on function public.wizytowka_relacji(uuid[]) from public, anon;
grant execute on function public.wizytowka_relacji(uuid[]) to authenticated;

commit;
