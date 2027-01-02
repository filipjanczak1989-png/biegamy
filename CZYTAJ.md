# BiegaMy LIVE 1.5.0: instrukcja dla Astry Lokalnej

Kod: `a1470702f3254e52e7adea29d4da28c8311a8a46`. Serwer ARM64 (Oracle M3) albo x86-64, Linux z systemd i cgroup v2. Docker nie jest potrzebny.

BiegaMy działa jako osobny użytkownik, słucha tylko na `127.0.0.1:47313`, ma własny Node 24.24.0 w `/opt/biegamy-live/node` i twarde granice: pół rdzenia, 512 MB pamięci, bez pamięci wymiany, 2 MB/s zapisu, najniższe pierwszeństwo. Systemowego Node, radia, wyników, DNS, zapory i innych usług nie dotyka.

**Zatrzymaj się i zapytaj Dyrektora, gdy:** kontrola powie STOP, w Tailscale Serve jest już cudza konfiguracja, nie ma Tailscale albo trzeba by otworzyć port w internecie.

## 1. Kontrola, niczego nie zmienia

```bash
sha256sum -c BiegaMy-LIVE-1.5.0.tar.gz.sha256
tar -xzf BiegaMy-LIVE-1.5.0.tar.gz && cd BiegaMy-LIVE-1.5.0
bash install.sh check
```

Zapisz wynik. Potrzeba 1 GB wolnej pamięci i 2 GB miejsca.

## 2. Klucz wydawcy, na komputerze Filipa, nie na serwerze

Tym kluczem podpisuje się następne wersje. Zrób go raz, z hasłem. Kopię zamknij na osobnym nośniku. Nie wysyłaj go nikomu, także agentom i na GitHub.

```bash
ssh-keygen -t ed25519 -f ~/.ssh/biegamy-wydania -C "BiegaMy wydania"
```

Na serwer idzie tylko `biegamy-wydania.pub`. Połóż go w tym katalogu pod nazwą `wydawca.pub`.

## 3. Dwa pliki na serwerze

`/etc/biegamy-live.conf`, właściciel root, prawa 600. Adres to nazwa maszyny z `tailscale status`, loginy to konta Tailscale Filipa i Kasi:

```
ONE_HOST=nazwa.twoja-siec.ts.net
ONE_USERS=login-filipa,login-kasi
```

Gdy port 443 w Serve jest zajęty, użyj 8443 i dopisz go: `ONE_HOST=nazwa.twoja-siec.ts.net:8443`.

`/etc/biegamy-live/calendar.json`: **wpisz wszystkie zawody, które obsługuje ta maszyna.** Wzór to `kalendarz-wzor.json`, impreza wygląda tak:

```json
{"id": "bieg-wiosny", "start": "2027-01-10T10:00:00+01:00", "end": "2027-01-10T15:00:00+01:00", "finished_at": null}
```

- Godzinę przed startem aktualizacje stają, pół godziny przed startem staje BiegaMy.
- Po zawodach wpisz w `finished_at` prawdziwą godzinę końca. Pół godziny później BiegaMy wstaje samo.
- Kalendarz jest ważny najwyżej 31 dni. **Gdy się skończy, BiegaMy stanie**, bo serwer nie wie, czy są zawody. Filip zobaczy ostrzeżenie w aplikacji pięć dni wcześniej.
- Na maszynie bez zawodów zamiast kalendarza dopisz do `/etc/biegamy-live.conf` linię `ONE_ZAWODY=brak`.

## 4. Instalacja

Nie w dniu zawodów i nie w godzinie przed nimi.

```bash
sudo bash install.sh install
sudo bash -c 'set -a; . /etc/biegamy-live.conf; python3 -B /opt/biegamy-live/live.py sprawdz'
```

Pierwszy start pobiera Node z nodejs.org i porównuje sumę z tą w paczce. Jeśli na maszynie działa wcześniejsza paczka 1.4.11 z Wiesławem, instalator odłoży jej program do `/opt/biegamy-live-poprzednia-…`, a konta i treningi zostawi.

## 5. Prywatny adres HTTPS

```bash
tailscale serve status
sudo tailscale serve --bg http://127.0.0.1:47313
```

Dla portu 8443: `sudo tailscale serve --bg --https=8443 http://127.0.0.1:47313`. Nigdy `tailscale funnel`, bo to otwiera adres całemu światu. W ACL sieci ten adres mają widzieć tylko Filip i Kasia.

Sprawdź z trzeciego urządzenia albo innego konta, że adres odmawia.

## 6. Telefon Samsung M12

1. Tailscale z Google Play, zalogowany na konto Filipa z `ONE_USERS`.
2. Chrome, adres `https://nazwa.twoja-siec.ts.net`.
3. Menu Chrome, „Zainstaluj aplikację” albo „Dodaj do ekranu głównego”. Ikona nazywa się „BiegaMy”.
4. **Dalej z ikony.** Filip sam zakłada konto i hasło, zaznacza „Nie wylogowuj mnie na tym urządzeniu” i przepisuje kod odzyskania na kartkę.
5. Kasia robi to samo na swoim telefonie, na swoim koncie Tailscale.

Najpierw przejdź tę drogę na kontach próbnych, a przed prawdziwymi kontami odłóż próbne dane przy zatrzymanej usłudze:

```bash
sudo touch /etc/biegamy-live/STOP && sudo systemctl stop biegamy-live
sudo mv /var/lib/biegamy-live /var/lib/biegamy-live-proba
sudo install -d -m700 -o biegamy-live -g biegamy-live /var/lib/biegamy-live
sudo rm /etc/biegamy-live/STOP && sudo systemctl start biegamy-live
```

## 7. Aktualizacje same z siebie

Włącz dopiero, gdy telefon działa:

```bash
sudo systemctl enable --now biegamy-live-update.timer
```

Co dwie minuty serwer pyta GitHuba o podpis na gałęzi `wydanie/oracle-live`. Nowe wydanie przechodzi kolejno: podpis, zawartość, zatrzymanie, kopię danych, próbę na tej kopii, przełączenie i sprawdzenie. Trwa to kilkanaście sekund. Poczeka, gdy ktoś pisze albo zbliżają się zawody. Wydanie, które nie wstaje, zostaje odrzucone, a działa poprzednie.

Wydanie publikuje osoba z kluczem, jednym poleceniem z czystej kopii repozytorium. Najpierw próba, potem podpis:

```bash
python3 one/live/wydaj.py PEŁNY_SHA --sprawdz
python3 one/live/wydaj.py PEŁNY_SHA ~/.ssh/biegamy-wydania
```

Przechodzą tylko wydania zamrożone na gałęzi `wydanie/one-NUMER`. Zwykły commit zespołu nie trafi na telefon.

## 8. Gdy coś pójdzie źle

| Co | Polecenie |
|---|---|
| Zatrzymaj od ręki | `sudo touch /etc/biegamy-live/STOP && sudo systemctl stop biegamy-live` |
| Wznów | `sudo rm /etc/biegamy-live/STOP && sudo systemctl start biegamy-live` |
| Wróć do poprzedniej wersji | `sudo bash -c 'set -a; . /etc/biegamy-live.conf; python3 -B /opt/biegamy-live/live.py powrot'` |
| Wznów aktualizacje po powrocie | `sudo rm /opt/biegamy-live/hold` |
| Aktualizuj ręcznie z paczki | `sudo bash install.sh paczka` |
| Co się dzieje | `sudo journalctl -u 'biegamy-live*' -n 50`, `sudo cat /opt/biegamy-live/kanal.json` |
| Dlaczego nie działa | `sudo python3 -B /opt/biegamy-live/zawody.py stan` (OPEN znaczy wolno) |
| Odinstaluj | zatrzymaj, potem `sudo systemctl disable --now biegamy-live biegamy-live-update.timer biegamy-live-zawody.timer`, `sudo tailscale serve --https=443 off`. Dane zostają w `/var/lib/biegamy-live` |

Powrót zmienia program, a nie dane. Dziennik, zgody i ich cofnięcia zostają takie, jakie są.

## 9. Kopia poza serwerem

Kopie robione co sześć godzin i przed aktualizacją (pięć ostatnich) leżą na tej samej maszynie i nie są zaszyfrowane. **Przed prawdziwymi treningami potrzebna jest kopia gdzie indziej.** Kopiuj `/var/backups/biegamy-live/<najnowsza>` albo cały `/var/lib/biegamy-live` przy zatrzymanej usłudze, zaszyfruj (na przykład `age -p`) i sprawdź odtworzenie na innej maszynie.

## 10. Co odesłać

Wynik `check` i `sprawdz`, zużycie pamięci (`systemctl show -p MemoryCurrent,MemoryPeak biegamy-live`), zrzut z telefonu z ekranem Dzisiaj i „Moje konto, Aplikacja”, wynik restartu maszyny poza zawodami oraz czas radia i wyników przed i po. Bez loginów, adresu i danych treningów.
