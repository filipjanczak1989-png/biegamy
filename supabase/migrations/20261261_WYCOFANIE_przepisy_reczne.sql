-- 20261261_WYCOFANIE_przepisy_reczne.sql — cofa 20261261: usuwa tabelę przepisy_reczne i funkcje pomocnicze.
-- ODMAWIA, gdy w tabeli są przepisy (nic nie kasuję po cichu): najpierw zrób kopię i usuń przepisy świadomie.
-- Kolejność wycofania: 20261262 (kubełek zdjęć) przed tą migracją; polityki Storage zależą od przepisy_czy_moderator.
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-jedzenie-baza/supabase/migrations/20261261_WYCOFANIE_przepisy_reczne.sql" ; echo "kod: $?"

begin;

do $$
begin
  if to_regclass('public.przepisy_reczne') is not null and exists (select 1 from public.przepisy_reczne) then
    raise exception 'wycofanie 20261261: w tabeli przepisy_reczne są przepisy; usuń je świadomie najpierw (nic nie zmienione)';
  end if;
end $$;

drop table if exists public.przepisy_reczne;
drop function if exists public.przepisy_reczne_ustaw();
drop function if exists public.przepisy_lista_ok(text[], integer, integer);
drop function if exists public.przepisy_czy_moderator();

notify pgrst, 'reload schema';

commit;
