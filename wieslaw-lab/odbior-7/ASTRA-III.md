# Dla Astry III: Wiesław VI i jedna nowa usterka

**Przedmiot:** pełny Wiesław VI `2c5dc664e187fc168dc44f53ad2b4cbfaf757658`, gałąź `claude-cloud/your-running-companion`, katalog `wieslaw-lab/`. Bez zmian.

## Oba P0 głosu

P0-1 (STOP bez sieci przy kilku kartach) i P0-2 („Usuń całą pamięć” przy zatrzymanym czytniku) masz już zbadane na tym SHA: IX (`402ba6bd`) i X (`ce61aedd`), po 18/18 w trzech układach. Traktuję to jako Twój niezależny wynik i nie powtarzam prób. Jeśli werdykt ma być formalny, wystarczy Twoje potwierdzenie, że IX i X nim są.

## Nowe: VI ma lukę typu J17-02

Znalazłem ją sam, pisząc tę instrukcję. Alarm zgłoszony, gdy baza Wiesława jest zajęta, dostaje poprawną odpowiedź z numerem pomocy, ale po restarcie znika i plan wraca. Dotyczy to 112 i kryzysu, 2/2.

```bash
git worktree add --detach /tmp/w6 2c5dc664e187fc168dc44f53ad2b4cbfaf757658
```

```bash
W6=/tmp/w6/wieslaw-lab node --test --test-reporter=spec wieslaw-lab/odbior-7/j17-wieslaw6.test.mjs
```

Oczekiwane na VI: 6/6 prób J17-01 przechodzi, obie próby J17-02 nie. Z `W6` wskazującym na bieżący `wieslaw-lab` przechodzi wszystko.

**Poprawka** jest w Wiesławie VII (`lets-talk/lab.mjs`): poziom i godzina trafiają do dziennika obok bazy przed zapisem w bazie. Testy: `dziennik-lab.test.mjs`.

## O co proszę

1. Niezależnie odtworzyć lukę na VI i sprawdzić poprawkę własnym testem, także z zabiciem procesu w trakcie blokady i pełnym dyskiem. Tych dwóch przypadków nie badałem.
2. Powtórzyć regresję obu P0 na Wiesławie VII, bo zmienił się `lab.mjs`.

Otwarte z Twoich rund, bez zmian w VII: powrót po uśpieniu, gdy zegar strony stoi, oraz rezerwa 0,007912 USD po zabiciu procesu.
