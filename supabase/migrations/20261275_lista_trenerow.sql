-- 20261275_lista_trenerow.sql (paczka 609): funkcja lista_trenerow(), czyli trenerzy do wyboru razem ze zdjęciem z ich konta.
-- Po co: okna wyboru trenera (Profil, onboarding, zmiana trenera) mają pokazywać zdjęcie trenera. Źródło jest jedno: avatar konta trenera
-- (athletes.avatar_url, ten sam, który trener sam ustawia w profilu). Zawodnik nie może czytać wiersza athletes trenera (RLS), więc funkcja
-- SECURITY DEFINER zwraca wyłącznie: id konta trenera, imię, specjalizację i adres avatara. Nic innego z athletes nie wychodzi.
-- Bez zmian tabel, grantów i polityk. Zdjęć nie wpisujemy: trenerzy ustawiają je sami w Profilu.
-- Wycofanie: 20261275_WYCOFANIE_lista_trenerow.sql.
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-609/supabase/migrations/20261275_lista_trenerow.sql"
begin;

create or replace function public.lista_trenerow()
returns table (id uuid, full_name text, specialization text, avatar_url text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.full_name, c.specialization,
         (select a.avatar_url from public.athletes a where a.user_id = c.id order by a.created_at nulls last limit 1)
    from public.coaches c
   order by c.full_name;
$$;

revoke all on function public.lista_trenerow() from public, anon;
grant execute on function public.lista_trenerow() to authenticated;

do $$
begin
  if not exists (select 1 from pg_proc where proname = 'lista_trenerow' and pronamespace = 'public'::regnamespace) then
    raise exception '20261275: brak funkcji lista_trenerow; nic nie zapisane';
  end if;
end $$;

commit;
