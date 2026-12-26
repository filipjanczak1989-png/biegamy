// BiegaMy Smart Fitness, Flagship Studio: pełna inteligentna siłownia w żywym laboratorium. Ludzie, firma i kwoty są zmyślone.
// Imiona pochodzą z kalendarza, nazwiska od drzew i ptaków. Zbieżność z prawdziwymi osobami jest przypadkowa.
export const ORG='flagship',STUDIO='BiegaMy Smart Fitness · Flagship Studio',WLASCICIEL='flora'
const IMIONA='Ada Adam Agata Alan Alicja Amelia Antek Asia Basia Bartek Beata Borys Celina Cezary Dagna Daniel Dorota Edyta Emil Ewa Filipina Franek Gaja Grzegorz Hela Hubert Iga Igor Inga Jacek Jagoda Jan Julia Kaja Kamil Karol Kasia Kinga Klara Kuba Laura Leon Lidia Lucjan Magda Maja Marcel Marek Mela Michał Mila Natan Nela Nina Norbert Ola Oskar Pola Paweł Róża Rafał Rozalia Sara Sebastian Stefa Szymon Tola Tadek Tymon Ula Wanda Wiktor Witek Zuzia Zenon Zosia'.split(' ')
const NAZWISKA='Bażant Brzoza Buk Cis Czapla Czyżyk Dąb Drozd Dudek Dzięcioł Gil Grab Jałowiec Jarząb Jaskółka Jawor Jesion Jodła Kalina Kawka Klon Kos Kruk Kukułka Leszczyna Lipa Łabędź Mewa Modrzew Olcha Orlik Osika Pliszka Puszczyk Rudzik Rybitwa Sikora Skowronek Słowik Sokół Sosna Szpak Świerk Topola Trznadel Wiąz Wierzba Wilga Wrona Zięba'.split(' ')
const osoba=(id,nazwa,rola,wiecej={})=>({id,nazwa,role:[rola],...wiecej})
// 75 imion i 50 nazwisk. Krok 27 po nazwiskach nie wraca do tej samej pary przed pięćdziesiątym okrążeniem imion.
const para=i=>IMIONA[i*7%IMIONA.length]+' '+NAZWISKA[(i*7+27*Math.floor(i/IMIONA.length))%NAZWISKA.length]
export const TRENERZY=[['lena','Lena Sowa'],['borys','Borys Jastrząb'],['kaja','Kaja Pustułka'],['oskar','Oskar Bocian'],['iga','Iga Żuraw'],['marek','Marek Perkoz'],['tola','Tola Remiz'],['hubert','Hubert Krogulec'],['nina','Nina Czajka'],['leon','Leon Bielik'],['pola','Pola Kulik'],['witek','Witek Puchacz'],['sara','Sara Makolągwa'],['emil','Emil Gawron'],['ula','Ula Kraska']]
export const RECEPCJA=[['rita','Rita Kowalik'],['magda','Magda Sójka'],['jacek','Jacek Muchołówka'],['klara','Klara Piegża'],['alan','Alan Świergotek']]
export const PERSONEL=[
  osoba(WLASCICIEL,'Flora Świetlik','wlasciciel',{opis:'Właścicielka. Widzi całą siłownię: mapę na żywo, sprzedaż próbną, serwis i analizy.'}),
  osoba('ada','Ada Jawor','administrator',{opis:'Administratorka. Ustawia klub, ludzi i urządzenia. Bez kartotek klientów.'}),
  osoba('max','Maks Orzeł','pracownik',{funkcja:'manager',opis:'Menedżer. Prowadzi dzień klubu, bez rozliczeń firmy.'}),
  osoba('sewer','Sewer Kruczek','pracownik',{funkcja:'technik',opis:'Technik. Naprawy, przeglądy i urządzenia na linii.'}),
  osoba('igna','Ignacy Dzierzba','pracownik',{funkcja:'manager'}),
  osoba('bozka','Bożena Pełzacz','pracownik',{funkcja:'technik'}),
  osoba('fela','Fela Srokosz','pracownik',{funkcja:'ksiegowosc',opis:'Księgowość. Finanse bez kartotek klientów.'}),
  ...RECEPCJA.map(([id,n],i)=>osoba(id,n,'pracownik',{funkcja:'recepcja',...(i?{}:{opis:'Recepcja. Wejścia, sprzedaż próbna i goście.'})})),
  ...TRENERZY.map(([id,n],i)=>osoba(id,n,'trener',{funkcja:i<10?'trener':'instruktor',...(i===0?{opis:'Trenerka klubowa. Zajęcia i Studio Arena.'}:i===10?{opis:'Instruktor. Swoje zajęcia i lista obecności.'}:{})}))
]
export const KLIENCI=Array.from({length:500},(_,i)=>osoba('g'+String(i+1).padStart(3,'0'),i?para(i):'Ola Świetlik','zawodnik',i?{}:{opis:'Klientka. Powitanie, plan, stanowisko, arena i konto.'}))
export const OSOBY=[...PERSONEL,...KLIENCI]
export const SALE=[['Cardio',60],['Siła',60],['Lustra',12],['Sala Jezioro',24],['Sala Las',20],['Sala Świt',16]]
export const MASZYNY=[['Bieżnia','bieznia',12,'Cardio','cardio'],['Rower','rower',10,'Cardio','cardio'],['Orbitrek','orbitrek',6,'Cardio','cardio'],['Wioślarz','wioslarz',4,'Cardio','cardio'],['Smart Mirror','lustro',4,'Lustra','lustro']]
export const SILA=['Wyciskanie siedząc','Ściąganie drążka','Suwnica','Prostowanie nóg','Uginanie nóg','Odwodziciele','Przywodziciele','Rozpiętki','Wiosłowanie siedząc','Barki','Biceps','Triceps','Brzuch','Grzbiet','Łydki','Pośladki','Brama lewa','Brama prawa','Klatka do przysiadów','Suwnica Smitha']
export const EKRANY=['Ekran główny','Ekran cardio','Ekran siła','Ekran sala Jezioro','Ekran korytarz']
// Nazwa, zapis produktu, zasady sprzedaży, waga w losowaniu, ile razy w tygodniu przychodzi taka osoba.
export const OFERTA=[
  ['Open miesięczny',{rodzaj:'czasowy',dni:30,obejmuje:'wszystko',cena:17900},{kategoria:'open',vat:'8',odnawialny:true,wypowiedzenie:30},38,2.2],
  ['Open roczny',{rodzaj:'czasowy',dni:365,obejmuje:'wszystko',cena:159000},{kategoria:'roczny',vat:'8'},14,2],
  ['Poranny do 14:00',{rodzaj:'czasowy',dni:30,obejmuje:'wszystko',cena:11900},{kategoria:'poranny',vat:'8',od:'06:00',do:'14:00',odnawialny:true,wypowiedzenie:30},12,2],
  ['Weekendowy',{rodzaj:'czasowy',dni:30,obejmuje:'wszystko',cena:8900},{kategoria:'weekendowy',vat:'8',dni:[5,6]},6,1],
  ['Dla firm',{rodzaj:'czasowy',dni:30,obejmuje:'wszystko',cena:14900},{kategoria:'firmowy',vat:'23'},8,1.6],
  ['Rodzinny',{rodzaj:'czasowy',dni:30,obejmuje:'wszystko',cena:13900},{kategoria:'rodzinny',vat:'8',osob:4},6,1.6],
  ['10 wejść',{rodzaj:'wejsciowy',dni:90,wejscia:10,obejmuje:'wszystko',cena:27900},{kategoria:'wejscia',vat:'8'},12,.9],
  ['5 wejść',{rodzaj:'wejsciowy',dni:45,wejscia:5,obejmuje:'wszystko',cena:15900},{kategoria:'wejscia',vat:'8'},4,.6],
  ['Pakiet 5 treningów personalnych',{rodzaj:'pakiet',dni:60,wejscia:5,obejmuje:'indywidualne',cena:69900},{kategoria:'pakiet',vat:'23'},0,0],
  ['Wejście próbne',{rodzaj:'wejsciowy',dni:7,wejscia:1,obejmuje:'wszystko',cena:1900},{kategoria:'probne',vat:'8'},0,0],
  ['Wejście jednorazowe',{rodzaj:'wejsciowy',dni:1,wejscia:1,obejmuje:'wszystko',cena:4900},{kategoria:'jednorazowe',vat:'8'},0,0]
]
// Dzień tygodnia od poniedziałku: godzina, nazwa, sala, limit, prowadzący, scenariusz.
const co=(dni,...z)=>dni.map(d=>[d,...z])
export const ZAJECIA=[
  ...co([0,2,4],'07:00','Poranny rozruch','Sala Świt',14,'iga','mobilnosc-20'),...co([1,3],'07:00','Rower na dobry początek','Sala Las',12,'marek','rower-start'),
  ...co([0,3],'17:00','Siła dla biegaczy','Sala Las',16,'borys','sila-podstawy'),...co([0,2],'18:00','Interwały na bieżni','Sala Jezioro',12,'lena','minutowki'),
  ...co([1,4],'18:00','Pięć podjazdów','Sala Jezioro',12,'marek','rower-podjazdy'),...co([1,3],'19:00','Spokojne trzydzieści','Sala Jezioro',14,'tola','spokojny-bieg'),
  ...co([2,4],'19:15','Razem po pracy','Sala Las',18,'kaja','razem-po-pracy'),...co([0,1,2,3],'20:15','Mobilność wieczorna','Sala Świt',14,'nina','mobilnosc-20'),
  ...co([5,6],'10:00','Wspólna trasa nad jeziorem','Sala Jezioro',20,'lena','wspolna-trasa'),...co([5],'11:30','Trzy razy osiem','Sala Jezioro',12,'hubert','progi'),...co([6],'11:30','Pierwszy raz na bieżni','Sala Las',8,'pola','pierwszy-raz')
]
// Plany siłowe klubu. Ola dostaje swój od trenerki, zajęcia mają obwód.
const c=(nazwa,powt,kg,rir,przerwa,wiecej={})=>({nazwa,powt,...(kg===null?{}:{kg}),rir,przerwa,...wiecej})
export const PLAN_OLI={nazwa:'Ola: mocne nogi przed dziesiątką',rodzaj:'bieg',bloki:[
  {uklad:'serie',rundy:3,przerwa:90,cwiczenia:[c('Przysiad z kettlem',8,12,2,90)]},
  {uklad:'superseria',rundy:2,przerwa:60,cwiczenia:[c('Wykrok',10,null,3,0),c('Pompki',8,null,2,60)]}
]}
// Codziennie po południu i wieczorem, bo wtedy klub jest pełny. Osiem i pół godziny razy siedem mieści się w jego sześćdziesięciu godzinach.
export const WIESLAW={wlaczony:true,zart:'delikatnie',szczegoly:'normalnie',godziny:Array(7).fill({od:'14:00',do:'22:30',przerwaOd:null,przerwaDo:null})}
