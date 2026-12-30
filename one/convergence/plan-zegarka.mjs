import {createHash} from 'node:crypto'
import {WLASNE} from '../terminy.mjs'

// Plan biegów na zegarek przez kalendarz intervals.icu. Osobna zgoda osoby i osobny zakres CALENDAR:WRITE.
//   co       biegi z planu trenera i z własnego, od dziś na 14 dni. Siły, roweru i odpoczynku nie wysyłamy;
//   kiedy    minutę po ostatniej zmianie planu. Wysłany trening idzie za planem: poprawka, inny dzień i odwołanie też;
//   czyje    ruszamy wyłącznie treningi wysłane przez One i te same treningi wysłane dawniej przez BiegaMy.run.
export const ZAKRES_PLANU='CALENDAR:WRITE',DNI_PLANU=14
export const UJAWNIENIE_PLANU=Object.freeze({wersja:'intervals-plan-1',punkty:Object.freeze([
  'BiegaMy One zapisze w Twoim kalendarzu intervals.icu biegi z planu: dzień, rodzaj, dystans albo czas, odcinki i opis od trenera. Stamtąd pobierze je zegarek.',
  'Wysyłamy biegi na najbliższe 14 dni. Gdy plan się zmieni, zmienią się też tam. Siły, roweru i odpoczynku nie wysyłamy.',
  'Ruszamy tylko treningi wysłane przez nas albo wcześniej przez BiegaMy.run. Twoich własnych wpisów w intervals.icu nie zmieniamy.',
  'Wyłączysz to w każdej chwili. Treningi, które dopiero przed Tobą, znikną wtedy z kalendarza intervals.icu.'])})
const MIN=60000,H=60*MIN,DOBA=24*H,PACZKA=100
const skrot=x=>createHash('sha256').update(x).digest('hex')

// Zapis, który intervals.icu zamienia na kroki. Składnię sprawdziła na zegarku stara aplikacja: „m” to minuty, a metry to „mtr”.
const dwie=n=>String(n).padStart(2,'0'),naKm=s=>Math.floor(s/60)+':'+dwie(s%60)
const ile=({metry,sekundy:s})=>metry?metry<1000?metry+'mtr':metry/1000+'km':s<60?s+'s':Math.floor(s/60)+'m'+(s%60?dwie(s%60)+'s':'')
function kroki(o){
  const krok='- '+[o.rodzaj,ile(o),o.tempo&&naKm(o.tempo)+(o.tempoDo?'-'+naKm(o.tempoDo):'')+'/km Pace',o.strefa&&'Z'+o.strefa+' HR'].filter(Boolean).join(' ')
  const pauza=o.truchtSek?'- Trucht '+ile({sekundy:o.truchtSek}):o.postojSek?'- Przerwa '+ile({sekundy:o.postojSek}):o.przerwa?'- Trucht '+ile({metry:o.przerwa}):null
  if(o.powtorzenia===1)return [krok]
  if(!pauza)return ['',o.powtorzenia+'x',krok,'']
  // Po ostatnim powtórzeniu nie ma przerwy, więc ostatnie stoi osobno. Inaczej zegarek dodałby jej metry do zadanego dystansu.
  return [...(o.powtorzenia===2?[krok,pauza]:['',o.powtorzenia-1+'x',krok,pauza,'']),krok]
}
// Słowa trenera idą nad krokami. Myślnik na początku wiersza i „3x” znaczyłyby dla intervals.icu krok i powtórzenie, więc zmieniamy sam znak.
const slowa=t=>t.split('\n').map(w=>w.replace(/^\s*[-–—*+]+\s*/,'• ').replace(/(\d)\s*x(?![a-ząćęłńóśźż])/gi,'$1 ×')).join('\n').trim()
export function naZegarek(w){
  if(Object.hasOwn(w,'minuty')||!w.odcinki&&!(w.metry>0))return null
  const opis=(w.odcinki??[{rodzaj:'Bieg',metry:w.metry,powtorzenia:1}]).flatMap(kroki).join('\n').replace(/\n{3,}/g,'\n\n').trim()
  return {category:'WORKOUT',type:'Run',target:'PACE',start_date_local:w.data+'T00:00:00',name:w.typ+' · BiegaMy',description:(w.opis?slowa(w.opis)+'\n\n':'')+opis}
}

const KOLUMNY={intervals_polaczenia:{zakres:'TEXT',plan:'TEXT',plan_od:'INTEGER',plan_ostatnio:'INTEGER',plan_nastepna:'INTEGER',plan_odcisk:'TEXT',plan_przejecie:'TEXT',plan_blad:'TEXT'},intervals_odwolania:{plan:'TEXT'}}
export function tabelePlanu(db){
  for(const [t,kolumny] of Object.entries(KOLUMNY)){
    const sa=new Set(db.prepare('PRAGMA table_info('+t+')').all().map(k=>k.name))
    if(sa.size)for(const [k,typ] of Object.entries(kolumny))if(!sa.has(k))db.exec('ALTER TABLE '+t+' ADD COLUMN '+k+' '+typ)
  }
  db.exec(`CREATE TABLE IF NOT EXISTS intervals_plan(
    konto TEXT NOT NULL,numer TEXT NOT NULL,dzien TEXT NOT NULL,podpis TEXT NOT NULL,kiedy INTEGER NOT NULL,PRIMARY KEY(konto,numer)) STRICT`)
}
// Numery treningów, które wyszły na zegarek i dopiero będą. Odwołując dostęp, usuwamy je z kalendarza osoby jako pierwsze.
export const przedNami=(db,konto,dzis)=>db.prepare('SELECT numer FROM intervals_plan WHERE konto=? AND dzien>=? ORDER BY numer').all(konto,dzis).map(w=>w.numer)
const usunZdarzenia=(zapytaj,api,konto,zeton,lista)=>zapytaj(konto,api+'/athlete/0/events/bulk-delete',{method:'PUT',auth:'Bearer '+zeton,naglowki:{'content-type':'application/json'},body:JSON.stringify(lista)})

// Odpowiedź 200 nie dowodzi, że w kalendarzu coś się zmieniło: intervals.icu może pominąć wpis i nie zgłosić błędu (RC XIV). Rozstrzyga odczyt kalendarza.
// Zakres CALENDAR:WRITE pozwala go czytać. Z odpowiedzi bierzemy tylko numery wysłane przez One, reszty nie zapisujemy.
async function kalendarzOsoby(zapytaj,zJson,api,konto,zeton,od){
  const r=await zapytaj(konto,`${api}/athlete/0/events?oldest=${od}&newest=${new Date(Date.parse(od)+365*DOBA).toISOString().slice(0,10)}`,{auth:'Bearer '+zeton})
  if(!r.ok)return {status:r.status}
  try{const zdarzenia=await zJson(r.odpowiedz);if(Array.isArray(zdarzenia))return {zdarzenia}}catch{}
  return {status:0}
}
// Wynik: {czysto} potwierdzony brak, {zostalo} numery, które nadal tam są, {status,etap} nie udało się usunąć albo sprawdzić, {przerwane}.
export async function usunIPotwierdz({zapytaj,zJson,api,konto,zeton,numery,od,nadal=()=>true}){
  const usunListe=async lista=>{
    for(let i=0;i<lista.length;i+=PACZKA){
      const r=await usunZdarzenia(zapytaj,api,konto,zeton,lista.slice(i,i+PACZKA))
      if(!nadal())return {przerwane:true}
      if(!r.ok)return {status:r.status,etap:'usuwanie'}
    }
    return null
  }
  let zle=await usunListe(numery.map(external_id=>({external_id})))
  if(zle)return zle
  // Wpis, którego numer aplikacji nie zadziałał, dostaje jeszcze jedną próbę po numerze zdarzenia.
  for(let proba=0;;proba++){
    const k=await kalendarzOsoby(zapytaj,zJson,api,konto,zeton,od)
    if(!nadal())return {przerwane:true}
    if(!k.zdarzenia)return {status:k.status,etap:'sprawdzanie'}
    const zostaly=k.zdarzenia.filter(e=>numery.includes(String(e?.external_id)))
    if(!zostaly.length)return {czysto:true}
    if(proba||zostaly.some(e=>e.id==null))return {zostalo:zostaly.map(e=>String(e.external_id))}
    if(zle=await usunListe(zostaly.map(({id})=>({id}))))return zle
  }
}

export function wysylkaPlanu({db,terminy,p,zegar,dzien,zapytaj,zJson,api,polaczenie,zmien,transakcja,zeton,przerwaDo}){
  const wyslane=db.prepare('SELECT * FROM intervals_plan WHERE konto=?')
  const zapisz=db.prepare('INSERT OR REPLACE INTO intervals_plan VALUES(?,?,?,?,?)'),usun=db.prepare('DELETE FROM intervals_plan WHERE konto=? AND numer=?')
  const wersje=db.prepare('SELECT trener,max(wersja) w,max(czas) c FROM plan_biegow WHERE org=? AND konto=? GROUP BY trener ORDER BY trener')
  const numerJednostki=(org,konto,trener,id)=>'one-'+skrot(JSON.stringify([org,konto,trener,id])).slice(0,32)
  // Ta sama lista, którą osoba widzi w One: plan obecnego trenera i własny.
  function plan(pol){
    return p.wTle(pol.konto,pol.org,s=>{
      const trener=p.rozmowa(s,pol.konto)
      return [...(terminy.czytaj(p,s)?.plan??[]).map(w=>({...w,numer:numerJednostki(pol.org,pol.konto,trener,w.id)})),
        ...terminy.wlasne(p,s).plan.map(w=>({...w,numer:numerJednostki(pol.org,pol.konto,pol.konto,w.id-WLASNE)}))]
    })
  }
  const dawneNumery=pol=>new Set(db.prepare("SELECT 1 FROM sqlite_master WHERE name='dawne'").get()?db.prepare("SELECT id FROM dawne WHERE org=? AND konto=? AND rodzaj='plan'").all(pol.org,pol.konto).map(w=>w.id):[])
  const odcisk=(pol,dzis,w)=>skrot(JSON.stringify([dzis,pol.org,pol.plan,w.map(x=>[x.trener,x.w])]))
  // Kto ma coś do wysłania: zmienił się plan, minęła doba albo godzina od ostatniego sprawdzenia (rozstanie z trenerem nie zmienia planu).
  function czekaja(){
    const teraz=zegar(),dzis=dzien(teraz)
    return db.prepare("SELECT * FROM intervals_polaczenia WHERE stan='czynne' AND (plan IS NOT NULL OR konto IN (SELECT konto FROM intervals_plan))").all().filter(pol=>{
      if(pol.plan_blad&&pol.plan_nastepna>teraz)return false
      const w=wersje.all(pol.org,pol.konto)
      if(pol.plan_odcisk===odcisk(pol,dzis,w))return (pol.plan_nastepna??0)<=teraz
      return !w.some(x=>x.c>teraz-MIN&&x.c<=teraz)
    }).map(pol=>pol.konto)
  }
  async function wyslij(konto){
    const pol=polaczenie(konto),teraz=zegar(),dzis=dzien(teraz),klucz=pol?.stan==='czynne'?zeton(pol):null
    if(!klucz)return 'brak połączenia'
    const jest=new Map(wyslane.all(konto).map(w=>[w.numer,w])),slad=odcisk(pol,dzis,wersje.all(pol.org,konto)),ma=new Map(),ostatni=dzien(teraz+(DNI_PLANU-1)*DOBA)
    if(pol.plan&&p.jestZawodnikiem(konto,pol.org))for(const w of plan(pol)){
      const e=w.data>=dzis&&w.data<=ostatni?naZegarek(w):null
      if(e)ma.set(w.numer,{...e,external_id:w.numer})
    }
    const podpis=e=>skrot(JSON.stringify(e)),nowe=[...ma.values()].filter(e=>jest.get(e.external_id)?.podpis!==podpis(e))
    const zbedne=[...jest.values()].filter(w=>w.dzien>=dzis&&!ma.has(w.numer)).map(w=>w.numer),minione=[...jest.values()].filter(w=>w.dzien<dzis&&!ma.has(w.numer))
    const nadal=()=>polaczenie(konto)?.od===pol.od,koniec=pola=>{zmien(konto,pol.od,pola);return pola.plan_blad?'błąd':'gotowe'}
    function blad(r){
      if(r.status===403)return koniec({plan:null,plan_blad:'intervals.icu odmówił zapisu w kalendarzu. Włącz wysyłanie planu ponownie.',plan_nastepna:teraz+DOBA})
      const co=pol.plan?['Wyślemy plan później.','Nie udało się wysłać planu.']:['Przyszłe treningi usuniemy później.','Nie udało się jeszcze usunąć przyszłych treningów z intervals.icu.']
      return koniec({plan_blad:r.status===429?'intervals.icu prosi o przerwę. '+co[0]:co[1]+' Spróbujemy ponownie.',
        plan_nastepna:r.status===429?Math.max(przerwaDo(),teraz+15*MIN):teraz+(r.status===401?H:15*MIN)})
    }
    let uwaga=null,zalega=false
    for(const w of minione)usun.run(konto,w.numer)
    if(zbedne.length){
      const r=await usunIPotwierdz({zapytaj,zJson,api,konto,zeton:klucz,numery:zbedne,od:dzis,nadal})
      if(r.przerwane)return 'brak połączenia'
      // Bez prawa do kalendarza już niczego tam nie usuniemy. Zapominamy, zamiast pytać bez końca, i mówimy to osobie wprost.
      if(r.etap==='usuwanie'){
        if(r.status!==403||pol.plan)return blad(r)
        uwaga='intervals.icu nie pozwala nam już zmieniać kalendarza. Przyszłe treningi z BiegaMy usuń tam samodzielnie.'
      }
      if(r.etap==='sprawdzanie'){
        if(r.status!==403)return koniec({plan_blad:'Nie udało się sprawdzić, czy odwołane treningi zniknęły z intervals.icu. Spróbujemy ponownie.',plan_nastepna:r.status===429?Math.max(przerwaDo(),teraz+15*MIN):teraz+15*MIN})
        uwaga='intervals.icu nie pozwala nam sprawdzić, czy odwołane treningi zniknęły. Sprawdź swój kalendarz intervals.icu samodzielnie.'
      }
      if(r.zostalo){
        zalega=true
        uwaga='Odwołane treningi nadal są w Twoim kalendarzu intervals.icu. Spróbujemy ponownie. Możesz też usunąć je tam samodzielnie.'
      }
      transakcja(()=>{for(const n of zbedne)if(!r.zostalo?.includes(n))usun.run(konto,n)})
    }
    for(let i=0;i<nowe.length;i+=PACZKA){
      const partia=nowe.slice(i,i+PACZKA)
      // Numer zapisujemy przed wysłaniem, bez podpisu. Gdy odpowiedź zginie, a trening zostanie odwołany albo osoba się rozłączy, wiemy, co usunąć.
      transakcja(()=>{for(const e of partia)zapisz.run(konto,e.external_id,[jest.get(e.external_id)?.dzien??'',e.start_date_local.slice(0,10)].sort()[1],'',teraz)})
      const r=await zapytaj(konto,api+'/athlete/0/events/bulk?upsert=true',{method:'POST',auth:'Bearer '+klucz,naglowki:{'content-type':'application/json'},body:JSON.stringify(partia)})
      if(!nadal())return 'brak połączenia'
      if(!r.ok)return blad(r)
      let lista
      try{lista=await zJson(r.odpowiedz)}catch{}
      if(!Array.isArray(lista)||lista.length!==partia.length)return blad({status:0})
      // Każdy wysłany trening musi wrócić raz, z własnym numerem i swoim dniem. Gdy odpowiedź tego nie mówi, rozstrzyga kalendarz.
      const zgodne=l=>partia.every(e=>l.filter(x=>String(x?.external_id)===e.external_id&&x.id!=null&&String(x.start_date_local??'').slice(0,10)===e.start_date_local.slice(0,10)).length===1)
      if(!zgodne(lista)){
        const k=await kalendarzOsoby(zapytaj,zJson,api,konto,klucz,dzis)
        if(!nadal())return 'brak połączenia'
        if(!k.zdarzenia||!zgodne(k.zdarzenia))return blad({status:0})
      }
      transakcja(()=>{for(const e of partia)zapisz.run(konto,e.external_id,e.start_date_local.slice(0,10),podpis(e),teraz)})
    }
    // Te same treningi mógł wysłać wcześniej trener ze starej aplikacji. Bez tego zegarek pokazałby każdy dwa razy. Usuwamy je na końcu, żeby
    // przerwana wysyłka nie zostawiła osoby bez treningu.
    const dawne=ma.size&&pol.plan_przejecie!==dzis?dawneNumery(pol):new Set()
    if(dawne.size){
      const r=await zapytaj(konto,`${api}/athlete/0/events?oldest=${dzis}&newest=${dzien(teraz+365*DOBA)}`,{auth:'Bearer '+klucz})
      if(!nadal())return 'brak połączenia'
      if(!r.ok)return blad(r)
      let lista
      try{lista=await zJson(r.odpowiedz)}catch{return blad({status:0})}
      const stare=(Array.isArray(lista)?lista:[]).filter(e=>dawne.has(String(e?.external_id))&&e.id!=null).map(({id})=>({id}))
      if(stare.length){
        const u=await usunZdarzenia(zapytaj,api,konto,klucz,stare)
        if(!nadal())return 'brak połączenia'
        if(!u.ok)return blad(u)
      }
    }
    return koniec({plan_odcisk:slad,plan_nastepna:teraz+(zalega?15*MIN:H),plan_blad:uwaga,...(ma.size?{plan_przejecie:dzis}:{}),...(nowe.length||zbedne.length?{plan_ostatnio:teraz}:{})})
  }
  const stan=pol=>{
    const l=pol?wyslane.all(pol.konto).filter(w=>w.podpis&&w.dzien>=dzien(zegar())):[]
    return {ujawnienie:UJAWNIENIE_PLANU,prawo:(pol?.zakres??'').includes(ZAKRES_PLANU),wlaczony:!!pol?.plan,od:pol?.plan_od??null,ostatnio:pol?.plan_ostatnio??null,blad:pol?.plan_blad??null,ile:l.length,do:l.map(w=>w.dzien).sort().at(-1)??null}
  }
  return {czekaja,wyslij,stan}
}
