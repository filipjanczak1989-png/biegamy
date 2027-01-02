# Oracle LIVE · kanał aktualizacji

Gałąź wydanie/oracle-live uruchomiona. Początek 9fae89963b229148c2e80fcbbcb70407a3316051 zawiera dokładnie start.tgz z pakietu 1.4.11 z Wiesławem. SHA-256 archiwum wewnętrznego 67c6540d142dde9307b73e8116c69765f3c85fcd6be45594db72e10df83ce5fa. Klucz startowy został użyty raz, część prywatna usunięta. Dalsze wydania podpisuje operator. Kanał nie potwierdza instalacji ani zgody na rzeczywiste dane.

## Astra Lokalna · jednorazowe połączenie

Najpierw wykonaj procedurę README.md do kroku 6 z instalatorem z dostawy. W kroku 4 użyj publicznej części osobnego klucza wydawcy kolejnych wersji. Uzgodnij jego odcisk z Klaudiuszem niezależnie od kanału. Klucz prywatny zostaje na zaufanym stanowisku publikacji. Jeżeli klucz już istnieje, zachowaj go. Nie zastępuj klucza operatora startowym.

Po odbiorze instalacji, kontroli ACL, kopii poza maszyną, próbie odtworzenia i sprawdzeniu miejsca zastąp krok 7 poniższą procedurą. Wykonaj ją tylko na przeznaczonej do tego instancji, w prywatnym katalogu z plikiem start-28.pub z potwierdzonego commitu narzędzi. W razie błędu zatrzymaj się. Nie obchodź hold. Sprawdź najpierw, czy kanał nadal zawiera startową sekwencję 28. Jeśli jest już nowszy, sprawdź jej zakres i podpis operatora przed ręcznym pierwszym pobraniem.

```bash
set -euo pipefail
cd /opt/biegamy-live
sudo test ! -e hold
sudo systemctl is-active biegamy-live.service
sudo systemd-run --wait --pipe -p EnvironmentFile=/etc/biegamy-live.conf /usr/bin/python3 /opt/biegamy-live/live.py check
test "$(basename "$(readlink -f current)")" = 67c6540d142dde9307b73e8116c69765f3c85fcd6be45594db72e10df83ce5fa
cd -
test "$(ssh-keygen -lf start-28.pub | awk '{print $2}')" = SHA256:isMrzRVhcLsLmees87IrlkobdvXScJuvoNb7IOP0qOw
# Dodaj wyłącznie znany klucz jednorazowy obok potwierdzonego klucza operatora.
line="wydanie $(awk 'NR==1 {print $1,$2}' start-28.pub)"
if ! sudo grep -Fxq "$line" /opt/biegamy-live/allowed_signers; then
  printf '%s\n' "$line" | sudo tee -a /opt/biegamy-live/allowed_signers >/dev/null
fi
sudo systemctl start biegamy-update.service
sudo journalctl -u biegamy-update.service -n 20 --no-pager
sudo test -s /opt/biegamy-live/last.sig
sudo test ! -e /opt/biegamy-live/hold
sudo systemd-run --wait --pipe -p EnvironmentFile=/etc/biegamy-live.conf /usr/bin/python3 /opt/biegamy-live/live.py check
sudo systemctl enable biegamy-live.service
sudo systemctl enable --now biegamy-update.timer
sudo systemctl list-timers biegamy-update.timer
```

Potwierdź przez prywatny adres /wersja-live, pełny SHA, wieslaw=true i dwa udane cykle dziennika. Po pierwszej zmianie wydania porównaj aktywny SHA z opublikowanym. W razie awarii obowiązuje procedura README.md. Nie ujawniaj adresów użytkowników ani treści konfiguracji.

## Klaudiusz · jedno polecenie po dopuszczeniu poprawki

Na stanowisku publikacji z Git, Pythonem 3.10+ i OpenSSH użyj czystej, sprawdzonej kopii wicedyrektor/one-oracle. W katalogu laboratorium/wicedyrektor/oracle uruchom po pobraniu zatwierdzonego commitu. Sprawdź, że zmiany mogą być publiczne, format bazy pozostaje zgodny w obie strony i testy wydania przeszły. Po pierwszej konfiguracji klucza w agencie SSH ostatnie polecenie może być ostatnim krokiem procesu wydawania. Nigdy nie udostępniaj agenta ani klucza kodowi testowanego produktu.

```bash
git fetch origin "refs/heads/wydanie/one-$WERSJA"
test "$(git rev-parse FETCH_HEAD)" = "$SHA"
python3 -B wydaj.py "$SHA" "$HOME/.ssh/biegamy-wydania.pub"
```

SHA to zatwierdzone pełne 40 znaków, WERSJA to numer wydania. Można wskazać lokalną ścieżkę klucza prywatnego zamiast .pub przy podpisywaniu bez agenta. Do samej budowy bez publikacji użyj --sprawdz zamiast ścieżki. Skrypt wymaga zgodności gałęzi wydania, manifestu, generatora plików, podpisu poprzedniej paczki i rosnącej sekwencji. Zmieniony generator wymaga przeglądu i aktualizacji narzędzi. Skrypt nie uruchamia kodu wydania. Wysyła paczkę z podpisem jednym zwykłym pushem. Nie podpinaj roboczej gałęzi pod podpisywanie.

Po aktywacji na Oracle timer sprawdza aktualizacje około minuty od końca poprzedniej próby. Dochodzi cache GitHuba oraz czas kopii, próby i przełączenia. Otwarta karta wymaga odświeżenia po zapisaniu pracy. Aktualizowany jest kod aplikacji z adapterem. Zmiany systemd, live.py, Node i migracje danych wymagają osobnej obsługi.
