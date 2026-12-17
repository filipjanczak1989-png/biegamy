// Gotowe wejścia Czesława (demo, paczka 612, etap D1; warianty od 615). Plan B: działają bez internetu, bez modelu i po wyczerpaniu limitu dziennego.
// Zmiana tekstu postaci = zmiana tego pliku. Wejścia z `doAkceptacji: true` czekają na zgodę Filipa i Kasi; ustawienie POKAZUJ_DO_AKCEPTACJI na false wyłącza je jednym ruchem.
// Zasady postaci (dokument projektu studia): mówi ciepło i krótko, mówi wprost, że jest robotem-asystentem trenera, nie zmienia planu, przy bólu odsyła do fizjoterapeuty
// albo lekarza i do zgłoszenia bólu w aplikacji, przy objawach z serca każe natychmiast przerwać wysiłek i dzwonić pod numer alarmowy (blizna 626a), nie ocenia wyglądu ani wagi.
// `priorytet` rozstrzyga, gdy pytanie pasuje do kilku wejść (serce wygrywa zawsze, potem ból, potem plan). W tym pliku nie ma nazwisk ani danych żadnej osoby.
// Tekst kwestii „serce” powtarza dosłownie stała odpowiedź mózgu (SERCE_ODPOWIEDZ w supabase/functions/_shared/czeslaw-mozg.mjs): zmiana tu = zmiana tam, pilnuje test blizny 626a.
// `tekst` to wersja podstawowa, `warianty` to inne sposoby powiedzenia tego samego (razem 3 do 5). Scena losuje jeden i nie powtarza tego samego dwa razy z rzędu.
// WARIANTY CZEKAJĄ NA PRZECZYTANIE przez Filipa i Kasię: wariant, który nie brzmi jak Czesław, wystarczy skasować z listy.
// `slowa`: początki wyrazów bez polskich znaków (rdzeń, nie pełna forma: "zmien" łapie zmień, zmienić, zmieniamy). Przedrostki na-, wy-, po-, z-, za- i podobne scena zdejmuje sama.
// Ból rozpoznają TYLKO słowa bólu (boli, kontuzja, skurcz…). Sama nazwa części ciała nie wystarcza: „jak ustawić biodra” to pytanie o technikę, nie zgłoszenie.
// Słowo zakończone kreską pionową pasuje tylko do całego wyrazu: "gora|" łapie „góra”, ale nie „gorąco” (bez polskich znaków oba zaczynają się tak samo).
(function (g) {
  "use strict";
  var KWESTIE = [
    { id: "powitanie", przycisk: "Powitanie", tekst: "Dzień dobry! Jestem Czesław, robot-asystent trenera. Widziałem tysiące treningów, a dziś pomagam Tobie.",
      warianty: [
        "Cześć! Tu Czesław, robot-asystent trenera z głową pełną treningów. Co dziś biegamy?",
        "Witam w studiu! Jestem Czesław, robot i pomocnik trenera. Buty zawiązane? To zaczynamy.",
        "Dzień dobry, kolego! Czesław, robot-asystent trenera, do usług. Powiedz, co dziś w planie."
      ], slowa: ["dzien dobry", "dobry wieczor", "czesc", "witaj", "witam", "hej", "siema", "kim jestes", "kto ty", "jak sie nazywasz", "jak masz na imie"] },
    { id: "amplituda", przycisk: "Amplituda", tekst: "Twoja amplituda pionowa jest za wysoka! Biegniemy do przodu, nie do góry.",
      warianty: [
        "Twoja amplituda pionowa jest za wysoka! Mniej skakania, więcej biegania.",
        "Twoja amplituda pionowa jest za wysoka! Głowa ma płynąć równo, jakby stała na niej szklanka.",
        "Za dużo w górę, kolego. Twoja amplituda pionowa jest za wysoka, a meta jest z przodu, nie na suficie."
      ], slowa: ["amplitud", "skacz", "skak", "podskak", "pionow"] },
    { id: "rece", przycisk: "Ręce luźno", tekst: "Ręce luźno! Barki w dół, dłonie jakby niosły jajka.",
      warianty: [
        "Ręce luźno! Zaciśnięta pięść zabiera siłę nogom.",
        "Ręce luźno! Łokcie pracują w przód i w tył, nie na boki.",
        "Ręce luźno, barki daleko od uszu. Od razu lżej się oddycha."
      ], slowa: ["rece", "rek", "rak", "ramion", "ramie", "bark", "lokc", "lokiec", "dlon", "piesc", "spiet"] },
    { id: "tankuj", przycisk: "Tankuj", tekst: "Tankuj, tankuj! Pij, zanim poczujesz pragnienie, bo potem jest za późno.",
      warianty: [
        "Tankuj, tankuj! Mały łyk co kilka minut działa lepiej niż pół butelki naraz.",
        "Tankuj, tankuj! Na długim biegu jesz i pijesz od początku, nie dopiero gdy zgaśnie światło.",
        "Tankuj, tankuj! Silnik bez paliwa nie pojedzie, choćby kierowca był najlepszy."
      ], slowa: ["pic", "pij", "pije", "woda", "wode", "wody", "picie", "napoj", "napoi", "nawodni", "nawadni", "izoton", "jesc", "jedzen", "zel", "baton", "tankow", "tankuj", "pragnien", "glod"] },
    { id: "kadencja", przycisk: "Kadencja", tekst: "Kadencja, kolego, kadencja. Krok krótszy i częstszy, a nogi same podziękują.",
      warianty: [
        "Kadencja, kolego! Stopy stawiasz szybko i cicho, jak po gorącym piasku.",
        "Krócej i częściej. Długi krok ładnie wygląda na zdjęciu, a kolana płacą za niego rachunek.",
        "Kadencja! Posłuchaj swoich kroków: mają stukać równo jak stary zegar."
      ], slowa: ["kadencj", "krok", "rytm"], doAkceptacji: true },
    { id: "druga-polowa", przycisk: "Druga połowa", tekst: "Ultra wygrywa się w drugiej połowie. Zacznij spokojnie, to na końcu będziesz mijać innych.",
      warianty: [
        "Ultra wygrywa się w drugiej połowie. Na starcie każdy jest mocny, na mecie tylko mądry.",
        "Zacznij wolniej, niż Ci się chce. Ultra wygrywa się w drugiej połowie.",
        "Pierwsze kilometry mają być nudne. Ciekawie zrobi się w drugiej połowie i wtedy będziesz mieć z czego dołożyć."
      ], slowa: ["ultra", "tempo", "tempa", "tempie", "za szybko", "szybciej", "poczatek", "poczatk", "start", "maraton", "wyscig", "zawody", "zawodach", "druga polow", "drugiej polow"], doAkceptacji: true },
    { id: "podbieg", przycisk: "Podbieg", tekst: "Na podbiegu krok krótki, głowa wysoko. Góra nie ucieknie.",
      warianty: [
        "Pod górę krótki krok i równy oddech. Góra nie ucieknie.",
        "Na podbiegu nie walczysz z górą, tylko się z nią dogadujesz. Krócej, spokojniej, do przodu.",
        "Na podbiegu patrz parę metrów przed siebie, nie na czubki butów. I krok krótki!"
      ], slowa: ["podbieg", "gora|", "gory|", "gore|", "gorze|", "gorach|", "gorami|", "gork", "gorek|", "pod gore", "wzniesien", "stromo"], doAkceptacji: true },
    { id: "bol", priorytet: 2, przycisk: "Ból", tekst: "Przerywamy: z bólem do fizjoterapeuty albo lekarza i nie biegaj, dopóki ktoś tego nie obejrzy. Zgłoś ból w aplikacji, trener się dowie.",
      warianty: [
        "Stop, przerwij trening: z tym do fizjoterapeuty albo lekarza i nie biegaj, dopóki ktoś tego nie obejrzy. Zgłoś ból w aplikacji, trener zaraz się dowie.",
        "Na dziś koniec biegania: pokaż to fizjoterapeucie albo lekarzowi i nie biegaj, dopóki ktoś tego nie obejrzy. Zgłoś ból w aplikacji, trener zdecyduje, co dalej.",
        "Bólu nie oceniam, przerwij trening i idź do fizjoterapeuty albo lekarza; nie biegaj, dopóki ktoś tego nie obejrzy. Zgłoś ból w aplikacji i pogadaj z trenerem."
      ], slowa: ["boli", "bol", "bola", "kontuzj", "uraz", "skurcz", "naciagn", "kluj", "kluc", "zakrecilo", "slabo mi"] },
    { id: "plan", priorytet: 1, przycisk: "Zmiana planu", tekst: "Planu nie zmieniam, od tego jest trener. Poproś o zmianę w aplikacji, a on odpisze.",
      warianty: [
        "Plan układa trener, ja go tylko pilnuję. Naciśnij w aplikacji Poproś o zmianę.",
        "Tego nie ruszam, kolego. W aplikacji jest przycisk Poproś o zmianę i trener Ci odpisze.",
        "O planie decyduje trener, nie robot. Poproś o zmianę w aplikacji, a dziś robimy to, co zapisane."
      ], slowa: ["plan", "zmien", "zmian", "zamien", "odpusc", "odpuszcz", "przeloz", "przesun", "skroc", "inny trening", "nie chce mi sie", "nie dam rady"] },
    { id: "robot", przycisk: "Kim jesteś", tekst: "Jestem robotem, nie człowiekiem. Pomagam trenerowi, a decyzje zawsze podejmuje on.",
      warianty: [
        "Jestem robotem-asystentem trenera. Gadam dużo, ale decyduje zawsze trener.",
        "Robot, kolego, zwykły robot. Człowiekiem jest tu trener i to on ma ostatnie słowo.",
        "Nie jestem człowiekiem, jestem robotem do pomocy trenerowi. Za to biegowych opowieści mam na trzy życia."
      ], slowa: ["robot", "czlowiek", "prawdziw", "sztuczn", "maszyn", "komputer"] },
    { id: "pozegnanie", przycisk: "Pożegnanie", tekst: "Dobra robota. Rozciągnij się, napij i do zobaczenia na następnym treningu!",
      warianty: [
        "Dobra robota! Teraz rozciąganie, coś do picia i odpoczynek. Do zobaczenia!",
        "Na dziś koniec. Robota zrobiona, reszta zrobi się we śnie. Do następnego treningu!",
        "Dziękuję za trening, kolego. Tankuj, tankuj, i widzimy się następnym razem!"
      ], slowa: ["do widzenia", "do zobaczenia", "dziekuj", "dzieki", "koniec", "konczymy", "na razie", "narazie", "pa pa", "zegnaj"] },
    /* Objawy z serca (blizna 626a): ból albo ucisk w klatce, duszność, kołatanie, omdlenie. Ostatnie na liście, żeby klawisze 1-9 zostały jak były.
       Numer alarmowy słownie, bo w kwestiach nie ma cyfr (czyta je głos). Samo „serce” albo „klatka piersiowa” nie wystarcza: pas na klatkę to pytanie o pomiar. */
    { id: "serce", priorytet: 3, przycisk: "Serce", tekst: "Natychmiast przerwać wysiłek, a przy silnych objawach dzwonić pod sto dwanaście. Z takimi objawami zawsze do lekarza.",
      warianty: [
        "Stop, natychmiast koniec wysiłku. Przy silnych objawach dzwonić pod sto dwanaście, a z takimi objawami zawsze do lekarza.",
        "Z sercem nie ma żartów: natychmiast przerwać wysiłek. Przy silnych objawach dzwonić pod sto dwanaście, potem prosto do lekarza."
      ], slowa: ["w klatce", "bol klatk", "boli klatk", "bola klatk", "bolala klatk", "klatka bol", "klatka mnie bol", "klatka piersiowa bol", "klatka piersiowa mnie bol",
        "dusznos", "dusi|", "dusil", "dusze sie", "nie moge oddychac", "nie moze oddychac", "kolat", "kolacz", "omdl", "zemdl", "mdlej", "mdlal", "zaslab", "przytomnos", "nieprzytomn"] }
  ];
  var NIE_DOSLYSZALEM = "Nie dosłyszałem. Przytrzymaj przycisk i powiedz jeszcze raz, powoli.";
  var NIE_DOSLYSZALEM_WARIANTY = [
    "Uszy już nie te, kolego. Przytrzymaj przycisk i powtórz powoli.",
    "Nic nie usłyszałem. Przytrzymaj przycisk, powiedz, a puść dopiero na końcu."
  ];
  /* Tryb bez mózgu (blizna 620): brak gotowego wejścia to nie „nie wiem” i nie odesłanie do trenera, bo na stanowisku rozmawia trener. */
  var BEZ_ODPOWIEDZI = "Na to nie mam gotowej odpowiedzi. Zapytaj o coś innego.";
  var BEZ_ODPOWIEDZI_WARIANTY = [
    "Tego w gotowych odpowiedziach nie mam. Zapytaj o coś innego, kolego.",
    "Gotowej odpowiedzi na to nie mam. Spróbuj zapytać inaczej."
  ];
  /* Mózg był pytany i zawiódł: uczciwie o awarii, w stylu postaci. */
  var AWARIA = "Coś mi się zawiesiło w głowie, kolego. Zapytaj jeszcze raz.";
  var AWARIA_WARIANTY = [
    "Zacięło mi się w obwodach. Chwila i powtórz pytanie.",
    "Straciłem wątek, moja wina. Zapytaj jeszcze raz.",
    "Robot też łapie zadyszkę. Chwila przerwy i powtórz pytanie."
  ];
  var BEZ_INTERNETU = "Nie mam połączenia ze światem, kolego. Sprawdź internet i zapytaj jeszcze raz.";
  var LIMIT_ROZMOW = "Na dziś swoje wygadałem. Jutro od rana gadam dalej.";
  g.BM_CZESLAW_KWESTIE = { KWESTIE: KWESTIE, NIE_DOSLYSZALEM: NIE_DOSLYSZALEM, NIE_DOSLYSZALEM_WARIANTY: NIE_DOSLYSZALEM_WARIANTY,
    BEZ_ODPOWIEDZI: BEZ_ODPOWIEDZI, BEZ_ODPOWIEDZI_WARIANTY: BEZ_ODPOWIEDZI_WARIANTY,
    AWARIA: AWARIA, AWARIA_WARIANTY: AWARIA_WARIANTY, BEZ_INTERNETU: BEZ_INTERNETU, LIMIT_ROZMOW: LIMIT_ROZMOW, POKAZUJ_DO_AKCEPTACJI: true };
})(globalThis);
