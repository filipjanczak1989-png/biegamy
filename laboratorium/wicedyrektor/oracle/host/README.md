# Astra Lokalna · dodatek do pierwszej instalacji

Wyłącznie przed instalacją na zatwierdzonym, wydzielonym hoście. Kanał wydanie/oracle-live już istnieje. Nie zmieniaj M3. Nie uruchamiaj na aktywnej instalacji. Wykonaj w prywatnym katalogu administratora na Linuksie. Korzystaj z jednego przypiętego commitu narzędzi. Pobierz z niego folder host i archiwum z dostawa. Sprawdź zewnętrzną sumę i rozpakuj archiwum obok host, zachowując oryginalną nazwę katalogu Live411-Wieslaw.

```bash
set -euo pipefail
echo '0e72196af10c16caa8da4f042f51c39c4a3ccadd7900429274a238764752fb51  BiegaMy-LIVE-Oracle-411-Wieslaw.tar.gz' | sha256sum -c -
tar xzf BiegaMy-LIVE-Oracle-411-Wieslaw.tar.gz
bash host/przygotuj.sh
cd host/Nowa
python3 -B sprawdz.py start.tgz
sudo bash install.sh check
```

Dalej wykonaj kroki 4–6 z README.md nadrzędnego katalogu narzędzi, pracując w host/Nowa, następnie KANAL.md. Publiczną część klucza wydawcy jako wydanie.pub umieść w Nowa. Plik start-28.pub z narzędzi jest dodatkowym kluczem wyłącznie do weryfikacji startu. Skrypt nie zmienia podpisanego start.tgz. Nowa brama hosta zastępuje uruchamianie oracle.mjs w systemd. Weryfikator zatrzyma aktualizacje przy zmianie oryginalnego oracle.mjs do czasu uzgodnienia obu bram. Nie nadpisuj tej konfiguracji starym instalatorem.

Sprawdzane są release.json, wersja.json, one/alpha/mobile/wydanie.json i przypięcia obecnych plików one/wersje.json. W paczce 28 brakuje 14 wpisów wyłączonych modułów world/node_modules i next-lokalny. Brak takich plików jest dozwolony. Nie jest to pełna kontrola repozytorium ani test zawartości wszystkich modułów.

Monitor przy edycji wysyła pusty POST co ok. 20 s, dopóki zmienione pole jest na stronie. Każdy POST wstrzymuje automatyczne przełączanie na 120 s. Długie pozostawienie pola może opóźniać aktualizację. Sprawdź w przeglądarce sygnał /edycja-live (204) i odroczenie w dzienniku. Bez odczytu stanu bramy automatyczne przełączenie jest odroczone. To nie gwarantuje zachowania szkicu przy uśpieniu, utracie sieci, zmianie formularza, rozpoczęciu edycji w chwili zatrzymania albo ręcznym rollbacku. Nie wymuszaj odświeżenia. Podczas odbioru użyj syntetycznych wpisów.

## Klucz i kopia

Wydawca na swoim zaufanym stanowisku tworzy dedykowany klucz Ed25519 z hasłem, jeśli go jeszcze nie ma. Użyj ssh-keygen -t ed25519 -f ~/.ssh/biegamy-wydania. Nie nadpisuj istniejącego pliku. Przekaż Astrze tylko .pub, a odcisk porównaj drugim kanałem. Nie wysyłaj klucza prywatnego do repozytorium, rozmowy ani na Oracle.

Propozycja do uzgodnienia z Filipem: niezależna zaszyfrowana kopia na oddzielnym nośniku przy komputerze domowym. Nie kopiuj działających baz plik po pliku. Pobieraj spójną kopię całego stanu z zachowaniem kluczy potrzebnych do odtworzenia oraz aktualnych ograniczeń. Klucz odszyfrowania przechowuj osobno. Sprawdź odtworzenie w izolacji, bez wycofania aktualnych zgód i bez nadpisywania aktywnych danych. Kopie przed aktualizacją na tym samym serwerze nie wystarczą. Trasy z przeglądarki są poza kopią. Harmonogram i miejsce pozostają do potwierdzenia.
