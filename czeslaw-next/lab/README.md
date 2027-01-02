# Porównanie Vision | Alpha

Wyniki poniżej dotyczą Chromium headless i identycznego wzorca 640 × 480. Sprawdzono rzeczywiste pliki modeli. Jedna próbka zimna plus 30 mierzonych na przebieg, 6 pustych i 24 z poruszającą się rysunkową figurą. Kolejność CPU po pierwszej próbie odwrócono, następnie powtórzono. P95 to 29. wynik po posortowaniu. Czas od gotowego obrazu do odbioru wyniku, bez kamery i rysowania interfejsu.

| Wariant | FPS w trzech próbach | p50 ms | p95 ms | Wyniki co najmniej 150 ms |
|---|---|---|---|---|
| MoveNet MultiPose, TFJS WASM | 5,33 / 5,05 / 6,42 | 175,7 / 176,2 / 149,0 | 274,7 / 319,1 / 185,2 | 24 / 21 / 15 |
| MediaPipe Lite, CPU w przeglądarce | 14,00 / 9,61 / 11,28 | 62,8 / 94,4 / 74,9 | 143 / 209 / 180 | 1 / 2 / 2 |
| OpenCV Zoo, ONNX Runtime Web WASM | 4,71 / 6,59 / 5,54 | 198,6 / 149,2 / 182,4 | 340,4 / 196,9 / 261,1 | 30 / 13 / 19 |

Nie ma podstaw do zmiany silnika. MoveNet nie zgłosił postaci. MediaPipe z limitem dwóch osób zgłosił detekcję w jednej klatce w każdym przebiegu. Żaden nie zgłosił osoby na pustym tle. To nie jest test dokładności na ludziach. ONNX wykonuje tylko sieć punktów na środkowym wycinku. Nie lokalizuje osoby, nie wyklucza drugiej i nie może samodzielnie zatwierdzić powtórzenia.

W pierwszym przebiegu start trwał odpowiednio 854, 508 i 1962 ms. Sterta JS dokumentu po próbach 0,94 / 3,02 / 3,03 MB i czas zadań renderera 0,27 / 3,03 / 8,75 s. Te miary CDP pomijają pamięć liniową WASM i osobny wątek TFJS. Nie wolno ich traktować jako całkowitego użycia RAM lub CPU. ONNX i MediaPipe w laboratorium działają w głównym wątku.

**Nieudane próby.** TFJS WebGL przekroczył budżet pomiaru. MediaPipe GPU i ONNX z żądaniem WebGPU przekroczyły 3 s na klatkę. Przy powtórzeniu Chromium zgłosiło grafikę programową. Nie potwierdzono użycia fizycznego GPU ani wykonania każdego operatora na WebGPU. Brak kwalifikacji urządzenia i brak wyniku natywnego.

## Powtarzanie

1. W katalogu repozytorium wykonaj `node czeslaw-next/lab/serwer.cjs --pobierz`. Późniejsze `node czeslaw-next/lab/serwer.cjs` sprawdza 23 sumy bez sieci. Pliki wag i bibliotek są poza Git.
2. Ustaw BM_CHROMIUM na ścieżkę przeglądarki i BM_LAB na 1. Przy wolnej pamięci i wyłączonym łańcuchu uruchom `node czeslaw-next/produkt/przegladarka.cjs`. BM_POWTORZ=1 włącza drugą serię na CPU w obu kolejnościach.
3. Nie używaj laboratorium do treningu. Serwer testowy nie udziela dostępu do mikrofonu i kamery. Potrzebne są osobne kwalifikacje na urządzeniu docelowym, m.in. porównanie z ręcznym oznaczaniem pełnych powtórzeń, zasłonięcia, drugiej osoby i przerw. Nie zapisuj obrazu.

## Pochodzenie

[Manifest adresów i SHA-256](pliki.json) przypina pobrane wydania. [TensorFlow.js](https://raw.githubusercontent.com/tensorflow/tfjs/master/LICENSE), [detektor](https://raw.githubusercontent.com/tensorflow/tfjs-models/master/LICENSE), [MoveNet MultiPose](https://www.kaggle.com/models/google/movenet/TfJs/multipose-lightning/1), [MediaPipe](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE) i [model ONNX OpenCV Zoo](https://github.com/opencv/opencv_zoo/blob/48b10fa505aeb51fbd127fc60a5c660040e823b7/models/pose_estimation_mediapipe/LICENSE) mają licencje Apache 2.0. [ONNX Runtime](https://github.com/microsoft/onnxruntime/blob/main/LICENSE) ma licencję MIT. Dla oddzielnego pakietu wag lite.task ze storage.googleapis.com nie potwierdzono pełnych warunków redystrybucji. Pozostaje w laboratorium. Sumę ONNX porównano ze wskaźnikiem LFS wydawcy, wagi MultiPose z poprzednim manifestem projektu. Pozostałe skróty są zapisem pierwszego pobrania, bez niezależnej weryfikacji podpisów. Utrata integralności blokuje ładowanie.
