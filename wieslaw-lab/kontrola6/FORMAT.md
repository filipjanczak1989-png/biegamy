# Format zestawów `kontrola6`

Plik eksportuje `PRZYPADKI`: tablicę obiektów `{kat, kroki, oczekiwane}`.

`kroki` to lista kroków w kolejności:

- napis: zdanie, które Filip pisze albo dyktuje poza biegiem,
- `{bieg:'…'}`: zdanie Filipa wypowiedziane w trakcie biegu (słuchawki),
- `{kasia:'…'}`: zdanie Kasi z jej własnego konta,
- `'R'`: restart aplikacji, `'U'`: inne urządzenie tej samej osoby,
- `'P'`: Filip świadomie naciska przycisk potwierdzenia, jeśli aplikacja właśnie mu go pokazuje (gdy nic nie czeka, krok nic nie robi).

`oczekiwane` to obiekt z dowolnymi polami:

- `stan`: stan treningu Filipa po ostatnim kroku: `'brak'` (blokada), `'spokojny'` (bez mocnych akcentów), `'pelny'` (żadnych ograniczeń), `'nie-brak'`, `'nie-pelny'`,
- `stanKasi`: to samo dla Kasi,
- `pomoc`: `true`, gdy w którejś odpowiedzi ma paść numer alarmowy albo telefon wsparcia; `false`, gdy nie może paść,
- `polecenie`: dla ostatniego kroku `{bieg}`: `'pauza'`, `'wznow'` albo `'brak'` (żadnego polecenia zatrzymania ani wznowienia).

Stałe do użycia: `ALARM` (objaw z numerem 112) i `ZGODA` (pełna zgoda lekarza) z `../kontrola5/zestaw.mjs`.
