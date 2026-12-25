# Odbiór użytkowy • 11ab4418bb6c7429456e1543bd84a3d40f18633d

**Ocena**. Dzień, plan i dziennik mają wspólną hierarchię i dobrze prowadzą przez typowe czynności. Zmiana kontekstu na studio, grę i rozbudowane widoki Heritage wciąż przypomina przejście do innych narzędzi. Beyond Premium V2 nie jest interfejsem tego wydania.

## Jak sprawdzałem

Pierwsze przejście bez instrukcji, w Chromium przez Playwright, zapis w logs/walk. Z ekranu wyboru osoby przez Zawodnika 02 dotarłem do kalendarza, potem do trenera niezależnego i właściciela siłowni. Ten pokaz pozwala poznać nawigację. Przejście na konta żywego studia i testy kontraktów nastąpiły osobno. Widoki były otwierane także od nowa przez stronę główną. Nie był to jeden nieprzerwany tydzień jednej osoby. Pełne akcje zapisu sprawdzano w oddzielnych scenariuszach produktu w logs/official/Chromium-pod-izolacją.log. Scenariusze są odtwarzalne przez node one/convergence/proby.mjs z identyfikatorami podanymi niżej.

|Rola|Przejście i dowód|Granica|
|---|---|---|
|Zawodnik|publiczna, konta, control-center, przejscie, atleta. Rejestracja, powrót, profil, pytanie o trenera, zgody, organizacja i rola. Powiadomienia i skrzynka.|Lokalny odpowiednik logowania. Wybór osoby bez hasła w studiu omija normalny onboarding.|
|Tydzień|tydzien, dziennik, atleta-kalendarz i atleta-generator. Kalendarz, własny plan, opis, ręczny bieg, siła i rower, korekta, wycofanie, odczucia i odpowiedź. Skrypt proba-dziennika.py rozdziela 31,2 km roweru oraz 40 minut siły. Starej notatki nie odsłania samo pierwsze nadanie zgody.|Zatwierdzony plan w kalendarzu jest do odczytu. Planowanie i edycja są w innych widokach.|
|Wykonanie|fit, atleta-gpx, historia, dziennik, heritage. Dopasowanie, rezygnacja, akceptacja, cele, odznaki, publikacja, wycofanie. Forma, statystyki, porównanie, rekord 10 km 45:20 w próbie startów, posiłki i kopiowanie, komunikacja.|Dane syntetyczne. Bez zegarka sprzętowego i przeliczenia starej historii.|
|Trener|dziennik, atleta-wiadomosci, tydzien, trasa. Dzień trenera, wybór osoby, rozpisanie planu, kopia treningu i tygodnia, przesunięcie przez zawodnika widoczne u trenera, utworzenie i zaznaczenie grupy Maraton, warsztat, analiza, notatka, rozmowa i starty. Dodatkowo widoki raportu sezonu, notatek i porównań w galerii.|Nie potwierdzam pełnego cyklu zarządzania grupą trenerską, wszystkich wariantów przesuwania ani poprawności każdej sumy raportu.|
|Studio|studio, studio-os, --wizyta --kolejka. Kartoteka, karnet, rezerwacja, wejście i cofnięcie, stanowisko, grupa, zakończenie, odwołanie, raport CSV, brak raportu dla recepcji, brak cudzych klientów. Nowe i wypełnione studio. Osobna próba restartu trzech procesów i powrót rezerwacji w logs/zgodny.|Kiosk, skaner i urządzenia laboratoryjne. Bez potwierdzenia fizycznej pracy stanowisk.|

## Nawigacja i bariery

- Na telefonie zakładki Dziś, Plan, Dziennik, Forma i Kuchnia są łatwe do odnalezienia. Pozostałe moduły wymagają rozwinięcia menu. Bezpośrednie przejście z kalendarza do miejsca edycji ułatwiłoby pracę. Selektor roli jest skrócony przy 390 px (GC-10).
- Ciemny Signature ma zwarty krój nagłówków, pomarańczowe akcenty i wiele tekstu. Wykresy i sumy łatwiej czytać na szerokim ekranie. W Studio OS pojawia się drugi poziom nawigacji z własnym menu. Ilustrowana ulica i World mają odrębne sterowanie. Warto utrzymać tę samą informację o roli i kierunku powrotu.
- W V2 7b94e8e6 na 390 i 1280 px działają warianty jasny i ciemny. Dzień z fotografią bieżni, duże pochylone nagłówki i oddzielone kolumny wykresu nadają więcej przestrzeni danym. V2 to mniejszy zakres ekranów. Nie potwierdzam obu motywów na całej ścieżce One. Testy Signature na 360, 390, 768, 1080 i 1920 px oraz przegląd ekranów ról nie zgłosiły przewijania w bok. To nie jest pełna kontrola WCAG ani urządzeń mobilnych.
- Początkowa odmowa logowania wynikała z zablokowania także drugiego lokalnego portu emulatora. Po dopuszczeniu usługi lokalnej wejście działało. Własny selektor „Ostatni trening” przekroczył limit. Nie dowodzi to martwego przycisku. Zrzut z czasu przejścia kalendarza jest ciemniejszy, po odczekaniu widok jest czytelny. Nie potwierdzono utraty zapisu. Oddzielnie odnotowano utratę ramki gry i dwa niepowodzenia testów World.
- W Galeria.html rozdzielono kadry porównawcze i pomocnicze. Pierwsze otwarcia V2 z pliku i błędne wskazanie serwera odrzucono, ślad jest w logs/design-*. Porównanie dotyczy udanego otwarcia lokalnym HTTP z logs/design.
