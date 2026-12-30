import {createHash} from 'node:crypto'
import {WLASNE} from '../terminy.mjs'
import {PORY} from '../rodzaje.mjs'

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
// Kadencji nie zapisujemy jako kroku, bo jej składni nikt nie sprawdził na zegarku. Idzie zdaniem w opisie, więc trening jej nie gubi po cichu.
const rytmy=l=>[...new Set(l.filter(o=>o.kadencja).map(o=>o.rodzaj+', '+ile(o).replace('mtr',' m').replace('km',' km')+': '+o.kadencja+' kroków/min'))].map(z=>'Kadencja · '+z).join('\n')
export function naZegarek(w){
  if(Object.hasOwn(w,'minuty')||!w.odcinki&&!(w.metry>0))return null
  const opis=(w.odcinki??[{rodzaj:'Bieg',metry:w.metry,powtorzenia:1}]).flatMap(kroki).join('\n').replace(/\n{3,}/g,'\n\n').trim()
  const rytm=rytmy(w.odcinki??[])
  return {category:'WORKOUT',type:'Run',target:'PACE',start_date_local:w.data+'T00:00:00',name:w.typ+(w.ktory?' ('+w.ktory+')':'')+' · BiegaMy',description:(w.opis?slowa(w.opis)+'\n\n':'')+(rytm?rytm+'\n\n':'')+opis}
}

const KOLUMNY={intervals_polaczenia:{zakres:'TEXT',plan:'TEXT',plan_od:'INTEGER',plan_ostatnio:'INTEGER',plan_nastepna:'INTEGER',plan_odcisk:'TEXT',plan_przejecie:'TEXT',plan_blad:'TEXT'},intervals_odwolania:{plan:'TEXT'},intervals_plan:{zdarzenie:'TEXT'}}
export function tabelePlanu(db){
  db.exec(`CREATE TABLE IF NOT EXISTS intervals_plan(
    konto TEXT NOT NULL,numer TEXT NOT NULL,dzien TEXT NOT NULL,podpis TEXT NOT NULL,kiedy INTEGER NOT NULL,PRIMARY KEY(konto,numer)) STRICT`)
  for(const [t,kolumny] of Object.entries(KOLUMNY)){
    const sa=new Set(db.prepare('PRAGMA table_info('+t+')').all().map(k=>k.name))
    if(sa.size)for(const [k,typ] of Object.entries(kolumny))if(!sa.has(k))db.exec('ALTER TABLE '+t+' ADD COLUMN '+k+' '+typ)
  }
}
// Numery treningów, które wyszły na zegarek i dopiero będą. Odwołując dostęp, usuwamy je z kalendarza osoby jako pierwsze.
// zdarzenie: numer, który nadało intervals.icu, gdy przyjęło nasz trening. Tylko on dowodzi, że wpis w kalendarzu jest nasz.
export const przedNami=(db,konto,dzis)=>db.prepare('SELECT numer,zdarzenie FROM intervals_plan WHERE konto=? AND dzien>=? ORDER BY numer').all(konto,dzis).map(w=>({numer:w.numer,zdarzenie:w.zdarzenie}))
const usunZdarzenia=(zapytaj,api,konto,zeton,lista)=>zapytaj(konto,api+'/athlete/0/events/bulk-delete',{method:'PUT',auth:'Bearer '+zeton,naglowki:{'content-type':'application/json'},body:JSON.stringify(lista)})

// Odpowiedź 200 nie dowodzi, że w kalendarzu coś się zmieniło: intervals.icu może pominąć wpis i nie zgłosić błędu (RC XIV). Rozstrzyga odczyt kalendarza.
// Zakres CALENDAR:WRITE pozwala go czytać. Z odpowiedzi bierzemy tylko numery wysłane przez One, reszty nie zapisujemy.
async function kalendarzOsoby(zapytaj,zJson,api,konto,zeton,od){
  const r=await zapytaj(konto,`${api}/athlete/0/events?oldest=${od}&newest=${new Date(Date.parse(od)+365*DOBA).toISOString().slice(0,10)}`,{auth:'Bearer '+zeton})
  if(!r.ok)return {status:r.status}
  try{const zdarzenia=await zJson(r.odpowiedz);if(Array.isArray(zdarzenia))return {zdarzenia}}catch{}
  return {status:0}
}
// Numer naszej aplikacji (external_id) nie jest dowodem własności: druga aplikacja może nadać w tym samym kalendarzu taki sam. Wpisu, o którym intervals.icu
// mówi, że należy do innego klienta, nie bierzemy pod uwagę nigdzie. Pole bywa puste, więc samo jego istnienie niczego nie przesądza.
// Numer nadany przez kalendarz. Zero, puste i tekst nie wskazują żadnego zdarzenia, więc nie potwierdzają zapisu.
const NUMER_ZDARZENIA=/^[1-9]\d{0,17}$/
const tegoDnia=(x,e)=>String(x.start_date_local??'').slice(0,10)===e.start_date_local.slice(0,10)
const cudze=(e,klient)=>e?.oauth_client_id!=null&&klient!=null&&String(e.oauth_client_id)!==String(klient)
// Trening wysłany dawniej przez BiegaMy.run usuwamy tylko wtedy, gdy intervals.icu mówi wprost, że dodała go nasza aplikacja: obecna albo dawna, podana
// w ustawieniach. Zgodny numer nie wystarcza (INT-08). Wpis bez właściciela albo z cudzym zostaje, a osoba dowiaduje się, że ma go sprawdzić.
const dawnyNasz=(e,klienci)=>e?.oauth_client_id!=null&&klienci.includes(String(e.oauth_client_id))
// wpisy: [{numer, zdarzenie}]. Same numery (zapisane przez 1.4.4 i starsze) znaczą, że własności nie da się potwierdzić.
// Wynik: {czysto} potwierdzony brak, {zostalo} numery, które nadal tam są, {status,etap} nie udało się usunąć albo sprawdzić, {przerwane}.
export async function usunIPotwierdz({zapytaj,zJson,api,konto,zeton,klient=null,wpisy,od,nadal=()=>true}){
  const lista=wpisy.map(w=>typeof w==='string'?{numer:w,zdarzenie:null}:w)
  const usunListe=async co=>{
    for(let i=0;i<co.length;i+=PACZKA){
      const r=await usunZdarzenia(zapytaj,api,konto,zeton,co.slice(i,i+PACZKA))
      if(!nadal())return {przerwane:true}
      if(!r.ok)return {status:r.status,etap:'usuwanie'}
    }
    return null
  }
  let zle=await usunListe(lista.map(w=>({external_id:w.numer})))
  if(zle)return zle
  // Wpis, którego numer aplikacji nie zadziałał, dostaje jeszcze jedną próbę po numerze zdarzenia, ale tylko po tym, który sami zapisaliśmy.
  for(let proba=0;;proba++){
    const k=await kalendarzOsoby(zapytaj,zJson,api,konto,zeton,od)
    if(!nadal())return {przerwane:true}
    if(!k.zdarzenia)return {status:k.status,etap:'sprawdzanie'}
    // Znany numer zdarzenia rozstrzyga sam: gdy go nie ma, a został wpis o tym samym numerze aplikacji, to nie nasz i ma zostać.
    const zostaly=lista.filter(w=>k.zdarzenia.some(e=>String(e?.external_id)===w.numer&&!cudze(e,klient)&&(w.zdarzenie===null||String(e.id)===w.zdarzenie)))
    if(!zostaly.length)return {czysto:true}
    const pewne=zostaly.filter(w=>w.zdarzenie!==null)
    if(proba||!pewne.length)return {zostalo:zostaly.map(w=>w.numer)}
    if(zle=await usunListe(pewne.map(w=>({id:/^\d+$/.test(w.zdarzenie)?Number(w.zdarzenie):w.zdarzenie}))))return zle
  }
}

export function wysylkaPlanu({klient=null,klientDawny=null,db,terminy,p,zegar,dzien,zapytaj,zJson,api,polaczenie,zmien,transakcja,zeton,przerwaDo}){
  const wyslane=db.prepare('SELECT * FROM intervals_plan WHERE konto=?')
  // Ile dawnych wpisów czeka na sprawdzenie przez osobę. Tylko w pamięci: liczymy je przy każdej wysyłce od nowa.
  // sprawdzone: konta, których kalendarz obejrzeliśmy od startu serwera. Do tego czasu mówimy „sprawdzamy”, a nie milczymy: po restarcie ostrzeżenie znikało (Astra III, check146).
  const niepewne=new Map(),sprawdzone=new Set(),klienci=[klient,klientDawny].filter(k=>k!=null).map(String)
  const zapisz=db.prepare('INSERT INTO intervals_plan(konto,numer,dzien,podpis,kiedy,zdarzenie) VALUES(?,?,?,?,?,?) ON CONFLICT(konto,numer) DO UPDATE SET dzien=excluded.dzien,podpis=excluded.podpis,kiedy=excluded.kiedy,zdarzenie=coalesce(excluded.zdarzenie,zdarzenie)'),usun=db.prepare('DELETE FROM intervals_plan WHERE konto=? AND numer=?')
  const wersje=db.prepare('SELECT trener,max(wersja) w,max(czas) c FROM plan_biegow WHERE org=? AND konto=? GROUP BY trener ORDER BY trener')
  const numerJednostki=(org,konto,trener,id)=>'one-'+skrot(JSON.stringify([org,konto,trener,id])).slice(0,32)
  // Ta sama lista, którą osoba widzi w One: plan obecnego trenera i własny.
  // Dwa biegi jednego dnia: „1 z 2” i „2 z 2” w kolejności z planu. Godziny ani pory dnia nie wysyłamy, bo zgoda ich nie wymienia (INT-03).
  function zKolejnoscia(l){
    const biegi=l.filter(w=>naZegarek(w)),dni=Map.groupBy(biegi,w=>w.data),pora=w=>{const i=PORY.indexOf(w.pora);return i<0?PORY.length:i}
    for(const d of dni.values())if(d.length>1)[...d].sort((a,b)=>pora(a)-pora(b)||a.id-b.id).forEach((w,i)=>{w.ktory=(i+1)+' z '+d.length})
    return l
  }
  function plan(pol){
    return zKolejnoscia(p.wTle(pol.konto,pol.org,s=>{
      const trener=p.rozmowa(s,pol.konto)
      return [...(terminy.czytaj(p,s)?.plan??[]).map(w=>({...w,numer:numerJednostki(pol.org,pol.konto,trener,w.id)})),
        ...terminy.wlasne(p,s).plan.map(w=>({...w,numer:numerJednostki(pol.org,pol.konto,pol.konto,w.id-WLASNE)}))]
    }))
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
    const zbedne=[...jest.values()].filter(w=>w.dzien>=dzis&&!ma.has(w.numer)).map(({numer,zdarzenie})=>({numer,zdarzenie})),minione=[...jest.values()].filter(w=>w.dzien<dzis&&!ma.has(w.numer))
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
      const r=await usunIPotwierdz({zapytaj,zJson,api,konto,zeton:klucz,klient,wpisy:zbedne,od:dzis,nadal})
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
      transakcja(()=>{for(const {numer} of zbedne)if(!r.zostalo?.includes(numer))usun.run(konto,numer)})
    }
    for(let i=0;i<nowe.length;i+=PACZKA){
      const partia=nowe.slice(i,i+PACZKA)
      // Numer zapisujemy przed wysłaniem, bez podpisu. Gdy odpowiedź zginie, a trening zostanie odwołany albo osoba się rozłączy, wiemy, co usunąć.
      transakcja(()=>{for(const e of partia)zapisz.run(konto,e.external_id,[jest.get(e.external_id)?.dzien??'',e.start_date_local.slice(0,10)].sort()[1],'',teraz,null)})
      const r=await zapytaj(konto,api+'/athlete/0/events/bulk?upsert=true',{method:'POST',auth:'Bearer '+klucz,naglowki:{'content-type':'application/json'},body:JSON.stringify(partia)})
      if(!nadal())return 'brak połączenia'
      if(!r.ok)return blad(r)
      let lista
      try{lista=await zJson(r.odpowiedz)}catch{}
      if(!Array.isArray(lista))return blad({status:0})
      // Każdy wysłany trening musi wrócić raz, z własnym numerem i swoim dniem. Gdy odpowiedź tego nie mówi, rozstrzyga kalendarz.
      // Dwa treningi z tym samym numerem zdarzenia to jedno zdarzenie, a nie dwa: takiej odpowiedzi też nie wierzymy.
      const zgodne=l=>{
        const nr=partia.map(e=>{const m=l.filter(x=>String(x?.external_id)===e.external_id&&!cudze(x,klient)&&NUMER_ZDARZENIA.test(String(x.id))&&tegoDnia(x,e));return m.length===1?String(m[0].id):null})
        return nr.every(Boolean)&&new Set(nr).size===nr.length?nr:null
      }
      // Odpowiedź mówi, że żądanie przyjęto. O tym, że trening naprawdę jest w kalendarzu, mówi dopiero kalendarz (INT-09, Astra III, N2 i N7).
      // Bez potwierdzenia trening nie liczy się jako wysłany i pójdzie jeszcze raz pod tym samym numerem, więc się nie powieli. Sprawdzamy raz, zaraz po
      // zapisie: treningu, który osoba potem sama usunie z kalendarza, nie przywracamy.
      const k=await kalendarzOsoby(zapytaj,zJson,api,konto,klucz,dzis),podane=zgodne(lista)
      if(!nadal())return 'brak połączenia'
      const jestTam=(id,e)=>k.zdarzenia.some(x=>String(x?.id)===id&&String(x.external_id)===e.external_id&&tegoDnia(x,e))
      let zdarzenia=k.zdarzenia?podane?.every((id,n)=>jestTam(id,partia[n]))?podane:zgodne(k.zdarzenia):null
      if(!k.zdarzenia&&k.status===403&&podane){
        zdarzenia=podane
        uwaga='Wysłaliśmy plan, ale intervals.icu nie pozwala nam sprawdzić, czy jest w kalendarzu. Zajrzyj tam przed treningiem.'
      }
      if(!zdarzenia)return koniec({plan_blad:(k.zdarzenia?'intervals.icu przyjęło plan, ale nie ma go w kalendarzu.':'Wysłaliśmy plan, ale nie udało się sprawdzić, czy jest w kalendarzu intervals.icu.')+' Spróbujemy ponownie.',
        plan_nastepna:k.status===429?Math.max(przerwaDo(),teraz+15*MIN):teraz+15*MIN})
      transakcja(()=>{for(const [i,e] of partia.entries())zapisz.run(konto,e.external_id,e.start_date_local.slice(0,10),podpis(e),teraz,zdarzenia[i])})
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
      if(!Array.isArray(lista))return blad({status:0})
      const kandydaci=lista.filter(e=>dawne.has(String(e?.external_id))),stare=kandydaci.filter(e=>dawnyNasz(e,klienci)&&NUMER_ZDARZENIA.test(String(e.id))).map(({id})=>({id}))
      if(kandydaci.length>stare.length)niepewne.set(konto,kandydaci.length-stare.length);else niepewne.delete(konto)
      sprawdzone.add(konto)
      if(stare.length){
        const u=await usunZdarzenia(zapytaj,api,konto,klucz,stare)
        if(!nadal())return 'brak połączenia'
        if(!u.ok)return blad(u)
      }
    }
    return koniec({plan_odcisk:slad,plan_nastepna:teraz+(zalega?15*MIN:H),plan_blad:uwaga,...(ma.size&&!niepewne.has(konto)?{plan_przejecie:dzis}:{}),...(nowe.length||zbedne.length?{plan_ostatnio:teraz}:{})})
  }
  const stan=pol=>{
    const l=pol?wyslane.all(pol.konto).filter(w=>w.podpis&&w.dzien>=dzien(zegar())):[]
    return {ujawnienie:UJAWNIENIE_PLANU,prawo:(pol?.zakres??'').includes(ZAKRES_PLANU),wlaczony:!!pol?.plan,od:pol?.plan_od??null,ostatnio:pol?.plan_ostatnio??null,blad:pol?.plan_blad??null,...(pol?.plan&&niepewne.has(pol.konto)?{niepewne:niepewne.get(pol.konto)}:pol?.plan&&!sprawdzone.has(pol.konto)&&pol.plan_przejecie!==dzien(zegar())&&l.length&&dawneNumery(pol).size?{sprawdzamy:true}:{}),ile:l.length,do:l.map(w=>w.dzien).sort().at(-1)??null}
  }
  return {czekaja,wyslij,stan}
}
