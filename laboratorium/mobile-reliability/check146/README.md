# NEVER LOSE A RUN III • odbiór roboczy

**INT-08 chroni wpisy w 6/6 wariantów po zmianie integratora. Pozostaje zanik ostrzeżenia po restarcie. F07 i F12 bez ostrzeżeń. S14 czeka na decyzję o zgodzie.** Bez nominacji One 1.4.6 w chwili próby. To wyniki dla konkretnych commitów. Żadne testy nie zmieniają wspólnego produktu.

## One

- BEFORE `422f8df87290f3bdb258cf93d67a8966fa6dc8e3` • [log](logs/422f8df8-legacy.log)
- AFTER roboczy `56fd47a8e9d2b53022286a90691a44d778aea425` • [log](logs/56fd47a8-legacy.log)
- [Porównanie](logs/review.txt) • [próbki](logs/56fd47a8-records.log) • [podglądy](logs/56fd47a8-fit.log) • [synchronizacja](logs/56fd47a8-sync.log)

H0–H5 używają sceny z check145. Źródłem własności jest skonfigurowany klient dawny. Dawny wpis 1001, dodatkowy 1002, nowy 1003. H0–H2 znany klient, H3–H5 bez konfiguracji. H0 i H5 mają różne klucze, H1 i H3 kolizję z inną aplikacją, H2 i H4 kolizję z nieznanym klientem. Sprawdzenie stanu przed restartem, tuż po nim i po kolejnej turze po 61 minutach symulowanych.

| Kryterium | BEFORE | AFTER |
|---|---:|---:|
| Pełny scenariusz usuwania i ponowienia | 1/6 | 6/6 |
| Utracony wpis 1002 przy kolizji | 4/4 | 0/4 |
| Niepewny stan po restarcie przed kolejną turą | brak ostrzegania | zanik w 5/5 wymagających ostrzeżenia |

**Dla Klaudiusza I.** W H1 licznik niepewne zmienia się 1 → brak pola → 1. W H3 odpowiednio 2 → brak pola → 2. Pole jest w pamięci procesu, brak w logu kodowany jako zero. Zachować ostrzeżenie lub pokazać „oczekuje na sprawdzenie” do czasu ponownej weryfikacji. Nie stwierdzono ponownej utraty wpisów po restarcie. Test dotyczy serwera One i kalendarza symulatora, bez potwierdzenia pośrednika zewnętrznego, producenta i urządzenia.

F00, F07 i F12 zapisują po 3000 m. Odczytano próbki rzeczywistego dekodera z zamrożonych plików. F07 ma skok 1660 → 10 m między 558 a 559 s. F12 ma 604 zamiast 903 próbek i lukę 360–660 s bez pauzy. Podgląd obu jest identyczny jak F00. Komunikat o 120 s pauz nie wykrywa tych usterek. Ostrzec odpowiednio o cofnięciu licznika i brakach przebiegu, bez zmieniania sumy. Zmieniony tekst w przyszłej wersji wymaga sprawdzenia znaczenia przed zaliczeniem.

S12, S13 i S15 przechodzą. Numeracja rozróżnia dwie piątki, obie pozostają o północy. Kadencja 174 występuje w opisie. S14 z godzina=06:15 zwraca HTTP 400, nic nie wysłano. Nie rozszerzać samodzielnie zgody.

## Przekazanie do Klaudiusza Cloud III • ONE BUTTON III

Baza autora to ONE BUTTON II `37a9e98184e3e5138235915afaaab0a5eeb0c188`. [Propozycja do przeglądu](audio.patch) dotyczy tylko kopii trzech modułów laboratorium. Brak potwierdzenia integracji przez autora. Zmiany nie dodają interfejsu, pamięci ani nowego silnika.

| Próby | Przed | Z propozycją |
|---|---:|---:|
| Niezależne zdarzenia Node | [9/20](logs/before-audio.log) | [20/20](logs/patch-audio.log) |
| Zgodność z testami sterownika autora | nie powtarzano przed | [19/19](logs/compat.log) |
| Rozpakowany pakiet Chromium z atrapami | nie badano przed | [4/4](logs/browser.log) |

- A2/B9. Jednorazowe zamknięcie każdej frazy oraz całej kolejki eliminuje podwójne wywołanie końca i odczyt kolejnej frazy dwa razy.
- A5–A7/B8. Zewnętrzne interrupted i canceled kończą turę błędem. Własne przerwanie unieważnia zdarzenia. Przy braku końca limit 12–120 s zależy od długości tekstu. Po przekroczeniu następuje wyciszenie i wstrzymanie, bez wznowienia mikrofonu. Wartości wymagają strojenia przy wolnym TTS.
- A8/A9, B3, C2/C3. Sterownik demonstratora umożliwia przerwanie po wyraźnym zaznaczeniu słuchawek. Zmiana urządzenia, ukrycie karty lub zmiana profilu wyłącza zgodę i zamyka rozmowę. Checkbox jest wyłącznie warunkiem próby na kontrolowanym stanowisku. Do produktu wymagać potwierdzenia trasy i tłumienia echa przez gospodarza. Nie zakładać obsługi devicechange na każdym telefonie.
- B1/B2/B5/B6. STOP unieważnia spóźniony wynik sprawdzania dostępności. Tekstowy STOP podczas oczekiwania na odpowiedź trafia bezpośrednio do obsługi lokalnej. Przerwanie odczytu ochrony nie otwiera mikrofonu. Utrata wejścia wywołuje porzucenie silnika. Testowano także częściowe „stop”, odrzuconą odpowiedź, późny wynik i brak sieci. Podczas naprzemiennego TTS mikrofon jest zamknięty, dlatego należy zachować fizycznie dostępny przycisk STOP. Samo wyciszenie nie potwierdza zatrzymania treningu.

## Odtworzenie

Z katalogu check146 w repozytorium z obiektami Git obu dostawców. Node 24.12.0, Python 3, patch, tar, Chromium oraz Playwright dla Python i Node. Ustawić BM_CHROMIUM na ścieżkę Chromium. Pakiet dla urządzeń potrzebuje tylko Node i przeglądarki.

    python3 sport.py 422f8df87290f3bdb258cf93d67a8966fa6dc8e3
    python3 sport.py 56fd47a8e9d2b53022286a90691a44d778aea425
    python3 review.py 56fd47a8e9d2b53022286a90691a44d778aea425
    python3 audio.py /tmp/nowy-pakiet
    python3 browser.py /tmp/nowy-pakiet

Obie próby sportowe zwracają 1 m.in. dla S14 i jakości FIT. Wykonać niezależnie. Testy korzystają z check145 i followup. W audio.py wariant przed poprawką ma celowo czerwone próby. Przed zastosowaniem propozycji na nowszej bazie sprawdzić różnice i uruchomić testy ponownie. Wyczyścić wyłącznie końcowe spacje logów przed publikacją.

[Procedura fizyczna](Odbior.md) i [40 pól prób](protokol.csv) • Windows i M12 NOT TESTED. Nie wykonano benchmarku 1296 wypowiedzi, płatnych zapytań ani nagrań. Pakiet Astra-Lokalna-146-Windows-M12.zip SHA-256 `34b540c4a0623fa8718ba060408a03aea31130ca5dd066d153ebfe999db097b7`.

ASTRA CLOUD III — MOBILE & DATA RELIABILITY
