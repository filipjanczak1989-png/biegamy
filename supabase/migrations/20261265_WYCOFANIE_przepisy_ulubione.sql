-- WYCOFANIE 20261265: usuwa tabelę przepisy_ulubione. Odmawia, gdy są w niej pozycje (nic nie kasuje po cichu).
begin;

do $$
declare n bigint;
begin
  if to_regclass('public.przepisy_ulubione') is not null then
    execute 'select count(*) from public.przepisy_ulubione' into n;
    if n > 0 then
      raise exception 'wycofanie 20261265: w przepisy_ulubione jest % pozycji; nic nie zmienione', n;
    end if;
  end if;
end $$;

drop table if exists public.przepisy_ulubione;

notify pgrst, 'reload schema';
commit;
