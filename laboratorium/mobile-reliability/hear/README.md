# CAN YOU HEAR ME? · AFTER ONE BUTTON IV

**NO GO dla rzeczywistej rozmowy na Windows i M12.** SHA badanego demonstratora 871b44ffbeca7209ba9b59f69a99fa7d5c2b9c6f. Pakiet utworzony przez wieslaw-4/pakiet.mjs. Strona główna serwera IV z Alive III kontrolowanym przez manifest. Linux, Node 24.12.0, Chromium 156.0.8078.79, Playwright. Wyłącznie lokalny symulator, atrapy ASR, TTS, modelu i drugiego czytnika. Zero płatnych wywołań. Brak pomiaru sprzętu, rozpoznania słów i prawdziwego Haiku.

| Zakres | Werdykt | Powód |
|---|---|---|
| A. Lektor lokalny | NO GO w Alive | Zwykły koniec i limit działają. Cofnięcie zgody pozostawia dźwięk. Pisanie bez mikrofonu daje wyłącznie tekst. |
| B. Mikrofon lokalny | NO GO | STOP w trakcie inicjalizacji działa. Cofnięcie zgody podczas nasłuchu go nie zamyka. Dwie karty mogą słuchać jednocześnie. |
| C. Rozmowa ciągła | NO GO | Po cofnięciu zgody w trakcie TTS następuje powrót nasłuchu. |
| D. Haiku | NO GO do próby live | W4-02 i obecność anulowanej tury w kontekście po lokalnym STOP. Sam dostawca NOT TESTED. |
| E. Drugi czytnik | NO GO w całym przepływie | Priorytet alarmu i odwołanie online działają. Brakuje skutecznej blokady kolejnego etapu przy utracie sieci. |

## Najważniejsza reprodukcja dla Cloud III

[gate.py](gate.py) używa serwera HTTP, widoku IV, pamięci i sportu z pakietu, z podstawionymi lokalnymi adapterami na granicy czytnika i modelu. Jest to osobna próba obok oryginalnego uruchomienia bez zmian. Domyślny symulator IV sam nie włącza drugiego czytnika.

1. W Alive na koncie Kasia zaznacz zgodę i wyślij syntetyczną wypowiedź z wyróżnikiem Szafir. Poczekaj na wejście do czytnika. Przełącz kontekst Chromium offline, naciśnij STOP, po 350 ms zwolnij czytnik. Istniejące żądanie pozostaje otwarte.
2. STOP lokalnie wycisza rozmowę i uczciwie pokazuje brak potwierdzenia treningu. W 3/3 próbach czytnik mimo tego uruchomił atrapę modelu. Przy blokadzie już wewnątrz modelu wywołanie rozpoczęło się przed STOP.
3. Po przywróceniu sieci wyślij sondę HTTP na to samo konto z nową zgodą i pytaniem o jazz. W 6/6 wariantach ze STOP w danych dla modelu pozostał wyróżnik starego pytania. To symulacja ryzyka, bez wysłania czegokolwiek do dostawcy. Bez STOP w 6/6 prób po odłączeniu rozpoczęła się też synteza. [Dowody offline](logs/offline.jsonl).
4. [Online](logs/online.jsonl) STOP, przerwanie i cofnięcie zgody, [zmiana profilu](logs/profiles.jsonl) po trzy powtórzenia na każdy etap. Sprawdzić calls przed sondą i history w sondzie. Ostatnie reader/model w events należą do sondy. Po świadomym przerwaniu oczekujemy powrotu do słuchania.

Warunek naprawy W4-02 obejmuje potwierdzenie obecności klienta przed przejściem do modelu, brak historii niedoręczonej tury i rozliczenie zaległego STOP przed kolejnym pytaniem. Alive w view.mjs używa bezpośrednio fetch bez mechanizmu receipts i ack z lacze.mjs. [Serwer](logs/boundary.jsonl) zaliczył 18/18 kontroli po 24,1 s, 25,6 s oraz po rzeczywistym abort klienta. [Dodatkowo po 26,2 s](logs/ttl.jsonl) obie fazy zwróciły stale bez historii. Sam limit 25 s nie zabezpiecza wcześniejszego przejścia.

## Odbiór poszczególnych prób

- [Alive 13/17](logs/standard.jsonl). ZG-01 w wariancie wstrzymanego JSON po revoke po 26,7 s bez mowy i nasłuchu. Zmiana profilu wysłała interrupt dla Kasi. Priorytet ochrony zachowany mimo STOP. Niepowodzenia dotyczą ukrytych ustawień zgody i profilu, aktywnego mikrofonu po offline oraz ruchu ust po późnym start lektora po utracie urządzenia. Ruch ust nie dowodzi rzeczywistego odtwarzania.
- [Kombinacje 10/14](logs/combos.jsonl). Cofnięcie w nasłuchu i podczas TTS zawodzi. Test wymusza zdarzenie change, ponieważ kontrolki są ukryte. Dwie karty mają po jednym uchwycie ASR. 12 kliknięć startu otwiera jeden nasłuch, 10 STOP wysyła 10 żądań stop i 10 interrupt. Nie dowodzi to dziesięciu zapisów treningu. Tło, symulowana blokada, zmiana urządzenia, restart serwera i opóźnienie przeszły.
- [Pełny koniec TTS](logs/early.jsonl). Po revoke lektor nadal działa, po zakończeniu obu fragmentów stan slucham i mic=1. Bez revoke powrót jednokrotny jest prawidłowy. Wpisanie pytania bez mikrofonu daje reply=true, starts=0, spoken=0. Pierwsza obserwacja silent była za wczesna, liczona od długości pierwszego fragmentu. [Po limicie całej odpowiedzi](logs/full-timeout.jsonl) PASS, cisza i stan wstrzymana.
- [XXIII-01 i XXIII-02](logs/flow.jsonl) 9/9 wobec wcześniejszych 4/9. Oryginalny formularz i ekran pamięci, restart serwera dla wpisu lokalnego, włączanie kontekstu później, plan przy wyłączonej i cofniętej zgodzie sportowej oraz kontrole dodatnie. Obserwacja messages na wejściu lokalnego symulatora.
- [HTTP 11/11](logs/871b44ff-http.log), [techniczny UI 26/27](logs/871b44ff-ui.log), [jego ASR 11/12](logs/871b44ff-voice.log). W obu zestawach UI zawodzi ta sama próba reader/offline. Widok techniczny nie ujawnił znacznika w sondzie. [Stary kontrakt 19/20](logs/871b44ff-audio.log), [aktualny 20/20](logs/contract-audio.log). Jedyna zmiana B4 wymaga pauzy po błędzie sieci do świadomego wznowienia.
- [1000/1000](logs/soak.log) na jednym sterowniku z zegarem wirtualnym, ziarno 87144. 259 zwykłych, 99 przerwanych, 79 bez końca, 83 błędy TTS, 76 podwójnych końców, 103 awarie połączenia, 100 serii STOP, 95 późnych odpowiedzi i 106 unieważnionych. Zero nakładania wejścia na początek syntezy. Bez DOM, sieci i mechanizmu zgód. Wyników warstw nie należy sumować.

## Przekazanie

[Protokół sprzętowy](LOKALNA.md) · [N2 i N7 dla Klaudiusza I](SYNC.md) · [BEFORE Alive](../zero-ghost/README.md) · [BEFORE III](../check146/iv/iii/README.md) 9116ad77863dbddd9fc3d341391e49d2e9fd5729.

W jednorazowym klonie z pobranym SHA, Chromium pod /usr/bin/chromium, Pythonem z Playwright i Node 24.12.0 uruchom bash replay.sh z katalogu hear. Skrypt tworzy katalog tymczasowy, a testy techniczne zapisują logi w klonie. Oceniaj każde ok osobno. Kod zakończenia skryptu nie jest werdyktem. Synchroniczne zmiany profilu testowano po przeładowaniu strony. Po błędzie nawigacji wcześniejszej wersji narzędzia serię profili wykonano osobno. Nie nakładano poprawek na produkt.

ASTRA CLOUD III — VOICE, MOBILE & RELIABILITY
