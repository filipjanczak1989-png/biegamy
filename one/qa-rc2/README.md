# Odbiór Heritage RC2

To oddzielny zestaw. Cały katalog one/qa-rc1 pozostaje bez zmian. Wykonuj próby tylko z czystej osobnej kopii, na danych syntetycznych. Nie łącz Cloud Lab z Preview. Wymagania to Linux, Node 24.12.0, Europe/Warsaw, Python z Playwright i Chromium. QA oznacza bezwzględną ścieżkę tego katalogu, OUT nową ścieżkę wyników poza kopią. Z katalogu głównego kopii z przygotowanymi zależnościami One uruchom

```sh
export TZ=Europe/Warsaw
node --test "$QA/genesis.mjs" "$QA/tetno.mjs"
python3 "$QA/odbior.py" 5a5bc2ea0de7ed5e38bf42a8dbe8fa1bb364a4f9 "$OUT" \
  --rc2 refs/heads/codex/biegamy-convergence-lab \
  --raport 07570dd2449af953639c83d5b114b058ad5a172e
```

Skrypt potwierdza pełny SHA kodu, SHA raportu jako bieżący ref origin, jednego rodzica i zamkniętą listę trzech dozwolonych plików raportowych. Testy wykonują się na kodzie rodzica. Dla refu bezpośrednio wskazującego kod pomiń --raport. Dla lokalnej próby zastąp obie opcje przez --kalibracja. Nie przypisuj takiego wyniku wydaniu. Brak pliku, błąd testu, brak wymaganej liczby wyników, pominięcie Node, zmiana drzewa lub niepełne Chromium dają niezaliczenie. Kod 0 kieruje do oceny, nigdy sam nie zatwierdza wydania. Oceniaj też oddzielne testy Genesis i tętna, regresję autora, mutacje i proby.mjs. G6 domyślnie odtwarza starą zgodę syntetycznie. Dla rzeczywistego kodu migracji ustaw GENESIS_V1 na ścieżkę odłączonej kopii 025ebe6d41388a142e932fd8f22e30343395215a.

## B2 · kontrakt proponowany do wspólnego przyjęcia

C1 wymagał profilu przyciętego, gdy pozostawał zakres treningi. QA01 RC1 wymagał 403 dla celu podanego jawnie, choć dla wyszukiwania tej samej osoby dopuszczał profil. Jawny wybór osoby nie jest sam w sobie żądaniem planu. Obowiązuje C1 na nowej sesji we wszystkich trzech wariantach. Stara sesja nadal musi stracić dostęp. Bez żadnego z dwóch zakresów trenerskich jawny cel daje 403, filtr nie pokazuje osoby. Samo tętno nie daje dostępu. Przy błędnym kontekście i innej organizacji odmowa.

| Dane | Wymagana podstawa |
|---|---|
| id, nazwa, trener, zgoda, zakresy, wersja profilu, lista i liczba widocznych osób | czynna rola trenera, organizacja, relacja, plan lub treningi |
| biblioteka, dni, strona, stron | metadane widoku bez cudzych profili |
| plan, szkic, historia, cel, zlecenia także wewnątrz raportu i w raportSerii | plan, a sam raport dodatkowo wymaga treningów |
| tempo, metry, raport z seriami, okresem i trwałością | treningi |
| tetno | osobna zgoda tetno i dostęp do profilu |
| okresy, okresZgody | tylko serwer |

QA01 zapisuje zmianę planu przed cofnięciem. Wymaga dostępu do rzeczywistych numerów zleceń przed i ich ukrycia po decyzji, także po restarcie. Dodatkowy test B2 przechodzi wszystkie kombinacje trzech zakresów. Zlecenia przy pustym planie mogą być nieobecne, przy odmowie muszą być wyzerowane do null. Test tetno.mjs używa znanej wartości 143. Chromium sprawdza częściowy profil, komunikat o braku zgody, brak nagłówka planu i przycisk raportu. Pełną odmowę weryfikują testy HTTP. Nie wprowadzono domyślnej zgody.

## QA03, B5 i B8

Dwie niezależne organizacje testowe, bm z dawnej listy i polnoc spoza niej. Przed decyzją operatora obie muszą dać 403. Porównujemy też tabele przyjete_importy i decyzje_fit, rejestr oraz projekcję dziennika. Próba dopuszczenia przez właściciela ma być odrzucona. Po jawnej decyzji operatora obie muszą przejść pełny przepływ z dwiema sesjami, zgodą na publikację, jej cofnięciem, restartem i jednym przyznaniem. Sprawdzenie typu wpisu i rewizji jest na końcu, aby brak typu nie ukrył wyniku społeczności.

Podpis rewizji chroni początkowy pomiar. Korekta FIT może zmienić czas i start tylko u dostawcy fit. Nazwa wymaga rewizji opisu. Liczy się tydzień ostatniego biegu od poniedziałku w Warszawie. Typ zdarzenia jest odrębny od typTreningu z wersji zlecenia. W dzienniku zostaje nazwa z planu. Dla starszych rewizji bez typu obowiązuje zgodność dawnej projekcji z oznaczeniem bezTypuFIT. Przy ocenie odznak brak typu oraz rodzaje bez odrębnej kategorii otrzymują klasę inny przez wewnętrzny odpowiednik Wybieganie. To propozycja do akceptacji przez Astrę. Nie zmienia nazw źródłowych ani wcześniejszych decyzji. odznaki.mjs sprawdza cały adapter, naliczanie interwalowiec i easy_rider, zachowanie odległości w pojedynku i odrzucenie podmiany bez rewizji.

## B9 i B10

Łata heritage-rc2.patch jest przeznaczona wyłącznie do odłączonej kopii 5a5bc2ea, przed nałożeniem innych zmian. Użyj git apply --check i git apply z jej ścieżką. Oczekiwane drzewo Git fd9d6005e75efc98ce7e96238b4e665732f59491. Nie obejmuje łaty B6. Własne gałęzie Heritage zawierają część adapterową. Warstwa gospodarza i zmiany w One do uzgodnienia z autorami znajdują się w łacie. Starszy odbior.mjs na samodzielnych gałęziach pozostaje dla ich wersji API. W złożeniu obowiązuje wersja kandydata z rewizją sesji i flagą --wymagaj-zatwierdzenia.

Po uruchomieniu lokalnego start.mjs przydział w konsoli operatora ma postać foto-nadaj ORGANIZACJA KONTO ROLA. Cofnięcie przez foto-cofnij z tymi samymi argumentami. Dozwolone role to wlasciciel i administrator. Samo posiadanie roli nie wystarcza. Przydział jest wyłącznie do zdjęć, wygasa po restarcie. Genesis sprawdza tożsamość i rolę na bieżąco. Moderator nie rozstrzyga własnego zdjęcia. Ukrycie publikacji odcina kolejkę i oczekującą decyzję. Decyzja i zmiana zdjęcia są zapisywane razem w SQLite, z organizacją, czasem, kontem, rolą i identyfikatorem zdjęcia. Odmowa usuwa obie wersje pliku. Historia jest wewnętrzna. Przed Betą potrzebne zatwierdzenie zasad i okresów przechowywania. Patrz B10.md.
