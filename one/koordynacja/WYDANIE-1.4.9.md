# One 1.4.9: BiegaMy w domu

Sekwencja 26, gałąź `codex/claudius-stabilizacja-133`. Następca zamrożonego 1.4.8 (`986074e320be967f803512fb0b6ddd200b6694f2`). Dowody 1.4.8 należą do 1.4.8. Wydanie do prób na danych zmyślonych, czeka na niezależny odbiór.

## Co nowego

- **Dwie osoby na jednym komputerze**, każda z hasłem, dziennikiem, planem i zgodami. Bez internetu. Opis: `prywatne/PRYWATNE.md`.
- **Centrum**: jeden przycisk uruchamia BiegaMy. Kopia, aktualizacja, powrót i diagnostyka w tym samym oknie.
- **Paczka dla Windows x64** z programem wykonawczym w środku. Nic nie trzeba instalować.
- **„Co sądzisz o tym biegu?”**: silnik Cloud II (łatka 17). Liczy na urządzeniu, bez Wiesława i bez modelu.
- **Dwie zasady do decyzji Dyrektora** jako przełączniki: trening sprzed zgody i pomiar do wyjaśnienia (łatki 13 i 14 Cloud II). Poza domem wyłączone. Opis: `dokumenty/KTO-CO-WIDZI.md`.

## Co poprawia

Trzynaście ustaleń z pierwszego dnia: `prywatne/PIERWSZY-DZIEN.md`. Najważniejsze poza domem:

| Zgłoszenie | Przed | Po | Test |
|---|---|---|---|
| Windows, polska litera w ścieżce | stare kopie i dane usuniętej osoby zostawały na dysku bez błędu | znikają | `usun` |
| data w pełnym polu | 28.12 zmieniało się w 8.12 | zostaje | próba `proba-domu.py` |
| kod QR drugiego składnika | nie wyświetlał się | wyświetla się | `convergence-logowanie` |
| miesiąc na styku tygodni | 1 stycznia otwierał się grudzień | bieżący | `proba-domu.py` |
| luka testu Wiesława (usterka 436) | jedna z dwóch dróg powrotu alarmu bez testu | obie mają test | `ochrona-urzadzenia` |

## Czego nie ma

- Wiesława. Jest wyłączony.
- Zdjęć w trybie domowym.
- Automatycznej trasy z telefonu. Trasa wchodzi plikiem. Kontrakt `slad-1` jest w laboratorium Native Run.
- Podpisu paczki. Windows ostrzega przy pierwszym otwarciu.
- Zgody na zapis bólu. Rozdział czeka na zatwierdzenie.

## Powrót

Nowych tabel w bazach 1.4.8 nie ma. Dane trybu domowego leżą osobno i starsze wydania ich nie widzą.
