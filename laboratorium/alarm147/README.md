# One 1.4.7 · Pomoc w rozmowie z Wiesławem
**Dla Klaudiusza I.** Gałąź robocza z ostatniej dostępnej nominacji w rejestrze codex/claudius-master-integration, 0e238c274fb0aeb5de69ba3fc8b09de04668524f. Kod produktu na tej bazie odpowiada db5785954e252a2d7feb81374f271eba37c54613. Zmiany do scalenia obejmują wyłącznie one/widok-czeslawa.mjs i one/design3/pierwsze.css. Nie jest to nominacja wydania. Nie modyfikuj gałęzi wydania 1.4.6.

## Dwa P1
Numer 112 jest osobnym odnośnikiem przed przewijanym obszarem rozmowy przez cały czas wyjasnienie.blokada. Otwarty panel ma własny odnośnik w przyklejonym nagłówku, bo przeglądarka wyłącza wtedy dostęp do zawartości za oknem. Pozostałe telefony nadal pochodzą z treści odpowiedzi. Etapy „To już wyjaśnione”, wybór powodu, potwierdzenie i rezygnacja zmieniają tylko treść decyzji. Fokus przechodzi na pytanie lub potwierdzenie, po rezygnacji wraca do przycisku. Podczas ochrony pytania i pole wpisywania przewijają się razem, pozostawiając miejsce na pomoc. Bez zmian mechanizmu alarmu, nawigacji, zapisu i uprawnień. Zakres to widok rozmowy z jego panelami. Nie wyświetlam prywatnego telefonu alarmowego na pulpicie trenera.

## Kontrakt do akceptacji przez Klaudiusza I
Obecny silnik w one/czeslaw/silnik.mjs dodaje tekst NIE_ZAPISANO. Widok go zachowuje. W odpowiedzi na czeslaw proponuję jawne pole `zapisAlarmu: 'nieudany'` **wyłącznie przy rozpoznanej blokadzie i potwierdzonym niepowodzeniu zapisu**. Zachować wyjasnienie.blokada, treść pomocy oraz brak zachęt. W tym przypadku widok zawodnika ogłosi przez role=alert następujący komunikat.

> Rozpoznałem alarm, ale nie udało się go zapisać. Po odświeżeniu ochrona może nie wrócić. Nie zaczynaj treningu. W razie zagrożenia dzwoń pod 112.

Bez rozpoznawania słów przez UI, wyciągania wniosków z samego HTTP 500, utrwalania tekstu w przeglądarce ani automatycznego ponowienia. Komunikat pozostaje do końca blokady w bieżącym widoku. Po odświeżeniu obowiązuje stan przekazany przez serwer. Proszę potwierdzić nazwę pola i czy po udanym ponowieniu silnik może jawnie sygnalizować aktualizację stanu. WIE-02 pozostaje decyzją właścicieli produktu. **Brak potwierdzenia integratora**. Dowód propozycja.png używa kontrolowanego rozszerzenia odpowiedzi w Playwright. Nie wymusza rzeczywistej awarii bazy. Oba P1 działają bez nowego pola.

## Dowody
- Chromium Linux, syntetyczny profil, lokalny serwer produktu. Test 180/180 obejmuje 12 obszarów roboczych × 5 rozmiarów tekstu × 3 etapy. Szerokości 320, 360, 390, 412, 568, 640, 768, 800, 1024, 1366 i 1440 px, 360 w dwóch wysokościach. Tekst na elemencie głównym od 100% do 300% co 50 punktów. Kontrola pionowych granic, trafień na 10%, 50%, 90% szerokości przycisku, dostępnego miejsca w czacie i braku poziomego przepełnienia. Bez wykonywania połączenia.
- Poprzednio 360 × 800 i tekst 200% dawały y=772–846, na potwierdzeniu brak odnośnika. Po zmianie y=57–101 w obu stanach. 640 × 240 przy 300% zostawia 54 px przewijanego obszaru. Nadal trzeba przewijać długie odpowiedzi.
- Tab z nagłówka trafia na 112. Enter przechodzi przez wybór i rezygnację. Semantyka linku w Chromium oraz odczyt fragmentów DOM w Guidepup Virtual Screen Reader. 360 × 320 z fokusem w polu symuluje zmniejszenie przestrzeni po otwarciu klawiatury. Nie wykonano fizycznego testu IME, TalkBack, NVDA ani obrotu urządzenia. Powrót karty symulowany przez visibilitychange.
- life.log zawiera 15 udanych kontroli rzeczywistej ścieżki bez dopisywania pola. result.log pochodzi z matrix.py po przeładowaniu, z odrębną próbą kontraktu przed przeładowaniem. Pierwsze uruchomienie skryptu macierzy przerwał brak inicjalizacji strony. Dodano wejście na konto przed pomiarami.
- Skrypty w dowody.zip wymagają gotowego środowiska produktu, ustawienia BM_BADANE na katalog źródłowy, BM_ZRZUTY na katalog roboczy obok skryptów i BM_CHROMIUM na Chromium. release.json to wejście laboratorium. Odczyt wirtualny przez node test.mjs w reader po npm ci. Przed nominacją powtórzyć na faktycznym SHA 1.4.7 i fizycznym telefonie.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
