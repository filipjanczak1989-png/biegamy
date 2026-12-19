# Następne prace

Bazą jest 29326638, wersja 0.1 Alpha. Aktualny stan w PROGRESS.md i TEST_RESULTS.md. Wznowienie w izolowanym worktree przez polecenie dla Codexa:

> Kontynuuj Czesław Next na codex/czeslaw-next-1.0 z bieżącego HEAD. Przeczytaj NEXT_TASKS.md, PROGRESS.md, BLOCKERS.md i TEST_RESULTS.md. Zachowaj izolację, ręczne liczenie, blokady sprzętu, prywatność oraz draft PR 7. Nie wdrażaj i nie scalaj.

1. Diagnostyka przeglądarki jest dostępna. Zweryfikować kod serwera na Linux i Chromebooku po udostępnieniu tych urządzeń.
2. Porównać obecną nawigację z urządzeniem docelowym. Zestawić z zatwierdzonymi materiałami po ich udostępnieniu. Nie zmieniać oryginalnego SVG.
3. Kontrakt próbny znajduje się w integracja/README.md. Po testach Ultra i awarii robota kolejne prace obejmują odzyskiwanie próbek po przerwaniu procesu Android, testy odcięcia WebView i testy kontraktu na styku warstw. Warstwa kont pozostaje odłączona.
4. Przed próbami Androida sprawdzić dostępność JDK i SDK, następnie zbudować pakiet i przejść odbiór usług terenowych.
5. Przy kwalifikacji Vision użyć docelowego sprzętu i ręcznych oznaczeń. Sprawdzić ciągłość, błędy powtórzeń i opóźnienie, a także obecność drugiej osoby. Żadnej automatycznej zmiany progów, trybu liczenia ani dostępu do urządzeń.

Aktualizacja po próbie mostka. Walidacja formatu i odcięcie poprzedniej sesji są gotowe w JS. Dalej sprawdzić w izolacji przerwane zapisy, opóźnione odpowiedzi renderera i monotoniczność kolejnych potwierdzeń po ponownym uruchomieniu. Nie utrwalać surowych próbek. Dopiero po uzyskaniu dostępu do JDK, SDK i urządzenia osobno zweryfikować proces usługi, wygaszony ekran i odbiorniki.

0.3. Zachować kontrole z CHROMEOS.md i WIDOKI.md. Powtarzać próby modelu w parach o tej samej długości i konfiguracji okien. Dalej katalog ruchów, zatwierdzone kwestie, odzyskiwanie treningu i próby odporności. Przy wznowieniu sprawdzać git status i ostatni commit w izolowanym worktree.

Biblioteka zawiera 40 ćwiczeń. Zlecić trenerowi ocenę opisów, kątów rysunków, dawek i przejść. Nie rozszerzać na tej podstawie kwalifikacji Vision.

Po odsłuchu. Sprawdzić naturalność 150 kwestii i reakcje na urządzeniu, powtórzyć próby po odłączeniu sieci. Dalej testy trwałości i odporności sesji, scenariusze Ultra i kwalifikacja Vision. Nie odblokowywać liczenia.

Kontynuacja po próbach Ultra. Rozpocznij od git status i HEAD codex/czeslaw-next-1.0, PR 7. Sprawdź najnowsze TEST_RESULTS.md. Wykonaj długi przebieg 60 minut w laboratorium, powtórz porównania na zakwalifikowanym sprzęcie. Przetestuj przerwanie zapisu mobilnego i połączenia ekranów. Zweryfikuj pełny zestaw regresji na zamrożonym wydaniu. Oddzielny audyt nadal wymagany.

Wznów od HEAD PR 7 po naprawie obsługi zerwania Chromium. Porównanie jednej minuty na jednym i trzech oknach znajduje się w lab/PROBY.md. Powtórz w odwrotnej kolejności, zrób 60 minut i kwalifikację po uzyskaniu dostępu do urządzeń. Bez odblokowania automatycznych powtórzeń.
