// Serwerowy podgląd na podstawie aktywnych wpisów dziennika i zatwierdzonego
// kalendarza. Nie aktualizuje trainings, logów, odznak ani planu trenera.
import {start} from './ten-sam-bieg.mjs'
import {czasPlanu} from './odcinki.mjs'
import {kluczDnia,wybierzPlanDoDomkniecia,wiarygodneWykonanie} from '../supabase/functions/_shared/domknij-plan.mjs'

function wymagaj(ok,kod=503){
  if(!ok)throw Object.assign(Error('Nie można potwierdzić wykonania planu.'),{kod})
}
// Dzień chwili nigdy się nie zmienia, a formatowanie w strefie kosztuje najwięcej z całego zestawienia.
const dniUtc=new Map()
function dzien(utc){
  let d=dniUtc.get(utc)
  if(d===undefined){
    wymagaj(Number.isSafeInteger(utc)&&Number.isFinite(new Date(utc).getTime()))
    if(dniUtc.size>=50000)dniUtc.clear()
    dniUtc.set(utc,d=kluczDnia(new Date(utc).toISOString()))
  }
  return d
}
export function zestaw(plany,wpisy){
  const dni=new Map()
  const identyfikatory=new Set()
  for(const w of plany){
    wymagaj(w&&typeof w.id==='string'&&w.id.length&&!identyfikatory.has(w.id))
    identyfikatory.add(w.id)
    wymagaj(typeof w.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(w.date)&&dzien(Date.parse(w.date+'T12:00Z'))===w.date)
    wymagaj(['planned','done','missed','excused'].includes(w.status))
    wymagaj(typeof w.type==='string'&&w.type.trim().length)
    wymagaj(w.distance_km==null||Number.isFinite(w.distance_km)&&w.distance_km>=0)
    if(w.status==='done')continue
    if(!dni.has(w.date))dni.set(w.date,[])
    dni.get(w.date).push(w)
  }
  const zajete=new Set()
  // FIT ma zatwierdzoną tożsamość wersji. Zarezerwuj ją przed
  // starszym podglądem próbki, także przy dwóch biegach jednego dnia.
  const celeFit=new Map()
  for(const w of wpisy){
    if(w.dostawca!=='fit')continue
    const plan=plany.find(x=>x.id==='bieg-'+w.bieg&&x.wersja===w.plan&&x.status==='planned')
    if(!plan||zajete.has(plan.id))continue
    zajete.add(plan.id)
    celeFit.set(w,plan.id)
  }
  // Najpierw FIT, potem zatwierdzony wybór zawodnika. Starej decyzji
  // nie przenosimy na zmienioną jednostkę ani na podobny plan innego trenera.
  const wybrane=new Map()
  for(const w of wpisy){
    if(!w.przypisanie||w.dostawca==='fit')continue
    const plan=dni.get(dzien(w.utc))?.find(p=>p.id==='bieg-'+w.przypisanie.id&&
      p.wersja===w.przypisanie.wersja&&p.status==='planned')
    if(!plan||zajete.has(plan.id))continue
    zajete.add(plan.id)
    wybrane.set(w,plan.id)
  }
  const wybraneId=new Set(wybrane.values())
  // Kolejność rozstrzygniętego dziennika odpowiada kolejności importu.
  return wpisy.map(w=>{
    wymagaj(['gps','sprzet','recznie'].includes(w.zrodlo))
    const data=dzien(w.utc)
    if(Object.hasOwn(w,'przypisanie')&&w.dostawca!=='fit'){
      const id=wybrane.get(w)??null
      return {id:w.id,dostawca:w.dostawca,data,utc:start(w)==='dzien'?null:w.utc,metry:w.metry,domkniecie:id,planned_training_id:id,
        decyzja:id?'wybrano':w.przypisanie?'nieaktualne':'bez planu'}
    }
    // Bieg z zegarka, z telefonu, z pliku GPX i ze starej aplikacji przychodzi bez wskazania planu. Dzień i reguła wyboru są te same co w domknij-plan.
    if(w.dostawca==='fit'||w.wersja&&w.dostawca!=='reczny'&&!['intervals','biegamy','telefon','gpx'].includes(w.dostawca)){
      const id=celeFit.get(w)??null
      return {id:w.id,dostawca:w.dostawca,metry:w.metry,data,domkniecie:id,planned_training_id:id}
    }
    // Wybór dla jednego wpisu nie jest zgodą na dopasowanie pozostałych.
    const tegoDnia=dni.get(data)??[]
    const kandydaci=tegoDnia.filter(p=>!zajete.has(p.id))
    const plan=wybierzPlanDoDomkniecia(kandydaci,w.training_type)
    const log={dostawca:w.dostawca,id:w.id,data,metry:w.metry}
    if(!plan||tegoDnia.some(p=>wybraneId.has(p.id))&&!wybierzPlanDoDomkniecia(tegoDnia,w.training_type))return {...log,domkniecie:null,planned_training_id:null}
    zajete.add(plan.id)
    const wiarygodny=wiarygodneWykonanie(plan.distance_km,w.metry/1000)
    return {...log,domkniecie:plan.id,planned_training_id:wiarygodny?plan.id:null}
  })
}

function doPlanu(p,sesja,konto,wpisy){
  return wpisy.map(w=>{
    if(w.dostawca==='fit'&&p.rozmowa(sesja,konto)!==w.trener)return {...w,bieg:null}
    if(w.przypisanie&&(!w.odbiorca||w.odbiorca!==p.odbiorcaOceny(sesja,konto)))return {...w,przypisanie:null}
    return w
  })
}
// Te same powiązania co w podglądzie, od razu i z kalendarza One. Dla projekcji wykonania obok jednostek, których podgląd nie obejmuje.
export function powiazania(p,sesja,konto,raport,kalendarz){
  if(raport.para)return []
  const wpisy=doPlanu(p,sesja,konto,raport.wpisy),daty=[...new Set(wpisy.map(w=>dzien(w.utc)))]
  return zestaw(kalendarz({org:p.kontekst(sesja).org,konto,daty})?.plany??[],wpisy)
}

// Odczyt kalendarza wstrzykuje host. Brak danych nie oznacza pustego planu.
export async function podgladImportu(p,sesja,odczyt,cel){
  const k=p.kontekst(sesja)
  const trener=k.rola==='trener'
  wymagaj(trener||k.rola==='zawodnik',403)
  wymagaj(trener?typeof cel==='string'&&cel.length:cel===undefined,403)
  const konto=trener?cel:k.konto
  const stan=()=>trener?p.wykonaj(sesja,'raportBiegu',{cel}):p.wykonaj(sesja,'porownaj')
  const raport=stan()
  if(raport.para)return {stan:'konflikt',wyniki:[]}
  if(!raport.wpisy.length)return {stan:'brak wpisów',wyniki:[]}
  const wpisy=doPlanu(p,sesja,konto,raport.wpisy)
  const daty=[...new Set(wpisy.map(w=>dzien(w.utc)))]
  // Zostaw czas na wyświetlenie historii przed limitem klienta HTTP.
  const kontrola=new AbortController()
  let timer,dane
  try{
    const limit=new Promise((_,odmowa)=>{
      timer=setTimeout(()=>{
        odmowa(Error('Limit kalendarza'))
        kontrola.abort()
      },1500)
    })
    dane=await Promise.race([odczyt({org:k.org,konto,daty:daty.slice()},kontrola.signal),limit])
  }catch{
    dane=undefined
  }finally{
    clearTimeout(timer)
  }
  wymagaj(p.kontekst(sesja).rewizja===k.rewizja&&stan().wersja===raport.wersja,409)
  if(dane===undefined)return {stan:'awaria',wyniki:[]}
  if(dane===null)return {stan:'brak źródła',wyniki:[]}
  wymagaj(dane?.org===k.org&&dane.konto===konto&&Array.isArray(dane.plany))
  wymagaj(typeof dane.zawodnik==='string'&&dane.zawodnik.length)
  wymagaj(dane.plany.every(w=>w?.athlete_id===dane.zawodnik&&daty.includes(w.date)))
  return {stan:'podgląd',wyniki:zestaw(dane.plany,wpisy)}
}

// Projekcja tylko z dwóch zatwierdzonych dzienników. Brak trwałego drugiego licznika.
export function realizacjaBiegow(stan,importy){
  if(!stan||!['podgląd','brak wpisów'].includes(importy?.stan))return null
  const logi=new Map()
  const aktywnosci=new Set()
  for(const w of importy.wyniki){
    if(w.planned_training_id===null)continue
    wymagaj(w.planned_training_id===w.domkniecie&&!logi.has(w.planned_training_id))
    wymagaj(Number.isSafeInteger(w.metry)&&w.metry>=0)
    // Identyfikator jest lokalny dla dostawcy. Dwa urządzenia mogą użyć tego samego ID.
    wymagaj([w.dostawca,w.id].every(x=>typeof x==='string'&&x.length>0&&x.trim()===x))
    const klucz=JSON.stringify([w.dostawca,w.id])
    wymagaj(!aktywnosci.has(klucz))
    aktywnosci.add(klucz)
    logi.set(w.planned_training_id,w)
  }
  const plany=new Set()
  return stan.plan.filter(w=>!Object.hasOwn(w,'minuty')).map(w=>{
    wymagaj(Number.isSafeInteger(w.id)&&!plany.has(w.id))
    plany.add(w.id)
    const log=logi.get('bieg-'+w.id)
    const plan={id:w.id,wersja:w.wersja,data:w.data,typ:w.typ,plan:w.metry}
    const sekundy=czasPlanu(w)
    if(sekundy)return {...plan,sekundy,wykonanie:null}
    if(!log)return {...plan,wykonanie:null}
    wymagaj(log.data===w.data&&Number.isSafeInteger(w.metry)&&w.metry>0)
    return {...plan,wykonanie:{metry:log.metry,roznica:log.metry-w.metry,
      procent:Math.round(1000*log.metry/w.metry)/10,dostawca:log.dostawca,id:log.id}}
  })
}
