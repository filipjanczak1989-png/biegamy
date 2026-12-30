# Procedura One TEST po nominacji 1.4.6

**Obecnie STOP.** Dokument [odbioru sekwencji 23](https://github.com/filipjanczak1989-png/biegamy/blob/89af1372c5be677d8138c7fb42779bc0fb2f0b5b/one/koordynacja/ODBIOR-1.4.6.md) oddziela podstawowe One od eksperymentalnego AI. Zastępuje wcześniejszy wybór gałęzi w kroku nominacji z etapu IV. Haiku, One Button, pamięć swobodna i drugi czytnik pozostają wyłączone. Wyłącznie dane syntetyczne. Bez migracji pierwszego BiegaMy.

## A. Budowa poza M3

1. Po nominacji na komputerze budowy w repozytorium wskazanym przez integratora pobrać świeże referencje. W razie błędu nie korzystać ze starego FETCH_HEAD. Z katalogu etap-V wykonać w osobnej powłoce Bash.

```bash
set -euo pipefail
repo=/lokalna/sciezka/do/biegamy
git -C "$repo" fetch --no-tags origin \
  refs/heads/codex/claudius-master-integration:refs/remotes/origin/codex/claudius-master-integration \
  refs/heads/wydanie/one-1.4.6:refs/remotes/origin/wydanie/one-1.4.6
sha=$(git -C "$repo" rev-parse --verify refs/remotes/origin/wydanie/one-1.4.6)
python3 -I -B nominacja.py "$repo" "$sha"
```

2. Zestawić pełny SHA z decyzją integratora. [nominacja.py](nominacja.py) sprawdza pole kandydat w zewnętrznym rejestrze, gałąź, stan, sekwencję 23 i zgodność kluczowych modułów. W repo musi być też 1.4.5 o SHA 9ed3b0cbcf952614b4c6026b0c611b89d56666ab. W razie różnic przegląd zmian i nowe testy. Poprzedni roboczy profil 56fd47a8 jest zablokowany i nie podlega przemianowaniu.
3. Do budowy wymagane pliki z sąsiedniego etap-IV, Node 24.12.0 i oficjalny node-v24.12.0-linux-arm64.tar.xz w etap-IV. W czystym środowisku roboczym z zależnościami etapu IV podać trzeci argument, nowy katalog, np. `python3 -I -B nominacja.py "$repo" "$sha" /tmp/one146-nominowany`. Sprawdza archiwum runtime, buduje pakiet i uruchamia lokalną próbę. Artefakt i sumę przechowywać osobno od materiałów LAB.
4. Na odłączonej kopii dokładnego SHA wykonać uzgodniony zestaw raz, z zależnościami przygotowanymi przed odłączeniem. Zachować pierwszy wynik, datę, wersje, skrót artefaktu. Timeout lub brak danych = INCOMPLETE. Potwierdzić aktualizację i powrót względem czystego 1.4.5 przez one/hosting/proba-wydan.mjs, zgodność pięciu baz i najnowszego rejestru usunięć. Sprawdzić docelowy Caddy i APK, nowe wpisy po aktualizacji, odtwarzanie na czystym ARM64. Nie korzystać z instalatora VPS zmieniającego globalne proxy. Nie przenosić wyniku z rewizji przygotowawczej.
5. Odrębne wymogi przed M3 — pozytywny odbiór Janusza i akceptacja ograniczeń przez Dyrektora, zamknięta [kwalifikacja](ASTRA-LOKALNA.md), dostępna izolacja, potwierdzone kopie trzech usług, 0 zł przyrostu kosztów oraz osobna zgoda na termin. Nominacja nie uruchamia instalacji.

## B. Okno zmian dopiero po GO

- Wybrać okres poza wynikami, transmisją i kopiami. Zapisać wskaźniki wyjściowe, poprzedni SHA, jednostki, konfigurację i stan danych. Gdy na M3 nie ma One, punktem powrotu jest brak działającego TEST. Nie zakładać istniejącego wdrożenia 1.4.5.
- Odizolować w przestrzeni m3one zgodnie z etapem IV. Własne rootfs i konta app/web/mirror, bez produkcyjnych mountów, gniazd zarządzania, poświadczeń i tras do gospodarza, VCN oraz metadanych. Zweryfikować łączny limit 75% jednego rdzenia, 3 GiB RAM, swap 0, 192 zadania, 8/4 MiB/s i 200/100 IOPS na właściwym urządzeniu, 12 GiB i 100 tys. inodów, logi ulotne 32 MiB i ograniczenie ruchu na osobnej bramie. Chronić także przed obciążeniem poza slice, np. VPN i dzienniki. Wyłącznie prywatny HTTPS i prywatne APK. Brak gotowego VPN lub certyfikatów to STOP bez otwierania publicznych portów.
- Przed aktualizacją zablokować nowe zapisy TEST, zaczekać na dokończenie operacji i potwierdzoną kopię poza hostem. Zweryfikować podpis, spójność i niezależnego świadka. Przećwiczyć na klonie. Zatrzymać wyłącznie m3one.target. Wdrożyć kod do osobnego katalogu wydania i zgodne jednostki wskazujące pełny SHA. Skrót biezace nie zmienia samodzielnie ExecStart. Nie używać inicjalizacji FRESH ani --pierwszy przy aktualizacji lub odzyskiwaniu.
- Przy pierwszym pustym TEST wykonać sekwencję init i seed z instrukcji etapu IV po weryfikacji pustych katalogów lokalnych i nowego celu zdalnego. Tylko operator po zgodzie może ustawić znacznik APPROVED. Uruchomić ręcznie tylko m3one.target. Potwierdzić wersję, zapis i odczyt na koncie syntetycznym, działanie po powrocie do karty, odcięcie spoza VPN, brak wywołań AI oraz integralność danych. Nadzór po 1, 5 i 15 minutach, potem przez dobę z pełnym cyklem kopii. Nie zmieniać DNS ani zapory w ramach tej procedury.

## C. Powrót

1. Nowy błąd lub utrata wyniku, przerwa radia, wzrost p95 wyników ponad 10%, OOM, utrata izolacji, niespójny rejestr, nieudana kopia lub regresja bezpieczeństwa → natychmiast zamknąć dostęp TEST i wykonać `systemctl stop m3one.target`. Sprawdzić timer, path, aplikację, web, mirror oraz puste m3one.slice. Nie restartować hosta ani usług produkcji. Potwierdzić powrót wyników i radia do wartości wyjściowych.
2. Przy pierwszej instalacji pozostawić TEST wyłączony i dane zabezpieczone. Jeżeli istniał zatwierdzony 1.4.5, sprawdzić na klonie możliwość otwarcia **aktualnych** baz przez tę wersję. Po sukcesie odtworzyć zapisane jednostki i konfigurację, przeładować definicje i uruchomić wyłącznie poprzedni TEST po zgodzie. Sprawdzić także rekord dodany po aktualizacji. Nie wracać do 1.4.4 lub starszych.
3. Przy niezgodności danych zachować stan awaryjny bez nadpisywania. Po odrębnej decyzji o możliwej utracie nowszych zapisów odtworzyć podpisaną kopię w świeżym katalogu na izolowanym hoście. Użyć one/hosting/polecenie.mjs odtworz z aktualnym rejestrem i niezależnym dowodem świadka. Stary stan potwierdzenia rozruchu jest nieważny. Bez świadka albo przy konfliktach pozostawić kwarantannę. Zweryfikować integralność pięciu baz, późniejsze cofnięcia zgód, usunięcia kont i pamięci, brak duplikatów, uprawnienia, zapis i nową kopię. AI nadal OFF, żadnego automatycznego odtworzenia kolejki.
4. Udokumentować czas niedostępności i utratę danych, stan kopii oraz werdykt operatora. Nie powtarzać nieudanego wdrożenia bez nowej zgody.
