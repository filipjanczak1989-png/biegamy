-- 20261278_WYCOFANIE_czeslaw_glos_kubelek.sql: cofa 20261278, znika pusty kubełek czeslaw-glos.
-- Gdy w kubełku są nagrania, wycofanie się zatrzymuje i nic nie kasuje: najpierw usuń pliki przez Storage API albo z panelu.
-- Po wycofaniu funkcja czeslaw-glos nadal działa, tylko każde gotowe wejście jest generowane od nowa (zapis i odczyt nagrania odpadają po cichu).
begin;

do $$
begin
  if to_regclass('storage.buckets') is null or to_regclass('storage.objects') is null then
    raise exception 'wycofanie 20261278: brak storage; nic nie zmienione';
  end if;
  if exists (select 1 from storage.objects o where o.bucket_id = 'czeslaw-glos') then
    raise exception 'wycofanie 20261278: w kubełku czeslaw-glos są pliki; usuń je najpierw (nic nie zmienione)';
  end if;
end $$;

select set_config('storage.allow_delete_query', 'true', true);
delete from storage.buckets where id = 'czeslaw-glos';
select set_config('storage.allow_delete_query', 'false', true);

do $$
begin
  if exists (select 1 from storage.buckets where id = 'czeslaw-glos') then
    raise exception 'wycofanie 20261278: kubełek został';
  end if;
end $$;

commit;

select 'WYCOFANO 20261278: kubełków czeslaw-glos ' || count(*) as wynik from storage.buckets where id = 'czeslaw-glos';
