# BiegaMy w domu: dwie osoby na jednym komputerze

Stan: laboratorium, do niezależnego odbioru. Próby używają wyłącznie osób zmyślonych.

## Jak to działa

Ikona otwiera **Centrum**. Centrum uruchamia BiegaMy, robi kopie, przyjmuje aktualizacje i zatrzymuje program. Wszystko działa pod adresem 127.0.0.1, bez internetu i bez zmian w zaporze.

| Część | Plik | Za co odpowiada |
|---|---|---|
| Centrum | `centrum.mjs`, `centrum-strona.mjs` | start, stan, kopia, aktualizacja, powrót, diagnostyka |
| Konta | `konta.mjs`, `ekran.mjs`, `qr.mjs` | hasła, kod odzyskania, kod z aplikacji, wybór osoby |
| Dom | `dom.mjs` | prośba o prowadzenie i zgoda drugiej osoby |
| Kopie | `kopie-domu.mjs`, `klucz.mjs` | pełna kopia, sprawdzenie, przywrócenie |
| Wydania | `wersje.mjs`, `zip.mjs` | sumy, próba na kopii danych, powrót |
| Paczka | `zbuduj-paczke.py`, `paczka/` | ZIP dla Windows x64 razem z programem wykonawczym |

## Zasady

1. Hasła nie ma na dysku, jest tylko skrót scrypt. Pięć pomyłek zatrzymuje próby tylko tej osobie.
2. Sesja żyje w pamięci serwera. Po ponownym starcie, po kwadransie bez ruchu i w nowej karcie trzeba podać hasło.
3. Trener widzi dane drugiej osoby tylko po jej zgodzie i dopiero z kodem z aplikacji w telefonie.
4. Kod odzyskania działa raz. Kod wydany w Centrum działa po dobie i przepada, gdy właściciel wejdzie swoim hasłem.
5. Kopia, której aktualności nie da się sprawdzić, nie przywraca zgód dla trenera. Każda osoba raz odpowiada też, czy po kopii nie było nic ze zdrowiem.
6. Nowe wydanie musi najpierw wstać na kopii danych. Poprzednie zostaje na dysku.

## Dwie zasady, które czekają na decyzję Dyrektora

Tryb domowy ma je włączone, bo nie ma tu danych, które trzeba by przeliczać. W pozostałych trybach działa to, co w 1.4.8.

| Ustawienie | Dziś poza domem | W domu |
|---|---|---|
| `przedZgoda` | `widoczne`: trening sprzed zgody, zapisany po niej, trener widzi | `prywatne`: nie widzi |
| `niepewnyPomiar` | `liczy`: odznaka i wkład do akcji od razu | `czeka`: dopiero po potwierdzeniu dystansu |

Trzecie ustawienie, `poTerminieOchrony`, ma w domu wartość `potwierdz`: po 30 dniach plan nie wraca sam.

## Granice

- Kto ma konto Windows i dostęp do dysku, przeczyta pliki baz i kopii. Nie są zaszyfrowane. Hasła chronią ekran, a nie dysk.
- Paczka nie jest podpisana, więc Windows ostrzega przy pierwszym otwarciu.
- Zdjęć nie ma: program, który je bezpiecznie przerabia, nie wchodzi do paczki.
- Łączenie z telefonem kodem i z zegarkiem przez internet jest wyłączone. Bieg z telefonu wchodzi plikiem.
- Cofnięcia całego komputera do dawnego stanu nie da się wykryć bez świadka poza nim (ustalenie Astry V).
- W Node 24 na Windows `fs.rmSync` nie usuwa niczego, gdy w ścieżce jest polska litera, i nie zgłasza błędu. Dlatego kod używa `one/usun.mjs`.

## Próby

```bash
node --test one/usun.test.mjs one/prywatne.test.mjs one/prywatne-kopie.test.mjs one/prywatne-centrum.test.mjs one/zasady-do-decyzji.test.mjs
```

```bash
python one/prywatne/proba-domu.py
```

```bash
python one/prywatne/proba-centrum.py <rozpakowana paczka> [nowsza.zip]
```
