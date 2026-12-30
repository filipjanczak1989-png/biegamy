# RC 19 • Warsztat trenera • One 1.4.5

[Raport](Raport.md) · [Wszystkie źródła i dowody](RC19/) · [Sumy kontrolne](RC19/SHA256SUMS)

[Pominięcie po 15 minutach](RC19/kontrola-900.json) · [Druga sesja](RC19/sesje-8.json) · [Reprodukcja](RC19/sesje.mjs)

Badany commit `9ed3b0cbcf952614b4c6026b0c611b89d56666ab`. Na 1.4.5 oczekiwany jest kod wyjścia 1. Dziewięć prób odtwarza pominięcie zawodnika, dwie dotyczą interpretacji progów procentowych.

## Powtórzenie bez ZIP

Uruchom w Bash z katalogu głównego repozytorium po pobraniu gałęzi wicedyrektor/rc19 z historią. Potrzebne są Git, Node.js 24 i Python 3. Polecenia tworzą kopię w katalogu tymczasowym i zachowują oryginalne dowody.

```bash
set -eu
d=$(mktemp -d)
mkdir "$d/RC19-src"
git archive 9ed3b0cbcf952614b4c6026b0c611b89d56666ab | tar -x -C "$d/RC19-src"
cp -R laboratorium/wicedyrektor/rc19/RC19 "$d/"
cd "$d"
(cd RC19 && sha256sum -c SHA256SUMS)
sh RC19/powtorz.sh
```
