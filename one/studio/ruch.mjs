// Trening siłowy w klubie: katalog ruchu, układ planu, kolejność serii, propozycje i łączenie z biegiem. Same obliczenia.
// Rdzeniem jest one/silownia.mjs (nazwy, sesje, rekordy, szacunek i progresja). Tu nie powstają drugie wzory na to samo.
// Opisy mówią, na czym polega ruch. Nie oceniają techniki i niczego nie obiecują ciału.
import {wymagaj,pola,tekst,liczba,zListy,roznicaDni,dodajDni} from './wspolne.mjs'
import {CWICZENIA,progresja,sprawdzZestaw,sprawdzSesje,rekordy,objetosc} from '../silownia.mjs'

export const WZORCE=Object.freeze({przysiad:'Przysiad',zawias:'Zgięcie w biodrach',wykrok:'Praca na jednej nodze',lydka:'Łydki',pchanie:'Wypychanie przed siebie',nadglowe:'Wypychanie nad głowę',wioslo:'Przyciąganie do siebie',drazek:'Ściąganie z góry',tulow:'Tułów',noszenie:'Noszenie',skok:'Skoki',mobilnosc:'Mobilność',ramiona:'Ramiona'})
const NOGI=['przysiad','zawias','wykrok','lydka','skok']
// nazwa: [wzorzec, rodzaje stanowisk, na czym polega ruch, o czym pamiętać]. „mata” i „lustro” to kawałek wolnej podłogi.
const PODLOGA=['mata','lustro'],HANTLE=['sila','mata','lustro'],MASZYNA=['sila']
const R=(wzorzec,gdzie,opis,uwaga)=>Object.freeze({wzorzec,gdzie,opis,uwaga})
export const RUCH=Object.freeze({
  'Przysiad':R('przysiad',MASZYNA,'Stajesz szerzej niż biodra, siadasz w dół i wstajesz.','Załóż zabezpieczenia w klatce, zanim dołożysz ciężar.'),
  'Przysiad bez ciężaru':R('przysiad',PODLOGA,'Ręce przed siebie, siadasz jak na niskie krzesło i wstajesz.','Schodź tylko tak nisko, jak jest wygodnie.'),
  'Przysiad z kettlem':R('przysiad',HANTLE,'Trzymasz ciężar blisko mostka, siadasz w dół i wstajesz.','Najpierw odłóż ciężar, potem odpoczywaj.'),
  'Przysiad z przodu':R('przysiad',MASZYNA,'Sztanga leży z przodu na barkach. Siadasz w dół i wstajesz.','Załóż zabezpieczenia w klatce.'),
  'Suwnica':R('przysiad',MASZYNA,'Wypychasz platformę nogami i wracasz powoli.','Przed zejściem zablokuj platformę.'),
  'Prostowanie nóg':R('przysiad',MASZYNA,'Siedzisz i prostujesz kolana pod wałkiem.','Ustaw oparcie, zanim dodasz ciężar.'),
  'Przysiad bułgarski':R('wykrok',HANTLE,'Tylna stopa leży na ławce. Schodzisz w dół na przedniej nodze.','Zacznij bez ciężaru, żeby złapać równowagę.'),
  'Wykrok':R('wykrok',HANTLE,'Długi krok w przód, tylne kolano w stronę podłogi, powrót.','Zostaw metr wolnej podłogi przed sobą.'),
  'Wejście na skrzynię':R('wykrok',HANTLE,'Wchodzisz na skrzynię jedną nogą i schodzisz powoli.','Sprawdź, czy skrzynia stoi pewnie.'),
  'Martwy ciąg':R('zawias',MASZYNA,'Podnosisz ciężar z podłogi, prostując biodra i kolana.','Odkładaj na podłogę, nie rzucaj.'),
  'Martwy ciąg rumuński':R('zawias',HANTLE,'Cofasz biodra, ciężar sunie wzdłuż ud, wracasz do pionu.','Ruch kończy się tam, gdzie czujesz rozciąganie z tyłu nóg.'),
  'Martwy ciąg na jednej nodze':R('zawias',HANTLE,'Stoisz na jednej nodze, tułów schodzi w dół, druga noga idzie w tył.','Możesz lekko trzymać się poręczy.'),
  'Mostek biodrowy':R('zawias',PODLOGA,'Leżysz na plecach i unosisz biodra.','Zatrzymaj się na chwilę u góry.'),
  'Uginanie nóg':R('zawias',MASZYNA,'Zginasz kolana, wałek idzie w stronę pośladków.','Wracaj wolniej, niż zginasz.'),
  'Wspięcie na palce':R('lydka',HANTLE,'Wspinasz się na palce obu stóp i opuszczasz pięty.','Trzymaj się czegoś stabilnego.'),
  'Wspięcie na palce na jednej nodze':R('lydka',HANTLE,'To samo na jednej nodze.','Trzymaj się czegoś stabilnego.'),
  'Deska':R('tulow',PODLOGA,'Podpór na przedramionach, ciało w jednej linii.','Oddychaj normalnie, nie wstrzymuj powietrza.'),
  'Deska bokiem':R('tulow',PODLOGA,'Podpór na jednym przedramieniu, bokiem do podłogi.','Zmień stronę w połowie.'),
  'Martwy robak':R('tulow',PODLOGA,'Leżysz na plecach, opuszczasz przeciwną rękę i nogę.','Powoli. Plecy zostają na macie.'),
  'Unoszenie nóg w zwisie':R('tulow',MASZYNA,'Wisisz na drążku i unosisz nogi.','Zejdź po stopniu, nie zeskakuj.'),
  'Pallof':R('tulow',MASZYNA,'Stoisz bokiem do linki i wypychasz uchwyt przed siebie.','Linka ciągnie w bok, a Ty stoisz prosto.'),
  'Spacer farmera':R('noszenie',HANTLE,'Idziesz z ciężarem w obu rękach.','Sprawdź, czy droga jest wolna.'),
  'Pompki':R('pchanie',PODLOGA,'Opuszczasz klatkę do podłogi i wypychasz się w górę.','Możesz oprzeć kolana albo dłonie o ławkę.'),
  'Wyciskanie leżąc':R('pchanie',MASZYNA,'Leżysz na ławce i wypychasz sztangę znad klatki.','Przy większym ciężarze poproś o asekurację.'),
  'Wyciskanie siedząc':R('pchanie',MASZYNA,'Siedzisz i wypychasz uchwyty przed siebie.','Ustaw siedzisko tak, żeby uchwyty były na wysokości klatki.'),
  'Rozpiętki':R('pchanie',MASZYNA,'Siedzisz i łączysz ramiona przed sobą.','Wracaj powoli, do wygodnego zakresu.'),
  'Wyciskanie nad głowę':R('nadglowe',HANTLE,'Wypychasz ciężar z barków nad głowę.','Sprawdź, czy nad Tobą jest miejsce.'),
  'Podciąganie':R('drazek',MASZYNA,'Wisisz na drążku i podciągasz się w górę.','Guma albo maszyna z odciążeniem to też podciąganie.'),
  'Ściąganie drążka':R('drazek',MASZYNA,'Siedzisz i ściągasz drążek do górnej części klatki.','Oprzyj uda pod wałkiem.'),
  'Wiosłowanie':R('wioslo',HANTLE,'Pochylasz tułów i przyciągasz ciężar do brzucha.','Możesz oprzeć jedną rękę o ławkę.'),
  'Wiosłowanie siedząc':R('wioslo',MASZYNA,'Siedzisz i przyciągasz uchwyt do brzucha.','Tułów zostaje w miejscu.'),
  'Uginanie ramion':R('ramiona',HANTLE,'Zginasz łokcie i unosisz ciężar.','Łokcie zostają przy ciele.'),
  'Prostowanie ramion':R('ramiona',MASZYNA,'Prostujesz łokcie i ściągasz linkę w dół.','Łokcie zostają przy ciele.'),
  'Skok na skrzynię':R('skok',PODLOGA,'Wskakujesz obunóż na skrzynię i schodzisz.','Zawsze schodź, nie zeskakuj.'),
  'Skip A':R('skok',PODLOGA,'Kolana wysoko, szybkie stopy.','Zostaw trochę miejsca przed sobą.'),
  'Skip C':R('skok',PODLOGA,'Pięty w stronę pośladków, szybkie stopy.','Zostaw trochę miejsca przed sobą.'),
  'Wieloskok':R('skok',PODLOGA,'Kilka długich skoków z nogi na nogę.','Potrzebny jest wolny pas podłogi.'),
  'Skok w dal z miejsca':R('skok',PODLOGA,'Skaczesz obunóż przed siebie.','Lądujesz na ugiętych nogach.'),
  'Krążenia bioder':R('mobilnosc',PODLOGA,'Powolne koła biodrem w obie strony.','Bez pośpiechu.'),
  'Otwarcie biodra':R('mobilnosc',PODLOGA,'Klęk jednonóż i spokojne przesunięcie bioder w przód.','Podłóż matę pod kolano.'),
  'Kostka przy ścianie':R('mobilnosc',PODLOGA,'Kolano idzie do ściany, pięta zostaje na podłodze.','Tylko tak daleko, jak jest wygodnie.'),
  'Rotacja kręgosłupa':R('mobilnosc',PODLOGA,'Klęk podparty, jedna ręka otwiera się w bok.','Powoli, z oddechem.'),
  'Rozciąganie łydki':R('mobilnosc',PODLOGA,'Opierasz dłonie o ścianę, tylna pięta na podłodze.','Rozciąganie nie ma boleć.'),
  'Rozciąganie czworogłowego':R('mobilnosc',PODLOGA,'Stoisz na jednej nodze i przyciągasz stopę do pośladka.','Trzymaj się ściany.')
})
export const znane=()=>Object.values(CWICZENIA).flat()
export const nogi=nazwa=>NOGI.includes(RUCH[nazwa]?.wzorzec)
// Wysiłek zapisujemy jako RIR (ile powtórzeń zostało). RPE to ta sama informacja liczona od drugiej strony skali.
export const rpe=rir=>rir===null||rir===undefined?null:Math.max(1,10-rir)
export const rirZ=c=>{
  if(c.rpe===undefined||c.rpe===null)return c.rir===undefined||c.rir===null?null:liczba(c.rir,0,5)
  wymagaj(c.rir===undefined||c.rir===null,400,'Podaj RIR albo RPE, nie oba naraz.')
  return 10-liczba(c.rpe,5,10)
}
export const UKLADY=Object.freeze({serie:'Serie',superseria:'Superseria',obwod:'Obwód'}),CELE=Object.freeze({sila:'Siła',sprawnosc:'Ogólna sprawność',bieg:'Siła dla biegacza',wstep:'Pierwsze kroki'})
const polowki=n=>{wymagaj(typeof n==='number'&&n>=0&&n<=600&&Math.round(n*2)===n*2,400,'Ciężar podaje się co pół kilograma, najwyżej 600 kg.');return n}
const c=(nazwa,ile,kg=null,rir=2,przerwa=90)=>({nazwa,...(typeof ile==='string'?{sekundy:Number(ile.slice(0,-1)),powt:null}:{powt:ile,sekundy:null}),kg,rir,przerwa,uwagi:''})
export const PLANY=Object.freeze([
  {id:'pierwszy-raz-na-sile',nazwa:'Pierwszy raz na siłowni',cel:'wstep',opis:'Sześć prostych ruchów na maszynach i macie. Bez rekordów.',bloki:[{uklad:'serie',rundy:2,przerwa:90,cwiczenia:[c('Suwnica',10,null,4),c('Ściąganie drążka',10,null,4),c('Wyciskanie siedząc',10,null,4),c('Uginanie nóg',10,null,4)]},{uklad:'obwod',rundy:2,przerwa:60,cwiczenia:[c('Mostek biodrowy',12,null,4,15),c('Deska','20s',null,null,15)]}]},
  {id:'sila-biegacza',nazwa:'Siła dla biegacza',cel:'bieg',opis:'Nogi, biodra i tułów. Na dzień bez mocnego biegu.',bloki:[{uklad:'serie',rundy:3,przerwa:120,cwiczenia:[c('Przysiad',6,40,2,120),c('Martwy ciąg rumuński',8,30,2,120)]},{uklad:'superseria',rundy:3,przerwa:75,cwiczenia:[c('Przysiad bułgarski',8,null,2,15),c('Wspięcie na palce na jednej nodze',12,null,2,0)]},{uklad:'obwod',rundy:2,przerwa:60,cwiczenia:[c('Deska bokiem','30s',null,null,10),c('Martwy robak',10,null,null,10),c('Mostek biodrowy',12,null,null,0)]}]},
  {id:'cale-cialo',nazwa:'Całe ciało',cel:'sila',opis:'Przysiad, wypychanie, przyciąganie i tułów. Dwa razy w tygodniu.',bloki:[{uklad:'serie',rundy:3,przerwa:150,cwiczenia:[c('Przysiad',5,50,2,150),c('Wyciskanie leżąc',6,40,2,120)]},{uklad:'superseria',rundy:3,przerwa:90,cwiczenia:[c('Wiosłowanie',8,20,2,20),c('Wyciskanie nad głowę',8,12.5,2,0)]},{uklad:'serie',rundy:2,przerwa:60,cwiczenia:[c('Deska','40s',null,null,60)]}]},
  {id:'przed-lustrem',nazwa:'Dwadzieścia minut przed lustrem',cel:'sprawnosc',opis:'Bez ciężarów, na kawałku podłogi.',bloki:[{uklad:'obwod',rundy:3,przerwa:60,cwiczenia:[c('Przysiad bez ciężaru',12,null,3,15),c('Pompki',8,null,3,15),c('Wykrok',10,null,3,15),c('Deska','30s',null,null,0)]},{uklad:'serie',rundy:1,przerwa:20,cwiczenia:[c('Otwarcie biodra','40s',null,null,10),c('Rozciąganie łydki','40s',null,null,0)]}]},
  {id:'obwod-grupowy',nazwa:'Obwód dla grupy',cel:'sprawnosc',opis:'Sześć stacji, po czterdzieści sekund pracy. Grupa krąży razem.',bloki:[{uklad:'obwod',rundy:3,przerwa:90,cwiczenia:[c('Przysiad z kettlem','40s',12,null,20),c('Pompki','40s',null,null,20),c('Wiosłowanie','40s',12.5,null,20),c('Wejście na skrzynię','40s',null,null,20),c('Spacer farmera','40s',16,null,20),c('Deska','40s',null,null,0)]}]}
])
// Plan: bloki po kolei. W superserii i obwodzie rundy idą przez wszystkie ćwiczenia, w seriach każde ćwiczenie kończy się przed następnym.
export function sprawdzPlan(q){
  const nazwa=tekst(q.nazwa,60),opis=tekst(q.opis??'',200,0),cel=zListy(q.cel??'sila',Object.keys(CELE))
  wymagaj(Array.isArray(q.bloki)&&q.bloki.length&&q.bloki.length<=6,400,'Plan ma od jednego do sześciu bloków.')
  const bloki=q.bloki.map(b=>{
    pola(b,'uklad rundy przerwa cwiczenia')
    zListy(b.uklad,Object.keys(UKLADY));liczba(b.rundy,1,10);liczba(b.przerwa,0,600)
    wymagaj(Array.isArray(b.cwiczenia)&&b.cwiczenia.length&&b.cwiczenia.length<=10)
    wymagaj(b.uklad==='serie'||b.cwiczenia.length>1,400,'Superseria i obwód potrzebują co najmniej dwóch ćwiczeń.')
    wymagaj(b.uklad!=='superseria'||b.cwiczenia.length<=4,400,'Superseria ma najwyżej cztery ćwiczenia. Dłuższa kolejka to obwód.')
    return {uklad:b.uklad,rundy:b.rundy,przerwa:b.przerwa,cwiczenia:b.cwiczenia.map(x=>{
      pola(x,'nazwa','powt sekundy kg rir rpe przerwa uwagi')
      const nazwa=zListy(x.nazwa,Object.keys(RUCH)),powt=x.powt??null,sekundy=x.sekundy??null
      wymagaj((powt===null)!==(sekundy===null),400,'Podaj powtórzenia albo czas.')
      if(powt!==null)liczba(powt,1,100);if(sekundy!==null)liczba(sekundy,5,1800)
      return {nazwa,powt,sekundy,kg:x.kg===undefined||x.kg===null?null:polowki(x.kg),rir:rirZ(x),przerwa:liczba(x.przerwa??(b.uklad==='serie'?b.przerwa:15),0,600),uwagi:tekst(x.uwagi??'',120,0)}
    })}
  })
  wymagaj(bloki.reduce((n,b)=>n+b.rundy*b.cwiczenia.length,0)<=60,400,'Plan ma najwyżej 60 serii.')
  return {nazwa,opis,cel,bloki}
}
// Kolejność serii razem z przerwą po każdej. zmiany: własne ciężary osoby, przyjęte z propozycji.
export function rozwin(plan,zmiany={}){
  const l=[]
  plan.bloki.forEach((b,blok)=>{
    const dodaj=(x,runda)=>l.push({blok,uklad:b.uklad,runda,rund:b.rundy,nazwa:x.nazwa,powt:x.powt,sekundy:x.sekundy,kg:Object.hasOwn(zmiany,x.nazwa)?zmiany[x.nazwa]:x.kg,rir:x.rir,przerwa:x.przerwa})
    if(b.uklad==='serie')for(const x of b.cwiczenia)for(let r=1;r<=b.rundy;r++)dodaj(x,r)
    else for(let r=1;r<=b.rundy;r++)b.cwiczenia.forEach((x,i)=>{dodaj(x,r);if(i===b.cwiczenia.length-1)l.at(-1).przerwa=b.przerwa})
  })
  if(l.length)l.at(-1).przerwa=0
  return l
}
export const PRACA=4
// Szacunek czasu: powtórzenie trwa cztery sekundy, dojście i zapis pół minuty na ćwiczenie.
export const minutyPlanu=plan=>Math.round((rozwin(plan).reduce((n,s)=>n+(s.sekundy??s.powt*PRACA)+s.przerwa,0)+30*plan.bloki.reduce((n,b)=>n+b.cwiczenia.length,0))/60)
// Kształt One: ten sam zestaw da się zapisać w teczce zawodnika i odczytać na każdym ekranie.
export function doZestawu(plan){
  const L='ABCDEF';let g=0
  const cwiczenia=plan.bloki.flatMap(b=>{const grupa=b.uklad==='serie'?null:L[g++];return b.cwiczenia.map((x,i)=>({nazwa:x.nazwa,serie:b.rundy,powt:x.powt,kg:x.kg===null?null:Math.round(x.kg*10)/10,sekundy:x.sekundy,przerwa:b.uklad!=='serie'&&i===b.cwiczenia.length-1?b.przerwa:x.przerwa,rir:x.rir,grupa,uwagi:x.uwagi}))}).slice(0,20)
  const z={nazwa:plan.nazwa,cwiczenia}
  return sprawdzZestaw(z)?z:null
}
// wyniki: [[nazwa,powt,kg,sekundy,rir]…] w kolejności wykonania → sesja One.
export function doSesji(dzien,nazwa,wyniki){
  const m=new Map()
  for(const [n,powt,kg,sek,rir] of wyniki)m.set(n,[...(m.get(n)??[]),[powt,kg===null?null:Math.round(kg*10)/10,sek,rir]])
  const s={dzien,nazwa,wpis:null,cwiczenia:[...m].slice(0,20).map(([nazwa,serie])=>({nazwa,serie:serie.slice(0,20),uwagi:''}))}
  return s.cwiczenia.length&&sprawdzSesje(s)?s:null
}
// Zamiennik robi ten sam ruch. Najpierw to, co stoi teraz wolne, potem to, co wymaga najmniej sprzętu.
export function zamienniki(nazwa,wolne=null,bez=[]){
  const r=RUCH[nazwa]
  if(!r)return []
  return Object.entries(RUCH).filter(([n,x])=>n!==nazwa&&x.wzorzec===r.wzorzec&&!bez.includes(n)).map(([n,x])=>({nazwa:n,teraz:wolne===null?null:x.gdzie.some(g=>wolne.has(g)),podloga:x.gdzie.some(g=>PODLOGA.includes(g))}))
    .sort((a,b)=>Number(b.teraz)-Number(a.teraz)||Number(b.podloga)-Number(a.podloga)||a.nazwa.localeCompare(b.nazwa,'pl')).slice(0,4)
}
const doSkoku=kg=>Math.round(kg/2.5)*2.5
// Co zmienić następnym razem. Zawsze z powodem i zawsze jako propozycja: ciężar ustala człowiek.
export function propozycje(plan,sesje,dzis,zmiany={}){
  const od=[...sesje].sort((a,b)=>a.dzien<b.dzien?1:-1),widziane=new Set(),wynik=[]
  for(const b of plan.bloki)for(const x of b.cwiczenia){
    if(widziane.has(x.nazwa)||x.powt===null)continue
    widziane.add(x.nazwa)
    const kg=Object.hasOwn(zmiany,x.nazwa)?zmiany[x.nazwa]:x.kg,p={nazwa:x.nazwa,serie:b.rundy,powt:x.powt,kg,rir:x.rir},z=od.filter(s=>s.cwiczenia.some(y=>y.nazwa===x.nazwa)),ost=z[0]
    if(!ost||kg===null)continue
    const dni=roznicaDni(ost.dzien,dzis),nieWyszlo=s=>s.cwiczenia.find(y=>y.nazwa===x.nazwa).serie.some(y=>(y[0]??0)<x.powt),r=progresja(p,ost)
    const w=dni>21?{co:'lzej',kg:doSkoku(kg*.9),powod:'Ostatni raz był '+dni+' dni temu. Pierwszy trening po przerwie warto zrobić lżej.'}:
      z.length>1&&nieWyszlo(z[0])&&nieWyszlo(z[1])?{co:'lzej',kg:doSkoku(kg*.95),powod:'Dwa razy z rzędu zabrakło powtórzeń.'}:
      r?.co==='dołóż'?{co:'dodaj',kg:kg<10?kg+1:r.kg,powod:'Wszystkie serie wyszły, a w każdej został zapas.'}:
      {co:'powtorz',kg,powod:nieWyszlo(ost)?'Zabrakło powtórzeń. Ten sam ciężar jeszcze raz.':'Serie wyszły, ale bez większego zapasu. Ten sam ciężar jeszcze raz.'}
    if(w.co==='lzej'&&w.kg>=kg)w.kg=Math.max(0,kg-(kg>10?2.5:1))
    wynik.push({nazwa:x.nazwa,teraz:kg,...w,poprzednio:{dzien:ost.dzien,serie:ost.cwiczenia.find(y=>y.nazwa===x.nazwa).serie}})
  }
  return wynik
}
// Mocny bieg i ciężkie nogi nie powinny wypadać dzień po dniu. To zasada układania tygodnia, nie zakaz.
export const MOCNE=['Tempo','Bieg ciągły','Interwały','Podbiegi','Progresja','Rytmy','Fartlek','Trening mieszany','Start','Zawody'],DLUGIE=['Długi','Długi bieg']
export function zBiegiem(plan,dni){
  const ciezkie=plan.bloki.flatMap(b=>b.cwiczenia).filter(x=>nogi(x.nazwa)&&x.rir!==null&&x.rir<=3).length>0,mocny=d=>d?.typy.find(t=>MOCNE.includes(t)||DLUGIE.includes(t))
  return dni.slice(0,-1).map((d,i)=>{
    const dzis=mocny(d),jutro=mocny(dni[i+1]),wczoraj=i?mocny(dni[i-1]):null
    if(!ciezkie)return {dzien:d.dzien,ocena:'dobry',powod:'Ten plan nie obciąża mocno nóg.'}
    if(jutro)return {dzien:d.dzien,ocena:'slaby',powod:'Następnego dnia masz w planie: '+jutro+'.'}
    if(dzis)return {dzien:d.dzien,ocena:'uwaga',powod:'Tego dnia masz już w planie: '+dzis+'. Najpierw bieg, siła kilka godzin później.'}
    return {dzien:d.dzien,ocena:'dobry',powod:wczoraj?'Dzień po mocnym biegu, a przed Tobą spokojny dzień.':d.typy.length?'W planie tylko: '+d.typy.join(', ')+'.':'Dzień bez biegu w planie.'}
  })
}
// Obwód dla grupy: kto zaczyna na której stacji i jak krąży. Numery grup, bez nazwisk.
export function rozpiska(plan,osob){
  liczba(osob,1,200)
  const b=plan.bloki.find(x=>x.uklad==='obwod')
  wymagaj(b,409,'Ten plan nie ma obwodu.')
  const s=b.cwiczenia.length,grup=Math.min(s,osob),naGrupe=Array.from({length:grup},(_,i)=>Math.floor(osob/grup)+Number(i<osob%grup))
  return {stacje:b.cwiczenia.map((x,i)=>({nr:i+1,nazwa:x.nazwa,osobNaraz:Math.max(...naGrupe)})),grupy:naGrupe.map((osob,i)=>({grupa:i+1,osob,trasa:Array.from({length:s},(_,k)=>(i+k)%s+1)})),rundy:b.rundy,
    minuty:Math.round(b.rundy*(b.cwiczenia.reduce((n,x)=>n+(x.sekundy??x.powt*PRACA)+x.przerwa,0)+b.przerwa)/60)}
}
const ile=x=>x.sekundy!==null?x.sekundy+' s':x.powt+' powt.'
export const opisCwiczenia=(x,serii)=>x.nazwa+' '+serii+' × '+ile(x)+(x.kg!==null?', '+String(x.kg).replace('.',',')+' kg':'')+(x.rir!==null?', zapas '+x.rir+' (RPE '+rpe(x.rir)+')':'')
// Wyjaśnienie planu z samego planu. Każde zdanie wynika z pola, które widać na ekranie.
export function objasnij(plan){
  const w=[plan.nazwa+' trwa około '+minutyPlanu(plan)+' minut.']
  plan.bloki.forEach((b,i)=>w.push('Blok '+(i+1)+', '+UKLADY[b.uklad].toLocaleLowerCase('pl')+': '+b.cwiczenia.map(x=>opisCwiczenia(x,b.rundy)).join('; ').replace(/\.$/,'')+'. '+({serie:'Kończysz jedno ćwiczenie i przechodzisz do następnego.',superseria:'Robisz je jedno po drugim, a odpoczywasz po całej parze.',obwod:'Przechodzisz przez wszystkie stacje, potem przerwa i następna runda.'})[b.uklad]+(b.przerwa?' Przerwa '+b.przerwa+' s.':'')))
  if(plan.bloki.some(b=>b.cwiczenia.some(x=>x.rir!==null)))w.push('Zapas mówi, ile powtórzeń zostaje Ci na koniec serii. Zapas 2 znaczy: kończysz, gdy dwa jeszcze by weszły.')
  return w
}
export {rekordy,objetosc,dodajDni}
