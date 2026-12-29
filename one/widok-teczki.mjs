import {klucz,km,dzienPl,ile} from './widok-planu.mjs'
import {pole} from './widok-okresu.mjs'
import {BIEGI} from './rodzaje.mjs'

// Sprzęt, szczegóły treningu, nawodnienie i szablony odpowiedzi. Wszystko z jednego schowka (teczka.mjs).
const SPRZET=['Buty','Rower','Trenażer','Bieżnia','Zegarek','Pas tętna','Czujnik','Inny']
const ZMIANA='Dane zmieniły się w innym oknie. Wczytano aktualny stan.'
export async function widokSprzetu(cel,{root,el,przycisk,lista,api}){
  el(root,'p',cel?'Sprzęt zawodnika zapisany przy Twojej zgodzie na treningi.':'Przebieg liczy się sam z dziennika. Gdy poprawisz albo usuniesz trening, kilometry też się poprawią. Limit ustalasz samodzielnie: to przypomnienie, a nie ocena stanu butów.')
  const spis=el(root,'div')
  const zapisz=async(x,zmiana,co)=>{
    const {id,wersja,zDziennika,razem,zuzycie,stan,...dane}=x
    try{await api('zapiszTeczke',{rodzaj:'sprzet',id,wersja,dane:zmiana===null?null:{...dane,...zmiana}})}catch(e){if(e.message!=='409')throw e;await pokaz();return ZMIANA}
    await pokaz()
    return co
  }
  function edytor(d,x){
    const r=el(d,'div','','wiersz'),p=pole(r,el),rodzaj=lista(r,'Rodzaj sprzętu',SPRZET.map(n=>[n,n]),x?.rodzaj??'Buty'),id=x?.id??klucz()
    const nazwa=p('Marka i model','text',{required:true,maxLength:60,value:x?.nazwa??''}),od=p('Używany od','date',{required:true,value:x?.od??new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})})
    const poczatek=p('Przebieg na początku (km)','number',{min:0,max:100000,step:.1,value:(x?.poczatek??0)/1000,required:true}),limit=p('Przypomnij przy (km, opcjonalnie)','number',{min:1,max:100000,step:1,value:x?.limit?x.limit/1000:''})
    const korekta=p('Korekta przebiegu (km)','number',{min:-100000,max:100000,step:.1,value:(x?.korekta??0)/1000,required:true})
    const domyslny=lista(r,'Domyślny dla',[['','Tylko ręcznie'],['*','Wszystkich pasujących treningów'],...BIEGI.map(b=>[b,'Biegów: '+b])],x?.domyslny[0]??'*')
    przycisk(d,x?'Zapisz sprzęt':'Dodaj sprzęt',()=>{
      if(![nazwa,od,poczatek,limit,korekta].every(v=>v.reportValidity())||!nazwa.value.trim())return 'Uzupełnij nazwę i przebieg.'
      const m=v=>Math.round(v.valueAsNumber*1000)
      return zapisz({id,wersja:x?.wersja??0},{rodzaj:rodzaj.value,nazwa:nazwa.value.trim(),od:od.value,poczatek:m(poczatek),limit:limit.value?m(limit):null,korekta:m(korekta),domyslny:domyslny.value?[domyslny.value]:[],archiwum:x?.archiwum??null},'Zapisano sprzęt.')
    },'glowny')
  }
  async function pokaz(){
    const {wpisy}=await api('teczka',{rodzaj:'sprzet',...(cel?{cel}:{})})
    if(!spis.isConnected)return
    spis.replaceChildren()
    for(const x of wpisy.sort((a,b)=>!!a.archiwum-!!b.archiwum||(b.zDziennika.ostatni??'').localeCompare(a.zDziennika.ostatni??''))){
      const b=el(spis,'section','','zapis')
      Object.assign(b.dataset,{sprzet:x.nazwa,stan:x.stan,zuzycie:x.zuzycie??''})
      el(b,'h3',x.nazwa+' · '+x.rodzaj.toLowerCase()).style.overflowWrap='anywhere'
      el(b,'p',['Przebieg '+km(x.razem),x.limit?'z '+km(x.limit)+' ('+x.zuzycie.toLocaleString('pl-PL')+'%)':'',x.stan==='w porządku'||x.stan==='bez limitu'?'':x.stan].filter(Boolean).join(' · '))
      el(b,'p',x.zDziennika.treningow?ile(x.zDziennika.treningow,'trening','treningi','treningów')+' z dziennika'+(x.zDziennika.bezDystansu?', w tym bez dystansu: '+x.zDziennika.bezDystansu:'')+' · ostatnio '+dzienPl(x.zDziennika.ostatni):'Żaden trening nie jest jeszcze przypisany.','sub')
      if(cel)continue
      const d=el(b,'details','','reczny')
      el(d,'summary','Zmień')
      edytor(d,x)
      przycisk(b,x.archiwum?'Przywróć do użycia':'Odłóż do archiwum',()=>zapisz(x,{archiwum:x.archiwum?null:new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})},x.archiwum?'Sprzęt wrócił do użycia.':'Sprzęt w archiwum. Historia zostaje.')).setAttribute('aria-label',(x.archiwum?'Przywróć do użycia · ':'Odłóż do archiwum · ')+x.nazwa)
    }
    if(!wpisy.length)el(spis,'p',cel?'Brak sprzętu zapisanego w tym okresie zgody.':'Nie masz jeszcze zapisanego sprzętu.')
    if(!cel){const d=el(spis,'details','','reczny');el(d,'summary','Dodaj buty albo inny sprzęt');edytor(d,null)}
  }
  await pokaz()
}

const TERENY=['Ulica','Stadion','Las i ścieżki','Góry','Bieżnia mechaniczna','Hala'],NAWIERZCHNIE=['Asfalt','Tartan','Szuter','Ziemia','Śnieg i lód','Taśma'],POGODA=['Sucho','Deszcz','Śnieg','Wiatr','Upał','Mróz']
export const opisSzczegolow=(x,sprzety=[])=>[x.zawody?'zawody':'',x.luzno?'start treningowy':'',x.teren,x.nawierzchnia,x.pogoda?.join(', '),x.temperatura==null?'':x.temperatura+' °C',x.wGore==null?'':x.wGore+' m w górę',(x.sprzet??[]).map(id=>sprzety.find(s=>s.id===id)?.nazwa).filter(Boolean).join(', ')].filter(Boolean).join(' · ')
// Teren, pogoda, zawody i sprzęt przy jednym treningu. Pusty formularz nie zapisuje zer.
export function szczegolyTreningu(blok,w,{szczegoly,sprzety},{el,przycisk,lista,api},odswiez,cel){
  const id=w.dostawca+'/'+w.id,x=szczegoly.find(s=>s.id===id),opis=x&&opisSzczegolow(x,sprzety)
  if(opis)el(blok,'p',opis,'sub').dataset.szczegoly=''
  if(cel)return
  const d=el(blok,'details','','reczny')
  el(d,'summary','Teren, pogoda i sprzęt')
  const r=el(d,'div','','wiersz'),p=pole(r,el),z=l=>[['','Nie podaję'],...l.map(n=>[n,n])]
  const teren=lista(r,'Teren',z(TERENY),x?.teren??''),nawierzchnia=lista(r,'Nawierzchnia',z(NAWIERZCHNIE),x?.nawierzchnia??''),pogoda=lista(r,'Pogoda',z(POGODA),x?.pogoda?.[0]??'')
  teren.dataset.teren=''
  const temperatura=p('Temperatura (°C)','number',{min:-50,max:60,step:1,value:x?.temperatura??''}),wGore=p('Suma podbiegów (m)','number',{min:0,max:20000,step:1,value:x?.wGore??''})
  const czynne=sprzety.filter(s=>!s.archiwum||x?.sprzet?.includes(s.id)),sprzet=czynne.length?lista(r,'Sprzęt',[['','Domyślny'],['-','Żaden'],...czynne.map(s=>[s.id,s.nazwa])],x?.sprzet?x.sprzet[0]??'-':''):null
  const zawody=p('To były zawody','checkbox',{checked:!!x?.zawody}),luzno=p('Start treningowy, bez walki o wynik','checkbox',{checked:!!x?.luzno})
  przycisk(d,'Zapisz szczegóły',async()=>{
    if(![temperatura,wGore].every(v=>v.reportValidity()))return 'Sprawdź liczby.'
    const dane={...(teren.value?{teren:teren.value}:{}),...(nawierzchnia.value?{nawierzchnia:nawierzchnia.value}:{}),...(pogoda.value?{pogoda:[pogoda.value]}:{}),...(temperatura.value===''?{}:{temperatura:temperatura.valueAsNumber}),...(wGore.value===''?{}:{wGore:wGore.valueAsNumber}),
      ...(zawody.checked?{zawody:true}:{}),...(luzno.checked?{luzno:true}:{}),...(sprzet?.value?{sprzet:sprzet.value==='-'?[]:[sprzet.value]}:{})}
    const pusty=!Object.keys(dane).length
    if(pusty&&!x)return 'Nie ma czego zapisać.'
    try{await api('zapiszTeczke',{rodzaj:'szczegoly',id,wersja:x?.wersja??0,dane:pusty?null:dane})}catch(e){if(e.message!=='409')throw e;await odswiez();return ZMIANA}
    await odswiez()
    return pusty?'Usunięto szczegóły.':'Zapisano szczegóły.'
  })
}

export async function widokNawodnienia(root,dzien,{el,przycisk,api},wolno=true){
  const b=el(root,'section','','zapis')
  b.dataset.blok='nawodnienie'
  async function pokaz(){
    const {wpisy}=await api('teczka',{rodzaj:'nawodnienie'}),x=wpisy.find(w=>w.id===dzien),cel=x?.cel??[...wpisy].sort((a,b)=>a.id<b.id?1:-1).find(w=>w.cel)?.cel??null
    if(!b.isConnected)return
    b.replaceChildren()
    el(b,'h3','Nawodnienie')
    el(b,'p',(x?(x.ml/1000).toLocaleString('pl-PL')+' l':'Nic nie zapisano')+(cel?' · Twój cel '+(cel/1000).toLocaleString('pl-PL')+' l':''))
    if(!wolno)return
    const zapisz=async(ml,c=cel)=>{
      try{await api('zapiszTeczke',{rodzaj:'nawodnienie',id:dzien,wersja:x?.wersja??0,dane:ml===0&&!c?null:{ml,cel:c}})}catch(e){if(e.message!=='409')throw e;await pokaz();return ZMIANA}
      await pokaz()
      return 'Zapisano.'
    }
    const r=el(b,'div','','wiersz')
    for(const ml of [200,250,500])przycisk(r,'+'+ml+' ml',()=>zapisz(Math.min(20000,(x?.ml??0)+ml)))
    if(x?.ml)przycisk(r,'−250 ml',()=>zapisz(Math.max(0,x.ml-250)))
    const d=el(b,'details'),p=pole(d,el)
    el(d,'summary','Ustal własny cel')
    const c=p('Cel dnia w litrach','number',{min:.25,max:10,step:.05,value:cel?cel/1000:''})
    el(d,'p','Cel wpisujesz samodzielnie. BiegaMy nie wylicza zapotrzebowania na wodę.','sub')
    przycisk(d,'Zapisz cel',()=>c.reportValidity()?zapisz(x?.ml??0,c.value?Math.round(c.valueAsNumber*1000):null):'Podaj cel od 0,25 do 10 l.')
  }
  await pokaz()
}

// Szablony odpowiedzi trenera. Wstawiają tekst do pola, a wysyła zawsze człowiek.
export async function szablony(root,{el,przycisk,api}){
  const d=el(root,'details','','reczny')
  d.dataset.blok='szablony'
  async function pokaz(){
    const {wpisy}=await api('teczka',{rodzaj:'odpowiedz'})
    if(!d.isConnected)return
    const otwarte=d.open
    d.replaceChildren()
    el(d,'summary','Szablony odpowiedzi · '+wpisy.length)
    d.open=otwarte
    for(const x of wpisy){
      const l=el(d,'div','','linia')
      el(l,'b',x.nazwa)
      el(l,'span',x.tekst).style.overflowWrap='anywhere'
      przycisk(l,'Usuń szablon',async()=>{await api('zapiszTeczke',{rodzaj:'odpowiedz',id:x.id,wersja:x.wersja,dane:null});await pokaz();return 'Usunięto szablon.'}).setAttribute('aria-label','Usuń szablon · '+x.nazwa)
    }
    const p=pole(d,el),nazwa=p('Nazwa szablonu','text',{maxLength:40}),tekst=el(el(d,'label','Treść'),'textarea'),id=klucz()
    Object.assign(tekst,{maxLength:500,rows:2})
    przycisk(d,'Dodaj szablon',async()=>{
      if(!nazwa.value.trim()||!tekst.value.trim())return 'Podaj nazwę i treść.'
      await api('zapiszTeczke',{rodzaj:'odpowiedz',id,wersja:0,dane:{nazwa:nazwa.value.trim(),tekst:tekst.value.trim()}})
      await pokaz()
      return 'Dodano szablon.'
    })
  }
  await pokaz()
}
export function wstawSzablon(pole,l,{el,lista}){
  if(!l.length)return
  const w=lista(pole.closest('label').parentElement,'Wstaw szablon',[['','Wybierz'],...l.map(x=>[x.id,x.nazwa])],'')
  w.onchange=()=>{const x=l.find(v=>v.id===w.value);if(x)pole.value=[pole.value.trim(),x.tekst].filter(Boolean).join(' ').slice(0,pole.maxLength);w.value=''}
}
