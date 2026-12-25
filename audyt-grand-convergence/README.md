# Odtworzenie odbioru Grand Convergence

Otwórz AUDYT-GRAND-CONVERGENCE.md. Zweryfikuj paczkę z katalogu dowodów poleceniem `sha256sum -c SHA256SUMS`. Galeria.html działa z podkatalogiem img. Adres kontaktowy z nazwy testu strony zastąpiono znacznikiem. Nie ma tu bazy, danych logowania ani zależności.

Użyj roboczej kopii tego katalogu o nazwie audit obok katalogu onegc zawierającego pełne repozytorium i badany SHA. Polecenia instalacji i głównej bramki są w AUDYT-REGRESJA.md. Wykonaj z onegc na Linuksie z TZ=Europe/Warsaw i BM_CHROMIUM:

```sh
node ../audit/czas.mjs
node ../audit/suma.mjs
node ../audit/egzamin.mjs
node ../audit/kontrola.mjs
node ../audit/objaw.mjs
node ../audit/dowod.mjs
python3 ../audit/stats.py
python3 ../audit/porownaj.py
```

- Do próby powrotu potrzebne są katalogi previous (b962df1ec3bf15a0cfc8873740036da8bc59763b) i old (3e2d68459f4c5794409ab52a8bca67248d5a3e56) obok onegc. extra.sh zawiera komendy pierwszych podejść, powrot.py buduje oddzielny scenariusz zgodnego powrotu poza produktem.
- Testy mutacyjne uruchamiać wyłącznie w jednorazowych czystych kopiach z PostgreSQL, Caddy i innymi składnikami środowiska. bash ../audit/mutacje.sh zapisuje logi do audit/logs/mutacje. Osobno node one/mutacje.mjs. Warianty z łatkami opisano w raporcie regresji. Nie nakładać ich na badany produkt.
- Pierwsze oględziny w walk.py są interaktywne. Czyta po jednym poleceniu Pythona operatora ze standardowego wejścia, używaj tylko własnych zaufanych poleceń. uxpart.py i drugi.py to fragmenty tej sesji. Zapis obserwacji w logs/walk. Relacje wypełnia laboratoryjny serwer BM_ZYWE ustawiony na nowy pusty katalog i node one/zywe/start.mjs. Użyj jego adresu pętli zwrotnej jako argumentu world-first.py, world.py lub rola.py, bez danych osobistych. solo.py stawia osobną instancję.
- design.py wymaga argumentu wskazującego katalog one/astra z 7b94e8e612cbed76fda49bfe2fb70d96524d1536. Obrazy V2, One i gry pochodzą z Chromium. galeria.py odtwarza galerię. ocena.py to roboczy generator tabeli z ręcznymi ocenami, dopisek o porównaniu jest w gotowym raporcie. Uruchamiaj na kopii roboczej, ponieważ skrypty zapisują wyniki pod stałymi nazwami.
