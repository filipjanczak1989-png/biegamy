# Miasto Dobra i Heritage · kontrakt wizualny 1.0

## Integracja Astry Cloud I

Podstawa to ffaa4a8f127fcf67caa9add7e4b688ebece015dc na codex/one-grand-convergence-ii. Gałąź robocza codex/astra-city-of-good-heritage. Osobna linia inteligencji Wiesława pozostaje bez zmian. Kod nie wymaga migracji, zapisu profilu ani dodatkowych uprawnień. Zawartość miasto poza sześcioma dozwolonymi plikami widoku, w szczególności migawka i katalog ukrytych stempli, nie jest publikowana przez serwer One.

Integruj w osobnym worktree od wspólnego wydania. Sprawdź najpierw wspólnego przodka, zmiany w panel.mjs i heritage/wspolny.mjs oraz obie listy zasobów HTTP. Użyj historii gałęzi albo jednego dołączonego patcha. Dla patcha wykonaj git apply --check przed git apply --index. Pomiń nakładanie patcha, jeśli gałąź jest już w historii. Testy uruchamiaj na Node 24 z gotowymi zależnościami projektu.

```sh
cd one
node --test --test-concurrency=2 miasto.test.mjs heritage-*.test.mjs ulica.test.mjs universe-miasto.test.mjs los-medalu.test.mjs przerwanie-medali.test.mjs odznaki.test.mjs profil-porownanie.test.mjs signature4.test.mjs beta-dziennik.test.mjs dziennik.test.mjs rc3-dziennik.test.mjs wspolne-one.test.mjs postep.test.mjs
node miasto/laboratorium.mjs
```

## Dane wejściowe i prywatność

- atlas(root,m) odbiera autoryzowany wynik heritage/akcje. Metry własne pochodzą z wklad.pozycje i wklad.metry. Metry wspólne i cel pochodzą z ulica. Jeśli suma jest ukryta, nie rekonstruujemy jej z bieżącego wkładu, profili ani liczby uczestników. Widoczne pozostają elementy krajobrazu. Zero oznacza jawny początek. Brak wyniku jest opisany osobno. Zgody, rezygnacja i akcje organizatora pozostają pod mapą. Tylko istniejąca ulica ma saldo. Deklaracje i liczba potwierdzonych wpłat są osobnymi wartościami raportu. Brak danych o dostarczeniu pomocy nie oznacza zera.
- Każde z ośmiu miejsc z ulica-scena.mjs zajmuje 1/8 celu. Udział miejsca i od zera wynosi clamp(8 × metry / celM − i, 0, 1). Fazy 0, 10, 25, 50, 75 i 100 procent opisują pojedynczy etap. Wspólne kilometry powyżej celu są zachowane w liczniku. Modernizacja po ukończeniu pozostaje propozycją. Dzielnice to nazwy scenograficzne. Stadion, infrastruktura i pomost są stałym tłem. Zegar przy kawiarni oznacza Plac Wiesława. Postacie nie reprezentują osób z kontami. Czas dnia i sezon wybiera oglądający.
- galeria(root,sport,api) otrzymuje wynik heritage/sport oraz dotychczasowe archiwum One. Serwer wyznacza widoczność i reguły. Data to czas przyznania w strefie Europe/Warsaw. Identyfikator oceny nie jest numerem treningu. Bez jawnego związku historycznego nie ma linku do treningu. Kolekcja obejmuje widoczne wzory, również archiwalne. Filtr reguł strony wyklucza brak reguły, decyzje bazy i okna. Historia, sporne decyzje i próby One są dostępne w szczegółach kart. Ulubione i prywatne wyróżnienia działają w pamięci bieżącego kontekstu. Zmiana konta lub roli oraz przeładowanie je kasują. Publiczny profil nadal podlega dotychczasowej zgodzie i ograniczeniu do trzech jawnych odznak.
- Wpis ręczny ma opcję oceny przy zapisie. Po jej wybraniu wykonujemy już istniejące oceny przed i po zapisie. Odczyt sport może utrwalić decyzje przez dotychczasowe Heritage. Sam interfejs nie przyznaje nagród. Wymagamy jednej nowej aktywności ręcznej z właściwym UTC i dystansem. Pozycja z tego samego ID Heritage oraz zgodnym brutto dostarcza liczbę metrów po limicie. Nie odejmujemy dwóch sum społeczności. Powtórzenie nie uruchamia ceremonii. Inne źródła, m.in. import, można obejrzeć w gablocie. World pozostaje osobno. Wspólny ukończony projekt jest pokazywany jedynie przy jawnym przekroczeniu celu. Tekst Wiesława uwzględnia sposob.zarty i sposob.krotko z czeslawPamiec za istniejącym sprawdzeniem uprawnień. Przy braku dostępu pojawia się neutralny komunikat.
- Eksport korzysta z daneKarty. Jedynie do trzech wskazanych wartości i osobno wybrane obrazy medali mogą wejść do grafiki. Bez zgody pozostaje motyw i przykładowy znak. Brak geometrii trasy, identyfikatorów konta, stanu zdrowia i wysyłki. Plakat to lokalny PNG. Statyczny podgląd zawiera wyłącznie migawkę fikcyjnej organizacji i odrębny katalog odbioru.

## Warsztat graficzny

Wywołaj node miasto/produkcja.mjs /ścieżka/do/katalogu z katalogu one. Zostaną wygenerowane fronty, rewersy, wspólne próbki A/B/C i indeks. Skrypt nie jest częścią routingu aplikacji. Polecenie node miasto/proba.mjs /ścieżka/scena.json wytwarza dane testowe do podglądu. Trzymaj je poza katalogiem publicznym właściwego produktu.

Stempel ma pole 240 × 240, wstęgę, uchwyt, boczną ściankę, fasetowaną obręcz, szkliwo, gilosz, indeksy, liście, typografię, znaki serii i pomarańczowe nacięcie. Rewers ma numer wzoru, wspólny dla wszystkich posiadaczy. Nie jest numerem wydania ani dowodem autentyczności. medal.mjs zawiera ścieżki, matryce, palety i typografię. Reguła wizualna zachowuje rarity katalogu niezależnie od poziom. Common otrzymuje brąz lub srebro, rare złoto, epic platynę lub tytan, legendary rdzeń pomarańczowy. Alternatywny stop dotyczy kategorii Dystans, Starty, Performance i Specjalne. Liczba diamentów od 1 do 6, profil obręczy i opis pozwalają rozpoznać stop bez koloru. Reguła historyczna półmaratonu używa 21 km, maraton w katalogu ma opis 42 km i brak aktywnej reguły. Zachowano oba opisy.

Nowe wzory zaczynaj od osobnego katalogu próbnego. Użyj identyfikatora ASCII, nazwy, kategorii i rzadkości. Dla wyjątków dodaj numery lub własną ścieżkę w znaki i odwzorowanie w znak. Sprawdź testy unikalności, małą skalę i rewers. Zmiana liczby definicji wymaga aktualizacji kontrolnej liczby w teście dopiero po uzgodnieniu nowych reguł. Ruch ceremonii i odwracanie opisują one.css i gablota.mjs. Export PNG oraz cztery rozmiary są w pracownia.mjs. Rysunki, geometria mapy, gradienty i animacje powstały w tej operacji w kodzie. Brak pobranych modeli, zdjęć, sampli i bibliotek ikon. Font nagłówkowy jest istniejącym plikiem Stride z design3/media, z licencją Barlow SIL OFL w OFL.txt. SVG i Canvas korzystają z lokalnych fontów systemu bez dołączania ich plików. Nazwa i dawne grafiki BiegaMy są zasobami zastanymi repozytorium. Przed dystrybucją komercyjną właściciel weryfikuje prawa do marki i starszych materiałów. Brak deklaracji wyłączności.

## Odrębne koncepcje

Przykłady World, Studio, miasta, inicjatywy, wyzwania specjalnego i regularności z odpoczynkiem są tylko w eksporcie artystycznym. Pozostałe propozycje obejmują 1, 15 i 20 km, 2500 i 10 000 km, powroty po planowej regeneracji, pełne sezony, wyprawy Iten i wybrzeże, pracę w klubie i historię ukończeń z podpisem organizatora. Nie mają nowych ID w systemie nagród. Nowe warunki wymagają odrębnej decyzji o źródłach danych, przerwach, cofnięciu, limitach i prywatności.

## Przekazanie kontekstu

Zarządzenie 01/2026. Przy kontynuacji i po kompresji każda odpowiedź kończy się podpisem właściwego agenta. W krótkiej formie dla tej rozmowy stosuj „🟣 ASTRA CLOUD II | Design, doświadczenie i inteligencja”. Raport końcowy zawiera nazwę, specjalizację, operację, gałąź, pełny rzeczywisty SHA, status i następny krok. Nie zmieniaj tożsamości przy czasowym zastępstwie. Pozostaw main, produkcję, płatności i dane klientów poza operacją.
