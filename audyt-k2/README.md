# Odbiór K2 · 46102326
[Wyniki i zakres](RAPORT.md). Jedyna zmiana względem audytowanego SHA to ten katalog. Z katalogu głównego gałęzi audytowej w Bash wykonaj

```bash
D="$PWD/audyt-k2"
(cd "$D" && sha256sum -c SHA256SUMS)
git worktree add --detach ../k2-46102326 461023260eabc63753234a15f107b13ec7edf89b
cd ../k2-46102326
node --test "$D/minimum.mjs"
CASE=PM-potem-obydwa bash "$D/start.sh" "$PWD"
CASE=powtorka-w-paczce bash "$D/start.sh" "$PWD"
node "$D/prog.mjs"
```

Uruchamiaj niezależnie. Kod 1 i komunikat o niespełnionym oczekiwaniu odtwarzają błąd. W przypadku start.sh sprawdź również obecność obu linii JSON i podsumowania odchyleń. Wymagania i pełny przebieg opisano w raporcie. W dwóch śladach stosu znormalizowano ścieżkę katalogu roboczego do audit/. Wszystkie scenariusze syntetyczne. Nie podłączaj Supabase.
