import {celBiegu} from './odcinki.mjs'
// Polskie daty planu bez przeliczania na lokalny czas urządzenia.
function dzien(data){
  if(typeof data!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(data))throw RangeError('Data')
  const ms=Date.parse(data+'T00:00Z')
  if(!Number.isFinite(ms)||iso(ms)!==data)throw RangeError('Data')
  return ms
}
const iso=ms=>new Date(ms).toISOString().slice(0,10)
export function miesiacPlanu(rokMiesiac,plan){
  const [poczatek,koniec]=granice(rokMiesiac+'-01','miesiac')
  const indeks=new Map()
  for(const w of plan){
    if(w.decyzja==='odwołano'||w.data<poczatek||w.data>koniec)continue
    indeks.set(w.data,(indeks.get(w.data)??0)+1)
  }
  const dni=[]
  for(let t=dzien(poczatek);t<=dzien(koniec);t+=86400000){
    const data=iso(t)
    dni.push({data,ile:indeks.get(data)??0})
  }
  return {dni,odstep:(new Date(dzien(poczatek)).getUTCDay()+6)%7}
}
export function granice(data,okres,koniec){
  const ms=dzien(data)
  if(okres==='sezon'){
    if(dzien(koniec)<ms)throw RangeError('Koniec sezonu')
    return [data,koniec]
  }
  const d=new Date(ms)
  if(okres==='dzien')return [data,data]
  if(okres==='tydzien'){
    const pon=ms-((d.getUTCDay()+6)%7)*86400000
    return [iso(pon),iso(pon+6*86400000)]
  }
  if(okres==='miesiac'){
    d.setUTCMonth(d.getUTCMonth()+1,0)
    return [data.slice(0,8)+'01',iso(d)]
  }
  if(okres==='rok')return [data.slice(0,4)+'-01-01',data.slice(0,4)+'-12-31']
  throw RangeError('Okres')
}
export function raport(wiersze,data,okres,koniec){
  const [od,doDnia]=granice(data,okres,koniec)
  const znane=new Set()
  let czas=0
  let liczba=0,powiazane=0,zDystansem=0,plan=0,razem=0,wykonano=0
  for(const w of wiersze){
    dzien(w.data)
    if(w.data<od||w.data>doDnia)continue
    const tylkoCzas=w.plan===null&&Object.hasOwn(w,'sekundy')
    if(znane.has(w.id)||!Number.isSafeInteger(w.id)||(!tylkoCzas&&(!Number.isSafeInteger(w.plan)||w.plan<=0)))throw RangeError('Plan')
    znane.add(w.id)
    liczba++
    if(Object.hasOwn(w,'sekundy')){
      if(!Number.isSafeInteger(w.sekundy)||w.sekundy<=0||w.wykonanie!==null)throw RangeError('Czas planu')
      czas+=w.sekundy
    }
    if(w.plan!==null)plan+=w.plan
    if(w.naCzas)powiazane++
    if(w.wykonanie===null)continue
    const metry=w.wykonanie.metry
    if(!Number.isSafeInteger(metry)||metry<0)throw RangeError('Wynik')
    razem+=w.plan
    wykonano+=metry
    zDystansem++
    powiazane++
  }
  if(!Number.isSafeInteger(czas)||!Number.isSafeInteger(plan)||!Number.isSafeInteger(wykonano))throw RangeError('Suma')
  return {od,doDnia,liczba,powiazane,bezWyniku:liczba-powiazane,planMetry:czas&&!plan?null:plan,...(czas?{planSekundy:czas}:{}),
    powiazanyPlanMetry:razem,wykonanoMetry:zDystansem?wykonano:null,
    procent:razem?Math.round(wykonano/razem*1000)/10:null}
}

export function panelOkresu(root,h,{api,zakres,el,lista,przycisk,km}){
  const beta=document.documentElement.hasAttribute('data-beta')
  const pole=el(root,'div','','wiersz')
  const wybor=lista(pole,'Raport okresowy',[['dzien','Dzień'],['tydzien','Tydzień'],['miesiac','Miesiąc'],['rok','Rok'],['sezon','Sezon']],'tydzien')
  const data=el(el(pole,'label','Data w okresie'),'input')
  data.type='date'
  data.required=true
  data.min='1900-01-01'
  data.max='9999-12-31'
  // W Becie raport zaczyna się od bieżącego tygodnia, o ile coś w nim zaplanowano.
  const dzisiaj=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}),[pon,ndz]=granice(dzisiaj,'tydzien')
  data.value=beta&&h.realizacja.some(w=>w.data>=pon&&w.data<=ndz)?dzisiaj:h.realizacja.find(w=>w.wykonanie)?.data??h.realizacja[0].data
  const etykieta=el(pole,'label','Koniec sezonu')
  const koniec=el(etykieta,'input')
  koniec.type='date'
  koniec.max=data.max
  const podsumowanie=el(root,'div','','raport-okresu')
  podsumowanie.setAttribute('aria-live','polite')
  const eksport=przycisk(pole,'Pobierz raport JSON',async()=>{
    if(!data.reportValidity()||!koniec.reportValidity())return
    const od=data.value,doDnia=koniec.value,okres=wybor.value
    const teraz=await api('historiaSerii',zakres)
    if(!root.isConnected||teraz.biegi?.wersja!==h.biegi.wersja||JSON.stringify(teraz.realizacja)!==JSON.stringify(h.realizacja))
      return 'Plan lub wyniki się zmieniły. Odśwież widok przed pobraniem.'
    if(od!==data.value||doDnia!==koniec.value||okres!==wybor.value)
      return 'Zmieniono zakres dat. Pobierz raport ponownie.'
    const r=raport(teraz.realizacja,od,okres,doDnia)
    const plik={zrodlo:beta?'Dziennik BiegaMy One':'Import próbny',wersjaPlanu:h.biegi.wersja,...r}
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([JSON.stringify(plik,null,2)],{type:'application/json'}))
    link.download='plan-'+r.od+'-'+r.doDnia+'.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
    return beta?'Przygotowano raport.':'Przygotowano raport z danych próbnych.'
  })
  function rysuj(){
    podsumowanie.replaceChildren()
    eksport.disabled=true
    const sezon=wybor.value==='sezon'
    data.parentElement.firstChild.textContent=sezon?'Początek sezonu':'Data w okresie'
    etykieta.hidden=koniec.disabled=!sezon
    koniec.required=sezon
    koniec.min=data.value
    if(!data.validity.valid)return el(podsumowanie,'p','Wybierz prawidłową datę.')
    if(sezon&&!koniec.validity.valid)return el(podsumowanie,'p',koniec.validity.rangeUnderflow?
      'Koniec sezonu nie może poprzedzać początku.':'Wybierz ostatni dzień sezonu.')
    const r=raport(h.realizacja,data.value,wybor.value,koniec.value)
    const slownie=d=>new Date(d+'T12:00Z').toLocaleDateString('pl-PL',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})
    el(podsumowanie,'p',beta?slownie(r.od)+' – '+slownie(r.doDnia):r.od+' do '+r.doDnia+' · import próbny')
    if(!r.liczba)return el(podsumowanie,'p','Brak biegów w planie na ten okres.')
    el(podsumowanie,'strong','Plan okresu · '+(r.planSekundy?celBiegu(r.planMetry,r.planSekundy):km(r.planMetry))+' · Bez wyniku · '+r.bezWyniku)
    if(r.wykonanoMetry!==null)el(podsumowanie,'p','Powiązane biegi · '+km(r.wykonanoMetry)+' z '+km(r.powiazanyPlanMetry)+' · '+r.procent.toLocaleString('pl-PL')+'%')
    else el(podsumowanie,'p',r.powiazane?'Wykonane biegi na czas · '+r.powiazane:'Brak wyników do porównania.')
    eksport.disabled=false
  }
  wybor.onchange=data.onchange=koniec.onchange=rysuj
  rysuj()
}
