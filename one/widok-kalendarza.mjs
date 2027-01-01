import {dzienPl,dodaj,km,ile,czas} from './widok-planu.mjs'
import {miesiac} from './widok-miesiaca.mjs'
import {rozpisz} from './odcinki.mjs'

// Kalendarz jednej osoby na jednej osi (kalendarz-osoby.mjs). Trener: jego zajęcia, zmiany, konsultacje, zawody, wydarzenia, grafik studia i własne
// treningi. Zawodnik: plan, własne treningi, starty, zajęcia, rezerwacje, konsultacje i wydarzenia.
// Tylko pokazuje i prowadzi tam, gdzie wpis mieszka. Wyjątkiem są konsultacje: trener umawia je i odwołuje tutaj, bo nigdzie indziej ich nie ma.
const RODZAJ={prowadze:'Prowadzę',indywidualny:'Trening indywidualny',konsultacja:'Konsultacja',zmiana:'Zmiana',grafik:'Grafik studia',zawody:'Zawody',wydarzenie:'Wydarzenie',trening:'Mój trening',aktywnosc:'Poza planem',start:'Mój start',zajecia:'Moje zajęcia',stanowisko:'Moja rezerwacja'}
const WIDOKI=[['wszystko','Wszystko',null],['prowadze','Prowadzę',['prowadze','indywidualny','zmiana']],['konsultacje','Konsultacje',['konsultacja','indywidualny']],['zawody','Zawody i wydarzenia',['zawody','wydarzenie','start']],
  ['trenuje','Moje treningi',['trening','aktywnosc','start','zajecia','stanowisko']],['grafik','Grafik studia',['grafik','prowadze','indywidualny']]]
const WIDOKI_ZAWODNIKA=[['wszystko','Wszystko',null],['treningi','Treningi',['trening','aktywnosc']],['starty','Starty i wydarzenia',['start','zawody','wydarzenie']],['studio','Zajęcia i spotkania',['zajecia','stanowisko','konsultacja','indywidualny']]]
const RODZAJ_ZAWODNIKA={start:'Start',zajecia:'Zajęcia w studiu',stanowisko:'Rezerwacja stanowiska'}
// Gdzie zawodnik może coś z tym wpisem zrobić.
const MIEJSCE_ZAWODNIKA={trening:['Otwórz w planie','Plan i wykonanie'],aktywnosc:['Otwórz dziennik','Dziennik treningów'],start:['Otwórz starty','Starty'],zajecia:['Otwórz wizyty','Moje wizyty']}
const STANY={'odwołane':'odwołane','odwołana':'odwołana','w kolejce':'w kolejce',zapisany:'mam miejsce',rezerwacja:'zarezerwowane',wykonany:'zrobiony',niewykonany:'niezrobiony'}
const KTO={trener:'przez Ciebie',zawodnik:'przez zawodnika'}
const FORMY=['telefon','wideo','spotkanie','wspólny trening']
const osob=n=>ile(n,'osoba','osoby','osób')
export function szczegoly(w){
  return [w.gdzie,w.zapisani!==undefined&&w.limit?w.zapisani+' z '+w.limit+' miejsc'+(w.kolejka?', w kolejce '+w.kolejka:''):'',w.co==='zawody'&&w.zapisani?'zapisani podopieczni: '+w.zapisani:'',w.prowadzi?'prowadzi '+w.prowadzi:w.co==='grafik'?'bez prowadzącego':'',w.zastepstwo?'zastępstwo':'',
    w.metry?(w.zrobione?'plan ':'')+km(w.metry):'',w.co==='trening'&&w.minuty?w.minuty+' min':'',w.zrobione?[w.zrobione.metry?km(w.zrobione.metry):'',czas(w.zrobione.sekundy)].filter(Boolean).join(' · '):'',w.forma??'',w.do&&w.do>w.dzien?'do '+dzienPl(w.do):'',w.co!=='aktywnosc'&&STANY[w.stan]?STANY[w.stan]+(w.odwolal?' '+KTO[w.odwolal]:''):''].filter(Boolean).join(' · ')
}
export const kiedy=w=>w.godzina?w.godzina+(w.koniec?'–'+w.koniec:''):{wydarzenie:'trwa',trening:'dowolna pora',aktywnosc:'zrobione'}[w.co]??'tego dnia'
// Te same słowa u trenera i u zawodnika: co z czym się nakłada.
export function kolizjeTygodnia(p,k,{el}){
  if(!k?.kolizje?.length)return null
  const u=el(p,'div','','uwaga sig-kolizje')
  u.dataset.kolizje=k.kolizje.length
  el(u,'b',ile(k.kolizje.length,'konflikt terminów','konflikty terminów','konfliktów terminów'))
  const l=el(u,'ul')
  for(const c of k.kolizje){
    const [a,b]=c.wpisy.map(i=>k.wpisy[i]),gdzie=a.organizacja!==b.organizacja,opis=w=>[w.godzina?kiedy(w):'',w.nazwa,gdzie&&w.organizacja?'('+w.organizacja+')':''].filter(Boolean).join(' ')
    el(l,'li',dzienPl(c.dzien)+' · '+(c.rodzaj==='start'?opis(a)+' jest tego samego dnia co '+opis(b):c.rodzaj==='wolne'?opis(a)+' od trenera i '+opis(b)+' z własnego planu. Ustalcie, co obowiązuje.':c.rodzaj==='powtórka'?opis(a)+' stoi w obu planach. Sprawdź, czy to nie jeden trening zapisany dwa razy.':opis(a)+' i '+opis(b)))
  }
  return u
}

export async function widokKalendarza({root,el,przycisk,lista,api,pozycja={}},idz,{studio=null,zawodnik=false}={}){
  let od=pozycja.od??null,widok=pozycja.filtr??'wszystko',gdzie='',przerysujMiesiac=()=>{}
  const widoki=zawodnik?WIDOKI_ZAWODNIKA:WIDOKI,rodzaj=w=>!zawodnik?RODZAJ[w.co]:w.co==='trening'?w.autor==='trener'?'Trening od trenera':'Własny trening':RODZAJ_ZAWODNIKA[w.co]??RODZAJ[w.co]
  el(root,'p',zawodnik?'Plan od trenera, własne treningi, starty, zajęcia w studiu, konsultacje i wydarzenia w jednym miejscu.':'Twoje zajęcia, zmiany, konsultacje, zawody i własne treningi w jednym miejscu. Dzienników zawodników tu nie ma.','sub')
  const belka=el(root,'div','','wiersz'),filtry=el(root,'div','','wiersz sig-filtry'),formularz=el(root,'details','','reczny'),caly=el(root,'div'),uwagi=el(root,'div'),siatka=el(root,'div','','sig-kalendarz'),stopka=el(root,'div')
  filtry.setAttribute('role','group')
  filtry.setAttribute('aria-label','Co pokazać')
  if(zawodnik)formularz.remove()
  el(formularz,'summary','Umów konsultację')
  const pola=el(formularz,'div')
  async function pokaz(){
    const k=await api('mojKalendarz',od?{od}:{})
    if(!siatka.isConnected)return
    od=k.od
    pozycja.od=od
    belka.replaceChildren()
    el(belka,'h2',dzienPl(k.od)+' – '+dzienPl(k.do))
    przycisk(belka,'Poprzedni tydzień',()=>{od=dodaj(od,-7);return pokaz()})
    przycisk(belka,'Następny tydzień',()=>{od=dodaj(od,7);return pokaz()})
    przycisk(belka,'Ten tydzień',()=>{od=null;return pokaz()})
    const organizacje=[...new Set(k.wpisy.map(w=>w.organizacja))].sort((a,b)=>a.localeCompare(b,'pl'))
    if(gdzie&&!organizacje.includes(gdzie))gdzie=''
    caly.replaceChildren()
    przerysujMiesiac=miesiac(caly,{od:k.od,k,siatka,opisz:w=>[kiedy(w),rodzaj(w),w.nazwa,szczegoly(w)].filter(Boolean).join(' · '),widac,doTygodnia:pon=>{od=pon;return pokaz()}},{el,przycisk,api})
    rysuj(k,organizacje)
  }
  function widac(w){
    const rodzaje=widoki.find(x=>x[0]===widok)[2]
    return (!rodzaje||rodzaje.includes(w.co))&&(!gdzie||w.organizacja===gdzie)
  }
  function rysuj(k,organizacje){
    filtry.replaceChildren()
    for(const [id,nazwa] of widoki){
      const b=przycisk(filtry,nazwa,()=>{widok=pozycja.filtr=id;rysuj(k,organizacje)})
      b.setAttribute('aria-pressed',String(id===widok))
    }
    if(organizacje.length>1){
      const w=lista(filtry,'Organizacja',[['','Wszystkie organizacje'],...organizacje.map(o=>[o,o])],gdzie)
      w.onchange=()=>{gdzie=w.value;rysuj(k,organizacje)}
    }
    przerysujMiesiac()
    // Konflikt widać zawsze w całości, także gdy filtr chowa jedną z jego stron.
    uwagi.replaceChildren()
    if(k.wpisy.some(w=>w.wstrzymany))el(uwagi,'p','Treningi są wstrzymane. Plan zostaje, ale na razie nie zaczynaj żadnego z nich. Dalszy krok jest w „Pomoc i bezpieczeństwo”.','uwaga')
    kolizjeTygodnia(uwagi,k,{el})
    const wKonflikcie=new Set(k.kolizje.flatMap(c=>c.wpisy))
    siatka.replaceChildren()
    for(let i=0;i<7;i++){
      const dzien=dodaj(k.od,i),d=el(siatka,'section','','zapis'),l=k.wpisy.map((w,n)=>({w,n})).filter(({w})=>w.dzien===dzien&&widac(w))
      d.dataset.dzien=dzien
      if(dzien===k.dzis)d.dataset.dzis=''
      el(d,'h3',dzienPl(dzien)+(dzien===k.dzis?' · dziś':''))
      for(const {w,n} of l)wpis(d,w,wKonflikcie.has(n),organizacje.length>1)
      if(!l.length)el(d,'p',widok==='wszystko'&&!gdzie?'Wolny dzień.':'Nic z tego filtra.','sub')
    }
    stopka.replaceChildren()
    if(k.brakuje.length)el(stopka,'p','Nie wczytano: '+k.brakuje.join(', ')+'. Odśwież widok za chwilę.','uwaga')
  }
  function wpis(d,w,konflikt,wiele){
    const r=el(d,'div','','sig-wpis sig-termin')
    r.dataset.kalendarz=w.co
    if(konflikt)r.dataset.konflikt=''
    if(['odwołane','odwołana'].includes(w.stan))r.dataset.odwolane=''
    const g=el(r,'div','','sig-termin-gora')
    el(g,'time',kiedy(w))
    el(g,'small',rodzaj(w)+(konflikt?' · konflikt':''))
    el(r,'b',w.nazwa).style.overflowWrap='anywhere'
    const s=szczegoly(w)
    if(w.wstrzymany)el(r,'p','Wstrzymany, na razie go nie zaczynaj')
    if(s)el(r,'p',s,'sub')
    for(const t of [w.odcinki?rozpisz(w.odcinki).opis:'',w.opis])if(t)el(r,'p',t).style.overflowWrap='anywhere'
    if(wiele||w.rola==='zawodnik')el(r,'p',[wiele?w.organizacja:'',w.rola==='zawodnik'?'w roli zawodnika':''].filter(Boolean).join(' · '),'sub')
    if(zawodnik&&!w.organizacja&&MIEJSCE_ZAWODNIKA[w.co])przycisk(r,MIEJSCE_ZAWODNIKA[w.co][0],()=>idz(MIEJSCE_ZAWODNIKA[w.co][1],null,w.co==='trening'?{od:w.dzien}:{}))
    if(!w.tutaj)return
    if(w.co==='zawody')przycisk(r,'Otwórz zawody',()=>idz('Zawody'))
    if(studio&&['prowadze','indywidualny','grafik'].includes(w.co))przycisk(r,'Otwórz w studiu',studio)
    if(w.co==='konsultacja'&&w.stan==='umówiona'&&w.dzien>=dzisiaj()){
      const m=el(r,'div','','wiersz')
      przycisk(m,'Zmień',()=>umow(w))
      przycisk(m,'Odwołaj',async()=>{await api('odwolajKonsultacje',{id:w.id,wersja:w.wersja});await pokaz();return 'Odwołano. Zawodnik zobaczy to w swoim planie.'})
    }
  }
  const dzisiaj=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())
  // Formularz czyta listę osób dopiero po otwarciu. To te same osoby, z którymi trener może rozmawiać.
  async function umow(w=null){
    const osoby=w?[]:(await api('rozmowy',{})).podopieczni
    pola.replaceChildren()
    formularz.open=true
    if(!w&&!osoby.length)return void el(pola,'p','Najpierw potrzebna jest osoba, która dała Ci zgodę na plan albo treningi.')
    const r=el(pola,'div','','wiersz'),kto=w?null:lista(r,'Z kim',osoby.map(o=>[o.id,o.nazwa]))
    const pole=(nazwa,typ,a)=>Object.assign(el(el(r,'label',nazwa),'input'),{type:typ,required:true,...a})
    const dzien=pole('Dzień','date',{min:dzisiaj(),max:dodaj(dzisiaj(),365),value:w?.dzien??(od>dzisiaj()?od:dzisiaj())}),godz=pole('Godzina','time',{step:300,value:w?.godzina??'18:00'})
    const minuty=pole('Ile minut','number',{min:10,max:240,step:5,value:w?.minuty??30}),forma=lista(r,'Forma',FORMY.map(f=>[f,f]),w?.forma)
    if(w)el(pola,'p',w.nazwa,'sub')
    const m=el(pola,'div','','wiersz')
    przycisk(m,w?'Zapisz zmianę':'Umów',async()=>{
      if(![dzien,godz,minuty].every(x=>x.reportValidity()))return 'Uzupełnij termin.'
      const [g,mi]=godz.value.split(':').map(Number),q={id:w?.id??[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join(''),wersja:w?.wersja??0,zawodnik:w?.zawodnik??kto.value,dzien:dzien.value,od:g*60+mi,minuty:minuty.valueAsNumber,forma:forma.value}
      try{await api('umowKonsultacje',q)}catch(e){
        if(e.message==='400')return 'Godzina i czas muszą być wielokrotnością pięciu minut, a konsultacja musi skończyć się tego samego dnia.'
        if(e.message!=='409')throw e
        await pokaz()
        return 'Ta konsultacja zmieniła się w międzyczasie albo termin już minął. Sprawdź kalendarz.'
      }
      formularz.open=false
      od=q.dzien
      await pokaz()
      return w?'Zmieniono. Zawodnik zobaczy nowy termin w swoim planie.':'Umówiono. Zawodnik zobaczy konsultację w swoim planie.'
    },'glowny')
    if(w)przycisk(m,'Zostaw bez zmian',()=>{formularz.open=false})
    pola.scrollIntoView({block:'nearest'})
  }
  formularz.ontoggle=()=>{if(formularz.open&&!pola.childElementCount)void przycisk.wykonaj(()=>umow());if(!formularz.open)pola.replaceChildren()}
  await pokaz()
}

// Dziś i jutro na pulpicie trenera. Bez wpisów karty nie ma, bo nie każdy trener prowadzi zajęcia.
export function dzisWKalendarzu(p,k,{el,akcja}){
  const l=k?.wpisy.filter(w=>w.dzien>=k.dzis&&w.dzien<=dodaj(k.dzis,1)&&w.co!=='grafik'&&!['odwołane','odwołana'].includes(w.stan))??[]
  if(!l.length&&!k?.kolizje.length)return
  const tu=k.wpisy.find(w=>w.tutaj)?.organizacja
  for(const [dzien,nazwa] of [[k.dzis,'Dziś'],[dodaj(k.dzis,1),'Jutro']]){
    const x=l.filter(w=>w.dzien===dzien)
    if(!x.length)continue
    el(p,'h3',nazwa)
    const u=el(p,'ul','','sig-dzis-tez')
    for(const w of x)el(u,'li',[kiedy(w),w.nazwa,w.gdzie,w.rola==='zawodnik'?'w roli zawodnika':'',w.tutaj||w.organizacja===tu?'':w.organizacja].filter(Boolean).join(' · ')).dataset.kalendarz=w.co
  }
  kolizjeTygodnia(p,k,{el})
  akcja(p)
}
