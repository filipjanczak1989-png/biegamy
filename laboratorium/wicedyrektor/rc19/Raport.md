# RC XIX • The Coach from Hell II • One 1.4.5

**BLOCK dla kompletności przeglądu trenera.** Najważniejszy problem dotyczy kontynuacji listy po utracie zapamiętanej kolejności. Pełne odświeżenie pokazuje zgłoszenie. Test nie wykazał usunięcia zgłoszenia z bazy ani awarii innych kanałów powiadomień.

Badany produkt i gałąź wydania zgadzają się z nominacją. SHA `9ed3b0cbcf952614b4c6026b0c611b89d56666ab`. Odłączona czysta kopia. Node 24.22.3, syntetyczny czas i osoby, podłączone moduły One, lokalny HTTP, SQLite i funkcja tworząca tekst odprawy. Bez fizycznego urządzenia, klikania w UI, synchronizacji z zegarkiem, AI i produkcji. Priorytety są rekomendacjami.

## XIX-01 • P1 • XV-01 wraca po utracie kolejności

1. Zespół 50 osób. Trener Piotr czyta 12 pierwszych osób w panelTrenera. Zachowuje zwrócony identyfikator uklad.
2. Po 900 sekundach ostatnia osoba zaw9 udostępnia silny ból kolana. Trener pobiera strony 2–5, za każdym razem przekazując aktualny uklad. Zestaw 50 wierszy zawiera tylko 49 unikalnych osób. Zaw19 jest dwa razy, brakuje zaw9. Odczyt od początku ma zaw9 na pierwszej pozycji.
3. Druga droga do tego samego błędu zajmuje 60 sekund czasu symulowanego. Po odczycie strony 1 druga sesja Piotra wyszukuje kolejno „Zawodnik 10” do „Zawodnik 17”. Po zgłoszeniu bólu pierwsza sesja kontynuuje jak wyżej.

| Wariant | Pełny przegląd | Pominięcie | Dowód |
|---|---|---|---|
| Pomiar z ustaleniem ostatniej osoby | 0 i 899 s | 900, 901, 1200 s | lista.log |
| Bez dodatkowego odczytu przed zgłoszeniem | 899 s | 900 i 901 s | kontrola.log |
| Wyszukiwania w tej samej sesji | 7 | 8 i 9 | szukanie.log |
| Wyszukiwania w drugiej sesji | 7 | 8 i 9 | sesje.log |

Pliki JSON zawierają kolejność i porównanie ID, np. sesje-8.json. Dziewięć czerwonych scenariuszy dotyczy jednej przyczyny. To celowo dobrane granice, nie estymacja częstości w praktyce.

W one/uklad.mjs pamięć mieści osiem układów na klucz trenera, ważność wynosi mniej niż 900000 ms od zapisu. Brak lub wygaśnięcie daje null. W one/zespol-trenera.mjs w okolicy wiersza 308 bieżące sortowanie łączy się wtedy z dotychczasowym numerem strony. one/widok-trenera.mjs 112–116 przyjmuje zwrócony układ. Proponuję rozróżnić pierwsze otwarcie od utraty istniejącego układu. Po utracie bezpiecznie rozpocząć od strony 1 z informacją o zmianie i skrótem do nowych zgłoszeń. Nie pokazywać danych po cofnięciu dostępu. Sprawdzić również restart procesu i równoległe karty w przeglądarce. Obecne asercje sprawdzają kompletność bez przerwania. Przy jawnym przerwaniu trzeba dopisać obsługę nowego kontraktu.

## Sprawdzenie pozostałych ustaleń RC XV

- **XV-02 • P2.** plan-5000-0.json. Zawodnik ma 62,5% i oznaczenie częściowego wykonania. Trener dostaje realizacja=100 do sortowania i „wczoraj wykonane 1 z 1”. Miara liczby jednostek jest poprawna, ale nie odróżnia pełnego dystansu. Pokazać osobno częściowe wykonanie i proporcję dystansu.
- **XV-03 • P1.** plan-5000-2.json i plan-12000-2.json. Przy planie 8 km zarówno 5, jak i 12 km wpisane od razu trafiają następnego dnia do filtra „Wykonali co innego niż plan”. Po zapisie dwa dni później oba pozostają poza nim. Dane są widoczne w raportach. Warunek w one/zespol-trenera.mjs 197 dotyczy wczoraj. Oddzielić zaległe zmiany od filtra wczorajszego. Dodać datę zapisu i datę aktywności.
- **XV-04 • decyzja o zakresie zgody.** zgoda-1.json i zgoda-3.json. W obu wariantach cofnięcie D0, bieg 8034 m D1, ponowna zgoda D2. Gdy wpisano D1, trener widzi 0 m. Gdy wpisano D3, widzi 8034 m. Po korekcie i restarcie odpowiednio 0 i 8134 m. Właściciel ma w obu 8134 m. Kolejne cofnięcie daje 403 i 0 m w zespole. Nie przesądzam naruszenia prawnego. Rekomenduję domyślną granicę według daty aktywności i wyraźny wybór udostępnienia historii.
- **XV-05 • P2.** przerwa.json. Zawodniczka najpierw ustawia niedostępność 5–9 października, potem trener skutecznie zleca 8 km na 5 października. Indywidualny kalendarz trenera zna przerwę. Kalendarz grupy i plan dzisiejszy odprawy zwracają bieg bez ostrzeżenia. Pokazać kolizję bez prywatnej przyczyny.

## XIX-02 • obserwacja graniczna

W one/wykonanie.mjs 27 procent jest zaokrąglany do 0,1 punktu przed porównaniem z progami 70 i 130. Przy 8000 m wartości 5603 m (70,0375%) i 10396 m (129,95%) wywołują sygnał, a 5604 i 10395 m nie. Dwa testy w progi.log są czerwone względem ścisłego progu. Uzgodnić znaczenie progów przed zmianą. Nie traktuję tego jako P1.

## Kontrole i odtworzenie

W siedmiu wariantach biegowych porównano trzy sumy w pięciu punktach (35 zestawów). Właściciel, raport trenera i zespół zgodni. Korekta do 8051 m wytrzymuje restart serwera testowego, stara wersja dostaje 409, wycofanie zeruje sumy. Testy warsztat.mjs weryfikują spójność i zbierają obserwacje. Ich 10 zielonych wyników nie zamyka XV-02–05.

Razem 30 scenariuszy Node, 19 zielonych i 11 czerwonych (9 kompletność, 2 ścisłe progi). Brak pominiętych. Każdy zestaw uruchomiono w oddzielnym procesie. Zachowano oryginalne logi. Nie należy interpretować proporcji jako oceny całego produktu.

Rozpakuj ZIP, obok katalogu RC19 umieść czystą kopię RC19-src. W katalogu nadrzędnym uruchom poniższe polecenia. Skrypt tworzy oddzielny katalog wyników. Kod wyjścia 1 jest oczekiwany przy reprodukcji.

```sh
git clone --depth=1 --branch wydanie/one-1.4.5 https://github.com/filipjanczak1989-png/biegamy.git RC19-src
git -C RC19-src switch --detach 9ed3b0cbcf952614b4c6026b0c611b89d56666ab
sh RC19/powtorz.sh
```
