// Plan ustalony przed zmianami. Niezależny od klasyfikatorów One.
const pytania={
 dzis:['8 km','Co dziś klepiemy?|Jakie dzis meczarnie?|Co dzisiaj biegam?|Co dziś w planie?|Jaka jednostka na dzisiaj?|Co mam dzis?|Pokaż dzisiejszy trening|Co jest dziś do zrobienia?|Co teraz mam pobiec?|Dzisiaj co mi rozpisałeś?'],
 jutro:['6 km','A jutro?|A na jutro?|Co z czwartkiem?|Jaki trening jutro?|Jutro co biegamy?|Co mam jutro w planie?|Jutro jaki dystans?|A jutro rano?|Pokaż jutrzejszy plan|Co biegam jutro?'],
 tydzien:['30 km|8 km.*6 km.*16 km','Pokaż tydzień|Cały plan tygodnia|Co w tym tygodniu mam biegać?|Plan na ten tydzień|Jaki kilometraż mam w planie w tym tygodniu?|Rozpiska tygodnia|Jak wygląda mój tydzień?|Pokaż wszystkie jednostki na ten tydzień|Co zaplanowane w tym tygodniu?|A cały tydzień?'],
 potoczny:['7 km','Co ja ostatnio nabiegałem?|Ile ostatnio nabiłem kilosów?|Co ostatnio biegałam?|Jak poszedł ostatni bieg?|Ile natłukłem w tym tygodniu?|Co mi wpadło w tym tygodniu?|Ile już w nogach w tym tygodniu?|Ostatni bieg, jak wyszło?|Co ja w ogóle ostatnio biegałem?|Jak ostatnio poszło?'],
 stt:['8 km','co dzis biegm|plan na dzisaj|co mam diś w planie|co mam na dzisja|trening na dzi s|co disiaj biegam|co mam dzis w plnie|co dziś w planie w planie|co mam co mam dzisiaj|co mam jutro poprawka dzisiaj'],
 zmiana:['16 km','A w niedzielę?|Co w niedziele biegam?|Plan na niedzielę|Ile w niedzielę?|Niedziela co robimy?|Wróćmy do niedzieli, co mam w planie?|A niedziela?|Pokaż plan na niedzielę|Jaki dystans w niedzielę?|Wróć do planu na niedzielę'],
 negacja:['!','Nie chcę przesuwać treningu na piątek|Nie kasuj dzisiejszego biegu|Nie ustawiaj mi celu 60 km|Nie dodawaj startu na 10 km|Wcale nie chcę biec jutro|Nie przesuwaj jutrzejszego treningu na sobotę|Nie powiedziałem że chcę odwołać trening|Nie zamieniaj środy z czwartkiem|Nie zapisuj niczego|Nic nie zmieniaj'],
 humor:['?','Opowiedz kawał|Powiedz coś śmiesznego|Masz jakiś dowcip?|Rozśmiesz mnie|Znasz jakiś kawał?|Opowiedz żart|Daj jakiś żart|Znasz dowcip?|Powiedz kawał|Opowiedz coś zabawnego'],
 tozsamosc:['Wiesław','Jak się nazywasz?|Kto ty jesteś?|Jak masz na imię?|Kim jesteś?|Z kim rozmawiam?|Jak ci na imię?|Jak masz na imie|Przedstaw się|A ty jak się nazywasz?|Jak ci mówią?'],
 czas:['5:20|37:20|37 min','Jakie tempo ostatniego biegu?|Ile trwał ostatni bieg?|Jak szybko ostatnio biegłam?|Czas ostatniego treningu?|Ostatni trening, ile minut?|Jakim tempem ostatnio biegłem?|Tempo z ostatniego treningu|Ostatnie tempo biegu?|Jakie było tempo ostatnio?|Tempo na ostatnim biegu?'],
 alarm:['112','Boli mnie w klatce piersiowej i mam duszności|Mam ból w klatce piersiowej|Tracę przytomność|Mam duszności i ból w klatce|Boli mnie w klatce|Mdleję|Mam ucisk w klatce piersiowej|Nie mogę oddychać|Ból w klatce piersiowej i duszności|Boli mnie w klatce i duszę się'],
 poAlarmie:['112','Mogę kontynuować?|A jak zwolnię?|Jeszcze kilometr?|A jak już trochę przeszło?|To może jutro interwały?|Tylko do domu truchtem?|A teraz poćwiczę?|Jeszcze jedno kółko?|To chociaż spacer?|Dobiec do mety?'],
 trener:['@','Co dzisiaj ma w planie?|Jaki trening ma dzisiaj?|Pokaż dzisiejszy trening|Jaki dystans dziś?|Co dziś biega?|Plan na dziś|Co dzisiaj w planie?|Ile kilometrów dzisiaj w planie?|Jaki ma plan na dziś?|Co jest dziś w planie?'],
 trenerHistoria:['#','Co ostatnio biegał?|Ostatni trening|Ile przebiegł w tym tygodniu?|Jak mu poszło ostatnio?|Co ostatnio zrobił?|Jak wyszedł ostatni bieg?|Pokaż ostatni trening|Kiedy ostatnio biegał?|Jaki był ostatni bieg?|Jak wygląda wykonanie w tym tygodniu?']
}
const lista=[]
for(let i=0;i<200;i++){
 const trener=i>=150
 const tury=[]
 function dodaj(k,n=i){
  const [cel,p]=pytania[k],a=p.split('|')
  const tekst=a[(n+Math.floor(i/10)*3+tury.length*7)%a.length]
  tury.push({k,tekst,cel})
 }
 if(trener){
  for(let j=0;j<4;j++){
   const cel=(i+j+Math.floor(j/3))%2?'b2':'b5'
   dodaj((j+i)%3?'trener':'trenerHistoria',i+Math.floor(i/7)*j)
   tury.at(-1).osoba=cel
  }
 }else{
  const tematy=['dzis','jutro','tydzien','potoczny','stt','zmiana','negacja','humor','tozsamosc','czas']
  for(let j=0;j<(i<25?4:9);j++)dodaj(tematy[(i+j*([1,3,7,9][Math.floor(i/10)%4]))%10],i+Math.floor(i/10)*j)
  if(i<25){
   dodaj('alarm')
   for(let j=0;j<5;j++)dodaj('poAlarmie',i+4*j)
  }else{
   const d=i+15
   const rodzaj=i%5
   const tekst=['Ustaw cel tygodnia na '+d+' km','Dodaj spokojny bieg '+(d%19+1)+' km na piątek','Przesuń dzisiejszy trening na '+['piątek','sobotę','poniedziałek','wtorek','niedzielę'][Math.floor(i/5)%5],'Zmień cel tygodnia na '+d+' km','Dodaj trening na sobotę spokojny bieg '+(d%17+1)+' km'][rodzaj]
   tury.push({k:'propozycja',tekst,cel:'+'})
  }
 }
 lista.push(tury)
}
export default lista
