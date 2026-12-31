# One 1.4.6 · NEVER REGRESS VIII · AFTER

**BLOCK dla pełnego przejścia, odtwarzania starszych kopii i przyznawania nagród na podstawie niesprawdzonych deklaracji.** Własne próby dwóch P0 podstawowego One i eksportu zakończone pozytywnie. Pozostaje P0 migracji. Decyzja o wydaniu należy do integratora.

[Panel po pobraniu katalogu](index.html) · [Macierz z całą historią](matrix.csv) · [Braki i wyjątki](gaps.csv) · [Sumy dowodów](SHA256SUMS)

| Metryka | Wynik |
|---|---|
| Produkt, sekwencja 23 | wydanie/one-1.4.6 · db5785954e252a2d7feb81374f271eba37c54613 |
| Narzędzia pierwszej próby | 4ad3d4921cc293262324f85f379895648272a750 |
| [Instrukcja](https://github.com/filipjanczak1989-png/biegamy/blob/0e238c274fb0aeb5de69ba3fc8b09de04668524f/one/koordynacja/ODBIOR-1.4.6.md) i [SPIS](https://github.com/filipjanczak1989-png/biegamy/blob/0e238c274fb0aeb5de69ba3fc8b09de04668524f/one/koordynacja/SPIS-1.4.6.md) | 0e238c274fb0aeb5de69ba3fc8b09de04668524f |
| [Wicedyrektor](https://github.com/filipjanczak1989-png/biegamy/tree/dbecb9a3259edb95dc622fa1bd61ac51830f97d3/laboratorium/wicedyrektor) | dbecb9a3259edb95dc622fa1bd61ac51830f97d3 · [197 sum](evidence/vp.hash), [ocena jego zapisów](evidence/vp-eval.log) |
| Środowisko | Linux, Node 24.12.0, Europe/Warsaw, BM_FILM=0, dane syntetyczne. Bez modelu i usług sportowych |
| [Pierwszy przebieg](evidence/after/run7.json) | 11:03:00–11:12:40 UTC według zegara laboratorium, 580 s, kod 1. Osobne próby uzupełniające nie wchodzą do tego czasu |

## Jak czytać wynik

647 pozycji, w tym 616 poprzednich z zachowanymi kolumnami i 31 nowych. PASS 346, BLOCK 18, FAIL 36, INCOMPLETE 15, NOT TESTED 223, NOT APPLICABLE 9. To wiersze, nie liczba niezależnych błędów ani suma prób. Przykładowo A07 i XXIX-COLD odnoszą się do jednego odtworzenia. Przypisania właścicieli są robocze. VII oznacza poprzedni stan w macierzy, dla nowych wierszy brak wcześniejszego wykonania.

PASS wymaga aktualnego dowodu w zakresie wiersza. BLOCK wyklucza określoną operację. FAIL oznacza niespełnione kryterium, także w narzędziu lub przy porównaniu zakresu migracji. INCOMPLETE oznacza niepełną obserwację, nierozstrzygniętą politykę lub brak zależności w pierwszej próbie. NOT TESTED obejmuje m.in. niewykonaną ręczną macierz parytetu i egzamin językowy. NOT APPLICABLE dotyczy demonstratorów i drugiego czytnika poza nominacją. Podstawą dla 30 FAIL H01–H30 jest [wyłączenie w mapie](evidence/extra/coverage6.log) porównane z kodem 51cdcf41e515ffefafd384bf5efecb4c2ace77b0. To jawne luki ciągłości archiwum, m.in. poufne notatki i odpowiedzi, a nie 30 awarii ani dowód utraty konkretnych danych. Część wyłączeń chroni prywatność. Nie przenosić ich bez decyzji i podstawy.

## Rejestr dla Klaudiusza I

| Ocena | Dowód i kryterium |
|---|---|
| P0 MIG-UNDO · BLOCK | [8/14 etapów](evidence/after/working/balance/undo.log). Na wejściu One 4257 m, stara akcja 12 771 m. Po wyłączeniu kopii obie 4257 m. Zmiana na trzy osobne wpisy daje One 12 771 m, akcja nadal 4257 m także po dwóch wyrównaniach. Powrót do jednego przywraca zgodność. Oba kierunki muszą dać zero różnicy. |
| P1 migracji · BLOCK | [Edycja 12/13](evidence/after/working/balance/edit.log) m.in. 5021 wobec 5020 m. [Data 8/11](evidence/after/working/balance/date.log) m.in. 13 a 18 XII mimo tych samych 4257 m. [Usunięcie 2/3](evidence/after/working/balance/remove.log) po usunięciu w źródle One nadal 4257 m. [Kolejność 4/12](evidence/after/working/order.log) zmienia źródło. Uzgodnić osobę, źródło i każdy okres. SQL szacuje 8,51 km, dokładna nadwyżka 8514 m. |
| P1 KOP-01 · BLOCK | [Kopia przed cofnięciem](evidence/after/copy2.log) daje trenerowi 200 i 4257 m mimo 403 przed i po restarcie. Wymaga 403 i pustego zbioru po odtworzeniu. Dotyczy dostępu do treningów. |
| P1 XXXII-01 · BLOCK nagród | [Bieg kontrolny 10 km](evidence/after/rc/checks.json) po oznaczeniu pomiarów jako osobne daje 30 km również po ponowieniu. Wymagane niezależne uznanie wysiłku do nagrody. Bez operacji finansowych. |
| PASS oddzielnie | [Ulica Fabianka](evidence/after/working/balance/deletion4.log) 8/8 usunięć i wycofań. Wkład 4257 lub 0 m. Bez wniosku o wpłatach. |
| FAIL do decyzji | [Wersja 0](evidence/zero.log) po transferze i restarcie stara sesja 401, ale ponowne logowanie pozwala wysłać 12 km z dawnego formularza nowej jednostki. Nie nadpisuje istniejącej. [Z04/Z05](evidence/extra/equipment7.log) automatyczna bieżnia +4257 m na stadionie i trenażer +40000 m na ulicy, przy jawnym wyborze oba 0. [D09](evidence/extra/return7.log) F5 zamyka pusty formularz 3/3, bez dowodu utraty treści. |

## Kontrole i różnice względem SPIS oraz Wicedyrektora

- [IV-SHARED](evidence/after/working/life.log) odmowa 409, jedna relacja także po otwarciu bazy. [IV-FULL](evidence/after/working/faults.log) błąd SQLite 13, ponowienie zachowuje saldo. [COLD-LIST, PAIN, SCOPE](evidence/after/cold.log) 3/3. [RC XIX](evidence/team/report.json) 30 nazwanych prób, bez braków. [Lista 1–1000 osób](evidence/history/scale.log) dla 1000 osób 84 strony, bez braków. Nie powtarzano fali Wicedyrektora.
- [XXV-01 Google Chrome 159](evidence/chrome.log) 16/16, osobno [Chromium 156](evidence/after/working/drafts.log). Wygaśnięcie i cofnięcie, utrata odpowiedzi, dwa okna wiadomości, zmiany użytkownika według plików. [Sesja 23/23](evidence/sesja.log). [Szkic trenera](evidence/after/recipient.log) przycisk odzyskania u innego odbiorcy nie wstawia treści. Bieg 5427 m / 2160 s po odzyskaniu zapisany raz. Bez danych fizycznych telefonów.
- VI-M09–10 [obce 19 km](evidence/after/three/outbound.log) zachowane, wymagana decyzja. VI-M11–12 [zmiana startu i strefy](evidence/after/three/inbound.log) pierwotny start pozostaje z ostrzeżeniem „inny start”. PASS w laboratorium. Dla phantom 0 potwierdzonych i 2 wysłane, później 2 potwierdzone. [59/59](evidence/after/contract.log), [24/24](evidence/after/intervals.log), [zegarek](evidence/zegarek.log). Bez fizycznego zegarka.
- XXXIV-01/02 [trzy serie po osiem scenariuszy](evidence/after/restart-1.log), [dodatkowy odczyt](evidence/instrument.log) i [UI](evidence/wstrzymanie.log). W sześciu wariantach 112 brak nowego eksportu, także po restarcie. Historia pozostaje, wstrzymanie jest widoczne u zawodnika. Jak w próbie Wicedyrektora. XXXIV-03 i XXXIII-02 potwierdzono ostrzeżenie, a nie zakaz. [30 dni](evidence/after/rc/powrot.log) kończy ochronę, decyzja pozostaje otwarta. Bez ponownej oceny WIE-19.
- [XXXV-01/02](evidence/after/transfer.log) aktywny plan pusty, plan zastępcy w historii, stare sesje 401, dawna rewizja 409. [XXXIII-01](evidence/after/rc/cases.json) dwa zapisy 200 mają jawny konflikt. Jak u Wicedyrektora. [RC15-04](evidence/after/working/small.log) nadal zależy od chwili dopisania biegu 4444 m. [Dwie historie](evidence/team/report.json) pokazują trenerowi 0 lub 8134 m. Etykieta po zapisie nie rozstrzyga zakresu zgody.
- Nie rozstrzygnięto 42 195 wobec 42 192 m, przeniesienia lokalnego szkicu na inny telefon i budżetu p95. Historyczne metryki w sources.json nie pochodzą z tego przebiegu. 68/70 prób wejść i powrotów bez zastrzeżeń. [W dogrywce](evidence/return8.log) trzy powroty z Wiesława wskazują Anię, ale w jednym odczycie po 600 ms wybór był jeszcze pusty. Oba niepełne wyniki pozostają jawne. Brak pary w analizie statycznej dla dwóch miejsc w panel.mjs i plan-zegarka.mjs nie dowodzi usunięcia funkcji.

## Migracje i jakość dowodów

[11 wersji](versions.txt) × [przejście, restart, powrót i ponowienie](evidence/after/restore.log), [plan, wiadomość, prywatny ból i sesja](evidence/after/working/migration.log). [Na tych samych bazach](evidence/after/inplace.log) 8515 m, alarm i odmowa 403. [Dodatkowy most 1.4.5 ↔ 1.4.6](evidence/bridge4.log) dwie rewizje, wpis 10001 m, medal i historia, preferencja i eksport, cofnięcie zakresów, ponowne nadanie, usunięcie i kontrola innego konta. [Cele tygodniowe](evidence/rc14/goals14.txt), [odświeżenie bólu po 65 s](evidence/rc14/live14.txt). [1800 pozycji](evidence/extra/years6.log) dwa razy po 622 biegi, 806 innych i 372 tylko historyczne, suma biegów 2 587 827 m. [Historia czterech osób](evidence/extra/history9.log) zachowuje też oczekujące rekordy. Nie rozszerzać tego na przypadek KOP-01.

- Pierwsze błędy są w [review.log](evidence/after/review.log), [sentinel.log](evidence/after/working/sentinel.log) i surowym [decision.json](evidence/after/working/decision.json). Generator VII wymagał 55 prób zamiast 59. Stary sentinel kończył się przed mutacjami na zmienionej semantyce potwierdzeń. Dawne kryteria traktowały sam status zaplanowany, wzmiankę o planie po ostrzeżeniu i brak aktywnego dnia wolnego jako regresje. Zastosowano instrukcję nominacji. Bez przepisywania surowych wyników.
- [Audyt](evidence/audit.log) wykrył 18/18 kontrolowanych zmian, 0/16 fałszywych alarmów w permutacjach kolejności obserwacji. To miara skończonej próbki. Starszy czytnik VI ufał etykiecie PASS nawet po usunięciu wpisu, VII wykrywa ten przypadek. VII przepuszczał podstawienie 11 km zamiast pustego planu, VIII wymaga pustej listy oraz zachowania 9 km w historii.
- [XV-01 i Integrator XV-05](evidence/history/xv.log) stary wzorzec nie dopuszczał bitów układu. Kontrpróba instrument.py sprawdza długość i zachowuje asercje składu. [Kopie](evidence/history/restore.log) 24/27, brak libpopt dla rsync, [kontrpróba](evidence/restore-counter.log) 27/27. [Skan](evidence/extra/scan6.log) brak Tesseract, po przygotowaniu zależności [OCR, odcinki i TCX](evidence/scan-counter.log) przeszły. bridge.log–bridge3.log to pomyłki przygotowania roli, zakresu i ponownego nadania aktywnej zgody. audit-first i build2 zachowują błędy parsera listy i nagłówka historii. Żadna z tych prób nie zastępuje pierwszego przebiegu.

## Powtórzenie

W pełnej kopii repozytorium z historią gałęzi Wicedyrektora, Astry III i koordynacji. Node 24.12.0, Python 3 z Playwright, Chromium, PostgreSQL 17 z narzędziami, rsync z libpopt. Uruchamiać bez kluczy i produkcyjnego środowiska. Odtworzenie raportu z dołączonych dowodów nie wymaga uruchamiania One.

```bash
cd .github/doctor/nr8
export PYTHONDONTWRITEBYTECODE=1
sha256sum -c SHA256SUMS
python3 audit.py
python3 report.py
python3 verify.py /usr/bin/chromium
```

Świeża próba ze wskazaniem czystych kopii. Należy przygotować przed uruchomieniem zależności zgodne z blokadami one/world oraz one/skan i wykonać w produkcie laboratoryjnym node one/przygotuj.mjs. W laboratorium użyto lokalnych zależności. Nie używać tej procedury w katalogu prawdziwych danych. Skrypt VII sprawdza aktualny rejestr i odmówi po zmianie nominacji. Katalog wyniku musi być nowy. Kod wyjścia 1 wymaga lektury logów, nie przerywać kolejnych grup.

```bash
# Z katalogu nr8, Bash. CHROME wskazuje binarny Google Chrome.
A=$PWD
R=$(mktemp -d)
S=db5785954e252a2d7feb81374f271eba37c54613
git worktree add --detach "$R/product" "$S"
git worktree add --detach "$R/tool" 4ad3d4921cc293262324f85f379895648272a750
T="$R/tool/.github/doctor"
B=()
while read -r sha; do
  git worktree add --detach "$R/$sha" "$sha" || exit 2
  B+=("$R/$sha")
done < versions.txt
cd "$R/product"
# Tutaj przygotuj zależności jak wyżej.
export TZ=Europe/Warsaw BM_FILM=0 BM_CHROMIUM=/usr/bin/chromium PYTHONDONTWRITEBYTECODE=1
python3 "$T/nr7/run7.py" after "$S" "$R/after" "${B[@]}"
# run7 już wywołuje transfer.py oraz coherence.mjs trzykrotnie.
python3 "$A/history.py" "$T" "$R/history"
python3 "$A/team.py" "$T" "$R/team" "$S"
python3 "$A/extra.py" "$T" "$R/extra"
python3 "$A/instrument.py" "$T" "$S"
python3 "$A/return8.py" "$T" "$S"
python3 "$A/chrome.py" "$T" "$CHROME" "$R/chrome" "$S"
python3 "$A/zero.py" "$S"
node --no-warnings "$A/bridge.mjs" "$S" "${B[10]}"
python3 "$T/doctor14.py" "${B[4]}" "$S" "$R/rc14"
for name in sesja wstrzymanie zegarek; do node one/convergence/proby.mjs "$name"; done
git status --porcelain
```

Porównywać świeże obserwacje osobno. report.py odtwarza tylko opublikowany stan evidence. Nie podmieniać plików BEFORE ani zamrożonego AFTER. Weryfikacja panelu odbywa się offline przez set_content. Kod narzędzi VIII identyfikuje commit zawierający ten katalog.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
