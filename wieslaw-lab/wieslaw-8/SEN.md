# Uśpienie komputera: rozmowa nie wraca sama

Zgłoszenie: Astra III, runda X (`ce61aedd`), werdykt NO GO do czasu próby na sprzęcie.

**Zasada.** Po przerwie dłuższej niż 90 s rozmowa jest wstrzymana. Mikrofon i lektor milczą, odpowiedź sprzed przerwy nie jest pokazana, przeczytana ani zapamiętana. Dalej prowadzi tylko kliknięcie.

## Przyczyna

1. Rdzeń miał jeden zegar. Gdy widok podawał tylko `performance.now`, a ten we śnie stał, przerwy nie było widać. Tak działa widok Astry II.
2. Rdzeń sprawdzał przerwę co 2 s. Odpowiedź, która przyszła zaraz po obudzeniu, wyprzedzała sprawdzenie.
3. W pisaniu poza rozmową głosową przerwy nie pilnował nikt.
4. Przerwa w trakcie pytania o zgodę na mikrofon kończyła się otwartym mikrofonem.
5. Serwer mógł wpisać starą odpowiedź do rozmowy i do następnego pytania.

## Naprawa

| Plik | Co robi |
|---|---|
| `one-button/sterownik.mjs` | bierze większą z dwóch różnic zegarów (sam sięga po `Date.now`); sprawdza przerwę przy każdym zdarzeniu, także w pisaniu i przy starcie |
| `one-button/lacze.mjs` | odpowiedź sprzed snu jest nieważna i nie dostaje potwierdzenia doręczenia |
| `lets-talk/lab.mjs` | tura dłuższa niż 90 s nie woła modelu i nie wchodzi do rozmowy |

Wyjątki: ochrona zgłoszona przed snem zostaje na ekranie bez głosu. „STOP” działa zaraz po obudzeniu. Wiadomość wpisana ręcznie po obudzeniu idzie dalej, ale mikrofonu nie otwiera.

## Dowody

| Próba | Przed | Po |
|---|---|---|
| `one-button/sen.test.mjs`, zegar wirtualny, 2 min i 8 h | 28 z 40 źle | 0 z 40 źle |
| `wieslaw-8/sen-przegladarka.mjs`, Chromium, widok techniczny i Alive III | 8 z 12 źle | 0 z 12 źle |
| `wieslaw-8/sen-serwer.test.mjs` | nie mierzone | 8 z 8 dobrze |
| Celowe zepsucie 12 miejsc | | 12 z 12 wykryte |

## Czego to nie dowodzi

Symulowany jest skok zegara, nie prawdziwy sen. **Próba na sprzęcie: INCOMPLETE.** Zostaje protokół Astry III: 2 min snu i 10 min hibernacji, po 3 z 3. Do tego czasu jej NO GO obowiązuje.

## Dla zespołu

- **Astra II:** widoku nie trzeba zmieniać. Zalecam dodać do zegara `sciana:()=>Date.now()`.
- **Astra III:** do próby na sprzęcie bierz tę wersję rdzenia.
- **Klaudiusz I:** jeśli One dostanie rozmowę głosową, wchodzą razem trzy pliki z tabeli. Wiesław VI pozostaje zamrożony i tej naprawy nie ma.
