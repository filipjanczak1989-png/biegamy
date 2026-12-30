// Wiesław Voice Pack PL, wersja 1. Autorski bank komunikatów głosowych na bieg bez internetu i bez płatnego API.
// Zasady tekstów: krótko (do 140 znaków), forma neutralna co do płci, bez cyfr poza slotami, bez diagnoz.
// Zgodnie z kontraktem native-run-v1 i KOMUNIKATY.md: „tempo za wolne” to informacja, nigdy polecenie przyspieszenia.
// Sloty: {nr} numer kilometra albo powtórzenia, {z} liczba powtórzeń, {czas}, {tempo}, {dystans}, {zostalo}. Wartości wstawia się w zapisie One
// („5:30/km”, „8,2 km”), a na słowa zamienia je wymowa.mjs. Znak ~ na początku: wariant żartobliwy, tylko przy osobowości „z humorem”.
export const WERSJA_BANKU=2
export const KATEGORIE=Object.freeze({
  start:{priorytet:1,opis:'Rozpoczęcie treningu'},
  rozgrzewka:{priorytet:2,opis:'Rozgrzewka'},
  'tempo-za-szybko':{priorytet:3,opis:'Tempo za szybkie'},
  'tempo-za-wolno':{priorytet:3,opis:'Tempo za wolne (informacja)'},
  'tempo-ok':{priorytet:3,opis:'Prawidłowe tempo'},
  interwaly:{priorytet:2,opis:'Interwały'},
  przerwy:{priorytet:2,opis:'Przerwy'},
  kilometry:{priorytet:4,opis:'Kilometry'},
  'ostatnie-metry':{priorytet:2,opis:'Ostatnie metry'},
  marsz:{priorytet:5,opis:'Marsz i spacer'},
  motywacja:{priorytet:6,opis:'Motywacja'},
  gps:{priorytet:1,opis:'Utrata i powrót GPS'},
  pauza:{priorytet:1,opis:'Pauza i wznowienie'},
  zakonczenie:{priorytet:1,opis:'Zakończenie'},
  bezpieczenstwo:{priorytet:0,opis:'Komunikaty bezpieczeństwa'},
  tryb:{priorytet:1,opis:'Zmiana trybu mówienia i przerwanie wypowiedzi'},
  // Wersja 2 banku. Dopisane na końcu, żeby identyfikatory wersji 1 zostały bez zmian.
  'tempo-przyspiesz':{priorytet:3,opis:'Przyspiesz (polecenie tylko na wyraźne zdarzenie gospodarza)'},
  pomiar:{priorytet:1,opis:'Niewiarygodny pomiar'},
  pochwala:{priorytet:5,opis:'Pochwały'}
})
export const TEKSTY=Object.freeze({
  start:{start:[
    'Zaczynamy. Pierwsze minuty spokojnie.','Ruszamy. Daj nogom chwilę na rozruch.','Start. Pomiar działa, biegnij po swojemu.','No to w drogę. Spokojny początek to dobry początek.',
    'Zaczynamy trening. Jestem obok i liczę.','Pomiar ruszył. Zacznij luźno.','Ruszamy. Oddech spokojny, ramiona luźne.','Start. Nie gonimy od pierwszego kroku.',
    'W drogę. Najpierw rytm, potem reszta.','Zaczynamy. Dobrze, że jesteś na trasie.','Trening rozpoczęty. Miłego biegania.','Ruszamy razem. Ja pilnuję liczb, Ty biegnij.',
    'Start. Pierwszy kilometr tylko na rozgrzanie.','Zaczynamy. Dziś robimy swoje, bez pośpiechu.','Pomiar włączony. Powodzenia na trasie.','No to biegniemy. Luźno i równo.',
    'Start. Rozejrzyj się, złap rytm i w drogę.','Ruszamy. Dobry trening zaczyna się spokojnie.','~Start. Kanapa została w domu, Ty na szczęście nie.','~Ruszamy. Stoper włączony, wymówki wyłączone.',
    '~Zaczynamy. Buty zawiązane, humor mam nadzieję też.','~No to lecimy. Asfalt już na Ciebie czeka.']},
  rozgrzewka:{rozgrzewka:[
    'Rozgrzewka. Biegnij tak, żeby dało się swobodnie rozmawiać.','Czas na rozgrzewkę. Spokojnie i luźno.','Rozgrzewka. To jeszcze nie trening, to rozruch.','Rozgrzewamy się. Krótki krok, spokojny oddech.',
    'Rozgrzewka. Daj mięśniom czas.','Zaczynamy rozgrzewkę. Wolniej, niż Ci się wydaje.','Rozgrzewka. Rozluźnij barki i dłonie.','Spokojny trucht na rozgrzewkę.',
    'Rozgrzewka, {zostalo}. Bez pośpiechu.','Rozgrzewka potrwa {zostalo}. Luźno.','Najpierw rozgrzewka: {zostalo} spokojnego truchtu.','Rozgrzewka. Dobre przygotowanie to połowa treningu.',
    'Rozgrzewamy nogi. Tempo zostaw na później.','Rozgrzewka. Sprawdź, jak się dziś czujesz.','Trucht na rozgrzanie. Oddychaj swobodnie.','Rozgrzewka. Jeśli coś ciągnie albo boli, zwolnij do marszu.',
    'Rozgrzewka. Im spokojniej teraz, tym lepiej potem.','Spokojny początek. Ciało samo powie, kiedy jest gotowe.','~Rozgrzewka. Silnik też się najpierw grzeje.','~Rozgrzewka. Nikt tu jeszcze nie rozdaje medali.']},
  'tempo-za-szybko':{tempo:[
    'Zwolnij trochę. Biegniesz {tempo}, szybciej niż w planie.','Za szybko. Masz {tempo}, odpuść odrobinę.','Tempo {tempo}, to szybciej niż plan. Zwolnij.','Odpuść trochę. Teraz {tempo}.',
    'Biegniesz {tempo}. Plan zakłada wolniej, przyhamuj.','Lekko za szybko, {tempo}. Skróć krok i uspokój oddech.','Zwolnij. {tempo} to więcej, niż dziś potrzeba.','Tempo {tempo}. Zostaw siły na resztę treningu.',
    'Trochę za mocno, {tempo}. Wróć do spokojniejszego rytmu.','Za szybko jak na plan. Teraz {tempo}.'],
    'bez-liczby':[
    'Zwolnij trochę, biegniesz szybciej niż w planie.','Za szybko. Odpuść odrobinę.','Przyhamuj. Dziś nie o prędkość chodzi.','Spokojniej. Skróć krok i wyrównaj oddech.',
    'Lekko za mocno. Zwolnij.','Odpuść trochę, do końca jeszcze kawałek.','Zwolnij. Siły przydadzą się później.','Trochę wolniej. Plan jest dziś po Twojej stronie.',
    'Za szybko jak na ten odcinek. Zwolnij.','Uspokój tempo. Oddech ma być pod kontrolą.','~Zwolnij, mandatu jeszcze nie ma, ale plan patrzy.','~Spokojnie, nikt Cię nie goni. Chyba.']},
  'tempo-za-wolno':{tempo:[
    'Biegniesz {tempo}, wolniej niż w planie.','Teraz {tempo}. To wolniej niż plan.','Tempo {tempo}, poniżej planu. Tylko informuję.','Masz {tempo}. Plan zakładał szybciej, decyzja należy do Ciebie.',
    'Jest {tempo}, czyli wolniej niż w planie. Słuchaj organizmu.','Tempo {tempo}. Wolniej niż plan i to też jest w porządku.','Biegniesz {tempo}. To spokojniej, niż zapisano w planie.','Teraz {tempo}, poniżej zakresu z planu.',
    'Informacja: {tempo}, wolniej niż w planie.','Tempo {tempo}. Jeśli tak dziś czujesz, zostań przy tym.'],
    'bez-liczby':[
    'Biegniesz wolniej niż w planie. Tylko informuję.','Tempo jest poniżej planu. Decyzja należy do Ciebie.','Jesteś poniżej planowanego tempa. Słuchaj organizmu.','Wolniej niż plan. Jeśli to świadomie, wszystko gra.',
    'Tempo spokojniejsze niż w planie.','Jesteś trochę pod planem. To tylko informacja.','Plan zakładał szybciej. Ty wiesz najlepiej, jak się dziś czujesz.','Tempo poniżej zakresu. Nic na siłę.',
    'Biegniesz spokojniej niż plan. W porządku, jeśli tak trzeba.','Wolniej niż w planie. Gorszy dzień też się liczy.']},
  'tempo-ok':{ok:[
    'Teraz tempo jest zgodne z planem.','Dobre tempo. Tak trzymaj.','Jesteś w planie. Równo i spokojnie.','Tempo w punkt.','Teraz jest dobrze. Utrzymaj ten rytm.','Wróciliśmy do planu.',
    'Tempo zgodne z planem. Zapamiętaj to odczucie.','Dokładnie tak. Trzymaj ten rytm.','Jest dobrze. Biegnij tak dalej.','Tempo w zakresie.','Ładnie. To jest to tempo.','Równo jak w planie.',
    'Dobrze. Teraz po prostu biegnij.','Tempo się zgadza.','W zakresie. Oddychaj spokojnie.','Tak jest dobrze, nic nie zmieniaj.','Plan i nogi wreszcie się zgadzają.','Tempo dobre. Rozluźnij ramiona i biegnij dalej.',
    '~W punkt. Zegarek aż mruczy z zadowolenia.','~Tempo jak z podręcznika. Autor byłby dumny.']},
  interwaly:{poczatek:[
    'Szybki odcinek. Zaczynamy.','Teraz mocniej. Ruszamy.','Odcinek {nr} z {z}. Start.','Szybki odcinek {nr} z {z}.','Zaczynamy powtórzenie {nr} z {z}.','Start odcinka. Mocno, ale z zapasem.',
    'Teraz szybciej. Równo od początku do końca.','Odcinek {nr}. Zacznij z głową, skończ mocno.','Szybki odcinek, {zostalo}.','Mocniejszy fragment, {zostalo}. Ruszamy.','Powtórzenie {nr} z {z}. Trzymaj technikę.','Start. Biegnij równo, nie zrywem.'],
    przygotuj:[
    'Za chwilę zmiana. Do końca odcinka {zostalo}.','Do końca odcinka {zostalo}.','Jeszcze {zostalo} tego odcinka.','Przygotuj się na zmianę, {zostalo}.',
    'Zaraz zmiana odcinka.','Końcówka odcinka. Jeszcze {zostalo}.','Uwaga, za {zostalo} zmiana.','Zbliża się koniec odcinka.'],
    koniec:[
    'Koniec szybkich odcinków. Dobra robota.','To było ostatnie powtórzenie. Brawo.','Ostatni odcinek za Tobą.','Wszystkie powtórzenia zrobione.','Koniec części głównej. Świetnie.','Interwały zaliczone. Teraz już tylko spokojnie.']},
  przerwy:{przerwa:[
    'Przerwa. Zwolnij do truchtu.','Przerwa. Uspokój oddech.','Odpoczynek, {zostalo}.','Przerwa, {zostalo}. Trucht albo marsz.','Stop szybkiemu. Teraz luźno.','Przerwa. Rozluźnij ramiona.',
    'Odpocznij. Następny odcinek za {zostalo}.','Przerwa. Oddychaj głęboko i spokojnie.','Luz. Masz {zostalo} na złapanie oddechu.','Przerwa w truchcie. Bez pośpiechu.','Koniec odcinka. Teraz odpoczynek.','Przerwa. Jeśli potrzebujesz, przejdź do marszu.',
    'Dobrze. Teraz {zostalo} spokojnie.','Przerwa. To też część treningu.','Zwolnij. Daj tętnu opaść.','Odpoczynek. Spokojny krok, spokojna głowa.','Przerwa. Sprawdź, jak się czujesz.','Luźno przez {zostalo}.',
    '~Przerwa. Można oddychać, to nadal legalne.','~Odpoczynek. Ciesz się, zaraz się skończy.']},
  kilometry:{kilometr:[
    'Kilometr {nr}. Czas {czas}.','Kilometr {nr}, {czas}.','Kilometr {nr} za Tobą. Ostatni w {czas}.','Mija kilometr {nr}. Ten zajął {czas}.','Kilometr {nr}. Tempo {tempo}.','Kilometr {nr} w {czas}.',
    'Masz za sobą kilometr {nr}. Czas {czas}.','Kilometr {nr}. Ostatni odcinek: {czas}.','Kolejny kilometr, numer {nr}. Czas {czas}.','Kilometr {nr} zaliczony w {czas}.','Kilometr {nr}. Równo, {czas}.','Jest kilometr {nr}. {czas}.',
    '~Kilometr {nr}, {czas}. Asfalt nawet nie zauważył.','~Kilometr {nr} w {czas}. Licznik się kręci.'],
    'kilometr-szacowany':[
    'Kilometr {nr}. Część bez sygnału, czas przybliżony.','Kilometr {nr}, około {czas}. Pomiar był przerywany.','Kilometr {nr}. Dystans szacowany, sygnał był słaby.','Mija mniej więcej kilometr {nr}.','Mniej więcej kilometr {nr}. Sygnał słaby, liczę w przybliżeniu.','Kilometr {nr}, w przybliżeniu.'],
    polowa:['Połowa dystansu za Tobą.','Półmetek. Druga połowa zaczyna się teraz.','Jesteś w połowie.']},
  'ostatnie-metry':{finisz:[
    'Jeszcze {zostalo}.','Zostało {zostalo}. Trzymaj rytm.','Końcówka, {zostalo}.','Już tylko {zostalo}.','Ostatnie {zostalo}. Równo do końca.','Do końca {zostalo}.',
    'Widać koniec. Jeszcze {zostalo}.','Zostało {zostalo}. Dobrze idzie.','Ostatni fragment, {zostalo}.','Jeszcze chwila, {zostalo}.',
    'Końcówka. Trzymaj technikę do samego końca.','Już blisko. Równy krok.','Ostatnie metry. Głowa wysoko.','Zaraz koniec. Dokończ spokojnie.','Końcówka. Biegnij swoje.','Jeszcze kawałek. Oddychaj.',
    'Prawie na miejscu.','Ostatnia prosta.','~Jeszcze {zostalo}. Meta nie ucieknie, ale lepiej ją dogonić.','~Końcówka. Uśmiech na wszelki wypadek, gdyby ktoś robił zdjęcia.']},
  marsz:{marsz:[
    'Marsz też jest w porządku. Idź równym krokiem.','Przechodzisz do marszu. Oddychaj spokojnie.','Marsz. Złap oddech, a potem zdecydujesz, co dalej.','Idziesz. Pomiar działa dalej.','Chwila marszu nikomu nie zaszkodziła.','Marsz. Ramiona luźno, krok żwawy.',
    'Spacer też buduje formę.','Marsz. Kiedy będziesz gotów, wróć do truchtu.','Idziemy. Bez wyrzutów, to część drogi.','Marsz. Napij się, jeśli masz przy sobie wodę.','Spokojny marsz. Posłuchaj, co mówi ciało.','Marsz. Liczę dalej czas i dystans.',
    'Idź równo. Trucht może poczekać.','Marszobieg to też trening.','Marsz. Jeśli coś dolega, lepiej skończyć na dziś.','Żwawy krok i spokojny oddech.','Spacer. Rozejrzyj się, jest na co popatrzeć.','Marsz zaliczam tak samo jak bieg.',
    '~Marsz. Biegacze nazywają to strategią.','~Spacer. Oficjalnie: aktywna regeneracja.']},
  motywacja:{wczesna:[
    'Dobrze Ci idzie.','Równo i spokojnie. Tak trzymaj.','Ładny rytm.','Każdy krok się liczy.','Biegniesz dobrze. Rozluźnij dłonie.','Świetnie, że jesteś na trasie.','Robisz dobrą robotę.','To jest Twój czas. Ciesz się nim.',
    'Oddech spokojny, krok lekki.','Dobrze wyglądasz na tej trasie.','Tak się buduje formę.','Spokojna głowa, lekkie nogi.','Jest dobrze. Biegnij swoje.','Rozluźnij barki. Idzie Ci świetnie.','Dziś wygrywasz z kanapą.'],
    pozna:[
    'Masz już za sobą kawał drogi.','Długo biegniesz. Dobra robota.','Spokojnie do przodu. Krok za krokiem.','To już poważny trening. Brawo.','Trzymasz się świetnie.','Zmęczenie jest normalne. Biegnij rozsądnie.',
    'Pamiętaj o piciu, jeśli masz wodę.','Jeszcze trochę. Słuchaj nóg.','Wytrwałość robi różnicę.','Dużo już za Tobą. Nie musisz niczego udowadniać.','Dobrze rozkładasz siły.','Równy rytm to Twój sprzymierzeniec.',
    '~Jeszcze biegniesz? Szacunek.','~Twoje buty właśnie zarabiają na emeryturę.','~Gdzieś tam czeka prysznic. Najlepszy w tym tygodniu.']},
  gps:{dlugo:['Nadal nie mam sygnału GPS. Dystans jest szacowany, czas liczę normalnie.','GPS wciąż milczy. Biegnij na samopoczucie, tempa teraz nie podaję.','Sygnału dalej nie ma. Kilometry podaję w przybliżeniu.','Wciąż bez GPS. Czas jest pewny, dystans orientacyjny.','Nadal bez sygnału. Nie poprawiam tempa, dopóki pomiar nie wróci.','GPS nie wrócił. Trening trwa, zapisuję to, co pewne.'],
    slaby:['Sygnał GPS jest słaby. Tempo może się wahać.','GPS łapie słabo. Do tempa podchodź z dystansem.','Słaby sygnał. Przez chwilę nie komentuję tempa.','Pomiar położenia jest niedokładny. Trzymaj się samopoczucia.'],
    utrata:[
    'Nie mam sygnału GPS. Czas biegnie dalej.','Zgubiłem sygnał GPS. Liczę czas, dystans doliczę po powrocie.','Brak sygnału GPS. Biegnij spokojnie, pomiar czasu działa.','Sygnał GPS zniknął. Nie podam teraz tempa.',
    'Bez sygnału GPS. Tempo wróci, gdy wróci sygnał.','Straciłem GPS. Czas liczę dalej.','Chwilowo nie widzę satelitów. Stoper działa.','Brak GPS. Dystans będzie szacowany.',
    'Sygnał GPS słaby. Wstrzymuję komunikaty o tempie.','Nie mam teraz GPS. Biegnij na wyczucie.'],
    powrot:[
    'Sygnał GPS wrócił.','GPS znowu działa.','Mam sygnał. Liczę dalej dystans.','Sygnał wrócił. Odcinek bez sygnału jest szacowany.','GPS wrócił. Za chwilę znów podam tempo.','Znowu widzę satelity.',
    'Sygnał jest z powrotem.','Pomiar dystansu wrócił.','GPS działa. Wracamy do normalnych komunikatów.','Jest sygnał. Wszystko pod kontrolą.']},
  pauza:{pauza:[
    'Pauza.','Pauza. Czas stoi.','Trening wstrzymany.','Pauza. Poczekam.','Zatrzymuję pomiar.','Pauza. Wznowisz, kiedy zechcesz.','Stop na chwilę. Pomiar czeka.','Pauza. Odpocznij.','Wstrzymane.'],
    wznowienie:[
    'Ruszamy dalej.','Wznawiam pomiar.','Biegniemy dalej.','Pomiar działa znowu.','Wracamy na trasę.','Dalej. Zacznij spokojnie.','Wznowione. Powodzenia.','Lecimy dalej.','Koniec pauzy. Ruszamy.'],
    'przerwa-pomiaru':[
    'Pomiar miał przerwę. Ten czas nie wchodzi do tempa.','Była przerwa w pomiarze. Liczę dalej od teraz.','Pomiar przez chwilę nie działał. Tego fragmentu nie wliczam do tempa.','Wracam po przerwie w pomiarze.']},
  zakonczenie:{koniec:[
    'Koniec. {dystans}, {czas}.','Trening zakończony. {dystans} w {czas}.','Koniec treningu. Masz {dystans} i {czas}.','Zrobione. {dystans}, czas {czas}.','Koniec. Dziś {dystans} w {czas}. Dobra robota.','Trening zapisany: {dystans}, {czas}.',
    'Koniec. Dobra robota.','Trening zakończony. Brawo.','Zrobione. Odpocznij i napij się.','Koniec treningu. Do następnego razu.','To tyle na dziś. Świetnie.','~Koniec. Kanapa odzyskuje Cię z honorami.'],
    'koniec-planu':[
    'Plan zrobiony. Pomiar trwa, dopóki go nie zakończysz.','Plan na dziś wykonany. Możesz kończyć albo biec dalej.','Zaplanowana część za Tobą. Pomiar działa dalej.','Plan zaliczony. Zakończ pomiar, kiedy zechcesz.',
    'To był ostatni punkt planu. Brawo.','Plan wykonany. Reszta to już dodatek.','Cały plan zrobiony. Pomiar nadal liczy.','Plan zamknięty. Dobra robota.'],
    schlodzenie:[
    'Schłodzenie. Spokojny trucht.','Teraz schłodzenie, {zostalo}. Bardzo luźno.','Wyciszamy się. Trucht albo marsz.','Schłodzenie. Daj tętnu spokojnie opaść.','Część główna za Tobą. Teraz spokojnie do końca.','Schłodzenie. Najtrudniejsze już było.']},
  bezpieczenstwo:{'zdrowie-stop':[
    'Zatrzymaj się. Jeśli czujesz ból w klatce, duszność albo zawroty głowy, poproś o pomoc i dzwoń pod sto dwanaście.','Przerwij bieg. Przy bólu w klatce, duszności albo zasłabnięciu dzwoń pod sto dwanaście.',
    'Stop. Zdrowie jest ważniejsze niż trening. Jeśli objaw nie mija, wezwij pomoc.','Zatrzymaj się i usiądź. Jeśli jest źle, dzwoń pod sto dwanaście albo poproś kogoś obok.'],
    samopoczucie:[
    'Jeśli czujesz się gorzej niż zwykle, zwolnij albo zakończ. Nic się nie stanie.','Słuchaj organizmu. Trening można dokończyć innego dnia.','Gdy coś niepokoi, przejdź do marszu i sprawdź, jak się czujesz.','Nie biegaj przez ból. W razie wątpliwości zakończ na dziś.'],
    nawodnienie:[
    'Długi bieg. Napij się, jeśli masz wodę.','Pamiętaj o piciu małymi łykami.','Minęło sporo czasu. Dobry moment na łyk wody.','Przy długim wysiłku pij regularnie.'],
    upal:[
    'Jest gorąco. Zwolnij i szukaj cienia.','Upał. Pij częściej i nie forsuj tempa.','Wysoka temperatura. Dziś liczy się rozsądek, nie tempo.','Gorąco. Przy zawrotach głowy albo dreszczach zakończ bieg.'],
    mroz:[
    'Zimno. Uważaj na oblodzone fragmenty.','Mróz. Oddychaj spokojnie i nie stój długo w miejscu.','Niska temperatura. Po biegu szybko się przebierz.'],
    ciemno:[
    'Jest ciemno. Zadbaj, żeby było Cię widać.','Słaba widoczność. Uważaj na przejściach i wyjazdach.','Po zmroku trzymaj się oświetlonych odcinków.'],
    'ruch-drogowy':[
    'Uwaga na ruch uliczny.','Przy jezdni patrz i słuchaj, co dzieje się wokół.','Przejście. Rozejrzyj się, pomiar poczeka.'],
    slisko:[
    'Może być ślisko. Skróć krok.','Mokra nawierzchnia. Ostrożnie na zakrętach.','Ślisko. Bezpieczny krok jest ważniejszy niż tempo.'],
    bateria:[
    'Bateria telefonu jest słaba. Pomiar może się przerwać.','Mało baterii. Rozważ krótszą trasę do domu.']}
  ,'tempo-przyspiesz':{'bez-liczby':[
    'Możesz odrobinę przyspieszyć.','Trochę żwawiej, jeśli nogi pozwalają.','Dodaj lekko tempa.','Spróbuj nieco szybciej, bez szarpania.','Delikatnie podkręć tempo.',
    'Odrobinę szybszy krok.','Możesz docisnąć troszkę, płynnie.','Przyspiesz lekko i złap nowy rytm.','Trochę szybciej. Oddech ma zostać pod kontrolą.','Podnieś tempo o oczko.'],
    tempo:[
    'Przyspiesz lekko. Cel to {tempo}.','Trochę szybciej, celujemy w {tempo}.','Dodaj tempa do {tempo}.','Do celu brakuje trochę tempa. Celuj w {tempo}.','Podkręć delikatnie, do {tempo}.',
    'Szybszy krok. Plan mówi {tempo}.','Możesz przyspieszyć do {tempo}.','Lekko w górę, do {tempo}.']},
  pomiar:{niepewny:[
    'Pomiar jest teraz niepewny. Nie sugeruj się tempem.','Sygnał jest słaby, liczby mogą się mylić.','Tempo na razie tylko orientacyjne, pomiar szwankuje.','Pomiar się waha. Biegnij na wyczucie.',
    'Na razie nie ufam odczytom. Trzymaj swój rytm.','Dane są niepewne. Dam znać, gdy wrócą.','Liczby chwilowo niewiarygodne. Biegnij spokojnie.','Słaby sygnał. Dystans może być zaniżony albo zawyżony.'],
    pewny:[
    'Pomiar znów wiarygodny.','Odczyty wróciły do normy.','Liczby znowu się zgadzają.','Sygnał dobry, pomiar pewny.','Pomiar stabilny, wracam do podawania tempa.']},
  tryb:{cichy:['Tryb cichy. Odezwę się tylko w sprawach bezpieczeństwa i pomiaru.','Milknę. Zostają tylko komunikaty bezpieczeństwa i pomiaru.','Cisza włączona. Ważne rzeczy nadal powiem.'],
    oszczedny:['Tryb oszczędny. Tylko to, co potrzebne do treningu.','Mówię mniej: odcinki, kilometry i tempo.','Oszczędnie. Bez zachęt, same konkrety.'],
    standardowy:['Tryb standardowy. Konkrety i czasem dobre słowo.','Wracam do zwykłego trybu.','Standardowo: prowadzę trening i od czasu do czasu coś dodam.'],
    rozmowny:['Tryb rozmowny. Będę się odzywać częściej.','Dobrze, pogadamy więcej po drodze.','Rozmownie. Daj znać, gdy będzie mnie za dużo.'],
    przerwanie:['Dobrze, milknę.','Już cicho.','Jasne, przerywam.','W porządku, nie kończę.'],
    'bez-sieci':['Nie ma internetu. Trening prowadzę dalej, wszystko zapisuję w telefonie.','Sieć zniknęła. Dla treningu to bez znaczenia, liczę dalej.','Jesteśmy bez internetu. Pomiar i komunikaty działają normalnie.']},
  pochwala:{rowno:[
    'Równo jak metronom. Tak trzymaj.','Ładny, równy rytm.','Trzymasz tempo wzorowo.','To jest dobre, spokojne bieganie.','Świetnie to prowadzisz.','Równiutko. Nic nie zmieniaj.',
    'Bardzo dobra robota na tym odcinku.','Tak wygląda mądry bieg.','Dobrze Ci idzie, naprawdę.','Pewny krok, spokojna głowa. Brawo.','~Biegniesz tak równo, że stoper się nudzi.','~Metronom dzwonił, prosi o lekcje.'],
    odcinek:[
    'Dobry odcinek.','Ten odcinek zrobiony porządnie.','Mocna robota, teraz złap oddech.','Zrobione jak trzeba.','Świetne powtórzenie.','To było równe i mocne.',
    'Bardzo dobrze. Jeszcze chwila i następny.','Odcinek zaliczony z klasą.']}
})
// Płaska lista wpisów: {id, kat, typ, tekst, sloty, humor, priorytet}.
export function bank(){
  const w=[]
  for(const [kat,typy] of Object.entries(TEKSTY))for(const [typ,lista] of Object.entries(typy))lista.forEach((surowy,i)=>{
    const humor=surowy.startsWith('~'),tekst=humor?surowy.slice(1):surowy
    w.push(Object.freeze({id:kat+'.'+typ+'.'+String(i+1).padStart(2,'0'),kat,typ,tekst,sloty:[...tekst.matchAll(/\{(\w+)\}/g)].map(m=>m[1]),humor,priorytet:KATEGORIE[kat].priorytet}))
  })
  return w
}
