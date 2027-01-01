// Plan kontra wykonanie jednego biegu. Liczy się wersja planu obowiązująca w chwili biegu. Późniejsza zmiana planu nie zmienia oceny.
// Jednostki odcinka są te z one/odcinki.mjs: przerwa to metry truchtu, truchtSek i postojSek to sekundy.
// Procent i klasę wykonania liczy ocena.mjs (te same progi co One), powtórzenia paruje plan-powtorzen.mjs. Intencji trenera nie dopowiadamy.
import {ocenaWykonania} from './ocena.mjs'
import {wobecPlanu} from './plan-powtorzen.mjs'
import {wZakresie} from './powtorzenia-biegu.mjs'
import {fakt,zapisz,sr} from './fakty-biegu.mjs'
const SERIA=['Interwał','Podbieg','Fartlek','Rytm','Przebieżka']
// wersje: [{wersja,kiedy(ms),decyzja:'zapis'|'odwołano'|'przywrócono',data,typ,metry,sekundy,tempo,strefa,odcinki,autor}] w kolejności. utc: start biegu.
// wskazana: wersja zapisana przez One przy wykonaniu. Gdy jest, ona rozstrzyga.
export function planWChwili(wersje,utc,wskazana=null){
  const l=[...(wersje??[])].sort((a,b)=>a.wersja-b.wersja),w=wskazana!==null?l.find(x=>x.wersja===wskazana)??null:l.filter(x=>x.kiedy<=utc).at(-1)??null
  if(!w)return {stan:l.length?'plan powstał po biegu':'bez planu',plan:null,pozniejsze:l.length}
  const pozniejsze=l.filter(x=>x.wersja>w.wersja).length
  if(w.decyzja==='odwołano')return {stan:'odwołany',plan:null,pozniejsze,odwolany:w}
  const poprz=l.filter(x=>x.wersja<w.wersja&&x.data!==w.data).at(-1)??null
  return {stan:poprz?'przełożony':'obowiązywał',plan:w,pozniejsze,przelozonyZ:poprz?.data??null}
}
export function planAWykonanie({r,plan:P,dzien=r.bieg.dzien}){
  if(!P?.plan)return {stan:P?.stan??'bez planu',zdanie:P?.stan==='odwołany'?'Ta jednostka była odwołana, więc nie oceniam jej wykonania. Opisuję sam bieg.':P?.stan==='plan powstał po biegu'?'Plan na ten dzień powstał dopiero po biegu, więc nie oceniam według niego.':'Ten bieg nie ma planu. Opisuję go bez zgadywania celu.',fakty:[],roznice:[]}
  const p=P.plan,zr='plan, wersja '+p.wersja,w=id=>r.fakty.find(f=>f.id===id)?.wartosc??null,f=[],q=[],F=(...a)=>f.push(fakt(...a)),metry=w('dystans'),czas=w('ruch')??w('czas'),tempo=w('tempo')
  const seria=(p.odcinki??[]).filter(x=>SERIA.includes(x.rodzaj)),ile=seria.reduce((n,x)=>n+(x.powtorzenia??1),0),s=seria.length===1?seria[0]:null,pauza=s?.truchtSek??s?.postojSek??null
  const ocena=ocenaWykonania({plan:{metry:p.metry||null,sekundy:p.metry?null:p.sekundy||null},wykonanie:{metry,sekundy:czas},stan:'wykonany'})
  if(p.metry){F('plan-dystans','dystans z planu',p.metry,'m',{zrodlo:zr,metoda:'liczba z planu',kategoria:'pomiar',slowa:['plan']});F('roznica-plan-dystans','dystans wobec planu',metry===null?null:metry-p.metry,'m',{zrodlo:zr,metoda:'wykonanie minus plan',naRozniceZnak:['więcej','mniej'],powod:'bieg nie ma dystansu'});F('plan-procent','wykonana część dystansu z planu',metry===null?null:metry/p.metry*100,'%',{zrodlo:zr,metoda:'dystans przez dystans z planu'})}
  else if(p.sekundy){F('plan-czas','czas z planu',p.sekundy,'s',{zrodlo:zr,metoda:'liczba z planu',kategoria:'pomiar',slowa:['plan']});F('roznica-plan-czas','czas wobec planu',czas===null?null:czas-p.sekundy,'s',{zrodlo:zr,metoda:'wykonanie minus plan',naRozniceZnak:['dłużej','krócej']});F('plan-procent','wykonana część czasu z planu',czas===null?null:czas/p.sekundy*100,'%',{zrodlo:zr,metoda:'czas przez czas z planu'})}
  const cel=p.tempo?{od:Math.min(p.tempo.od,p.tempo.do??p.tempo.od),do:Math.max(p.tempo.od,p.tempo.do??p.tempo.od)}:null
  if(cel&&!ile&&tempo!==null){const o=tempo<cel.od-.5?tempo-cel.od:tempo>cel.do+.5?tempo-cel.do:0;F('plan-tempo-od','najszybsze tempo z planu',cel.od,'s/km',{zrodlo:zr,metoda:'liczba z planu',kategoria:'pomiar',slowa:['plan']});F('plan-tempo-do','najwolniejsze tempo z planu',cel.do,'s/km',{zrodlo:zr,metoda:'liczba z planu',kategoria:'pomiar',slowa:['plan']});F('roznica-plan-tempo','tempo wobec zakresu z planu',o,'s/km',{zrodlo:zr,metoda:'odległość od najbliższej granicy zakresu',naRozniceZnak:['wolniej','szybciej']});q.push({co:'tempo',stan:o===0?'w zakresie':o<0?'szybciej':'wolniej',o})}
  let serie=null
  if(ile){
    const pw=r.powtorzenia
    F('plan-powtorzen','powtórzenia w planie',ile,'szt.',{zrodlo:zr,metoda:'liczba z planu',kategoria:'pomiar',slowa:['plan']})
    if(!pw)serie={stan:'nie widać serii',plan:ile,jest:null,powod:r.odrzuconePowtorzenia??(r.zPliku?'w pliku nie widać powtórzeń':'wpis nie ma przebiegu')}
    else{
      const cs=s?.tempo?{od:Math.min(s.tempo,s.tempoDo??s.tempo),do:Math.max(s.tempo,s.tempoDo??s.tempo)}:null,z=wobecPlanu({powtorzen:ile,metry:s?.metry||null,sekundy:s?.sekundy||null,tempo:cs,przerwa:pauza},{powtorzenia:pw.lista})
      // Dodatkowy albo skrócony odcinek: długość inna od planu o ponad 10%.
      const skrocone=z.pary.filter(x=>x.dlugosc!==null&&x.dlugosc<-10).map(x=>x.nr),pelne=z.pary.length-skrocone.length
      serie={...z,skrocone,pelne,tempo:cs?{cel:cs,...wZakresie(pw.lista.slice(0,ile),cs)}:null}
      F('plan-zrobione','wykonane powtórzenia z planu',Math.min(z.jest,ile),'szt.',{zrodlo:zr,metoda:'powtórzenia z pliku sparowane z planem po kolei',slowa:['powtórzenia','plan']});F('plan-brakuje','powtórzenia, których zabrakło',z.brakuje,'szt.',{zrodlo:zr,metoda:'plan minus wykonanie'})
      if(serie.tempo)F('plan-w-tempie','powtórzenia w zadanym tempie',serie.tempo.w,'szt.',{zrodlo:zr,metoda:'tempo w zakresie z planu, z dokładnością do pół sekundy'})
      if(pauza){const pr=pw.lista.map(x=>x.przerwa?.czas).filter(Boolean);F('plan-przerwa','przerwa z planu',pauza,'s',{zrodlo:zr,metoda:'liczba z planu',kategoria:'pomiar',slowa:['plan']});F('roznica-plan-przerwa','przerwy wobec planu',pr.length?sr(pr)-pauza:null,'s',{zrodlo:zr,metoda:'średnia przerwa minus plan',naRozniceZnak:['dłużej','krócej'],powod:'nie ma przerw w pliku'})}
      else if(s?.przerwa){const pr=pw.lista.map(x=>x.przerwa?.metry).filter(Number.isFinite);F('plan-przerwa','przerwa z planu',s.przerwa,'m',{zrodlo:zr,metoda:'liczba z planu',kategoria:'pomiar',slowa:['plan']});F('roznica-plan-przerwa','przerwy wobec planu',pr.length?sr(pr)-s.przerwa:null,'m',{zrodlo:zr,metoda:'średni dystans przerwy minus plan',naRozniceZnak:['więcej','mniej'],powod:'przerwy w pliku nie mają dystansu'})}
    }
    for(const [rodzaj,k] of [['Rozgrzewka','rozgrzewka'],['Schłodzenie','schlodzenie']]){const x=(p.odcinki??[]).find(y=>y.rodzaj===rodzaj);if(x&&pw)q.push({co:k,stan:pw[k]?'jest':'nie widać',plan:x.metry??x.sekundy??null,jest:x.metry?pw[k]?.metry??null:pw[k]?.czas??null})}
  }
  const inny=p.data&&p.data!==dzien
  if(inny)q.push({co:'dzień',stan:'inny dzień',plan:p.data,jest:dzien})
  // Przy serii dystans całości nie mówi, czy zrobiono trening. O wykonaniu mówią powtórzenia.
  const klasa=serie?.stan==='niedokończony'?'częściowo':serie?.stan==='nie widać serii'?'nie da się ocenić':ocena.klasa
  const zd=serie?(serie.jest===null?'Plan miał '+ile+' powtórzeń, ale nie potwierdzę ich: '+serie.powod+'.':'Plan miał '+ile+' powtórzeń, w pliku jest '+serie.jest+'.'+(serie.tempo?' W zadanym tempie: '+serie.tempo.w+' z '+serie.tempo.z+'.':'')):
    p.metry&&metry!==null?'Plan: '+zapisz(p.metry,'m')+'. Wykonanie: '+zapisz(metry,'m')+', czyli '+ocena.procent+'.':p.sekundy&&czas!==null?'Plan: '+zapisz(p.sekundy,'s')+'. Wykonanie: '+zapisz(czas,'s')+'.':'Plan nie ma miary, którą mogę porównać.'
  return {stan:P.stan,wersja:p.wersja,autor:p.autor??null,pozniejszeZmiany:P.pozniejsze,przelozonyZ:P.przelozonyZ,klasa,ocena,serie,roznice:q,fakty:f,
    zdanie:zd+(inny?' Plan był na '+p.data+', a bieg jest z '+dzien+'.':'')+(P.pozniejsze?' Plan zmieniono później. Oceniam według wersji z dnia biegu.':''),pominieto:p.strefa&&r.tetno?.strefy?.stan!=='policzone'?['strefa '+p.strefa+': nie znam Twoich stref tętna']:[]}
}
