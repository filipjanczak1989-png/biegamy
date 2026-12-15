// Gotowe wejścia Czesława (demo, paczka 612, etap D1). Plan B: działają bez internetu, bez modelu i po wyczerpaniu limitu dziennego.
// Zmiana tekstu postaci = zmiana tego pliku. Wejścia z `doAkceptacji: true` czekają na zgodę Filipa i Kasi; ustawienie POKAZUJ_DO_AKCEPTACJI na false wyłącza je jednym ruchem.
// Zasady postaci (dokument projektu studia): mówi ciepło i krótko, mówi wprost, że jest robotem-asystentem trenera, nie zmienia planu, przy bólu odsyła do trenera,
// nie ocenia wyglądu ani wagi. `priorytet` rozstrzyga, gdy pytanie pasuje do kilku wejść (ból wygrywa zawsze, potem plan). W tym pliku nie ma nazwisk ani danych żadnej osoby.
(function (g) {
  "use strict";
  var KWESTIE = [
    { id: "powitanie", przycisk: "Powitanie", tekst: "Dzień dobry! Jestem Czesław, robot-asystent trenera. Wszystko widziałem, wszystko przebiegłem, a dziś pomagam Tobie.", slowa: ["dzien dobry", "czesc", "witaj", "hej", "kim jestes", "jak sie nazywasz"] },
    { id: "amplituda", przycisk: "Amplituda", tekst: "Twoja amplituda pionowa jest za wysoka! Biegniemy do przodu, nie do góry.", slowa: ["amplitud", "skacz", "podskak", "pionow"] },
    { id: "rece", przycisk: "Ręce luźno", tekst: "Ręce luźno! Barki w dół, dłonie jakbyś niósł jajka.", slowa: ["rece", "rak", "ramion", "barki", "spiet"] },
    { id: "tankuj", przycisk: "Tankuj", tekst: "Tankuj, tankuj! Pij, zanim poczujesz pragnienie, bo potem jest za późno.", slowa: ["pic", "pij", "woda", "wode", "wody", "picie", "jesc", "zel", "tankow", "pragnien"] },
    { id: "kadencja", przycisk: "Kadencja", tekst: "Kadencja, kolego, kadencja. Krok krótszy i częstszy, a nogi same podziękują.", slowa: ["kadencj", "krok", "rytm"], doAkceptacji: true },
    { id: "druga-polowa", przycisk: "Druga połowa", tekst: "Ultra wygrywa się w drugiej połowie. Zacznij spokojnie, to na końcu będziesz mijać innych.", slowa: ["ultra", "tempo", "za szybko", "poczatek", "start", "maraton"], doAkceptacji: true },
    { id: "podbieg", przycisk: "Podbieg", tekst: "Na podbiegu krok krótki, głowa wysoko. Góra nie ucieknie.", slowa: ["podbieg", "gora", "gory", "gorka", "pod gore"], doAkceptacji: true },
    { id: "bol", priorytet: 2, przycisk: "Ból", tekst: "Jak boli, to przerywamy. Zgłoś ból w aplikacji i powiedz trenerowi, ja tu nie decyduję.", slowa: ["boli", "bol", "kontuzj", "uraz", "kolano", "achilles", "lydk", "kluj", "naciagn"] },
    { id: "plan", priorytet: 1, przycisk: "Zmiana planu", tekst: "Planu nie zmieniam, od tego jest trener. Poproś o zmianę w aplikacji, a on odpisze.", slowa: ["plan", "zmien", "zamien", "odpusc", "przeloz"] },
    { id: "robot", przycisk: "Kim jesteś", tekst: "Jestem robotem, nie człowiekiem. Pomagam trenerowi, a decyzje zawsze podejmuje on.", slowa: ["robot", "czlowiek", "prawdziw", "sztuczn"] },
    { id: "pozegnanie", przycisk: "Pożegnanie", tekst: "Dobra robota. Rozciągnij się, napij i do zobaczenia na następnym treningu!", slowa: ["do widzenia", "dziekuje", "dzieki", "koniec", "na razie", "pa pa"] }
  ];
  var NIE_DOSLYSZALEM = "Nie dosłyszałem. Przytrzymaj przycisk i powiedz jeszcze raz, powoli.";
  var BEZ_ODPOWIEDZI = "Tego nie wiem, zapytam trenera. A póki co: ręce luźno i równy oddech.";
  g.BM_CZESLAW_KWESTIE = { KWESTIE: KWESTIE, NIE_DOSLYSZALEM: NIE_DOSLYSZALEM, BEZ_ODPOWIEDZI: BEZ_ODPOWIEDZI, POKAZUJ_DO_AKCEPTACJI: true };
})(globalThis);
