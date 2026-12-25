# Pakiet Astry II dla Klaudiusza I

## 0. Stan wyjściowy

Osobne drzewo robocze od 11ab4418bb6c7429456e1543bd84a3d40f18633d. Audyt na Node 24.12.0, Europe/Warsaw, Chromium, Żywe studio z historią syntetyczną oraz pamięciowy serwer One. Nie zmieniono wersji zamrożonej. Poprzedni projekt 7b94e8e612cbed76fda49bfe2fb70d96524d1536 pozostaje na własnej gałęzi.

Macierz ../DESIGN-PARYTET.md i galeria odbiorowa posługują się tymi samymi identyfikatorami. Folder before zawiera 147 zrzutów 1440 × 900. Materiały odbiorowe są dostarczane oddzielnie od aplikacji, bez baz i kont. Przed zmianami najwięcej miejsca zabierały jednakowo akcentowane karty. W widokach sportowych brakuje rytmu wizualnego etapów i łączonego odczytu formy. Studio wymaga zachowania gęstości. Treści publiczne pozostają po stronie renderera i redakcji.

## I. Fundamenty

Pliki design3/one.css i motyw.mjs, lokalne media i licencja OFL. Publiczne.mjs zawiera ścisłą listę statycznych zasobów. Po zmianie listy restart gospodarza jest konieczny. Podłączono znaczniki w index.html, convergence/centrum.html, convergence/dokumenty.mjs, ograniczenia.mjs i studio/ekran/stanowisko.html. Fallback PWA ma własny arkusz convergence/bez-internetu.css. Bez modyfikacji polityki CSP. Ustawienie jasnego motywu działa przez natywne pole i CSS :has. Panel i konto pamiętają wybór w obrębie karty. Obszar publiczny zachowuje działanie bez skryptów.

## III–V. Priorytety sportowe

Przenieść razem signature.mjs, widok-startu.mjs, widok-trenera.mjs, widok-treningow.mjs, tydzien.css i design3/sport.css. W galerii Z0, Z5–7, Z11, T0, T2, T4. Zachować adapter tygodnia i obliczenia formy. Pasek tygodnia zmienia podgląd, akcje treningu pozostają związane z dzisiaj. Segmenty mają równą szerokość, kreski oznaczają powtórzenia. Synchronizacja wykresów tylko dla tej samej osi. Wyszukiwanie działa w obrębie pobranej strony. Przełącznik kart nie zmienia kolejności. Brak zapisu filtrów i eksportu danych. Testy pierwszego zestawu 52/52. Klaudiusz III powinien skontrolować granice stronicowania, dat i uprawnień przy kolejnych zmianach.

## II, IX, XII. Strony, konto i Studio OS

Dołączyć design3/wejscie.css i design3/obszary.css po fundamencie. Galeria P0–19, ZA, TA, WA i WS. Start wykorzystuje lokalne zdjęcia ilustracyjne oraz osobne zdjęcie z podpisem redakcji. Nie przypisywać ilustracjom tożsamości trenerów. Publiczny motyw obowiązuje do przejścia na następną stronę, co zachowuje działanie bez JS. W Studio zachować token marki, reguły widoczności i uprawnienia stanowiska. Klaudiusz IV oraz Astra lokalna mogą odtworzyć sprawdzenie na urządzeniach po sparowaniu w swoim laboratorium. Brak odbioru z odległości kilku metrów.

## VI–VIII, X–XI. Moduły tematyczne

W design3/obszary.css są style posiłków, profilu, gabloty, Miasta i rozmowy. Z12, Z16, Z18, Z22, Z24–25, Z2, T3. Zachować obrazy odznak i panora­mę od Astry I. Światło na medalach reaguje jedynie na fokus i wskaźnik, bez udawania odblokowania. Zasady zgód, historia i podział wpłat pozostają po stronie One. Dla Klaudiusza II obowiązuje czeslaw/KONTRAKTY.md. Brak interpretacji emocji i nowych gestów. CSS nie wyprowadza mowy z prywatnych danych.

W składniku G0 przenieść razem składanie arkusza w skladniki.mjs i design3/world.css. Arkusz jest dodany po pobraniu przypiętego stylu, bez zmiany sum kontrolnych. Dotyczy wyłącznie menu World. Nie kopiować arkusza do zamrożonego drzewa. Astra I i III zachowują mechanikę, HUD, scenę i zakres tras. Zrestartować laboratoryjny proces po zmianie składania.

## Dodatkowy odbiór kalendarza i tabeli

Przenieść widok-planu.mjs, widok-trenera.mjs i sport.css po checkpointach sportowych. Z6 → Kalendarz miesięczny → Pokaż miesiąc pobiera tylko po działaniu osoby brakujące tygodnie przez mojKalendarz. Źródłem wpisów są także zajęcia i rezerwacje. Liczba wpisów nie jest liczbą wykonanych treningów. Wybranie daty pokazuje szczegóły. Otwórz tydzień odtwarza widok z planem i wykonaniem. T2 → Porównaj realizację planów używa danych i filtrów bieżącej strony. Przycisk z nazwą przenosi do odpowiedniej karty. Nie udostępnia nowych pól. Odbiór zawiera dodatkowe kadry M i C.
