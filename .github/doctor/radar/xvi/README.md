# RADAR XVI · biblioteka ruchu dla biegaczy

**Do przeglądu, bez automatycznej publikacji.** [TOP 30](wynik/TOP30.csv) · [Kolejnych 100](wynik/K100.csv) · [JSON](wynik/katalog.json) · [Arkusz fizjoterapeuty](wynik/fizjo.csv) · [Bilans](wynik/bilans.json) · [Powiązania](wynik/powiazania.csv) · [Wstrzymane](wynik/wstrzymane.csv) · [Ciągłość ID](wynik/ciaglosc.csv)

## Decyzja dla integratora

Pierwsze 30 dobrano redakcyjnie, kolejno według przydatności w podparciu, pracy stopy, bioder i tułowia, dostępności sprzętu oraz możliwości stopniowania. Zachowano też mobilność, rytm i ćwiczenia z oporem. Kolejność służy kwalifikacji biblioteki. Nie jest kolejnością realizacji treningu ani rankingiem skuteczności klinicznej. Uzasadnienie, instrukcja i dwa warianty są osobno dla każdego ruchu TOP 30.

- 21 nazw kluczowych One lub Studio i 9 już istniejących ID lab: z laboratorium RADAR. W wykazie ciągłości pozostają wszystkie 44 ID Studio i 9 ID laboratorium. 23 pozycje spoza TOP pozostają w archiwalnym katalogu. Nie usuwać ich przy scalaniu.
- 100 dalszych propozycji Free Exercise DB ma odrębne identyfikatory lab:free:ID. Kolejność 31–130 jest porządkowa. Są tu również ruchy uzupełniające i formy treningu zastępczego, w tym rower i bieg w wodzie. Przed integracją rozdzielić ich typy w istniejących słownikach. Nie wstawiać całego K100 do planu siłowego.
- Warianty odróżnia tor, kierunek, asymetria, sprzęt lub podparcie. 6 powiązań w TOP i 37 w K100 prowadzi do pokrewnego ID bazy. Pole powiazany_id nie oznacza zamienności obciążenia ani scalenia historii. Dla przykładu ruch z rotacją nie zastępuje Pallofa w antyrotacji. Mostek podłogowy ze sztangą i hip thrust z ławką zachowują różne punkty podparcia. Monster Walk wymaga dwóch gum i ruchu przód–tył. lab:band jest ruchem bocznym z jedną gumą.
- Nie utworzono dodatkowych kopii rozpoznanych odpowiedników. Unikalność sprawdzana jest po ID, nazwie, treści i kluczu Free. Rozróżnienie wariantów jest redakcyjne. Nie oznacza tego, że 130 pozycji to 130 niezależnych wzorców biomechanicznych.

## Sprzęt i bezpieczeństwo

W TOP 16 pozycji, a w K100 28 nie wymaga przyborów w opisanej wersji. Niezależnie obowiązują miejsce i asekuracja. W K100 osiem rekordów body only wymaga doprecyzowania. Krążenie stopą i wymach w przód wymagają podpory, ćwiczenie przy ścianie wymaga ściany. Warianty unoszenia nogi w bok i rozciągania w siadzie korzystają z krzesła lub maty i ręcznika. Pozostałe trzy wymagają trasy, toru lub podbiegu. Część ograniczeń to świadomy wybór polskiego wariantu. W TOP osobno zachowano matę dla martwego robaka i ścianę dla łydki.

Zatrzymano sześć mapowań poza liczbą 130. Dwa ruchy z gumą przy szyi, rozbieżność przywodzenia i odwodzenia, niepełny opis zaplecza Chair Squat, niejasność palce kontra pięta w ćwiczeniu łydki i pominięty podest. W lab:step pozostał własny opis ze skrzynią. Dla Crossover_Reverse_Lunge i Dancers_Stretch zachowano ID, znaczenie ustalono z pola name i opisu. Wskazówki źródła dotyczące treningu do odmowy i wydatku energetycznego nie zostały przeniesione.

**Wszystkie 130 czeka na ocenę fizjoterapeuty.** Najpierw 7 + 46 związanych głównie z lądowaniem, obciążeniem jednostronnym, zmianą kierunku, oporem i asekuracją. Standard nie oznacza dopuszczenia. Arkusz zawiera pytanie kontrolne dla każdej rodziny. Decyzję zapisywać na kopii wraz z recenzentem, datą i skrótem wersji. Zmiana tekstu lub warunków wymaga ponownego przeglądu. Brak dawkowania i kwalifikacji do rehabilitacji.

## Przekazanie

- **Astra II** — nazwa_pl, opis_pl, rodzina, sprzet, miejsce, asekuracja i opcjonalnie dotyczą wyłącznie wariantu bazowego. Pola latwiej i trudniej w TOP są podpowiedziami tekstowymi. W K100 czekają na dobór po ocenie. Nie zakładać, że podpowiedź używa tego samego wyposażenia.
- **Cloud III** — traktować id jako nieprzezroczysty klucz. Do porównań stosować rodzinę i powiązania. Nie wyprowadzać techniki z nazwy. Nie wygenerowano instrukcji rozpoznawania ruchu ani materiałów wizualnych.
- **Klaudiusz I** — łączyć przez ID bez nadpisywania One. Wersja laboratoryjna ma publikacja=false i zatwierdzenie=oczekuje. Import do produktu wymaga osobnej decyzji. Żadna pozycja nie została zapisana w produkcie.

## Pochodzenie i testy

Baza One 1.4.3 do prób 65bf4e3e3309e6ba68e909195a30f262e6966ba7, RADAR 9a4154d6d3c31a4989a4769b3712869e57016b55. RadarBM (1).zip identyczny z pierwszym plikiem, SHA-256 0c945ee8b3e4fd1a6d92ff773fe4e64db427e9fca7811bc9cc93248cf1c44f9d. [Free Exercise DB JSON](https://raw.githubusercontent.com/yuhonas/free-exercise-db/a304abf2afcf2d2e89db658431f2a1ae52b5ebf1/dist/exercises.json) na [Unlicense](https://github.com/yuhonas/free-exercise-db/blob/a304abf2afcf2d2e89db658431f2a1ae52b5ebf1/LICENSE) według [README](https://github.com/yuhonas/free-exercise-db/blob/a304abf2afcf2d2e89db658431f2a1ae52b5ebf1/README.md). Obejmuje komercyjne użycie JSON bez obowiązkowego podpisu. Zachowano pochodzenie. Zdjęcia poza tą kwalifikacją. Brak pobierania lub przekazywania multimediów. Polska redakcja jest wewnętrzna. Bez importu tekstów wger i bez szacowania ich dostępności językowej. [Rejestr](../rejestr.csv).

Python 3.11+, uruchomić z radar/xvi. Podać ścieżkę do pobranego pliku JSON. Generator odrzuca inną sumę SHA-256. Pozycje w next.txt są indeksami od zera wyłącznie w tym przypiętym pliku. Numer wiersza nie służy do integracji. Druga komenda porównuje wynik bajt po bajcie i wykonuje próby negatywne.

```bash
python3 -B qualify.py /ścieżka/exercises.json "$(mktemp -d)/wynik"
python3 -B doctor16.py /ścieżka/exercises.json
```

[Dowód](testy.txt). Podczas budowy usunięto fałszywy alarm walidatora dla czasownika „wyciągnij” i jawnie wpisano ratownika w źródłowy wiersz biegu w wodzie po wykryciu różnicy w asekuracji. Próby kontrolują spójność wydania, nie zastępują oceny fizjoterapeuty.

Rejestr nominacji na c9ed0b92ed142693e4a43c4851cf67c519c0f3ad bez nowej nominacji. Macierz 285 zachowana. Poprzedni roboczy RC14-G PASS, RC14-B BLOCK na 1.4.3. Bez powtarzania odbioru i bez monitorowania.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
