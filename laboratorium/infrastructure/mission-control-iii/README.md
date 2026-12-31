# Mission Control III • narzędzia offline

Kontynuacja 44c9216b. Wyłącznie osobny, jednorazowy Linux bez kart sieciowych poza lo. Żadnych rzeczywistych danych. Wyniki, pliki wydania, środowisko uruchomieniowe i panel zostają w prywatnym pakiecie. Bez publikowania logów, baz i haseł.

## Pilot

W prywatnym katalogu pilot obok obu skryptów umieścić zweryfikowane one.tar.gz (paczka ARM64 One 1.4.5, 9ed3b0cb) i node-x64 (Linux 24.12.0). Wymagane systemd z cgroup v2, dostęp do konsoli lokalnej, brak innych użytkowników i procesów konta nobody. Uruchamiać z zaufanego, chronionego przed zmianą nośnika. Skontrolować integralność całego pakietu przed użyciem sudo.

```bash
bash pilot.sh verify
sudo bash pilot.sh check
sudo bash pilot.sh start
# w drugiej konsoli tej samej VM
sudo bash pilot.sh status
sudo bash pilot.sh stop
```

Pilot i próbny wystawca działają na pętli lokalnej. Hasła i kod jednorazowy tylko w terminalu. Limit czasu 15 minut. Dane w prywatnym tmpfs znikają przy STOP. Nie uruchamiać pliku JS samodzielnie. Tryby automatyczne są przeznaczone dla harnessu bez interaktywnych logowań.

## Próby niezależne od pilota

Python 3.11+, Node 24.22.3 dla RC26, Node 24.12.0 dla prób obu wersji. Pracować poza katalogiem usługi, w katalogu jednorazowej VM z czystym TMPDIR. Używać wyłącznie lokalnych kopii testowych. Do odtworzenia kolejki wykonać część przygotowawczą [run.sh](../mission-control-ii/run.sh) do końca drugiego node verify.mjs włącznie, zachować r, h i BASE. Z tego katalogu wywołać poniższe polecenia. W prywatnym pakiecie zachować względną ścieżkę do limit.py.

```bash
umask 077
python3 -B gate_test.py -v
python3 cost.py > "$TMPDIR/koszty.csv"
node fair.mjs
node queue.mjs "$h" "$(cat "$BASE")" "$TMPDIR/queue.json"
python3 stats.py "$TMPDIR/queue.json" > "$TMPDIR/kolejka.csv"
"$NODE_24_12" --no-warnings season90.mjs "$STABLE" "$LAB"
```

STABLE to rozpakowane drzewo 9ed3b0cb, LAB to przygotowane drzewo 6a4315e2 ze składnikami One. Oba zawierają katalog one. season90 tworzy wyłącznie syntetyczny świat. Wewnętrzne argumenty procesu potomnego pozostawić skryptowi. Po badaniu zniszczyć dedykowaną VM wraz z kopiami. Regulator SIGSTOP/SIGCONT jest przybliżeniem czasu CPU. Nie stosować do innych procesów.

## Kontrakt anulowania dla integratora

W4-02 według Astry III 72b24873. gate.py to wykonywalny model SQLite jednego procesu. Domyślne budżety zerowe, brak klienta dostawcy. Autoryzacja sesji, własność identyfikatorów i weryfikacja rachunków należą do warstwy transportowej.

1. Serwer wyznacza organizację, konto i sesję z autoryzacji. Każde otwarcie lub ponowne połączenie dostaje nowy losowy identyfikator kanału karty. Nie kopiować go z przeglądarki. Serwer nadaje jednorazową turę związaną z kanałem i rewizją zgody. Żadnego wznawiania na innej karcie. Duplikat żądania zwraca status oryginału.
2. STOP lokalnie kasuje oczekujące potwierdzenia, przerywa mikrofon, odtwarzanie i strumień. Serwer utrwala zakaz także przed startem. Utrata kanału unieważnia jego tury. Cofnięcie zgody zwiększa rewizję, czyści kolejkę i wymaga usunięcia pamięci, indeksów i opóźnionych zapisów danego konta oraz organizacji. Przywracanie wymaga zastosowania niezależnego rejestru usunięć przed odblokowaniem odczytu.
3. Po każdym oczekiwaniu sprawdzić tożsamość i aktualną zgodę. Osobno przed czytnikiem i modelem zarezerwować górną granicę kosztu z obu limitów w jednej transakcji. Zaokrąglić w górę do mikroUSD z maksymalną odpowiedzią i zapisem cache. Wysłać świeże wyzwanie. ACK tylko z oryginalnego połączenia, dla tej tury, etapu i nonce, w ciągu 2 s według zegara serwera. Brak ACK, STOP albo upływ czasu zwalnia niewysłane. Wołać expire również z zegara. Obecność i heartbeat niczego nie zatwierdzają.
4. ACK atomowo zapisuje intent. Tylko zwycięzca może raz przekazać żądanie bez dodatkowego oczekiwania. Po tej granicy zagubiony STOP może dotrzeć za późno. Przerwać transmisję w miarę możliwości, ukryć wynik i zatrzymać rezerwę. Restart wygasza oczekujące i blokuje zapis odpowiedzi niepewnych. Nie ponawiać. Dopiero wiarygodny rachunek rozlicza raz faktyczne tokeny, także po anulowaniu. Przy nieznanym koszcie blokować kwotę do uzgodnienia, przy przekroczeniu wyłączyć oba tory. Po wyczerpaniu kredytu tryb lokalny.
5. Wynik czytnika tylko w pamięci tury do finalnej zgody. Zapis historii dopiero po osobnym potwierdzeniu odbioru z karty i ponownej walidacji w transakcji. Klucz pamięci obejmuje organizację i konto. Nie logować tekstów ani wyzwań. Model nie przechowuje treści. Testy nie zastępują odbioru prawdziwego transportu, mikrofonu i TTS.
