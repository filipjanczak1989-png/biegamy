# Mission Control IX • integracja 1.4.7

Wyłącznie odłączony jednorazowy Linux laboratoryjny, dane sztuczne. Polecenia w tym katalogu. Produkt i kolejka bez zmian. Bez serwerów zewnętrznych. Pliki aplikacji, spakowane wydania, konta, konfiguracja i wyniki przebiegów pozostają poza Git.

- DECYZJA.md obejmuje warianty, wydajność i kryteria. ODZYSK.md zawiera wyniki i warunki kwarantanny. KOSZTY.md objaśnia kalkulator. OPERATOR.md i FILIP.md są częścią prywatnej dystrybucji.
- Do powtórki potrzebne świeże drzewo integratora o dokładnym SHA, Node 24.12.0 z PATH, Python z Pillow i cryptography oraz sprawdzone zależności One z VIII. Z katalogu aplikacji wykonać node one/przygotuj.mjs, oczekiwane 42/0. Narzędzia wykorzystują ../ready-viii, nie kopiować samego katalogu home-ix.
- `bash run-lab.sh /pełna/ścieżka/do/drzewa /nowy/prywatny/katalog` powtarza pomiary sekwencyjnie, aby zredukować konkurencję o zasoby. Do porównań z raportem uwzględnić pierwotne trzy procesy równolegle. Na dysku tymczasowym potrzeba kilku GiB. Przejrzeć restore.csv, sam kod sukcesu eksperymentu nie oznacza poprawności odtworzenia. cold.py bada granice dodatkowego mechanizmu na uproszczonym zestawie. RC XL direct.mjs uruchamiano oddzielnie z zależnościami RC XXXIX przy nominacji, bez SMALL.
- Prywatne pakowanie odtwarza ścieżkę z VIII. Ustaw APP na dokładne drzewo, OUT na nowy katalog poza Git, X i ARM na oba zweryfikowane środowiska Node, OLD na zachowany pakiet z VIII o sprawdzonej sumie, LICENSE na licencję Node. Poniżej minimalny zestaw wykonawczy, wyniki pomiarów i PANEL.html dołączyć przed utworzeniem manifestu.

```bash
set -eu
umask 077
S=4a26efa24c374c6832dfd71c248f0777e93240ae
O=37a8c607edd7fa7e181346180ee07abf129f47ae
mkdir "$OUT"
bash ../ready-viii/build.sh "$APP" "$S" "$OUT/releases/$S.tgz" "$X" "$ARM"
cp "$OLD" "$OUT/releases/$O.tgz"
cp "$LICENSE" "$OUT/NODE-LICENSE"
cp ../ready-viii/{mc.py,vault.py,panel.html} pilot.sh *.md cost.py "$OUT/"
cd "$OUT"
python3 -B -c 'from vault import *; Path("catalog.json").write_text(json.dumps({f.stem:sha(f.read_bytes()) for f in Path("releases").glob("*.tgz")}))'
find . -type f ! -name SHA256SUMS -print0 | LC_ALL=C sort -z | xargs -0 sha256sum > SHA256SUMS
bash pilot.sh preflight
```

Dla integratora najwyższy priorytet ma niezależna weryfikacja ostatniej zaakceptowanej epoki i ciągłości operacji, w tym przed wyświetleniem planu. W testach regresji wymagać blokady w wariantach rollback, partial i hole oraz wykrycia niespójności jeszcze przed podpisaniem zestawu. Zamrożonych wyników RC nie zmieniać.
