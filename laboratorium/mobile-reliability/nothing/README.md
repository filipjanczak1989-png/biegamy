# NOTHING LEFT BEHIND • niezależne laboratorium

Stan przed oficjalnym odbiorem. [Rejestr](logs/registry-final.log) wskazuje 1.4.5. Na gałęzi Cloud III podczas pomiaru nadal ONE BUTTON III. Zamrożone dowody w check146/iv/iii i zero-ghost pozostają bez zmian. Testy korzystają z odizolowanych kopii, bez zmian produktu, kluczy, prawdziwych kont, sprzętu i płatnych wywołań.

| Obszar | Werdykt | Zakres |
|---|---|---|
| Głos lokalny | NO GO dla ciągłej rozmowy | Nasłuch po cofnięciu zgody, dwa odbiorniki na tym samym profilu. Dopuszczalne wyłącznie izolowane próby QA. |
| Haiku | NO GO Windows i M12 | XXIII-01, XXIII-02 i ZG-01. Dostawca nie był wywoływany. |
| One | Wstrzymać odbiór | Pomiary wycinka roboczej wersji. Brak nominacji i otwarte ryzyko synchronizacji. |
| PWA | PASS laboratoryjny | Aktualizacja i powrót w Chromium, ponowne otwarcie i świeże profile. |
| Synchronizacja | NO GO dla gwarancji zgodności | N2 i N7, licznik ostrzeżeń po restarcie i otwarte S14. |
| FIT | PASS laboratoryjny 23/23 | 15 zamrożonych i 8 nowych prób. Bez rzeczywistych plików zawodników. |

## Alive III, Linux Chromium 156 i Node 24.12

Rdzeń `5a907db40aaf6aa55e4ce9df214033a46cc40292`, interfejs `0c52b359917bef964492c7764b69f8f23255d3dd`. Zbudowany przez build.mjs Astry II, bez zmian w pakiecie. Syntetyczne zdarzenia urządzeń oraz właściwy interfejs, serwer, SQLite i symulator. Próby częściowo się pokrywają.

- [Alive](logs/alive.jsonl) 13/17. STOP podczas inicjalizacji online i offline daje zero późnych startów. Przerwanie odczytu, spóźniona odpowiedź po STOP i alarm przechodzą. Profil i zgoda ukryte podczas nasłuchu. Wymuszone change sprawdza obsługę zdarzenia. Wysłano interrupt starego konta, bez starej odpowiedzi na nowym. Samo odcięcie sieci pozostawia lokalny nasłuch, co nie spełnia bramki dla przyszłego trybu zdalnego.
- [ZG-01](logs/revoke.jsonl) po 21,3 s lokalny komunikat limitu i po ostatniej frazie samoczynny powrót do nasłuchu. Liczba startów wzrosła z dwóch do trzech.
- [Kombinacje](logs/combos.jsonl) 5/9. Potwierdzone revoke nie zamyka wejścia podczas słuchania ani odtwarzania podczas TTS. 12 kliknięć start dało jedno wejście, 10 STOP dało 10 żądań STOP. Dwie karty jednego profilu mają po jednym aktywnym odbiorniku. To nie dowodzi dwóch fizycznych nagrań. Symulowane visibilitychange, pagehide i odłączenie słuchawek przeszły. Fizyczna blokada ekranu NOT TESTED.
- [Opóźnienia](logs/latency.jsonl) 5/6. Przytrzymanie lokalnej odpowiedzi przez 2400 ms. Zmiana profilu, STOP, zerwanie i powrót sieci po 700 ms oraz pojedyncza odpowiedź kontrolna zgodne. Po cofnięciu zgody nadal aktywne wejście. Po restarcie serwera na tym samym porcie stary klient nie uzyskał fałszywego potwierdzenia STOP. Próba restart w combos używa innego portu.
- [Pełny przepływ XXIII](logs/flow.jsonl) 4/9. Widok pamięci → zgody → formularz tekstowy → odpowiedź na ekranie → ponowne odczytanie zgód → pytanie o jazz → kontrola messages w lokalnym symulatorze. XXIII-01 znacznik Bursztyn zapisany poleceniem bez zgody na model znalazł się w następnym żądaniu w trzech wariantach, także po restarcie i przy późniejszej zgodzie na wspomnienia. Zwykła deklaracja, brak kontekstu i kontrola dodatnia przeszły. XXIII-02 pełna lokalna odpowiedź o planie obecna w żądaniu w obu wariantach bez zgody sportowej, również po jej wycofaniu. Kontrola dodatnia przeszła. To obserwacja na granicy symulatora, bez dowodu wysłania danych poza urządzenie.

## One i integralność

Robocza 1.4.6 `d5eb1ea28f8f457931920e81742554c06f4506f9`. Poprzednia 1.4.5 `9ed3b0cbcf952614b4c6026b0c611b89d56666ab`. Późniejsze przesunięcie gałęzi roboczej nie zmienia przedmiotu pomiaru.

- [Intervals](logs/d5eb1ea2-sync.log) 23/24. S14 oczekuje na zgodę na godzinę, HTTP 400 dla 06:15. Trzy utraty odpowiedzi po zapisie bez powielenia. Cofnięcie zgody, kolizje obcej aplikacji oraz zerowe usunięcie sprawdzone. [INT-08](logs/d5eb1ea2-legacy.log) 6/6 dla zachowania własności i informacji przejściowej. W pięciu przypadkach z ostrzeżeniem dokładna liczba znika po restarcie, sprawdzamy=true, wraca po synchronizacji po 61 wirtualnych minutach. Brak trwałości samego licznika.
- [Dodatkowe odpowiedzi](logs/d5eb1ea2-life.log) 5/7. N1, N3, N4 odrzucono niekompletną listę, nieprawidłowe ID i powtórzenie. N5 przytrzymanie 1600 ms. N6 po zapisie odwrócono kolejność elementów rzeczywistej odpowiedzi symulatora, zgodność 2/2. Osobno S17–19 operacja podczas oczekiwania na odpowiedź.
- **N2 i N7**. Dwa plany, HTTP 503, po 17 minutach próbnych HTTP 200 z dwoma różnymi prawidłowo wyglądającymi ID, zgodnym external_id i datami, bez zapisu u pośrednika. W obu kolejnościach One raportuje ile=2 bez błędu przy pustym kalendarzu. Po restarcie i 61 minutach nadal 2 wobec 0. To celowo nieprawdziwe potwierdzenie symulatora. W kodzie centrum.mjs licznik zasila „Wysłane biegi”. Nie zaobserwowano realnego incydentu w Intervals. Kryterium naprawy to jawne odróżnienie przyjęcia żądania od zweryfikowanej obecności i uzgodnienie rozbieżności bez powielania. Producent oraz zegarek NOT TESTED.
- L42 w tym samym logu. 42 wirtualne dni zegara synchronizacji, 42 zlecenia, cztery anulowania, po pięć zerwań odpowiedzi i 503, siedem restartów, ponowna synchronizacja. Zgodne daty i opisy dystansu 38/38, 38 różnych external_id. Osobny test od cyklu PWA.
- [PWA](logs/pwa.log) i [cykl](logs/cycle.log) 1.4.5 → 1.4.6 → 1.4.5, sekwencje 22 → 23 → 24. Dwa profile Chromium w trybie mobilnym, po 36 dni jazd, po jednej dodatkowej na każdym przejściu. Po ponownym otwarciu, wejściu z dwóch nowych profili oraz ponowieniu pierwszego zapisu listy kontrolnych dystansów zgodne 76/76, zero utrat i duplikatów. Test porównuje metry, nie komplet pól. Zmiana telefonu symulowana świeżym profilem.
- [FIT](logs/d5eb1ea2-fit.log) 15/15, [rozszerzenia](logs/d5eb1ea2-extra.log) 8/8. Zmiany czasu Warszawy, podwójna próbka, brak okrążenia z cofnięciem dystansu, duplikat z luką. Dwa różne starty 02:30 przy jesiennej zmianie czasu różnią się o 3600 s. Na jednym koncie po czterech operacjach z restartami dokładnie dwa wpisy po 3000 m. Obydwa podglądy pokazują tę samą godzinę lokalną. FIT badany przez widok importu i rzeczywisty serwer testowy z mostem laboratoryjnym.

## Powtórzenie

W pełnym klonie w tym katalogu. Node 24.12.0, Playwright Python i Node, BM_CHROMIUM=/usr/bin/chromium, npm, wolny port 8191. Zachować osobne pliki wynikowe dla każdej rewizji. Kody 1 ze sport.py i more.py wymagają sprawdzenia asercji. W JSONL sprawdzić każdy ok, null oznacza brak pomiaru.

```sh
python3 ../check146/iv/accept.py probe
# Podstawić pełny SHA badanego commitu. Przy odbiorze wydania wymagane potwierdzenie rejestru.
python3 sport.py "$SHA"
python3 more.py "$SHA"
python3 ../check145/pwa.py 9ed3b0cbcf952614b4c6026b0c611b89d56666ab "$SHA"
python3 cycle.py 9ed3b0cbcf952614b4c6026b0c611b89d56666ab "$SHA"
# BUNDLE wskazuje wynik build.mjs Alive III z czystym rdzeniem. Nowe wejścia IV wymagają osobnej weryfikacji.
python3 ../zero-ghost/alive.py "$BUNDLE"
OBSERVE_MS=21300 python3 ../zero-ghost/alive.py "$BUNDLE" delay-revoke
python3 flow.py "$BUNDLE"
python3 combos.py "$BUNDLE"
```

[Protokół dla Astry Lokalnej](ODBIOR.md) i [arkusz](arkusz.csv). Niezależny AFTER pozostaje do wykonania po publikacji IV oraz nominacji One.

ASTRA CLOUD III — MOBILE & DATA RELIABILITY
