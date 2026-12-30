# Odbiór Pocket II • laboratorium

Baza widoku 99c93796fa7861306517798ab3db68a0b6059eff. Wersja nominowana 871b44ffbeca7209ba9b59f69a99fa7d5c2b9c6f i wersja pakietu 070f6998e73eccab62eb9b8aeb73efefa3233ebb. Druga zawiera dwa następne commity Cloud III, 1321263b i 070f6998. Pakiet używa połączenia obecności z serwera IV. Przeglądarka Chromium na Linuxie, Node.js 24.22.3, syntetyczny profil, bez zewnętrznego modelu.

## Rozmowa i odwołanie zgody

- przed.log i w401-871.log pochodzą z próby na dotychczasowym Pocket i tej samej próby po podłączeniu nominowanego IV. Wstrzymaliśmy doręczenie rzeczywistej odpowiedzi do czasu cofnięcia zgody. Wcześniej przycisk był nieaktywny i pole pisania niewidoczne. Po zmianie oba są dostępne, brak spóźnionej odpowiedzi i wpisu w historii, kolejne pytanie o plan działa bez F5.
- Na wersji pakietu w401.log sprawdza zdarzenie zmiany zgody, a withdraw.log użycie widocznego przycisku w trakcie tury (RC_UI=1). Obie próby zaliczone.
- check i voice z przyrostkiem -871 dotyczą nominacji. Bez przyrostka dotyczą pakietu. Sprawdzono pytania, pamięć, edycję, usunięcie i przywrócenie, dwa profile, ochronę po odświeżeniu i STOP. Test voice podstawia zdarzenia urządzeń w przeglądarce przy rzeczywistym sterowniku.
- offline_iv.log zawiera próbę utraty pierwszego żądania STOP. Pojawia się informacja o braku potwierdzenia, ponowienie STOP poprzedza state. Nie sprawdzano fizycznego zatrzymania urządzenia.
- core.log zawiera 97 zaliczonych testów Cloud III, w tym zgody RC XXIII. Odtworzenie w wieslaw-lab przez node --test one-button/sterownik.test.mjs one-button/lacze.test.mjs lets-talk/lab.test.mjs dusza/dusza.test.mjs sports-brain/most.test.mjs.

## Lektor i Lite

- native_iv.log rejestruje rzeczywiste zdarzenia Web Speech API w Chromium z lokalnym Speech Dispatcher i polskim eSpeak NG. Test i odpowiedź na pytanie o plan wywołały start i end. Usta aktywne przy starcie i nieruchome po zakończeniu. Polski wariant eSpeak o nazwie Polish+Adam nie jest głosem Microsoft Adam. Wyjście ALSA null nie pozwala ocenić brzmienia ani fizycznej głośności. Ten głos nie emitował granic słów. Test native_iv.py wymaga skonfigurowanego Speech Dispatcher z polskim głosem.
- audio_iv.log oraz obrazy iv-1366, iv-360, sound-360 i voice-joke przedstawiają symulację urządzeń. Trzy scenariusze obejmują wybór Adam i Paulina, odrzucenie głosu sieciowego, tempo 0,85× i głośność 60%, próbę i odczyt bez uruchomienia mikrofonu, przerwanie, zachowanie historii i ustawień przy zmianie O → A, wyłączenie odczytu i STOP. Granice słów, pauza, wznowienie i spóźnione zdarzenia są kontrolowane w voice.py. missing.log pokazuje osobny test braku obu API i skutecznego przejścia do tekstu.
- layout.log zawiera 24 próby bez utraty STOP i bez przepełnienia w poziomie. 320 × 568, 360 × 800 DPR 2 jako przybliżenie M12 i 1366 × 584. Dla każdej wielkości standard 100% oraz Lite przy tekście bazowym 200%, ograniczonym ruchu i czterokrotnym spowolnieniu CPU. Cztery skany axe-core w accessibility.log oraz trzy z ustawieniami w audio_iv.log nie wykazały naruszeń.

## Do odbioru fizycznego

Na Windows uruchomić Start.cmd, wypróbować oba głosy Microsoft, rozpoznać pytanie z mikrofonu, ocenić ciszę, głośność, pauzy i przerwanie. Na M12 sprawdzić dostępność lokalnego języka, dotyk i opóźnienie lektora. Laboratorium nasłuchuje tylko na 127.0.0.1. Emulacja nie oznacza instalacji aplikacji na telefonie.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
