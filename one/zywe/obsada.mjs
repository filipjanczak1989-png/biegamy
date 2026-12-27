// Obsada żywego laboratorium: ludzie zmyśleni, nazwiska od drzew i ptaków. Zbieżność z prawdziwymi osobami jest przypadkowa.
// Filip jest tu postacią: trenerem, zawodnikiem i właścicielem studia na jednym koncie. Jego treningi też są zmyślone.
export const ORG='swietlik',STUDIO='BiegaMy Studio'
export const TRENER='filip'
// Ulica Miasta Dobra: liczy się z dzienników od czwartego tygodnia przed dniem budowy. Daty zapisuje stan.json, więc nie jadą za kalendarzem.
export const ulica=(start,koniec)=>({org:ORG,id:'ulica-swietlikow',nazwa:'Ulica Świetlików',wersja:1,okno:{start,koniec,limitM:30000,celM:1600000,wystartowala:true,zamknieta:false}})
export const OSOBY=[
  {id:'filip',nazwa:'Filip',role:['wlasciciel','trener','zawodnik'],opis:'Trener, zawodnik i właściciel studia. Całą trasę przejdziesz na jednym koncie.'},
  {id:'ania',nazwa:'Ania Jarzębina',role:['zawodnik'],opis:'Zawodniczka Filipa. Wiosną biegnie półmaraton.'},
  {id:'olek',nazwa:'Olek Sosna',role:['zawodnik']},
  {id:'hania',nazwa:'Hania Lis',role:['zawodnik']},
  {id:'bartek',nazwa:'Bartek Dąb',role:['zawodnik']},
  {id:'zosia',nazwa:'Zosia Klon',role:['zawodnik']},
  {id:'marta',nazwa:'Marta Wierzba',role:['zawodnik']},
  {id:'igor',nazwa:'Igor Modrzew',role:['zawodnik']},
  {id:'ela',nazwa:'Ela Kalina',role:['zawodnik'],opis:'Klientka studia bez trenera. Przychodzi na zajęcia z karnetem i jeszcze nie biega dla ulicy.'},
  {id:'piotr',nazwa:'Piotr Olcha',role:['zawodnik']},
  {id:'jan',nazwa:'Jan Grab',role:['zawodnik']},
  {id:'ola',nazwa:'Ola Brzoza',role:['zawodnik']},
  {id:'ada',nazwa:'Ada Jawor',role:['administrator'],opis:'Administratorka. Ustawia studio, ludzi i stanowiska. Danych sportowych nie widzi.'},
  {id:'lena',nazwa:'Lena Sikora',role:['trener'],opis:'Trenerka klubowa. Prowadzi zajęcia w studiu, a zawodników prowadzi Filip.'},
  {id:'maks',nazwa:'Maks Dębski',role:['pracownik'],funkcja:'manager',opis:'Menedżer studia. Grafik, sale i obsługa na dziś.'},
  {id:'rita',nazwa:'Rita Wrona',role:['pracownik'],opis:'Recepcja. Wpuszcza na zajęcia i widzi, kto dziś przyjdzie.'},
  {id:'sewer',nazwa:'Sewer Kruk',role:['pracownik'],funkcja:'technik',opis:'Technik. Sprzęt, zgłoszenia i urządzenia na linii.'}
]
const bieg=(typ,metry,opis='',odcinki=null)=>({typ,metry,opis,odcinki})
const czas=(typ,minuty,opis='')=>({typ,metry:null,minuty,opis})
const odc=(rodzaj,metry,powtorzenia=1,przerwa=0,tempo=null)=>({rodzaj,metry,powtorzenia,przerwa,tempo})
const seria=(ile,metry,przerwa,tempo,przed=2000,po=1000)=>[odc('Rozgrzewka',przed),odc('Interwał',metry,ile,przerwa,tempo),odc('Schłodzenie',po)]
const suma=o=>o.reduce((s,w)=>s+w.metry*w.powtorzenia+w.przerwa*(w.powtorzenia-1),0)
const zSerii=(typ,o,opis)=>bieg(typ,suma(o),opis,o)
// Tydzień od poniedziałku do niedzieli. tempo: sekundy na kilometr spokojnego biegu. kreci: jak często trening wychodzi.
// Filip ma trening każdego dnia, żeby ekran Dziś i pytanie do Wiesława nigdy nie trafiły na puste miejsce.
export const PODOPIECZNI={
  filip:{tempo:292,pewnosc:.96,cel:62000,profil:{cel:'Poprawa wyniku',opisCelu:'Półmaraton poniżej 1:30 i jeden bieg ultra dla przyjemności.',dystans:'półmaraton',odRoku:2014},
    tydzien:[bieg('Spokojny bieg',8000,'Luz w ramionach, oddech przez nos na pierwszych dwóch kilometrach.'),
      zSerii('Interwały',seria(6,800,400,236),'Szósty odcinek ma wyglądać jak pierwszy.'),
      czas('Trening siłowy',45,'Nogi i tułów w studiu.'),
      bieg('Bieg ciągły',10000,'Środkowe 6 km w tempie półmaratonu.'),
      zSerii('Rytmy',[odc('Rozgrzewka',4000),odc('Interwał',200,8,200,215),odc('Schłodzenie',1500)],'Szybko, ale na luzie. Między odcinkami pełny trucht.'),
      bieg('Długi bieg',20000,'Ostatnie 4 km trochę żwawiej.'),
      bieg('Spokojny bieg',6000,'Rozruch po długim biegu.')]},
  ania:{tempo:334,pewnosc:.97,cel:40000,
    tydzien:[null,zSerii('Interwały',seria(5,1000,400,282),'Równo od pierwszego do ostatniego.'),bieg('Spokojny bieg',7000),null,zSerii('Rytmy',[odc('Rozgrzewka',3000),odc('Interwał',100,10,100,240),odc('Schłodzenie',1500)],'Technika, nie wyścig.'),czas('Mobilność',20,'Biodra i łydki.'),bieg('Długi bieg',16000,'Jedz i pij jak na zawodach.')]},
  olek:{tempo:352,pewnosc:.9,zanik:12,cel:30000,
    tydzien:[null,bieg('Spokojny bieg',8000),null,zSerii('Interwały',seria(8,400,200,300),'Krótko i żwawo.'),bieg('Spokojny bieg',6000),null,bieg('Długi bieg',14000)]},
  hania:{tempo:428,pewnosc:.93,cel:14000,
    tydzien:[null,bieg('Spokojny bieg',4000,'5 minut biegu, 1 minuta marszu.'),null,null,bieg('Spokojny bieg',4500,'6 minut biegu, 1 minuta marszu.'),null,bieg('Długi bieg',6000,'Tempo rozmowy. Marsz jest w porządku.')]},
  bartek:{tempo:312,pewnosc:.95,cel:85000,
    tydzien:[bieg('Spokojny bieg',12000),bieg('Bieg ciągły',14000,'Teren pagórkowaty.'),bieg('Spokojny bieg',12000),zSerii('Podbiegi',[odc('Rozgrzewka',3000),odc('Podbieg',300,10,300,250),odc('Schłodzenie',3000)],'Zbieg spokojnie.'),czas('Trening siłowy',50,'Siła na zbiegi.'),bieg('Długi bieg',28000,'Plecak, żele i kijki.'),bieg('Spokojny bieg',10000)]},
  zosia:{tempo:362,pewnosc:.94,cel:26000,
    tydzien:[czas('Trening siłowy',40),bieg('Spokojny bieg',6000),null,bieg('Bieg ciągły',6000),czas('Rower',45,'Lekko, na wysokiej kadencji.'),null,bieg('Długi bieg',12000)]},
  marta:{tempo:378,pewnosc:.93,cel:24000,doNiedzieli:true,
    tydzien:[bieg('Spokojny bieg',5000),null,zSerii('Rytmy',[odc('Rozgrzewka',3000),odc('Interwał',100,8,100,290),odc('Schłodzenie',1000)],''),null,bieg('Spokojny bieg',6000),null,bieg('Długi bieg',11000)]},
  // Igor doszedł kilka dni temu. Trener widzi, że nie ma jeszcze planu.
  igor:{tempo:340,pewnosc:1,nowy:5,cel:null,tydzien:Array(7).fill(null)}
}
// Trzy tygodnie w górę, jeden lżejszy.
export const fala=nr=>[.92,1,1.08,.78][((nr%4)+4)%4]
export const NOTATKI=[['great','Nogi świeże, mogłam dalej.','Mogłem dalej, nogi świeże.'],['good','Równo i spokojnie.','Równo i spokojnie.'],['good','Pierwsze kilometry sztywno, potem samo szło.','Pierwsze kilometry sztywno, potem samo szło.'],
  ['mid','Wiatr w twarz przez pół trasy.','Wiatr w twarz przez pół trasy.'],['great','Najlepszy bieg od dawna.','Najlepszy bieg od dawna.'],['mid','Mało snu, ale zrobione.','Mało snu, ale zrobione.'],['bad','Ciężko od początku, skróciłam przerwy na picie.','Ciężko od początku.']]
export const ODPOWIEDZI=['Tak trzymaj. W czwartek będzie trochę szybciej.','Dobrze, że nie goniłeś tempa.','Widzę równe kilometry. O to chodziło.','Odpocznij, jutro tylko rozruch.','Super robota!','Następnym razem zacznij o dziesięć sekund wolniej.']
export const kobieta=id=>['kasia','ania','hania','zosia','marta','ela','ola'].includes(id)
// Każdego dnia są zajęcia, żeby studio żyło bez względu na to, kiedy ktoś je odwiedzi.
export const ZAJECIA=[
  {nazwa:'Interwały z Filipem',godzina:'18:30',limit:8,prowadzacy:'filip',scenariusz:'minutowki'},
  {nazwa:'Wspólna trasa nad jeziorem',godzina:'18:30',limit:10,prowadzacy:'czeslaw',scenariusz:'wspolna-trasa'},
  {nazwa:'Siła dla biegaczy',godzina:'18:30',limit:6,prowadzacy:'lena',scenariusz:'sila-podstawy'},
  {nazwa:'Trzy razy osiem z Leną',godzina:'18:30',limit:8,prowadzacy:'lena',scenariusz:'progi'},
  {nazwa:'Wspólna trasa nad jeziorem',godzina:'18:30',limit:10,prowadzacy:'czeslaw',scenariusz:'wspolna-trasa'},
  {nazwa:'Sobotnie podjazdy',godzina:'10:00',limit:6,prowadzacy:'czeslaw',scenariusz:'rower-podjazdy'},
  {nazwa:'Pierwszy raz na bieżni',godzina:'10:00',limit:6,prowadzacy:'lena',scenariusz:'pierwszy-raz'}
]
