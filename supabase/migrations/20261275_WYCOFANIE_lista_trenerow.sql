-- 20261275_WYCOFANIE_lista_trenerow.sql: cofa 20261275_lista_trenerow.sql (front ma wtedy drugą próbę z samej tabeli coaches, bez zdjęć).
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-609/supabase/migrations/20261275_WYCOFANIE_lista_trenerow.sql"
begin;

drop function if exists public.lista_trenerow();

commit;
