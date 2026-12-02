-- 20261245_WYCOFANIE_dzis_nowe_dla_wszystkich.sql — powrót do stanu sprzed 20261245: nowe_dla_wszystkich = 'false'.
--   nowe_wlaczone zostaje 'true' (tak było przed 20261245), więc konta z listy dzis_nowe_konta dalej mają nowe Dziś; reszta wraca na stary ekran
--   przy następnym pytaniu frontu (kopia „nowy” w przeglądarce żyje najwyżej 24 h i jest kasowana przy odpowiedzi „stary”).

begin;

update public.dzis_ustawienia set wartosc = 'false', zmieniono = now() where klucz = 'nowe_dla_wszystkich';

do $$ begin
  if (select wartosc from public.dzis_ustawienia where klucz = 'nowe_dla_wszystkich') is distinct from 'false' then
    raise exception '20261245 WYCOFANIE: nowe_dla_wszystkich nie jest false';
  end if;
end $$;

commit;

select '20261245 WYCOFANIE: nowe_dla_wszystkich = false (nowe Dziś tylko dla kont z listy)' as wynik;
