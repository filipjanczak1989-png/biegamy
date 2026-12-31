-- 20261285_WYCOFANIE_wizytowka_relacji.sql — zdejmuje funkcję z blizna-642. Front (profil.html) bez niej działa: pokazuje „Biegacz” i kłódkę.
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261285_WYCOFANIE_wizytowka_relacji.sql"
begin;
drop function if exists public.wizytowka_relacji(uuid[]);
commit;
