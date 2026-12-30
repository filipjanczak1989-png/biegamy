# RC 21 • Wiesław • pamięć, charakter i koszty Haiku

[Raport](Raport.md) · [Wszystkie źródła i dowody](RC21/) · [Sumy kontrolne](RC21/SHA256SUMS)

[Charakter](RC21/Charakter.md) · [Kalkulator HTML](RC21/Kalkulator.html) · [Tester](RC21/probe.mjs) · [Prototyp pamięci](RC21/memory.py) · [Ślad prób](RC21/trace.json)

Badany commit `37a9e98184e3e5138235915afaaab0a5eeb0c188`. Syntetyczne profile i atrapa API. Próby nie wymagają klucza. Kalkulator otwórz lokalnie po pobraniu pliku HTML. Kwoty są prognozą.

## Powtórzenie bez ZIP

Uruchom w Bash z katalogu głównego repozytorium po pobraniu gałęzi wicedyrektor/rc21 z historią. Potrzebne są Git, Node.js 24 i Python 3. Polecenia tworzą kopię w katalogu tymczasowym i zachowują oryginalne dowody.

```bash
set -eu
d=$(mktemp -d)
mkdir "$d/RC21-src"
git archive 37a9e98184e3e5138235915afaaab0a5eeb0c188 | tar -x -C "$d/RC21-src"
cp -R laboratorium/wicedyrektor/rc21/RC21 "$d/"
cd "$d"
(cd RC21 && sha256sum -c SHA256SUMS)
cd RC21 && node probe.mjs && python3 -B memory.py && python3 -B para.py
```
