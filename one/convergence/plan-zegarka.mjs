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
const BEZ_ODCZYTU='Wysłaliśmy plan, ale intervals.icu nie pozwala nam sprawdzić, czy jest w kalendarzu. Zajrzyj tam przed treningiem.'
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

// Trzy stany treningu wysłanego na zegarek (INT-09, Astra III: N2, N7, conflict, edit, remove, hour, zone):
//   wysłano              intervals.icu przyjęło żądanie, ale wpisu nie widać jeszcze w kalendarzu;
//   potwierdzono         odczytaliśmy z kalendarza nasz wpis: ten dzień i ta treść, którą intervals.icu oddało przy zapisie;
//   wymaga sprawdzenia   wpis zniknął, ma inną treść niż ta, którą zostawiliśmy, albo mimo ponowień się nie pojawił. Niczego wtedy nie nadpisujemy
//                        i nie odtwarzamy sami, bo mógł to zrobić człowiek. O ponownym wysłaniu decyduje osoba.
// Stan mieści się w kolumnie „podpis”, więc baza jest ta sama co w 1.4.5: '' czeka na wysłanie, sam skrót to zapis starszego wydania (jeszcze niesprawdzony),
// '?', '=' i '!' to trzy stany wyżej. '~' i godzina: raz nie było go w kalendarzu. Zapisujemy to od razu, bo częsty restart serwera kasował samą pamięć i trening
// zostawał „potwierdzony” mimo pustych odczytów (Astra III, INT-09 stale). Starsze wydanie zobaczy obcy podpis i wyśle trening jeszcze raz pod tym samym numerem, czyli bez kopii.
const ZWLOKA=15*MIN,PODDAJEMY=H,PONOWNY_ODCZYT=12*H
export function stanWpisu(podpis){
  const t=String(podpis??''),znak=t[0]
  if(!t)return {stan:'czeka',lokalny:'',zdalny:'',poprzedni:''}
  if(!['?','=','!','~'].includes(znak))return {stan:'niesprawdzony',lokalny:t,zdalny:'',poprzedni:''}
  const c=t.slice(1).split(':'),powod=znak==='!'?c.shift():null,brakOd=znak==='~'?Number(c.shift()):null
  if(brakOd!==null)return {stan:'podejrzany',lokalny:c[0]??'',zdalny:c[1]??'',poprzedni:'',brakOd}
  return {stan:{'?':'wysłano','=':'potwierdzono','!':'wymaga sprawdzenia'}[znak],lokalny:c[0]??'',zdalny:c[1]??'',poprzedni:c[2]??'',...(powod?{powod}:{})}
}
const zapisStanu=(znak,lokalny,zdalny='',poprzedni='')=>znak+[lokalny,zdalny,...(poprzedni?[poprzedni]:[])].join(':')
// Treść wpisu, tak jak oddaje ją intervals.icu. Porównujemy z tym, co samo oddało przy zapisie, bo może po swojemu układać opis. Odstępy nie mają znaczenia.
const opisRowny=t=>String(t??'').split('\n').map(w=>w.trim().replace(/\s+/g,' ')).filter(Boolean).join('\n')
const tresc=x=>[String(x?.start_date_local??''),String(x?.name??''),opisRowny(x?.description),x?.type??null,x?.timezone??null]
const zdalny=x=>skrot(JSON.stringify(tresc(x))),jakWyslany=(x,e)=>JSON.stringify(tresc(x).slice(0,3))===JSON.stringify(tresc(e).slice(0,3))

// null, gdy wysyłka działa. 'czeka': nic nowego nie wychodzi. 'zdejmij': osoba poprosiła też o zdjęcie tego, co wyszło wcześniej.
export const wstrzymanie=pol=>/^!(czeka|zdejmij) /.exec(pol?.plan_odcisk??'')?.[1]??null
export function wysylkaPlanu({klient=null,klientDawny=null,db,terminy,p,zegar,dzien,zapytaj,zJson,api,polaczenie,zmien,transakcja,zeton,przerwaDo,wstrzymany=()=>false}){
  const wyslane=db.prepare('SELECT * FROM intervals_plan WHERE konto=?')
  // Ile dawnych wpisów czeka na sprawdzenie przez osobę. Tylko w pamięci: liczymy je przy każdej wysyłce od nowa.
  // sprawdzone: konta, których kalendarz obejrzeliśmy od startu serwera. Do tego czasu mówimy „sprawdzamy”, a nie milczymy: po restarcie ostrzeżenie znikało (Astra III, check146).
  const niepewne=new Map(),sprawdzone=new Set(),zgodnosc=new Map(),klienci=[klient,klientDawny].filter(k=>k!=null).map(String)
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
      if((wstrzymanie(pol)?pol.plan_odcisk.replace(/^![a-z]+ /,''):pol.plan_odcisk)===odcisk(pol,dzis,w))return (pol.plan_nastepna??0)<=teraz
      return !w.some(x=>x.c>teraz-MIN&&x.c<=teraz)
    }).map(pol=>pol.konto)
  }
  // Aktywna blokada treningu (ochrona/straz.mjs) wstrzymuje wysyłkę (RC XXXIV). Nic nowego ani zmienionego nie wychodzi, także przy ponowieniu i po restarcie.
  // To, co wyszło wcześniej, zostaje: osoba widzi listę i może ją zdjąć jednym przyciskiem. Koniec blokady niczego nie wysyła, o tym decyduje osoba po przejrzeniu planu.
  // Znak stoi przed odciskiem w plan_odcisk: '!czeka ' albo '!zdejmij '. Bez nowej kolumny, więc powrót do wcześniejszego wydania zna całą bazę.
  // Powodu tu nie ma i nie wychodzi on ani do trenera, ani do intervals.icu.
  function wstrzymaj(konto,jak='czeka'){
    const pol=polaczenie(konto)
    if(pol?.stan==='czynne'&&pol.plan&&(jak!=='czeka'||!wstrzymanie(pol)))zmien(konto,pol.od,{plan_odcisk:'!'+jak+' '})
  }
  function stoi(konto){
    if(wstrzymany(konto))wstrzymaj(konto)
    return !!wstrzymanie(polaczenie(konto))
  }
  async function wyslij(konto){
    const stalo=stoi(konto),pol=polaczenie(konto),teraz=zegar(),dzis=dzien(teraz),klucz=pol?.stan==='czynne'?zeton(pol):null
    if(!klucz)return 'brak połączenia'
    const jest=new Map(wyslane.all(konto).map(w=>[w.numer,w])),slad=odcisk(pol,dzis,wersje.all(pol.org,konto)),ma=new Map(),ostatni=dzien(teraz+(DNI_PLANU-1)*DOBA)
    if(pol.plan&&p.jestZawodnikiem(konto,pol.org))for(const w of plan(pol)){
      const e=w.data>=dzis&&w.data<=ostatni?naZegarek(w):null
      if(e)ma.set(w.numer,{...e,external_id:w.numer})
    }
    const podpis=e=>skrot(JSON.stringify(e)),stany=new Map([...jest].map(([n,w])=>[n,stanWpisu(w.podpis)]))
    const jak=wstrzymanie(pol),zbedne=[...jest.values()].filter(w=>w.dzien>=dzis&&!ma.has(w.numer)).map(({numer,zdarzenie})=>({numer,zdarzenie})),minione=[...jest.values()].filter(w=>w.dzien<dzis&&!ma.has(w.numer))
    const nadal=()=>polaczenie(konto)?.od===pol.od,koniec=pola=>{const w=wstrzymanie(polaczenie(konto));zmien(konto,pol.od,pola.plan_odcisk&&w?{...pola,plan_odcisk:'!'+w+' '+pola.plan_odcisk}:pola);return pola.plan_blad?'błąd':'gotowe'}
    function blad(r){
      if(r.status===403)return koniec({plan:null,plan_blad:'intervals.icu odmówił zapisu w kalendarzu. Włącz wysyłanie planu ponownie.',plan_nastepna:teraz+DOBA})
      // Brak odpowiedzi albo błąd serwera nie znaczy, że nic nie dotarło. Mówimy to wprost i sprawdzamy kalendarz przy następnej próbie.
      const co=pol.plan?['Wyślemy plan później.',r.status>=400&&r.status<500?'Nie udało się wysłać planu.':'Nie wiemy, czy plan dotarł do intervals.icu. Nie wysyłaj go tam ręcznie.']:['Przyszłe treningi usuniemy później.','Nie udało się jeszcze usunąć przyszłych treningów z intervals.icu.']
      return koniec({plan_blad:r.status===429?'intervals.icu prosi o przerwę. '+co[0]:co[1]+' Spróbujemy ponownie.',
        plan_nastepna:r.status===429?Math.max(przerwaDo(),teraz+15*MIN):teraz+(r.status===401?H:15*MIN)})
    }
    let uwaga=null,zalega=false
    for(const w of minione)usun.run(konto,w.numer)
    // Wynik: null, gdy można iść dalej, albo gotowa odpowiedź całej wysyłki.
    async function usunWpisy(zbedne){
      if(!zbedne.length)return null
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
      return null
    }
    const poUsunieciu=await usunWpisy(zbedne)
    if(poUsunieciu)return poUsunieciu
    const ustaw=(e,stan,kiedy,zdarzenie=null)=>zapisz.run(konto,e.external_id,e.start_date_local.slice(0,10),stan,kiedy,zdarzenie)
    // Porównanie jednego treningu z kalendarzem. Niczego nie wysyła: ustala tylko, w którym jest stanie.
    function porownaj(e,zdarzenia){
      const w=jest.get(e.external_id),st=stany.get(e.external_id)
      if(!w||!st||st.stan==='czeka')return
      const moje=zdarzenia.filter(x=>String(x?.external_id)===e.external_id&&!cudze(x,klient)&&NUMER_ZDARZENIA.test(String(x.id))),x=moje.find(x=>String(x.id)===w.zdarzenie)??(moje.length===1?moje[0]:null),bez=st.lokalny===podpis(e)
      const wpisz=stan=>{ustaw({external_id:e.external_id,start_date_local:w.dzien},stan,w.kiedy,x?String(x.id):null);stany.set(e.external_id,stanWpisu(stan));w.podpis=stan;if(x)w.zdarzenie=String(x.id)}
      if(!x){
        if(st.stan==='wysłano'){if(teraz-w.kiedy>=PODDAJEMY&&bez&&wyslaneTeraz.has(e.external_id))wpisz(zapisStanu('!','niewidoczny:'+st.lokalny,st.zdalny))}
        else if(st.stan!=='wymaga sprawdzenia'){
          // Jedna pusta odpowiedź nie dowodzi, że wpis zniknął. Rozstrzyga drugi odczyt po kilku minutach, a do tego czasu niczego nie wysyłamy.
          const od=st.brakOd
          if(od!==undefined&&teraz-od>=2*MIN)wpisz(zapisStanu('!','brak:'+st.lokalny,st.zdalny))
          else if(od===undefined)wpisz(zapisStanu('~',teraz+':'+st.lokalny,st.zdalny))
        }
        return
      }
      const jestZ=zdalny(x)
      if(st.zdalny?jestZ===st.zdalny:bez&&jakWyslany(x,e)&&String(x.start_date_local).slice(0,10)===w.dzien){
        if(st.stan!=='potwierdzono')wpisz(zapisStanu('=',st.lokalny,jestZ))
        return
      }
      // Kalendarz może przez chwilę pokazywać poprzednią wersję naszego wpisu. To opóźnienie, a nie cudza zmiana.
      if(st.stan==='wysłano'&&st.poprzedni&&jestZ===st.poprzedni){
        if(teraz-w.kiedy>=PODDAJEMY&&wyslaneTeraz.has(e.external_id))wpisz(zapisStanu('!','niewidoczny:'+st.lokalny,st.zdalny))
        return
      }
      if(st.stan==='niesprawdzony'&&!bez)return
      if(st.powod!=='inna')wpisz(zapisStanu('!','inna:'+st.lokalny,st.zdalny))
    }
    const wyslaneTeraz=new Set(),bezNumeru=new Set(),wPlanie=[...ma.values()],zmieniony=e=>stany.get(e.external_id)?.lokalny!==podpis(e),stanE=e=>stany.get(e.external_id)?.stan
    // Przed zmianą własnego wpisu patrzymy, czy ktoś go w kalendarzu nie poprawił. Bez zmian w planie zaglądamy tam co dwanaście godzin i po restarcie serwera.
    if(wPlanie.some(e=>['wysłano','niesprawdzony','podejrzany'].includes(stanE(e))||jak==='zdejmij'&&jest.has(e.external_id)||stanE(e)==='potwierdzono'&&zmieniony(e)||['potwierdzono','wymaga sprawdzenia'].includes(stanE(e))&&teraz-(zgodnosc.get(konto)??0)>=PONOWNY_ODCZYT)){
      const k=await kalendarzOsoby(zapytaj,zJson,api,konto,klucz,dzis)
      if(!nadal())return 'brak połączenia'
      if(k.zdarzenia){
        zgodnosc.set(konto,teraz)
        // Dwa nasze wpisy o tym samym numerze to ślad po ponowieniu. Zostaje ten, którego numer zapisaliśmy. Usuwamy tylko wpis, który intervals.icu wprost przypisuje naszej aplikacji.
        const kopie=klient===null?[]:wPlanie.flatMap(e=>{
          const m=k.zdarzenia.filter(x=>String(x?.external_id)===e.external_id&&String(x.oauth_client_id??'')===String(klient)&&NUMER_ZDARZENIA.test(String(x.id))),nr=jest.get(e.external_id)?.zdarzenie
          return m.length>1&&m.some(x=>String(x.id)===nr)?m.filter(x=>String(x.id)!==nr).map(({id})=>({id})):[]
        })
        if(kopie.length){
          const u=await usunZdarzenia(zapytaj,api,konto,klucz,kopie)
          if(!nadal())return 'brak połączenia'
          if(!u.ok)return blad(u)
          const numery=new Set(kopie.map(x=>String(x.id)))
          k.zdarzenia=k.zdarzenia.filter(x=>!numery.has(String(x?.id)))
        }
        transakcja(()=>{for(const e of wPlanie)porownaj(e,k.zdarzenia)})
      }else if(k.status===403)uwaga=BEZ_ODCZYTU
      else return koniec({plan_blad:'Nie udało się sprawdzić kalendarza intervals.icu. Spróbujemy ponownie.',plan_nastepna:k.status===429?Math.max(przerwaDo(),teraz+15*MIN):teraz+15*MIN})
    }
    if(jak==='zdejmij'){
      // Zdejmujemy własne wpisy. Tego, który ktoś poprawił w kalendarzu, nie ruszamy: osoba ma go na liście do sprawdzenia.
      const poZdjeciu=await usunWpisy([...jest.values()].filter(w=>w.dzien>=dzis&&ma.has(w.numer)&&stanWpisu(w.podpis).powod!=='inna').map(({numer,zdarzenie})=>({numer,zdarzenie})))
      if(poZdjeciu)return poZdjeciu
    }
    // Co wysyłamy: nowe i zmienione, a przyjęte, lecz niewidoczne, dopiero po kwadransie. Wpisu, który wymaga sprawdzenia, sami nie ruszamy.
    const doWyslania=stalo?[]:wPlanie.filter(e=>{
      const st=stany.get(e.external_id)
      if(!st||st.stan==='czeka')return true
      if(st.stan==='podejrzany')return false
      if(st.stan==='wymaga sprawdzenia')return st.powod==='niewidoczny'&&zmieniony(e)
      return zmieniony(e)||st.stan==='wysłano'&&!uwaga&&teraz-Math.max(jest.get(e.external_id).kiedy,pol.plan_ostatnio??0)>=ZWLOKA
    })
    for(let i=0;i<doWyslania.length;i+=PACZKA){
      // Alarm mógł przyjść w trakcie tej wysyłki. Sprawdzamy tuż przed każdą paczką, a to, co już wyszło, osoba zobaczy na liście.
      if(stoi(konto))break
      const partia=doWyslania.slice(i,i+PACZKA),dawne=new Map(partia.map(e=>[e.external_id,stany.get(e.external_id)]))
      // Numer zapisujemy przed wysłaniem, bez podpisu. Gdy odpowiedź zginie, a trening zostanie odwołany albo osoba się rozłączy, wiemy, co usunąć.
      // Znany stan zostaje w pamięci: przerwana wysyłka wraca do kolejki jako „czeka” i idzie od nowa pod tym samym numerem.
      transakcja(()=>{for(const e of partia)if(dawne.get(e.external_id)?.stan!=='wysłano'||zmieniony(e))zapisz.run(konto,e.external_id,[jest.get(e.external_id)?.dzien??'',e.start_date_local.slice(0,10)].sort()[1],'',teraz,null)})
      const r=await zapytaj(konto,api+'/athlete/0/events/bulk?upsert=true',{method:'POST',auth:'Bearer '+klucz,naglowki:{'content-type':'application/json'},body:JSON.stringify(partia)})
      if(!nadal())return 'brak połączenia'
      if(!r.ok)return blad(r)
      let lista
      try{lista=await zJson(r.odpowiedz)}catch{}
      if(!Array.isArray(lista))return blad({status:0})
      // Odpowiedź mówi, że żądanie przyjęto. Każdy trening powinien wrócić raz, z własnym numerem i swoim dniem, a numer zdarzenia nie może się powtórzyć.
      const oddane=new Map(partia.map(e=>{const m=lista.filter(x=>String(x?.external_id)===e.external_id&&!cudze(x,klient)&&NUMER_ZDARZENIA.test(String(x.id))&&tegoDnia(x,e));return [e.external_id,m.length===1&&lista.filter(x=>String(x?.id)===String(m[0].id)).length===1?m[0]:null]}))
      transakcja(()=>{for(const e of partia){
        const o=oddane.get(e.external_id),st=dawne.get(e.external_id),trwa=st?.stan==='wysłano'&&!zmieniony(e),kiedy=trwa?jest.get(e.external_id).kiedy:teraz
        const pelny=o&&typeof o.name==='string'&&typeof o.start_date_local==='string'
        const stan=zapisStanu('?',podpis(e),pelny?zdalny(o):'',trwa?st.poprzedni:st?.zdalny??'')
        ustaw(e,stan,kiedy,o?String(o.id):null)
        const w={...jest.get(e.external_id),numer:e.external_id,dzien:e.start_date_local.slice(0,10),podpis:stan,kiedy,zdarzenie:o?String(o.id):jest.get(e.external_id)?.zdarzenie??null}
        jest.set(e.external_id,w)
        stany.set(e.external_id,stanWpisu(stan))
        wyslaneTeraz.add(e.external_id)
        if(!o)bezNumeru.add(e.external_id)
      }})
    }
    // Gdy alarm przerwał wysyłkę, dalej liczy się tylko to, co naprawdę wyszło.
    const nowe=doWyslania.filter(e=>wyslaneTeraz.has(e.external_id))
    // Dopiero kalendarz potwierdza zapis. Gdy wpisu jeszcze nie widać, trening zostaje „wysłany” i sprawdzamy go ponownie za chwilę, bez wysyłania.
    if(nowe.length&&uwaga!==BEZ_ODCZYTU){
      const k=await kalendarzOsoby(zapytaj,zJson,api,konto,klucz,dzis)
      if(!nadal())return 'brak połączenia'
      if(k.zdarzenia){
        zgodnosc.set(konto,teraz)
        transakcja(()=>{for(const e of nowe)porownaj(e,k.zdarzenia)})
      }else if(k.status===403)uwaga=BEZ_ODCZYTU
      else return koniec({plan_odcisk:slad,plan_ostatnio:teraz,plan_blad:'Wysłaliśmy plan, ale nie udało się sprawdzić, czy jest w kalendarzu intervals.icu. Spróbujemy ponownie.',
        plan_nastepna:k.status===429?Math.max(przerwaDo(),teraz+15*MIN):teraz+3*MIN})
    }
    // Odpowiedź nie wymieniła tych treningów i w kalendarzu też ich nie ma. Nie wiemy nawet, czy zostały przyjęte, więc wracają do kolejki.
    const nieprzyjete=nowe.filter(e=>bezNumeru.has(e.external_id)&&stanE(e)==='wysłano')
    if(nieprzyjete.length&&uwaga!==BEZ_ODCZYTU){
      transakcja(()=>{for(const e of nieprzyjete)ustaw(e,'',teraz)})
      return koniec({plan_blad:'intervals.icu nie potwierdziło zapisu planu. Spróbujemy ponownie.',plan_nastepna:teraz+15*MIN})
    }
    const czekajace=wPlanie.filter(e=>stanE(e)==='wysłano')
    // Te same treningi mógł wysłać wcześniej trener ze starej aplikacji. Bez tego zegarek pokazałby każdy dwa razy. Usuwamy je na końcu, żeby
    // przerwana wysyłka nie zostawiła osoby bez treningu.
    const dawne=ma.size&&pol.plan_przejecie!==dzis&&!stoi(konto)?dawneNumery(pol):new Set()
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
    return koniec({plan_odcisk:slad,plan_nastepna:teraz+(zalega?15*MIN:wPlanie.some(e=>stanE(e)==='podejrzany')?3*MIN:czekajace.length&&uwaga!==BEZ_ODCZYTU?czekajace.some(e=>teraz-jest.get(e.external_id).kiedy<10*MIN)?3*MIN:15*MIN:H),plan_blad:uwaga,...(ma.size&&!niepewne.has(konto)?{plan_przejecie:dzis}:{}),...(nowe.length||zbedne.length?{plan_ostatnio:teraz}:{})})
  }
  // Osoba decyduje: wpisy, które wymagają sprawdzenia, idą jeszcze raz w wersji z One i zastępują to, co jest w kalendarzu pod naszym numerem.
  function ponow(konto){
    const l=wyslane.all(konto).filter(w=>w.dzien>=dzien(zegar())&&stanWpisu(w.podpis).stan==='wymaga sprawdzenia')
    transakcja(()=>{for(const w of l)zapisz.run(konto,w.numer,w.dzien,'',zegar(),null)})
    return l.length
  }
  // Plan na najbliższe dni tak, jak pójdzie po wznowieniu, razem z odciskiem. Zgoda na wznowienie dotyczy dokładnie tego, co osoba przed chwilą przeczytała.
  function doPrzejrzenia(pol){
    const dzis=dzien(zegar()),ostatni=dzien(zegar()+(DNI_PLANU-1)*DOBA),l=p.jestZawodnikiem(pol.konto,pol.org)?plan(pol).filter(w=>w.data>=dzis&&w.data<=ostatni).map(w=>naZegarek(w)).filter(Boolean):[]
    return {biegi:l.map(e=>({dzien:e.start_date_local.slice(0,10),nazwa:e.name.replace(' · BiegaMy',''),opis:e.description})),odcisk:skrot(JSON.stringify(l))}
  }
  function wznow(konto,odcisk){
    const pol=polaczenie(konto)
    if(wstrzymany(konto))return 'blokada'
    if(doPrzejrzenia(pol).odcisk!==odcisk)return 'plan'
    zmien(konto,pol.od,{plan_blad:null,plan_odcisk:null})
    return null
  }
  function stanWstrzymania(pol){
    if(!pol?.plan||!stoi(pol.konto))return {}
    const trwa=wstrzymany(pol.konto),wyslane2=wyslane.all(pol.konto).filter(w=>w.dzien>=dzien(zegar())).sort((a,b)=>a.dzien<b.dzien?-1:1)
    // Pusty podpis: żądanie wyszło, ale odpowiedź nie wróciła. Wpis mógł powstać, więc osoba ma o nim wiedzieć.
    return {wstrzymany:{trwa,zdejmowanie:wstrzymanie(polaczenie(pol.konto))==='zdejmij',wyslane:wyslane2.map(w=>({dzien:w.dzien,stan:stanWpisu(w.podpis).stan==='czeka'?'niepewne':stanWpisu(w.podpis).stan})),...(trwa?{}:doPrzejrzenia(pol))}}
  }
  const OPIS={brak:'nie ma go w kalendarzu',inna:'w kalendarzu ma inną treść albo godzinę',niewidoczny:'intervals.icu przyjęło go, ale się nie pojawił'}
  const stan=pol=>{
    const wszystkie=pol?wyslane.all(pol.konto).filter(w=>w.dzien>=dzien(zegar())).map(w=>({dzien:w.dzien,...stanWpisu(w.podpis)})):[],z=n=>wszystkie.filter(w=>w.stan===n)
    const l=z('potwierdzono'),wyslano=wszystkie.filter(w=>['wysłano','niesprawdzony','podejrzany'].includes(w.stan)),doSprawdzenia=z('wymaga sprawdzenia').sort((a,b)=>a.dzien<b.dzien?-1:1).map(w=>({dzien:w.dzien,powod:w.powod,opis:OPIS[w.powod]??OPIS.brak}))
    return {ujawnienie:UJAWNIENIE_PLANU,prawo:(pol?.zakres??'').includes(ZAKRES_PLANU),wlaczony:!!pol?.plan,...stanWstrzymania(pol),od:pol?.plan_od??null,ostatnio:pol?.plan_ostatnio??null,
      blad:pol?.plan_blad??(doSprawdzenia.length?'Plan w One i kalendarz intervals.icu się różnią. Sprawdź treningi poniżej.':null),
      ...(pol?.plan&&niepewne.has(pol.konto)?{niepewne:niepewne.get(pol.konto)}:pol?.plan&&!sprawdzone.has(pol.konto)&&pol.plan_przejecie!==dzien(zegar())&&wszystkie.length&&dawneNumery(pol).size?{sprawdzamy:true}:{}),
      ile:l.length,...(l.length&&zgodnosc.has(pol.konto)?{sprawdzono:zgodnosc.get(pol.konto)}:{}),wyslano:wyslano.length,doSprawdzenia,do:l.map(w=>w.dzien).sort().at(-1)??null}
  }
  return {czekaja,wyslij,ponow,stan,wstrzymaj,wznow}
}
