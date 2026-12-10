-- STORAGE: odczyt zajętości kubełków dla nocnego raportu (alarm przy 85 % limitu planu Free, decyzja Filipa 10.12).
-- Dodaje JEDNĄ funkcję, tylko do odczytu: public.storage_zajetosc() zwraca sumę bajtów i liczbę plików oraz rozbicie na kubełki.
-- Wołać może wyłącznie service_role (Edge Function okienko-raport-dane po sekrecie raportu); przeglądarka, anon i authenticated nie mają EXECUTE.
-- Brak zmian w istniejących obiektach i danych. Wycofanie: 20261264_WYCOFANIE_storage_zajetosc.sql (drop function).
-- Zastosowanie ręczne: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-storage/supabase/migrations/20261264_storage_zajetosc.sql"
begin;

create or replace function public.storage_zajetosc()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $f$
  select jsonb_build_object(
    'bajty', coalesce(sum(b.bajty), 0),
    'plikow', coalesce(sum(b.plikow), 0),
    'kubelki', coalesce(jsonb_agg(jsonb_build_object('kubelek', b.kubelek, 'bajty', b.bajty, 'plikow', b.plikow) order by b.bajty desc), '[]'::jsonb))
  from (
    select o.bucket_id as kubelek, coalesce(sum((o.metadata ->> 'size')::bigint), 0)::bigint as bajty, count(*)::bigint as plikow
    from storage.objects o
    group by o.bucket_id
  ) b;
$f$;

revoke all on function public.storage_zajetosc() from public;
revoke all on function public.storage_zajetosc() from anon, authenticated;
grant execute on function public.storage_zajetosc() to service_role;

notify pgrst, 'reload schema';
commit;
