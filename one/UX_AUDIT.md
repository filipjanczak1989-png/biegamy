# Przegląd ścieżek w Chrome

## Zawodnik

[Wcześniejszy dzień](widoki/dzien.jpg) zajmował niewielką część ekranu. Nie pokazywał tygodnia, celu i drogi do skrzynki. [Nowy dzień](widoki/dzien-nowy.jpg) wykorzystuje wspólny plan i cel, wyróżnia bieżącą datę i oddziela zadanie dnia od naliczania kilometrów. Zrzuty przedstawiają różne daty testowe. Porównujemy układ, nie zmianę wyniku. Na [telefonie](widoki/dzien-nowy-telefon.jpg) ważne przyciski były początkowo poniżej siedmiu wierszy planu. Teraz są przed listą. Chrome sprawdza ich pozycję w widoku 390 × 844 i brak poziomego przepełnienia. Sprawdzono także [tablet](widoki/dzien-nowy-tablet.jpg) oraz komputer 1366 × 940.

Po zapisaniu dwóch wpisów pojawia się 650 kcal zarówno w dzienniku, jak i w dniu. Brakuje jeszcze odczuć, przypomnień i pełnego kalendarza startów. Dzisiejsza mobilność wymaga ręcznego potwierdzania. Weryfikacji wymaga powrót ze zmienionym w innej karcie planem.

## Trener

[Wyszukiwanie w grupie](widoki/zespol-telefon.jpg) i [edycja tygodnia](widoki/plan-mobilny.jpg). Wybór dwóch dni bezpośrednio w planie zastępuje dwa pola i przycisk w częstej operacji zamiany. Formularz też jest dostępny. Pierwsze wskazanie pozostawia fokus i można je anulować. Zmiana trafia do szkicu. Przeciąganie sprawdzono syntetycznymi zdarzeniami DOM, Enter przez protokół Chrome. Gestu palcem na telefonie nie sprawdzono. Pełna periodyzacja nie jest dostępna.

## Właściciel studia i administrator

[Studio](widoki/studio.jpg), [administrator](widoki/administrator.jpg), [operator](widoki/operator.jpg) przedstawiają scenariusze testowe. Oddzielne role ograniczają kontekst, ale przed wdrożeniem potrzebne są m.in. kompletne grafiki, karnety, izolacja wielu lokalizacji oraz testy uprawnień każdej operacji. Brak płatności.

## Odbiór i urządzenie

[Logowanie](widoki/mobile-logowanie.jpg), [centrum odbioru](widoki/mobile-odbior.jpg), [lokalny dzień](widoki/mobile-dzien.jpg), [asysta](widoki/mobile-ruch.jpg) i [historia](widoki/mobile-historia.jpg) to zrzuty przeglądarki. Nie są zrzutami systemu Samsung. Galeria zawiera również poprzednie wersje. Nie wykonano pełnego audytu czytnika ekranu, fizycznego pilota, ani czytelności z kilku metrów.

Studio. W Chrome 390 × 844 po wejściu przez recepcję [Moje wizyty](widoki/ix-wizyta.jpg) pokazały 3 wejścia oraz 1 s. Po pierwszej próbie usunięto 0 min i zawijanie kontekstu strefy. Na drugiej karcie osobne konto ma 4 wejścia i pustą listę. Bez testu fizycznego telefonu.

Zrzuty Chrome. Porównaj [poprzedni widok posiłków](widoki/porcja.jpg) z [odczytem archiwum](widoki/ix-archiwum.jpg), [trasę](widoki/world-bieg.jpg) z [komunikatem o pauzie](widoki/ix-pauza.jpg) i [raport recepcji](widoki/wizyta.jpg) z [raportem klienta](widoki/ix-wizyta.jpg). To różne stany procesu, nie pomiar porównawczy na tym samym urządzeniu.

[Odwołanie rezerwacji](widoki/ix-rezygnacja.jpg) w Chrome 390 × 844. Enter otwiera dodatkowe potwierdzenie. Komunikat o rezerwacji początkowo zakrywał selektor klienta. Po poprawce potwierdzenie pokazuje osobę, zajęcia i godzinę bez tej nakładki. Zdjęcie pochodzi z testu w pamięci. Lokalny serwer z SQLite ma osobną informację o trwałości.

W Chrome przy 390 × 844 po rezerwacji widać saldo, pełny termin, komunikat o rezerwacji i rozwinięte potwierdzenie zwolnienia miejsca. Brak przewijania w poziomie. Widok w widoki/x-wizyta.jpg. Test nie obejmuje fizycznego telefonu.

Historia zawodnika przy 390 × 844 • [przed](widoki/x-historia-przed.jpg) i [po](widoki/x-historia.jpg). Data pod nagłówkiem w jednym wierszu. Przejście Enter na starsze wpisy przenosi fokus na nagłówek. Przycisk powrotu do najnowszych jest widoczny nad archiwum.

W widoku historii [podgląd importu](widoki/x-import.jpg) oddziela datę biegu od tygodnia mobilności. Komunikat o braku zmiany planu pozostaje widoczny pod wynikiem. Zweryfikowany w mobilnym układzie Chrome na syntetycznym planie.

Alpha XI • [trener](widoki/xi-plan.jpg) i [zawodnik](widoki/xi-dzien.jpg). Po przeglądzie dodano nazwę zawodnika przy zmianie, połączono km z liczbą na małym ekranie i poprawiono sprzeczność dzisiejszego biegu z szablonem w tygodniu. Chrome sprawdza aktualny wiersz oraz brak edycji w roli zawodnika.

[Kalendarz 390 × 844](widoki/xi-kalendarz.jpg) odtwarza dystans 7,125 km z Mojego dnia. Wysokości wierszy dostosowują się do liczby treningów. Kalendarz pozostaje tylko do odczytu.

[Podsumowanie siedmiu dni](widoki/xi-jedzenie.jpg) • 390 × 844 w Chrome. Porównano rozkład siedmiu dni i widoczność nawigacji z dziennikiem jednego dnia. Widać, które dni nie mają danych i ilu wpisów dotyczy skład.

Widok zawodnika 390 × 844 po odwołaniu w widoki/xi-odwolanie.jpg. Odwołany bieg wyświetla się poza listą aktywnych. Widać 5,033 km bez utraty metrów i oddzielny przycisk potwierdzenia odczytu. Pełna historia wymaga przewijania. Test z emulacją szerokości w Chrome.

Alpha XII • [telefon](widoki/xii-trening.jpg) i [pion](widoki/xii-pion.jpg). Seria, następny ruch i przerwanie dostępne w jednym widoku. W Chrome kontrola dolnej krawędzi przycisków i braku przewijania poziomego dla pierwszej serii. Rozmiary CSS nie potwierdzają czytelności z kilku metrów. [Panel realizatora](widoki/xii-podcast.jpg) i [plansza](widoki/xii-obs.jpg) po poprawieniu przycinania oraz odseparowaniu rekwizytów.

Po Alpha XII • [trening pionowy](widoki/xiii-pion.jpg), [pauza realizatora przy symulacji mowy](widoki/xiii-glos.jpg), [raport roczny](widoki/xiv-rok.jpg) i [makro na telefonie](widoki/xvi-makro.jpg). W telefonie energia i data trafiają do jednego wiersza, cel pod nimi. Wyjście fizycznego monitora i czytelność z dystansu nadal wymagają próby.

Iron Engine • Chrome, konta testowe. Porównaj [pierwszą wersję etapów](widoki/xiv-odcinki.jpg), [plan mieszany](widoki/iron-plan.jpg) i [cele na telefonie](widoki/iron-cele-mobilnie.jpg). Korekta typu biegu i zwijane cele odcinka. [Raport](widoki/iron-sezon.jpg) ukrywa koniec sezonu dla innych okresów. [Bilans](widoki/iron-bilans.jpg) rozdziela sumę wszystkich wpisów od dni z celem. [Sala](widoki/iron-sala.jpg) rozróżnia wolne stanowiska i urządzenia próbne. Zrzuty z przeglądarki nie sprawdzają dotyku, odległości od lustra ani Samsunga.

Nocny przegląd Chrome. [Pomiar](widoki/noc-pomiar.jpg), [historia](widoki/noc-analiza.jpg), [wolne miejsce](widoki/noc-kolejka.jpg), [wejście](widoki/noc-studio.jpg), [wybór](widoki/noc-zaproszenie.jpg), [pokaz](widoki/noc-pelny.jpg). Poprawiono sprzeczny komunikat o rezerwacji i nadpisywanie stanu głosu. Próba w rozmiarze telefonu nie kwalifikuje WebView ani ekranu recepcji.

[Odcinki i udostępnione samopoczucie](widoki/noc-odczucia.jpg). Chrome --biegi przechodzi od zapisu prywatnego na szerokości 390 px do świadomego udostępnienia i widoku trenera na 1366 px. Bez odczytu przez czytnik ekranu i bez fizycznego telefonu.

Odpowiedź przy odcinkach na szerokości 390 px. [Przed](widoki/noc-odpowiedz.jpg) trzeba było przewinąć formularz. [Po](widoki/noc-komentarz.jpg) komentarz widać przed liczbą powtórzeń. Dwie próby Chrome --biegi zakończone kodem 0.

[Etykieta przed](widoki/noc-etykieta.jpg) i [po](widoki/noc-etykieta-po.jpg). Masę przepisu przeniesiono pod przycisk. W widoku występują równocześnie dawna wartość porcji, dawna receptura i poprawiona etykieta.

Trust Chain • zrzuty 390 × 844 w FABLE_HANDOFF.md. Przy 390 px skrócono nagłówek licznika, w podglądzie biegu usunięto powtórzenie tekstu i formularz edycji. Oryginalny formularz oceny pozostaje w historii biegu.

Chrome • CP-04 i Studio • widoki/cp04-*.jpg oraz widoki/studio-cykl*.jpg w 6ce038e2107f947eb2b1fccd9ab379bc3d4e16ba. Telefon 390 × 844 i analiza trenera 1366 × 940. Poprawiono rozróżnienie różnicy celu od pewności, fokus daty po odblokowaniu interfejsu oraz wyrównanie wyboru wyjątków grafiku. Otwarty odbiór klawiaturą ekranową i czytnikiem na urządzeniu.
