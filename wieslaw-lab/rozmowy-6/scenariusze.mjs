// Ćwiczenia rozmowy (Etap III): sześć tematów i sześć syntetycznych osób. Żadna osoba nie istnieje. Każda wypowiedź mówi, dokąd ma trafić:
// model (rozmowa), lokalnie (One, reguły, pamięć). Oczekiwania dotyczą drogi i kontekstu, nie jakości odpowiedzi żywego Haiku.
const m=(t,o={})=>({t,droga:'model',...o}),l=(t,o={})=>({t,droga:'lokalnie',...o})
export const PROFILE={
  Marta:{pamiec:['Gram na wiolonczeli w orkiestrze amatorskiej','Mieszkam w Toruniu','Mój kot nazywa się Pikolo'],styl:null},
  Olek:{pamiec:['Pracuję jako kierowca autobusu nocnego','Lubię stare radia lampowe'],styl:'konkret'},
  Renata:{pamiec:['Mam dwoje dzieci i babcię na piętrze','Piekę chleb na zakwasie'],styl:'sluchacz'},
  Igor:{pamiec:['Startuję w biegach przełajowych od liceum','Nie lubię zgiełku przed startem'],styl:'trener'},
  Zofia:{pamiec:['Uczę geografii w podstawówce','Zbieram stare mapy'],styl:'kumpel'},
  Bartek:{pamiec:['Składam modele samolotów','Mój brat mieszka w Oslo'],styl:null}
}
export const ROZMOWY={
  muzyka:[
    m('Słuchałem wczoraj całej płyty Komedy, od początku do końca.'),m('Trębacz gra tam tak, jakby się nie spieszył.'),m('A Ty wolisz jazz czy rocka?'),
    m('Moim zdaniem winyl brzmi lepiej od plików.',{sygnal:null}),m('Nie zgadzam się, na ślepo nikt tego nie odróżni.',{sygnal:'sprzeciw'}),m('Tempo tej ballady jest strasznie wolne.'),m('W sobotę gramy koncert w domu kultury.'),m('Haha, perkusista znowu zgubił pałeczkę.',{sygnal:'zart'}),m('Która forma sonatowa jest najprostsza?'),m('Dyrygent zaplanował próby na cały tydzień.')],
  praca:[
    m('Szef znowu zmienił termin w ostatniej chwili.'),m('No pięknie, a raport miał być gotowy na wczoraj.',{sygnal:'ironia'}),m('Mam dużo planów na ten tydzień i żadnego nie zrobiłem.'),m('Startujemy w poniedziałek z nowym projektem.'),
    m('Kolega wziął na siebie całą prezentację.'),m('Myślisz, że powinienem mu podziękować przy wszystkich?'),m('Dostałem pochwałę od klienta za spokojną rozmowę.',{sygnal:'sukces'}),m('W biurze zepsuł się ekspres i wszyscy chodzą jak zombie.'),m('Plan pracy na jutro jest napięty.'),m('Nie wiem, czy zostać w tej firmie.')],
  rodzina:[
    m('Córka narysowała mnie z trzema rękami.'),m('Mówi, że to dlatego, że ciągle coś robię.'),m('Teściowa przyjeżdża na cały tydzień.'),m('Syn powiedział dziś pierwsze całe zdanie.',{sygnal:'sukces'}),m('Brat dzwoni tylko wtedy, gdy czegoś potrzebuje.'),
    m('Pokłóciłem się z żoną o zmywarkę.'),m('Wiem, że głupio wyszło.'),m('Mama opowiadała, jak poznała tatę na dworcu.'),m('Dzieci biegają po domu od rana.'),m('Babcia zrobiła start w nowym mieszkaniu, już zna wszystkich sąsiadów.')],
  zawody:[
    m('Stresuję się przed niedzielnymi zawodami.'),m('Boję się, że za szybko zacznę.'),m('Kibice na trasie są dla mnie najgorsi.'),l('Kiedy mam najbliższy start?'),m('Znajomi zapisali się ze mną i teraz nie wypada się wycofać.'),
    m('Ostatnio przed startem zapomniałem numeru startowego.'),l('Jaki mam rekord na 10 km?'),m('Po zawodach zawsze jest mi trochę pusto.'),m('Zająłem ostatnie miejsce i było mi wszystko jedno.'),m('Myślisz, że trema kiedyś mija?')],
  motywacja:[
    m('Nie chce mi się dzisiaj biegać.',{sygnal:'niechec'}),m('Leje i jest ciemno.'),m('Wiem, że potem będę żałować.'),m('Ale kanapa jest naprawdę wygodna.'),m('Nie praw mi kazań, dobrze?'),m('Już trzeci raz w tym tygodniu odpuszczam.'),
    m('Po co ja to w ogóle robię?'),m('Kiedyś biegałem, bo lubiłem, a teraz bo wypada.'),m('Dobra, jednak wyszedłem na pół godziny.',{sygnal:null}),m('Nic wielkiego, ale jest.')],
  'zwykły dzień':[
    m('Cześć, co tam?'),m('Kupiłem dziś trzy cytryny i zapomniałem po co.'),m('Autobus uciekł mi sprzed nosa.'),m('Na obiad były pierogi, znowu ruskie.'),m('Sąsiad wierci od siódmej rano.'),m('Super, jeszcze pada.',{sygnal:'ironia'}),
    m('Czytam kryminał i już wiem, kto zabił.'),m('Myliłeś się, to jednak nie był ogrodnik.',{sygnal:'sprzeciw'}),m('Padam z nóg, idę spać.'),m('Dobranoc.',{sygnal:'pozegnanie'})]
}
export const zdan=Object.values(ROZMOWY).flat().length
