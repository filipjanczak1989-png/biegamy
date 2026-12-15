-- 20261278_czeslaw_glos_kubelek.sql (blizna 616, etap D3): kubełek na nagrania gotowych wejść Czesława.
--
-- Kubełek czeslaw-glos: prywatny, limit 1 MB na plik, tylko audio/mpeg. BEZ polityk na storage.objects: czyta i pisze wyłącznie
-- funkcja czeslaw-glos kluczem serwera. Konto anon i zwykły zalogowany użytkownik nie widzą w nim nic.
-- W kubełku są tylko nagrania tekstów z listy gotowych wejść w repo (js/czeslaw-kwestie.js). Odpowiedzi mózgu nie są zapisywane.
-- Nazwa pliku to skrót ustawienia głosu i tekstu, więc po zmianie głosu powstają nowe pliki, a stare przestają być czytane.
-- Nic nie zmienia w tabelach public. Ponowne zastosowanie nic nie zmienia.
-- Test po skutku (wycofana transakcja): tools/czeslaw-glos-test.sh (przed wdrożeniem z CZGLOS_Z_MIGRACJA=1).
-- Wycofanie: 20261278_WYCOFANIE_czeslaw_glos_kubelek.sql (odmawia, gdy w kubełku są pliki).
begin;

do $$
declare b record;
begin
  if to_regclass('storage.buckets') is null or to_regclass('storage.objects') is null then
    raise exception '20261278: brak storage; nic nie zmienione';
  end if;
  select * into b from storage.buckets where id = 'czeslaw-glos';
  if found and (b.public is distinct from false or b.file_size_limit is distinct from 1048576 or b.allowed_mime_types is distinct from array['audio/mpeg']) then
    raise exception '20261278: kubełek czeslaw-glos już istnieje z innymi ustawieniami; nic nie zmienione';
  end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('czeslaw-glos', 'czeslaw-glos', false, 1048576, array['audio/mpeg'])
on conflict (id) do nothing;

do $$
begin
  if not exists (select 1 from storage.buckets b where b.id = 'czeslaw-glos' and b.public is false and b.file_size_limit = 1048576 and b.allowed_mime_types = array['audio/mpeg']) then
    raise exception '20261278: kubełek czeslaw-glos bez wymaganych ustawień';
  end if;
  if exists (select 1 from pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects' and (coalesce(p.qual, '') || coalesce(p.with_check, '')) like '%czeslaw-glos%') then
    raise exception '20261278: istnieje polityka storage.objects dla kubełka czeslaw-glos, a nie powinno być żadnej';
  end if;
end $$;

commit;

select 'ZASTOSOWANO 20261278: kubełek czeslaw-glos prywatny, ' || file_size_limit || ' B, ' || array_to_string(allowed_mime_types, ',') as wynik
  from storage.buckets where id = 'czeslaw-glos';
