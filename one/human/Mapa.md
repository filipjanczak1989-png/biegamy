# Stan przejęcia • 28 grudnia 2026

Wspólna gałąź codex/one-personal-alpha na GitHubie odpowiada 6dc69308bc083f9a7c6237d6fa47b196776a35fe. Prace są oddzielne. Żadna osoba ani agent nie potwierdził przyjęcia tych materiałów.

|Punkt odniesienia|Znaczenie|
|---|---|
|codex/czeslaw-next-intelligence 2d00ed02f2fc73c3e7212a9c34fd165eadbd8f54|Wcześniejsza osobowość. Aktualny kod One ma już kolejne warstwy.|
|codex/astra-wieslaw-intelligence 664a333e26c930b268e27c82bfbaa23c6b4c733f|Wariant tygodnia, start i styl rozmowy. Zachować.|
|codex/one-alpha-experience ba589db08728dc07d7576f9dfb4c3519d99a0ef2|Kompakt z jednym mikrofonem. Wspólny start nie korzysta ze wszystkich ustawień dawnego widoku.|
|codex/one-alpha-mobile 3af1dfbc46b4199a7cdf8999b8bb885ea8841266|Oddzielny dostawca mobilny nie uruchamia STT.|
|codex/astra-director-iii be924a6597d23112e2956b7b0628fca09dec4fb6|Bazowy profil syntetyczny, nie źródło bieżącego adaptera.|
|codex/real-voice-pl 3970ef402273b609bfc28e0f3e7e16aab5786ff3|W tej wersji auto zależało od wyciszenia. W kompaktowym wariancie Alpha warunek pomijał inicjalizację odczytu.|
|Centrum 20e7191b1fcb82c025d3b0e3aa2e142f284ea794 i codex/centrum-clean-house 9eae5f9f731ed0630f2d35b2e7e13b6053fb4b8c|Kontrola procesu Windows i rozdzielenie błędów wejścia. Nie zmieniano Centrum.|
|codex/local-one-personal-alpha 8ca855c15fc8dee7248632d689c6598f2a0cbaf2|FINALLY.md odtwarza wybór adaptera mobilnego w Chrome --app. Dotyczy braku dyktowania. Gdy widać transkrypcję, sprawdzić też flagę odczytu i TTS.|
|codex/janusz-independent-quality bdb418b829df78005fb10e30f5ac0ad8ee2d4a7c|JAN-004 i JAN-005 objęto testami. Nie zmieniano zapisu szkiców ani aktualizacji.|

## Kod i ograniczenia

- One uruchamia silnik w laboratorium. czeslaw-most.mjs waliduje sesję, rolę, powierzchnię i cel. Odczyty należą do serwera. Narzędzia i propozycje sprawdzają uprawnienia. Nie ma autonomicznego zapisu na podstawie rozpoznanej wypowiedzi.
- Historia, ulotny temat, preferencje i oczekujące działania mają inne okresy życia. Historia do 30 dni zgodnie z polityką pamięci, temat w RAM do 30 minut bez aktywności, z podziałem po sesji i dniu, propozycje do doby. Zgoda i odczyty są sprawdzane niezależnie od historii. Restart nie odtwarza ulotnego tematu. Krótkie ostrzeżenie po objawie jest stanem ostrożności, nie historią medyczną. Usunięcie pamięci wymaga potwierdzenia.
- Rozpoznawanie języka, odmiana, skróty, styl, humor, reakcja na kryzys, wiedza i porównania są deterministyczne. Router i brama w tej konfiguracji nie prowadzą do rzeczywistego dostawcy AI. Eksperyment model.py jest oddzielny. Odniesienia do niejednoznacznego drugiego treningu, porównania wielu okresów i podwójne korekty wymagają dalszej pracy.
- Plan, realizacja, tygodnie, objętość, tempo, tętno, strefy, odcinki, regularność i obciążenie korzystają z odczytów One. Ich jakość zależy od pomiarów i pełności wpisów. Przy starcie i rekordzie rozdzielamy cel od wyniku. Nie dodano drugiego algorytmu prognoz. Prognoza bez uzasadnionego przedziału wymaga dalszego odbioru. Pojedynczy wpis nie wystarczy do oceny progresu ani przyczyny zmęczenia.
- Siła, rower, bieżnia, trenażer, jedzenie, regeneracja, strategia i przygotowanie startowe mają częściowe pokrycie w istniejących danych, wiedzy i testach. Nie potwierdzono każdej dyscypliny w ruchu ani dostępu do parametrów aktualnego urządzenia. Przy braku zgody na żywienie nie należy ujawniać, czy wpis istnieje.
- Głos w oknie One dotyczy mowa.mjs, tekst do syntezy przygotowuje wymowa.mjs. glos.mjs udostępnia filtr polskich głosów lokalnych i odrębne komunikaty publiczne. czeslaw/glos.mjs odpowiada za język, objawy i charakter. Sam test proba-dyktowania.py nie obejmuje syntezy. Bezpośrednie przekazanie odpowiedzi zastępuje czytanie zmian DOM we wbudowanym widoku, a zgodność z dawnym kontraktem pozostaje.
- Zgłoszenie alarmu zdrowotnego ma pierwszeństwo. Wynik 125/125 dla dziesięciu typów dopytań nie gwarantuje prawidłowej reakcji na każdy objaw. Problem pozostaje przy nieprzewidzianych sformułowaniach i fałszywych odmowach po zmianie tematu. Przed użyciem poza laboratorium potrzebny osobny odbiór kliniczny i prywatności.

W serwer.mjs istnieje opcjonalny adapter BM_PIPER. piper.mjs dopuszcza dwa oznaczenia wag, stałe kwestie publiczne albo ostatni dozwolony tekst przy zgodnej wersji. Nie podłączono go do prywatnej rozmowy Alpha ani nie włączono silnika w tle. Dotychczasowy kompakt i Voice PL używają syntezy systemowej.

Porównanie wyboru adaptera wykonano na dwóch odrębnych drzewach Git bez zmiany integralności zasobów. Skrypt human/standalone.py przyjmuje opcjonalnie katalog kopii bazowej po przygotowaniu zależności. Bez argumentu bada nowe drzewo. Wynik to kolejno obecność mobilnego adaptera globalnego, liczba paneli wbudowanego głosu, wyłączenie przycisku mikrofonu i oznaczenie Director. Emulowano tryb standalone i dostępny pakiet, bez dostępu do mikrofonu.
