-- 20261273_WYCOFANIE_bol_powiadomienie_trenera.sql: cofa 20261273_bol_powiadomienie_trenera.sql (trigger i funkcja).
-- Powiadomienia już dopisane (typ bol_zgloszony) zostają w notifications: to zwykłe wpisy dzwonka.
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-bol-605/supabase/migrations/20261273_WYCOFANIE_bol_powiadomienie_trenera.sql"
begin;

drop trigger if exists injuries_powiadom_trenera on public.injuries;
drop function if exists public.bol_powiadom_trenera();

commit;
