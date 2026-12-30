import {GRANICE_WYKONANIA} from './sport-science/ocena.mjs'
import {czasPlanu} from './odcinki.mjs'
import {POZABIEGOWE,WYKONUJE,zPlanu,zmierzonyRuch} from './rodzaje.mjs'
import {wiarygodneWykonanie} from '../supabase/functions/_shared/domknij-plan.mjs'

// Jedno miejsce, które mówi, co z planu zostało zrobione: biegi, rower, siła i reszta, plan trenera i własny plan zawodnika.
// Czysta projekcja planu i dziennika. Nic nie zapisuje i niczego nie zgaduje: przy dwóch możliwościach pyta zawodnika.
export const para=w=>w.dostawca+'/'+w.id
export const DNI_WYBORU=7
// Te same daty wracają setki razy przy każdej jednostce planu.
const chwile=new Map()
function chwila(d){
  let n=chwile.get(d)
  if(n===undefined){
    if(chwile.size>=20000)chwile.clear()
    chwile.set(d,n=Date.parse(d))
  }
  return n
}
const odleglosc=(a,b)=>Math.abs(chwila(a)-chwila(b))/86400000
export const pozabiegowa=j=>POZABIEGOWE.includes(j.typ)
// Czy wpis z dziennika może być wykonaniem tej jednostki, niezależnie od dnia i dystansu.
export function moze(j,w){
  if(!pozabiegowa(j))return w.grupa==='bieg'
  return j.typ===w.rodzaj&&w.grupa!=='bieg'||!!WYKONUJE[j.typ]?.includes(w.rodzaj)
}
const cel=j=>({metry:j.metry??null,sekundy:j.minuty?j.minuty*60:czasPlanu(j)})
// Jedno miejsce po przecinku, a tuż przy progu tyle, żeby zaokrąglenie nie przeniosło treningu na drugą stronę: 5603 m z 8000 m to 70,04%, a nie 70%.
// Dzięki temu „częściowo” i „inaczej niż w planie” wynikają z wartości dokładnej (XIX-02, reguła Cloud II w sport-science/ocena.mjs).
const PROGI=[GRANICE_WYKONANIA.czesciowo,100,GRANICE_WYKONANIA.ponadPlan]
export function procent(jest,mialo){
  if(jest==null||!mialo)return null
  for(let m=1;m<=4;m++){const z=Math.round(100*jest/mialo*10**m)/10**m;if(PROGI.every(g=>Math.sign(jest*100-g*mialo)===Math.sign(z-g)))return z}
  return 100*jest/mialo
}

// plan: jednostki obu autorów. wpisy: dziennik z grupą i rodzajem. biegi: powiązania z pliku FIT i z wyboru biegu do planu trenera.
// reczne: decyzje zawodnika {jednostka,wersja,stan,dostawca,wpis}. serie: dni z ukończoną mobilnością. dzis: dzień w Polsce.
// czesci: {id,do} wpisy, które są częścią innego wpisu z tego dnia. Suma trafia do planu, a dziennik i raporty liczą każdy wpis raz, osobno.
export function wykonanie({plan,wpisy:zapisane,biegi=[],reczne=[],czesci=[],serie=new Set(),dzis}){
  const mapa=new Map(zapisane.map(w=>[para(w),w])),zlaczone=new Set
  let wpisy=zapisane
  if(czesci.length){
    const grupy=Map.groupBy(czesci.filter(c=>mapa.has(c.id)&&mapa.has(c.do)),c=>c.do),usuniete=new Set
    for(const [id,l] of grupy){
      const w=mapa.get(id),wszystkie=[w,...l.map(c=>mapa.get(c.id))],metry=wszystkie.map(x=>x.metry).filter(m=>m!=null)
      // Czas ruchu całości istnieje tylko wtedy, gdy ma go każda część. Inaczej tempo liczy się z czasu całkowitego.
      const {ruch:_,...glowny}=w,zRuchem=wszystkie.every(zmierzonyRuch)
      const razem={...glowny,metry:metry.length===wszystkie.length?metry.reduce((a,b)=>a+b,0):null,czas:wszystkie.reduce((a,x)=>a+x.czas,0),...(zRuchem?{ruch:wszystkie.reduce((a,x)=>a+x.ruch,0)}:{}),zlozony:wszystkie.length}
      zlaczone.add(id)
      mapa.set(id,razem)
      for(const c of l){mapa.set(c.id,razem);usuniete.add(c.id)}
    }
    wpisy=zapisane.filter(w=>!usuniete.has(para(w))).map(w=>mapa.get(para(w)))
  }
  const wziete=new Map(),wynik=new Map(),bezPlanu=new Set()
  const jednostki=plan.filter(j=>j.typ!=='Dzień wolny')
  const lacz=(j,w,sposob)=>{
    if(!w||wynik.has(j.id)||wziete.has(para(w)))return
    wziete.set(para(w),j.id)
    wynik.set(j.id,{w,sposob})
  }
  // 1. Plik FIT i wybór biegu przy planie trenera. Mają pierwszeństwo, bo rozstrzyga je bramka importów.
  for(const b of biegi){
    if(b.decyzja==='bez planu'||b.decyzja==='nieaktualne')bezPlanu.add(para(b))
    const j=b.planned_training_id&&jednostki.find(x=>'bieg-'+x.id===b.planned_training_id)
    if(j&&(b.dostawca==='fit'||b.decyzja==='wybrano'))lacz(j,mapa.get(para(b)),b.dostawca==='fit'?'plik':'wybór')
  }
  // 2. Decyzja zawodnika do tej wersji jednostki. Po zmianie planu trzeba ją podjąć od nowa.
  const niewykonane=new Set()
  for(const r of reczne){
    const j=jednostki.find(x=>x.id===r.jednostka&&x.wersja===r.wersja)
    if(!j)continue
    if(r.stan==='niewykonany'){if(!wynik.has(j.id))niewykonane.add(j.id);continue}
    const w=mapa.get(r.dostawca+'/'+r.wpis)
    if(w&&moze(j,w)&&odleglosc(j.data,w.dzien)<=DNI_WYBORU)lacz(j,w,'wybór')
  }
  // O planie trenera na kilometry rozstrzyga bramka importów. Gdy oceniła bieg i nie wskazała jednostki, automat jej nie poprawia: wybór
  // jednego z dwóch biegów nie jest zgodą na dopasowanie drugiego, a plik dodany bez planu zostaje bez planu. Własnego planu i jednostek
  // na czas bramka nie zna, także takich, które mają kilometry i przerwy w sekundach.
  const ocenione=new Set(biegi.map(para))
  const zostawia=(j,w)=>!j.wlasny&&!pozabiegowa(j)&&ocenione.has(para(w))&&!zlaczone.has(para(w))&&(!!j.metry&&!czasPlanu(j)||['gpx','telefon'].includes(w.dostawca))
  // 3. Automat wyłącznie wtedy, gdy tego dnia jest jedna taka jednostka i jeden taki wpis.
  for(const b of biegi){
    const j=b.planned_training_id&&jednostki.find(x=>'bieg-'+x.id===b.planned_training_id)
    if(j&&!niewykonane.has(j.id))lacz(j,mapa.get(para(b)),'automat')
  }
  const wolne=(j,wolneJ)=>wpisy.filter(w=>w.dzien===j.data&&!wziete.has(para(w))&&!bezPlanu.has(para(w))&&moze(j,w)&&!zostawia(j,w)&&
    wolneJ.filter(x=>x.data===w.dzien&&moze(x,w)).length===1)
  const czekaja=jednostki.filter(j=>!wynik.has(j.id)&&!niewykonane.has(j.id))
  const pary=czekaja.map(j=>[j,wolne(j,czekaja)]).filter(([,k])=>k.length===1)
  for(const [j,[w]] of pary)if(pozabiegowa(j)||!j.metry||wiarygodneWykonanie(j.metry/1000,(w.metry??0)/1000))lacz(j,w,'automat')
  // Oznaczony jako pominięty, a zegarek dosłał później taki trening z tego samego dnia. Decyzji człowieka nie poprawiamy, tylko mówimy, że jest co sprawdzić.
  const podobny=j=>niewykonane.has(j.id)&&wpisy.some(w=>w.dzien===j.data&&!wziete.has(para(w))&&moze(j,w)&&(pozabiegowa(j)||!j.metry||wiarygodneWykonanie(j.metry/1000,(w.metry??0)/1000)))
  const jednostka=j=>{
    const {w,sposob}=wynik.get(j.id)??{},c=cel(j),stan=w?'wykonany':niewykonane.has(j.id)?'niewykonany':
      j.typ==='Mobilność'&&serie.has(j.data)?'wykonany':j.data>=dzis?'zaplanowany':'brak danych'
    return {...j,cel:c,stan,...(podobny(j)?{podobny:true}:{}),...(w?{wykonanie:{dostawca:w.dostawca,id:w.id,dzien:w.dzien,rodzaj:w.rodzaj??null,metry:w.metry??null,sekundy:w.czas,...(zmierzonyRuch(w)?{ruch:w.ruch}:{}),sposob,...(w.zlozony?{zlozony:w.zlozony}:{}),
      procent:{metry:procent(w.metry,c.metry),sekundy:c.metry?null:procent(w.czas,c.sekundy)}}}:stan==='wykonany'?{wykonanie:{sposob:'seria'}}:{}),
      // Wpisy, z których zawodnik może wskazać wykonanie. Obce dni dopiero przy jego własnym wyborze.
      ...(w||stan==='wykonany'?{}:{kandydaci:wpisy.filter(x=>!wziete.has(para(x))&&moze(j,x)&&odleglosc(j.data,x.dzien)<=DNI_WYBORU).map(para)})}
  }
  return {jednostki:plan.map(j=>j.typ==='Dzień wolny'?{...j,cel:{metry:null,sekundy:null},stan:'odpoczynek'}:jednostka(j)),
    pozaPlanem:wpisy.filter(w=>!wziete.has(para(w))),
    // Rodzaj biegu z planu, gdy zawodnik go nie oznaczył. Własne słowo zawodnika i plik mają pierwszeństwo tam, gdzie rodzaj jest pokazywany.
    rodzaje:new Map([...wynik].filter(([,x])=>x.w.grupa==='bieg').map(([id,x])=>[para(x.w),zPlanu(jednostki.find(j=>j.id===id).typ)]))}
}
