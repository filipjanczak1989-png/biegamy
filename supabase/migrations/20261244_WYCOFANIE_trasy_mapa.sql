-- 20261244_WYCOFANIE_trasy_mapa.sql — usuwa linie tras do mapy dla innych: funkcję odczytu, wyzwalacze i tabelę z danymi.
-- Zgody (athletes.trasy_publiczne) i kształtów tras (tabela trasy) NIE rusza. Zapisane linie giną; po ponownym wdrożeniu 20261244 trzeba je
-- dociągnąć od nowa (funkcja trasy-mapa-dociagnij albo kolejne importy).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261244_WYCOFANIE_trasy_mapa.sql"

begin;

create temp table if not exists _trasy_mapa_wycofanie (komunikat text) on commit drop;
truncate _trasy_mapa_wycofanie;
do $$
declare n bigint;
begin
  if to_regclass('public.trasy_mapa') is null then insert into _trasy_mapa_wycofanie values ('trasy_mapa nie było; funkcje i wyzwalacze usunięte, jeśli były'); return; end if;
  execute 'select count(*) from public.trasy_mapa' into n;
  insert into _trasy_mapa_wycofanie values ('trasy_mapa usunięta (linii było: ' || n || '); zgody i kształty tras bez zmian');
end $$;

drop function if exists public.trasa_mapa(uuid);
drop trigger if exists athletes_trasy_mapa_kasuj on public.athletes;
drop function if exists public.athletes_trasy_mapa_kasuj();
drop table if exists public.trasy_mapa;
drop function if exists public.trasy_mapa_tylko_ze_zgoda();

notify pgrst, 'reload schema';

select komunikat from _trasy_mapa_wycofanie;
commit;
