-- 20261247_WYCOFANIE_spolecznosc_brawa_powiadomienia.sql — brawa wracają do wersji bez powiadomień i bez listy osób (spolecznosc_brawo co do znaku
-- sprzed 20261247). Wpisy „brawa” w dzwonku zostają jako zwykłe powiadomienia (bez kolumny klucz); nowe nie powstają.
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261247_WYCOFANIE_spolecznosc_brawa_powiadomienia.sql"

begin;

do $$ begin
  if to_regprocedure('public.spolecznosc_brawo(text)') is null or to_regprocedure('public.spolecznosc_zdarzenie(text)') is null or to_regclass('public.spolecznosc_brawa') is null
     or to_regclass('public.notifications') is null or to_regprocedure('public.spolecznosc_imie(text)') is null then
    raise exception '20261247 WYCOFANIE: brak tabeli braw, dzwonka albo funkcji braw; nic nie zmienione';
  end if;
  if md5(pg_get_functiondef('public.spolecznosc_brawo(text)'::regprocedure)) not in ('d83f1ae385cedcaec7637d6ad0ab8b41', '8491e04cba0bfa4a967de127918c1bd1') then
    raise exception '20261247 WYCOFANIE: spolecznosc_brawo() w nieznanej wersji (md5 %): nic nie zmienione', md5(pg_get_functiondef('public.spolecznosc_brawo(text)'::regprocedure));
  end if;
end $$;

CREATE OR REPLACE FUNCTION public.spolecznosc_brawo(p_klucz text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ja uuid;
  v_komu uuid;
  v_moje boolean;
begin
  if auth.uid() is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ja is null then return jsonb_build_object('blad', 'konto'); end if;
  select z.komu into v_komu from public.spolecznosc_zdarzenie(p_klucz) z limit 1;
  if v_komu is null then return jsonb_build_object('blad', 'brak'); end if;
  if v_komu = v_ja then return jsonb_build_object('blad', 'wlasne'); end if;
  if exists (select 1 from public.spolecznosc_brawa b where b.kto = v_ja and b.klucz = p_klucz) then
    delete from public.spolecznosc_brawa b where b.kto = v_ja and b.klucz = p_klucz;
    v_moje := false;
  else
    if (select count(*) from public.spolecznosc_brawa b where b.kto = v_ja and b.utworzono > now() - interval '1 hour') >= 60 then
      return jsonb_build_object('blad', 'limit');
    end if;
    insert into public.spolecznosc_brawa (kto, komu, klucz) values (v_ja, v_komu, p_klucz) on conflict (kto, klucz) do nothing;
    v_moje := true;
  end if;
  delete from public.spolecznosc_brawa b where b.utworzono < now() - interval '30 days';
  return jsonb_build_object('moje', v_moje, 'ile', (select count(*) from public.spolecznosc_brawa b where b.klucz = p_klucz));
end $function$
;
drop function if exists public.spolecznosc_brawa_osoby(text);
drop function if exists public.spolecznosc_brawa_powiadom(uuid, text, boolean);
drop index if exists public.notifications_brawa_klucz;
alter table public.notifications drop column if exists klucz;

do $$ begin
  if md5(pg_get_functiondef('public.spolecznosc_brawo(text)'::regprocedure)) is distinct from '8491e04cba0bfa4a967de127918c1bd1' then
    raise exception 'spolecznosc_brawo(): po wycofaniu inny tekst niż sprzed 20261247 (md5 %)', md5(pg_get_functiondef('public.spolecznosc_brawo(text)'::regprocedure)); end if;
  if has_function_privilege('anon', 'public.spolecznosc_brawo(text)', 'EXECUTE') or not has_function_privilege('authenticated', 'public.spolecznosc_brawo(text)', 'EXECUTE') then raise exception 'spolecznosc_brawo(): uprawnienia zmienione'; end if;
end $$;

notify pgrst, 'reload schema';

select 'brawa: wycofane powiadomienia i lista osób' as komunikat;
commit;
