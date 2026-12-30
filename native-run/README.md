# Native Run

Laboratoryjny pomiar biegu na telefonie, niezależny od ekranu i internetu. Zasady, przydziały i stan: `one/koordynacja/NATIVE-RUN.md`. Kontrakt: `kontrakt/native-run-v1.md`.

| Katalog | Właściciel |
|---|---|
| `kontrakt/`, pliki budowy | NR-00 Klaudiusz I |
| `wzorzec/`, `android/silnik/` | NR-01 Klaudiusz Cloud |
| `dane/` | NR-02 Astra Cloud I |
| `podpis/`, `android/wysylka/`, `aplikacja/`, `zgodnosc/` | Klaudiusz I |
| `ekran/` | NR-03 Astra Cloud II |
| `android/app/`, `android/dziennik/` | NR-04 Astra Cloud III |
| `odbior/` | NR-05 Janusz |
| `stanowisko/` | NR-06 Astra Lokalna |
| `audyt/` | NR-07 Wicedyrektor |

```bash
node --test native-run/kontrakt/kontrakt.test.mjs
node native-run/kontrakt/sprawdz.mjs <polecenie twojego silnika>
```

Silnik czyta dziennik ze standardowego wejścia i oddaje `{"stan":{…},"komunikaty":["kilometr",…]}`.
