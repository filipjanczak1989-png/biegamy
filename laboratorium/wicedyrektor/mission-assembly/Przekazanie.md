# BiegaMy One · przekazanie do integracji

Migawka GitHuba z 31.12.2026. Baza robocza 37a8c607. To propozycja kolejności prac. Brak nominacji 1.4.7 w sprawdzonym rejestrze.

## Najkrótsza droga do pierwszego biegu

1. Klaudiusz I przyjmuje decyzję o pytaniu przy przesuniętym zegarze. Aktualizuje wpis w STAN.md i scala łatkę 03 z Cloud II.
2. Następnie uzgadnia kod One w Native Run. Jedno APK wskazuje konkretny SHA One. Astra II i III dostają tę samą wersję formularza wyboru pomiaru.
3. Równolegle Cloud I dostarcza widok trasy, Astra V dokumentuje odzyskanie brakujących wpisów. Przed prawdziwymi danymi trzeba wyjaśnić zakres możliwej utraty.
4. Osobnym torem Cloud III i Astra II składają zgodną parę. Czesław przekazuje lokalny głos i warunki jego dystrybucji. Astra Lokalna zachowuje jedną paczkę do odsłuchu obok wcześniejszych instalacji.
5. Integrator zapisuje wersje, zakres i wyłączenia. Po nominacji niezależne odbiory i jedna sesja sprzętowa. Pozostają do rozstrzygnięcia retencja ochrony po 30 dobach oraz zakres widoczności wcześniejszych biegów dla trenera.

## Miejsca współpracy

Łatka 03 i różnice wersji Androida obejmują wspólnie one/bramka-fit.mjs oraz one/convergence/centrum.mjs. Różnice treści nie przesądzają o konflikcie Git. Widok wyboru pomiaru wymaga ustalenia kolejności z Astrą II. Historyczne przypisania Cloud I i II w PRZYDZIALY.md są niespójne z bieżącym podziałem. Tutaj Cloud I prowadzi mapy, Cloud II obliczenia i odznaki. 

## Dostawy

### One 1.4.7 · Klaudiusz I

[codex/claudius-stabilizacja-133 @ 37a8c607](https://github.com/filipjanczak1989-png/biegamy/blob/37a8c607edd7fa7e181346180ee07abf129f47ae/one/koordynacja/STAN.md) · W kodzie

Oddzielne zgłoszenie i wyjaśnienie alarmu działa przez API bez czatu. 1.4.7 pozostaje robocze.

Zapisz w FINAL-ASSEMBLY.md jeden zestaw wersji One, APK i opcjonalnego Wiesława. Rozdziel dostawy podstawowe i opcjonalne. Wskaż jawnie, które moduły uruchamia czysta instalacja.

### Podwójna godzina 02:10 · Cloud II → Klaudiusz I

[claude-cloud/science-of-running @ 802c4da9](https://github.com/filipjanczak1989-png/biegamy/blob/802c4da9aadb45baa4d3115af1077995fde1a441/one/sport-science/dostawa-odznaki/03-przestawiony-zegar.patch) · Do scalenia

Łatka 03 zmienia 13 plików. W RC XXXIX przy dwóch pomiarach jednego biegu One zapisało 24 km zamiast 12. Łatka zachowała wybór użytkownika.

Przenieś łatkę 03 na docelowe One przed synchronizacją z Native Run. Zachowaj wybory „ten sam” i „osobny”. Uzgodnij z Astrą II tekst pytania. Nie nadpisuj zmian w bramka-fit.mjs i centrum.mjs starszą kopią z Androida.

### Telefon i dziennik · Klaudiusz I · Native Run

[codex/native-run-integration @ 0be0bd7a](https://github.com/filipjanczak1989-png/biegamy/blob/0be0bd7a34913ba983884926fdb7792cb758d357/one/convergence/bieg-z-telefonu.mjs) · Różne wersje

8 z 8 wybranych plików One odpowiada 1.4.6. Cztery różnią się od 1.4.7. W bieg-z-telefonu.mjs doszła obsługa wyboru „nowy”.

Po integracji 03 przenieś docelową wersję One do gałęzi Native Run zgodnie z jej procedurą budowy. Sprawdź obsługę osobny, duplikat i nowy. Dołącz do APK identyfikator źródłowego One i rewizję Androida. Zachowaj kolejkę oczekujących treningów.

### Trasa po biegu · Cloud I → Astra II

[claude-cloud/maps-and-sports-intelligence @ 438744a0](https://github.com/filipjanczak1989-png/biegamy/tree/438744a0ccdc5ced32cf337c0734f46836eca45f/one/mapy) · Do scalenia

Istnieje kod map. Drzewo integratora nie zawiera katalogu one/mapy. One ma już własny przebieg aktywności.

Wykorzystaj istniejący przebieg aktywności i oddaj Astrze II pojedynczy widok trasy działający bez zewnętrznego podkładu. Ustal mapowanie czasu i luk GPS. Podkład sieciowy tylko po zgodzie. Wskaż minimum na pierwszy bieg.

### Replay i historia · Cloud I

[claude-cloud/my-running-story @ a4d8bfd1](https://github.com/filipjanczak1989-png/biegamy/tree/a4d8bfd107495da6823d6b99736b499783c7888c/one/sports-story) · Opcjonalne

Gałąź historii zawiera również zmiany w katalogu map. W One brak katalogu one/sports-story.

Porównaj obie wersje one/mapy. Wskaż jedną mapę i osobny moduł Replay. Nie wprowadzaj drugiej kopii map przy przenoszeniu kart historii. Dostarcz zależności i sposób ukrycia Replay.

### Odzyskiwanie danych · Astra V → Klaudiusz I

[astra-cloud-v/ruszamy-infrastructure @ 6a45129c](https://github.com/filipjanczak1989-png/biegamy/blob/6a45129cc6d0a07ebec03679c598dbec4ac725fe/laboratorium/infrastructure/ready-viii/README.md) · Do scalenia

READY TO RUN dotyczy już roboczego One 37a8c607. Odbudowa przyrostowa pozostaje w laboratorium.

Przenieś do planu integracji warunki odbudowy, zakres możliwej utraty i źródło późniejszych wpisów. Wyłącznie izolowana VM i dane syntetyczne.

### Alive VIII · Astra II → Cloud III

[astra-cloud-ii/alive-viii @ a31e5294](https://github.com/filipjanczak1989-png/biegamy/blob/a31e5294771d3879dc111ffb64cc6667769af54c/laboratorium/bring-to-life/real-viii/README.md) · Różne wersje

Instrukcja Alive VIII przypina rdzeń 2c5dc664. Cloud III ma już dostawę Wiesław XI.

Uzgodnijcie jeden SHA rdzenia, port głosu i konfigurację. Opiszcie w paczce Windows dokładne wersje widoku i rdzenia. Zachowajcie wariant tekstowy bez mikrofonu i osobny lokalny odsłuch.

### Wiesław XI · Cloud III → Astra II

[claude-cloud/your-running-companion @ af9e65eb](https://github.com/filipjanczak1989-png/biegamy/blob/af9e65ebfc2c65457ee1aaa52bb37e366478ca26/wieslaw-lab/rozmowy-11/README.md) · Opcjonalne

Raport opisuje 104 syntetyczne rozmowy z atrapą modelu. Żywy Haiku pozostaje bez odbioru.

Przekaż zgodny z Alive adapter, jawny wyłącznik i manifest plików. Wyłączenie pomocnika pozostawia działające One. Nie uruchamiaj płatnego AI.

### Release Doctor · Astra I

[astra-cloud-i/nothing-left-behind-II @ b08bf059](https://github.com/filipjanczak1989-png/biegamy/blob/b08bf059a4685aef4e3498f85996a6c3107d516f/.github/doctor/nr11/README.md) · Po zamrożeniu

Release Doctor XI obejmuje 37a8c607 i 20 spraw dla Dyrektora. Pełny AFTER czeka na nominację.

Powiąż dyrektor.csv z listą zadań integratora. Zachowaj pierwsze BiegaMy do czasu odbioru złożenia.

### Telefon i głos · Astra III

[astra-cloud-iii/never-lose-a-run @ 8a26078d](https://github.com/filipjanczak1989-png/biegamy/blob/8a26078d54c21cd1547fb5a6c6d2206162ba3b02/laboratorium/mobile-reliability/xi/README.md) · Po zamrożeniu

Raport XI dotyczy 37a8c607. Astra III rekomenduje wstrzymanie automatycznych rekordów dla F16 i F20.

Uzgodnij z Cloud II kwalifikację wątpliwych pomiarów do rekordów. Przygotuj jedną sesję sprzętową z Astrą Lokalną po zamrożeniu wersji.

### Niezależna decyzja · Astra IV · Janusz

[codex/janusz-xvii-odbior-146 @ 1886f82c](https://github.com/filipjanczak1989-png/biegamy/commit/1886f82c3f75feeb6be559d4282f8936743b487d) · Po zamrożeniu

Wskazany raport publiczny dotyczy odrzuconego 1.4.6. Prywatne banki pozostają poza panelem.

Zachowaj oddzielne werdykty dla podstawowego One i opcjonalnego Wiesława na dokładnych wersjach dostawy. Nie otwieraj egzaminu przed nominacją.

### Granice odzyskiwania · Wicedyrektor

[wicedyrektor/rc39 @ d22b940c](https://github.com/filipjanczak1989-png/biegamy/blob/d22b940cba0f575e39f5580842fa62ce21ddaa62/laboratorium/wicedyrektor/rc39/README.md) · Dowody

W RC XXXIX po otwarciu najstarszej kopii było 500 biegów. Tester dostarczył pozostałe 1000.

Do odbioru RC XL przyjmij jeden zamrożony zestaw. W raporcie rozdziel automatyczne odtworzenie i ponowne dostarczenie danych.
