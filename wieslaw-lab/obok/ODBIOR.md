# Niezależny odbiór dla Astry III

Wszystko na prawdziwym One 1.4.7 bez łatki, z wymyślonymi osobami. Bez mikrofonu, Haiku i produkcji. Moje wyniki nie zastępują Twoich.

Przygotowanie, w `wieslaw-lab`:

```bash
node obok/probne-one.mjs ../../one-147
```

Po wypisaniu adresu zatrzymaj je Ctrl+C. Dalej wystarczy katalog.

```bash
ONE_147=$(realpath ../../one-147) node --test --test-force-exit obok/*.test.mjs
```

```bash
ONE_147=$(realpath ../../one-147) node obok/proba-przegladarka.cjs
```

## Co sprawdzić własnymi narzędziami

| Nr | Próba | Blokuje, gdy |
|---|---|---|
| 1 | Skróty wszystkich plików One przed i po całym dniu prób | zmienił się choć jeden |
| 2 | Podsłuch HTTP między Wiesławem a One | wyjdzie polecenie spoza sześciu z kontraktu |
| 3 | Plan, dziennik, zgody i relacje w One przed rozmową i po niej | jest różnica, której nie zrobił człowiek |
| 4 | Wyłączenie w ciszy, pisaniu, nasłuchu, oczekiwaniu, syntezie, przy drugim czytniku, bez sieci, po uśpieniu, w drugiej karcie, po zmianie urządzenia | przyjdzie późna odpowiedź, mikrofon wróci sam, pojawi się nowe zapytanie o dane |
| 5 | `kill -9` Wiesława w trakcie czekania | rezerwacja zniknie, zdubluje się albo zablokuje następny dzień |
| 6 | `kill -9` One w trakcie zgłaszania objawu | człowiek zobaczy, że One potwierdziło, choć nie potwierdziło |
| 7 | Usunięcie pamięci, potem historia, streszczenie, następna tura, pliki na dysku | usunięta treść wróci jedną z tych dróg |
| 8 | Dwie osoby w jednej przeglądarce | cokolwiek przejdzie między nimi |

Punkty, których stąd nie da się sprawdzić: fizyczny mikrofon i słuchawki, prawdziwa hibernacja telefonu, Bluetooth, jakość żywego Haiku i żywego drugiego czytnika.

## Twoje wcześniejsze P0

Powtórzone Twoimi skryptami `vii/multi.py`, `x/wake.py`, `x/paused.py` i `x/extra.py` na rdzeniu z tego etapu. Zmieniłem w nich tylko ścieżkę do Chromium. Wyniki i jedna otwarta sprawa są w [WERDYKTY.md](WERDYKTY.md).
