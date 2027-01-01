# One 1.4.11: BiegaMy w domu

Sekwencja 28, gałąź `codex/claudius-stabilizacja-133`. Następca 1.4.8 (`986074e320be967f803512fb0b6ddd200b6694f2`), 1.4.9 (`3a9832bba8b545ea536720023eec8ce2033e6e6f`) i 1.4.10 (`ccfc436ae71e17bd2fb5c6301f5dde63c4af9561`). Dowody starszych numerów należą do nich.

Dwa numery zamroziłem i sam odrzuciłem. Oba miały zieloną regresję, 2686 testów.

- **1.4.9**: na ekranie demonstracji stał przycisk prowadzący donikąd (F-14), a bieg z telefonu podobny do wpisu z ręki nie miał gdzie dostać decyzji (F-15).
- **1.4.10**: moja nowa blokada po kwadransie miała tę samą nazwę zdarzenia co utrata sieci, więc brak połączenia wyrzucał z otwartego ekranu. Wykryły to próby `aplikacja`, `szkic` i `lacze`. Próba `konta` pokazała zdublowaną regułę w nagłówku bezpieczeństwa, a `--biegi --fit` domyślny dzień przy jednostce z biblioteki, którą człowiek ma wybrać świadomie.

Wniosek dla mnie: numer zamrażam dopiero po komplecie prób w Chrome, a nie po samej regresji. Wydanie do prób na danych zmyślonych, czeka na niezależny odbiór.

## Co nowego

- **Dwie osoby na jednym komputerze**, każda z hasłem, dziennikiem, planem i zgodami. Bez internetu. Opis: `prywatne/PRYWATNE.md`.
- **Centrum**: jeden przycisk uruchamia BiegaMy. Kopia, aktualizacja, powrót i diagnostyka w tym samym oknie.
- **Paczka dla Windows x64** z programem wykonawczym w środku. Nic nie trzeba instalować.
- **„Co sądzisz o tym biegu?”**: silnik Cloud II (łatka 17). Liczy na urządzeniu, bez Wiesława i bez modelu.
- **Dwie zasady do decyzji Dyrektora** jako przełączniki: trening sprzed zgody i pomiar do wyjaśnienia (łatki 13 i 14 Cloud II). Poza domem wyłączone. Opis: `dokumenty/KTO-CO-WIDZI.md`.

## Co poprawia

Szesnaście ustaleń z pierwszego dnia: `prywatne/PIERWSZY-DZIEN.md`. Najważniejsze poza domem:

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
