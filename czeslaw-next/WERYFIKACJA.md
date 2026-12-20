# Próby mutacyjne

Każdy wiersz odpowiada jednej zmianie w oddzielnej kopii źródła. Zamieniono pierwsze wystąpienie ciągu po normalizacji końców wierszy i uruchomiono node --test z plikiem danego obszaru. Następnie odtworzono oryginał. Każda próba zakończyła się kodem 1 i przynajmniej jednym nieudanym testem. Puste pole po strzałce oznacza usunięcie kodu.

## Run, 13 testów, 20/20 wykrytych

| Mutacja | Nieudane testy |
|---|---:|
| bieg.mjs `PROMIEN = 6371000` → `PROMIEN = 6071000` | 2 |
| bieg.mjs `BRAK_SYGNALU = 15000` → `BRAK_SYGNALU = 16000` | 4 |
| bieg.mjs `OKNO_TEMPA = 30000` → `OKNO_TEMPA = 60000` | 2 |
| bieg.mjs `ODSTEP_RAD = 20000` → `ODSTEP_RAD = 5000` | 2 |
| bieg.mjs `d * 1000 > 12 * dt` → `false` | 3 |
| bieg.mjs `p.dokladnosc <= 30` → `p.dokladnosc <= 150` | 2 |
| bieg.mjs `s.m += d` → `s.m += d * 2` | 6 |
| bieg.mjs `s.ms - dt + dt` → `s.ms + dt` | 1 |
| bieg.mjs `bpm = probka.bpm` → `bpm = 1` | 4 |
| bieg.mjs `probka.bpm <= 255` → `probka.bpm <= 1000` | 2 |
| bieg.mjs `if (!pauza) s.ms` → `if (true) s.ms` | 2 |
| bieg.mjs `t = ostatnieGPS = ostatniPuls = czas` → `t = 0` | 2 |
| bieg.mjs `s.etap === plan.length` → `s.etap > plan.length` | 4 |
| bieg.mjs `if (t - ostatnieGPS >= BRAK_SYGNALU) przerwijSlad();` →  | 2 |
| bieg.mjs `const s = wznow ? structuredClone(wznow)` → `const s = false ? structuredClone(wznow)` | 4 |
| bieg.mjs `t - ostatniPuls >= BRAK_SYGNALU` → `false` | 3 |
| bieg.mjs `if (s.zakonczony) return w;` →  | 1 |
| symulator.mjs `Math.round(sekundy)` → `Math.floor(sekundy)` | 2 |
| symulator.mjs `if (brakGPS) delete p.gps;` → `if (false) delete p.gps;` | 2 |
| symulator.mjs `if (brakBpm) delete p.bpm;` →  | 2 |

## Vision, 62 testy, 40/40 wykrytych

| Mutacja | Nieudane testy |
|---|---:|
| poza.js `probki < 4` → `probki < 2` | 12 |
| poza.js `t - ostatnio > 750` → `t - ostatnio > 1200` | 7 |
| poza.js `p.x < 640` → `p.x <= 640` | 1 |
| poza.js `dwa ? 2 : 1` → `1` | 1 |
| poza.js `kat >= 155` → `kat >= 185` | 1 |
| poza.js `kat <= 105` → `kat <= 70` | 1 |
| poza.js `kat <= 140` → `kat <= 90` | 1 |
| poza.js `kat >= 160` → `kat >= 185` | 1 |
| poza.js `linia >= 160` → `linia >= 185` | 2 |
| poza.js `Math.abs(delta) > 0.22` → `Math.abs(delta) > 0.8` | 1 |
| poza.js `delta > 0 ? 0 : 1];` → `delta > 0 ? 1 : 0];` | 1 |
| poza.js `wznios > 0.08` → `wznios > 0.25` | 1 |
| poza.js `Math.min(...kolana) <= 108` → `Math.min(...kolana) <= 75` | 1 |
| poza.js `Math.min(...katy) < 95` → `Math.min(...katy) < 20` | 1 |
| poza.js `const przeciwnie =` → `const przeciwnie = false &&` | 2 |
| poza.js `pary[0].ruch !== pary[1].ruch` → `pary[0].ruch === pary[1].ruch` | 5 |
| poza.js `if (aktywnie && dobra && bok === strona)` → `if (aktywnie)` | 2 |
| poza.js `if (stan === 'gotowy')` → `if (stan === 'ustawienie')` | 7 |
| poza.js `klatki >= 2` → `klatki >= 25` | 7 |
| poza.js `stan === 'ruch' && neutralnie` → `stan === 'ruch' && !neutralnie` | 15 |
| js/czeslaw-kamera.mjs `0.55, //` → `0.6, //` | 1 |
| js/czeslaw-kamera.mjs `dol: 105` → `dol: 95` | 6 |
| js/czeslaw-kamera.mjs `gora: 165` → `gora: 155` | 1 |
| js/czeslaw-kamera.mjs `alfa: 0.5` → `alfa: 1` | 2 |
| js/czeslaw-kamera.mjs `glos: 4000` → `glos: 3000` | 1 |
| js/czeslaw-kamera.mjs `cpu: 5` → `cpu: 15` | 2 |
| js/czeslaw-kamera.mjs `'webgl', 'wasm', 'cpu'` → `'webgl', 'cpu', 'wasm'` | 5 |
| kamera.js `zajety \|\| zablokowana \|\| obraz.currentTime === czasKlatki` → `zajety \|\| zablokowana` | 1 |
| kamera.js `if (id !== sesja \|\| zablokowana \|\| analiza !== biezacaAnaliza)` → `if (false)` | 1 |
| kamera.js `s.getTracks().forEach((t) => t.stop());` → `void s;` | 1 |
| kamera.js `addEventListener('pagehide', zatrzymaj)` → `addEventListener('pagehide', () => {})` | 1 |
| kamera.js `watek.terminate();` → `void watek;` | 1 |
| kamera.js `1000 / (koniec - ostatniWynik)` → `1000 / dt` | 2 |
| index.html `'wasm-unsafe-eval'` → `'unsafe-eval'` | 1 |
| kamera.js `audio: false` → `audio: true` | 1 |
| kamera.js `if (await tf.setBackend(nazwa))` → `if (true)` | 8 |
| poza.js `klatki >= 2` → `klatki >= 1` | 1 |
| poza.js `wybranyBok && wybranyBok !== pasuja[0]` → `false` | 1 |
| poza.js `t - glos >= 4000` → `t - glos >= 2000` | 1 |
| poza.js `odniesienie && odleglosc(odniesienie, biodro) > tu * 0.1` → `false` | 1 |
