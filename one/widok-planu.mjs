import {zapytaj} from './pytanie.mjs'
import {skaluj} from './rodzaje.mjs'
import {csv,drukuj,pobierz,NAGLOWKI,wierszeTygodni} from './eksport.mjs'
import {share} from './design3/share.mjs'
import {rozpisz,edytorOdcinkow,czasPlanu,celBiegu} from './odcinki.mjs'
import {AKTYWNOSCI,GRUPY,POZABIEGOWE,PORY,ODMIANY,czesciowo,odmianyPlanu} from './rodzaje.mjs'
import {granice} from './okres.mjs'
import {opisBudowy} from './trening.mjs'
import {edytorBudowy,podgladBudowy,typBudowy} from './widok-treningu.mjs'
import {pasTygodnia} from './widok-startu.mjs'
import {miesiac} from './widok-miesiaca.mjs'

export const klucz=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
export const km=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km'
const dwa=n=>String(n).padStart(2,'0')
export const czas=t=>{const setne=Math.round(t*100),s=Math.floor(setne/100);return (s>=3600?Math.floor(s/3600)+':'+dwa(Math.floor(s%3600/60))+':'+dwa(s%60):Math.floor(s/60)+':'+dwa(s%60))+(setne%100?','+dwa(setne%100):'')}
export const dodaj=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10)
export const dzienPl=d=>new Date(d+'T12:00:00Z').toLocaleDateString('pl-PL',{weekday:'short',day:'numeric',month:'long',timeZone:'UTC'})
// W liście, która sięga innych lat, rok stoi przy dacie tylko wtedy, gdy nie jest bieżący.
export const dzienZRokiem=d=>new Date(d+'T12:00:00Z').toLocaleDateString('pl-PL',{weekday:'short',day:'numeric',month:'long',...(d.slice(0,4)===dzis().slice(0,4)?{}:{year:'numeric'}),timeZone:'UTC'})
export const dzis=()=>globalThis.document?.documentElement?.dataset?.soul||new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
const kiedy=ms=>new Date(ms).toLocaleString('pl-PL',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Warsaw'})
export const opis=j=>[j.typ+(j.odmiana?' ('+j.odmiana.toLowerCase()+')':''),j.pora,j.minuty?j.minuty+' min':celBiegu(j.metry,czasPlanu(j)),j.budowa?opisBudowy(j.budowa):j.odcinki?rozpisz(j.odcinki).opis:'',j.opis].filter(Boolean).join(' · ')
// Odcinki do przeczytania na stadionie: liczba, a za nią, co z nią zrobić. Te same dane co opis(), inny układ.
export const odcinkiDnia=l=>l.map(w=>{
  const n=w.powtorzenia??1,ile=w.sekundy?w.sekundy<60?w.sekundy+' s':czas(w.sekundy)+' min':w.metry>=1000?km(w.metry):w.metry+' m',przerwa=w.truchtSek?w.truchtSek+' s truchtu':w.postojSek?w.postojSek+' s postoju':w.przerwa?(w.przerwa>=1000?km(w.przerwa):w.przerwa+' m')+' truchtu':''
  return [(n>1?n+' × ':'')+ile,[w.rodzaj.toLowerCase()+(w.tempo?' po '+czas(w.tempo)+(w.tempoDo?' do '+czas(w.tempoDo):'')+'/km':''),n>1&&przerwa?'między nimi '+przerwa:'',w.strefa?'strefa tętna '+w.strefa:'',w.kadencja?w.kadencja+' kroków/min':''].filter(Boolean).join(', ')]
})
const STANY={wykonany:'Wykonany',niewykonany:'Niewykonany',zaplanowany:'Zaplanowany','brak danych':'Brak danych o wykonaniu',odpoczynek:''}
const SPOSOBY={plik:'z pliku FIT',wybór:'wskazany przez zawodnika',automat:'rozpoznany po dniu i rodzaju',seria:'potwierdzone ćwiczenia mobilności'}
export const ile=(n,a,b,c)=>n+' '+(n===1?a:n%10>1&&n%10<5&&(n%100<12||n%100>14)?b:c)
const wpis=w=>[dzienPl(w.dzien),w.grupa==='bieg'?'Bieg'+(w.rodzaj?' '+w.rodzaj:''):w.rodzaj,w.metry?km(w.metry):'',czas(w.czas),
  w.utc?new Date(w.utc).toLocaleTimeString('pl-PL',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit'}):''].filter(Boolean).join(' · ')
export const wynik=w=>[w.metry!=null&&w.metry>0?km(w.metry)+(w.procent.metry!=null?' ('+w.procent.metry.toLocaleString('pl-PL')+'% dystansu)':''):'',
  czas(w.sekundy)+(w.procent.sekundy!=null?' ('+w.procent.sekundy.toLocaleString('pl-PL')+'% czasu)':'')].filter(Boolean).join(' · ')

// Pozostałe wpisy jednego kalendarza: starty, zajęcia i rezerwacje (kalendarz-osoby.mjs). Zmienia się je tam, gdzie mieszkają, więc prowadzi tam przycisk.
const EKRAN={start:'Starty',zajecia:'Moje wizyty'}
const STANY_WPISU={'umówiona':'umówiona','odwołana':'odwołana',zapisany:'masz miejsce',obecny:'obecność potwierdzona','bez obecności':'bez potwierdzonej obecności',rezerwacja:'zarezerwowane','ukończony':'ukończony'}
export const opisWpisu=w=>[w.godzina?w.godzina+(w.koniec?'–'+w.koniec:''):w.co==='start'?'Start':'',w.nazwa,['start','trening','aktywnosc'].includes(w.co)&&(w.zrobione?.metry??w.metry)?km(w.zrobione?.metry??w.metry):'',w.forma??'',w.stan==='w kolejce'?'w kolejce, miejsce '+w.pozycja:(w.co==='aktywnosc'?'zrobione poza planem':w.zrobione?'zrobione':STANY_WPISU[w.stan]??'')+(w.odwolal?w.odwolal==='trener'?' przez trenera':' przez Ciebie':''),w.organizacja].filter(Boolean).join(' · ')
export function wpisyKalendarza(p,lista,{el,przycisk,otworz,odwolaj}){
  for(const w of lista){
    const r=el(p,'div','','linia sig-wpis')
    r.dataset.kalendarz=w.co
    el(r,'span',opisWpisu(w)).style.overflowWrap='anywhere'
    if(EKRAN[w.co]&&otworz&&!w.organizacja)przycisk(r,'Otwórz'+(w.co==='start'?' starty':' wizyty'),()=>otworz(EKRAN[w.co]))
    if(w.co==='konsultacja'&&w.stan==='umówiona'&&odwolaj&&!w.organizacja&&w.dzien>=dzis())przycisk(r,'Odwołaj konsultację',()=>odwolaj(w))
  }
}
// Edytor własnej jednostki. Zwraca treść polecenia albo null, gdy pola są niepełne.
export function edytorJednostki(r,w,typy,{el,lista,przycisk}){
  const siatka=el(r,'div','','wiersz'),typ=lista(siatka,'Rodzaj treningu',typy.map(t=>[t,t]),w?.typ??typy[0])
  const pole=(o,typ,a)=>Object.assign(el(el(siatka,'label',o),'input'),{type:typ,...a})
  const minuty=pole('Czas w minutach','number',{min:1,max:1440,step:1,value:w?.minuty??''}),dystans=pole('Dystans w km','number',{min:.001,max:10000,step:.001,value:w?.metry?w.metry/1000:''})
  const pora=lista(siatka,'Pora dnia',[['','Dowolna'],...PORY.map(x=>[x,x])],w?.pora??''),odmiana=lista(siatka,'Odmiana',[['','Bez odmiany'],...[...new Set(Object.values(ODMIANY).flat())].map(x=>[x,x])],w?.odmiana??'')
  const uwagi=el(el(siatka,'label','Opis (opcjonalny)'),'textarea')
  Object.assign(uwagi,{maxLength:600,rows:2,value:w?.opis??''})
  const struktura=edytorBudowy(r,w,{el,lista,przycisk},{zmiana:b=>{
    if(b&&!POZABIEGOWE.includes(typ.value))typ.value=typBudowy(b)
    ustaw()
  }})
  const odcinki=el(r,'div'),etapy=edytorOdcinkow({root:odcinki,km:dystans,w:w?.budowa?{...w,odcinki:undefined}:w,el,lista,przycisk,zmiana(){}})
  const ustaw=()=>{
    const inne=POZABIEGOWE.includes(typ.value)
    minuty.parentElement.hidden=!inne||typ.value==='Dzień wolny'
    dystans.parentElement.hidden=odcinki.hidden=inne||!!struktura?.budowa()
    const moje=odmianyPlanu(typ.value)
    for(const o of odmiana.options)o.hidden=o.disabled=!!o.value&&!moje.includes(o.value)
    if(!moje.includes(odmiana.value))odmiana.value=''
    odmiana.closest('label').hidden=!moje.length
    pora.closest('label').hidden=typ.value==='Dzień wolny'
  }
  typ.onchange=ustaw
  ustaw()
  return ()=>{
    const o={...(uwagi.value.trim()?{opis:uwagi.value.trim()}:{}),...(pora.value&&typ.value!=='Dzień wolny'?{pora:pora.value}:{}),...(odmiana.value?{odmiana:odmiana.value}:{}),...(struktura.budowa()&&typ.value!=='Dzień wolny'?{budowa:struktura.budowa()}:{})}
    if(struktura.nieprzeliczony()){struktura.otworz();return null}
    if(POZABIEGOWE.includes(typ.value)){
      if(typ.value==='Dzień wolny')return {typ:typ.value,metry:null,minuty:null,...o}
      minuty.required=true
      return minuty.reportValidity()?{typ:typ.value,metry:null,minuty:minuty.valueAsNumber,...o}:null
    }
    if(o.budowa)return {typ:typ.value,metry:null,...o}
    const sklad=etapy()
    if(!sklad)return null
    dystans.required=!sklad.odcinki
    if(!sklad.odcinki&&!dystans.reportValidity())return null
    return {typ:typ.value,metry:Math.round(dystans.valueAsNumber*1000),...sklad,...o}
  }
}

// Plan trenera i własny plan zawodnika w jednym tygodniu, z tym, co z niego zostało zrobione.
export async function widokPlanu(cel,{root,el,przycisk,lista,api,pozycja={}},otworzDziennik,odDnia=null,otworz=null){
  const zakres=cel?{cel}:{}
  const prosto=!!root.pf&&!cel
  let wybor=odDnia
  if(!prosto)el(root,'p',cel?'Plan i jego wykonanie. Własne treningi zawodnika widzisz od chwili, gdy dał Ci zgodę na plan. Brak danych nie oznacza opuszczonego treningu.':
    'Twój kalendarz: plan od trenera, własne treningi, starty, zajęcia i rezerwacje w studiu. Trening możesz przesunąć, skopiować, oznaczyć jako zrobiony albo dopisać własny. Trener nie jest do tego potrzebny.')
  const uwagi=el(root,'div')
  uwagi.dataset.uwagi=''
  const belka=el(root,'div','','wiersz'),blad=el(root,'p'),spis=el(root,'div'),raport=el(root,'section','','zapis')
  blad.setAttribute('role','status')
  let od=odDnia,odswiezRaport
  const zmien=async(typ,q,co)=>{
    try{await api(typ,q)}catch(e){
      if(!['404','409'].includes(e.message))throw e
      await pokaz()
      return typ==='przesunTrening'?'Nie przesunięto. Plan się zmienił albo ten dzień jest zajęty przez dzień wolny. Sprawdź kalendarz.':'Plan lub dziennik w międzyczasie się zmienił. Sprawdź go i spróbuj ponownie.'
    }
    if(prosto&&typ==='przesunTrening')od=wybor=q.data
    await pokaz()
    await odswiezRaport?.()
    return co
  }
  function formularzWlasny(rodzic,t,j,dzien){
    const d=el(rodzic,'details','','reczny')
    el(d,'summary',j?'Zmień własny trening':'Zaplanuj własny trening')
    const data=Object.assign(el(el(d,'label','Dzień'),'input'),{type:'date',required:true,min:'2000-01-01',max:'2099-12-31',value:j?.data??dzien})
    const pobierz=edytorJednostki(d,j,[...t.typy,...POZABIEGOWE.filter(x=>x!=='Mobilność')],{el,lista,przycisk})
    przycisk(d,j?'Zapisz zmianę planu':'Dodaj do planu',()=>{
      const tresc=pobierz()
      if(!tresc||!data.reportValidity())return 'Uzupełnij trening: dzień oraz dystans, odcinki albo czas.'
      return zmien('wlasnyTrening',{id:j?.id??null,wersja:t.wersje.wlasny,data:data.value,...tresc},j?'Zmieniono własny trening.':'Dodano własny trening.')
    },'glowny')
  }
  function wykonaj(blok,j){
    const q={id:j.id,wersja:j.wersja,nr:j.decyzja}
    const powiaz=(w,co)=>zmien('wykonanieTreningu',{...q,stan:'wykonany',dostawca:w.dostawca,wpis:w.id},co)
    if(j.kandydaci?.length){
      const d=el(blok,'details')
      el(d,'summary','Wskaż wykonanie w dzienniku · '+j.kandydaci.length)
      const wybor=lista(d,'Trening z dziennika',j.kandydaci.map((w,i)=>[i,wpis(w)]))
      przycisk(d,'To jest ten trening',()=>powiaz(j.kandydaci[+wybor.value],'Powiązano trening z planem.'))
    }
    // Rower, siła i reszta: zapis z kalendarza trafia do dziennika raz i od razu jako wykonanie tej jednostki.
    const rodzaj=Object.hasOwn(AKTYWNOSCI,j.typ)?j.typ:j.typ==='Regeneracja'?'Joga i mobilność':null
    if(rodzaj&&j.data<=dzis()){
      const d=el(blok,'details','','reczny'),id=klucz()
      el(d,'summary','Zrobione, zapisz w dzienniku')
      const r=el(d,'div','','wiersz'),pole=(o,a)=>Object.assign(el(el(r,'label',o),'input'),{type:'number',step:1,...a})
      const wybor=j.typ==='Regeneracja'?lista(r,'Co robiłeś lub robiłaś',['Joga i mobilność','Spacer'].map(x=>[x,x]),rodzaj):null
      const minuty=pole('Faktyczny czas (minuty)',{required:true,min:1,max:2880,value:j.minuty??''}),dystans=pole('Dystans (km, opcjonalnie)',{min:.01,max:1000,step:.01})
      const ustaw=()=>{dystans.parentElement.hidden=!AKTYWNOSCI[wybor?.value??rodzaj].metry}
      if(wybor)wybor.onchange=ustaw
      ustaw()
      przycisk(d,'Zapisz wykonanie',async()=>{
        if(!minuty.reportValidity()||!dystans.reportValidity())return 'Podaj czas treningu.'
        const m=dystans.parentElement.hidden||dystans.value===''?null:Math.round(dystans.valueAsNumber*1000)
        await api('zapiszAktywnosc',{id,wersja:0,rodzaj:wybor?.value??rodzaj,dzien:j.data,minuty:minuty.valueAsNumber,metry:m})
        return powiaz({dostawca:'aktywnosc',id},'Trening zapisany w dzienniku jako wykonanie planu.')
      },'glowny')
    }
    if(j.stan!=='niewykonany'&&j.data<=dzis())przycisk(blok,'Oznacz jako pominięty',()=>zmien('wykonanieTreningu',{...q,stan:'niewykonany',dostawca:null,wpis:null},'Zapisano: trening niewykonany.'))
  }
  function przesun(blok,t,j){
    const d=el(blok,'details','','reczny')
    el(d,'summary','Przesuń na inny dzień')
    if(j.autor==='trener')el(d,'p','Trener zobaczy w planie, że trening przesunąłeś lub przesunęłaś, i z jakiego dnia.','sub')
    const data=Object.assign(el(el(d,'label','Nowy dzień'),'input'),{type:'date',required:true,min:dodaj(j.data,-31),max:dodaj(j.data,31),value:dodaj(j.data,1)})
    data.dataset.przenies=''
    const podglad=el(d,'p','','sub')
    podglad.setAttribute('role','status')
    function skutek(){
      if(!data.validity.valid||!data.value||data.value===j.data){podglad.textContent='Wybierz inny dzień.';return}
      const inne=t.jednostki.filter(x=>x.data===data.value)
      const zdanie=inne.length?' W tym dniu masz już: '+inne.map(x=>x.typ).join(', ')+'.':''
      podglad.textContent=j.typ+' · '+dzienPl(j.data)+' → '+dzienPl(data.value)+'.'+zdanie+
        (data.value<t.od||data.value>t.do?' Trening zmieni tydzień. Sprawdź obciążenie w obu tygodniach.':'')+' Zmianę potwierdzasz przyciskiem „Przesuń trening”.'
    }
    data.oninput=skutek
    skutek()
    przycisk(d,'Anuluj przesunięcie',()=>{data.value=dodaj(j.data,1);skutek();d.open=false})
    przycisk(d,'Przesuń trening',()=>{
      if(!data.reportValidity()||data.value===j.data)return 'Wybierz inny dzień, do 31 dni od obecnego.'
      return zmien('przesunTrening',{id:j.id,wersja:j.autor==='trener'?t.wersje.trener:t.wersje.wlasny,data:data.value},'Przesunięto na '+dzienPl(data.value)+'.')
    })
  }
  // Kopia idzie zwykłym zapisem własnego treningu. Mobilność prowadzi trener, więc jej nie kopiujemy.
  function kopiuj(blok,t,j){
    if(j.typ==='Mobilność')return
    const d=el(blok,'details','','reczny')
    el(d,'summary',j.autor==='trener'?'Skopiuj do własnego planu':'Skopiuj na inny dzień')
    const data=Object.assign(el(el(d,'label','Dzień kopii'),'input'),{type:'date',required:true,min:'2000-01-01',max:'2099-12-31',value:dodaj(j.data<t.dzis?t.dzis:j.data,7)})
    const {typ,metry,minuty,opis,odcinki,budowa,pora,odmiana}=j
    const info=el(d,'p','','sub')
    info.setAttribute('role','status')
    const opisKopii=()=>{
      const inne=t.jednostki.filter(x=>x.data===data.value)
      info.textContent=data.value?j.typ+' · '+dzienPl(j.data)+' → '+dzienPl(data.value)+
        (inne.length?' · W tym dniu masz już: '+inne.map(x=>x.typ).join(', '):data.value<t.od||data.value>t.do?' · Inny tydzień. Sprawdź pozostałe treningi.':'')+
        '. Oryginał zostaje w planie.':'Wybierz dzień kopii.'
    }
    data.oninput=opisKopii
    opisKopii()
    przycisk(d,'Anuluj kopiowanie',()=>{data.value=data.defaultValue||dodaj(j.data<t.dzis?t.dzis:j.data,7);opisKopii();d.open=false})
    przycisk(d,'Skopiuj trening',()=>data.reportValidity()?zmien('wlasnyTrening',{id:null,wersja:t.wersje.wlasny,data:data.value,typ,metry,...(minuty===undefined?{}:{minuty}),...(opis?{opis}:{}),...(budowa?{budowa}:odcinki?{odcinki}:{}),...(pora?{pora}:{}),...(odmiana?{odmiana}:{})},'Skopiowano na '+dzienPl(data.value)+'.'):'Wybierz dzień.')
  }
  // Przeciąganie na komputerze robi to samo co „Przesuń na inny dzień”. Na telefonie i z klawiatury zostaje formularz.
  const mozna=(t,j)=>!cel&&!t.sam&&!j.wykonanie&&!(j.stan==='odpoczynek'&&j.autor==='trener')
  const przestaw=(t,id,data)=>{
    const j=t.jednostki.find(x=>String(x.id)===id)
    if(!j||j.data===data||!mozna(t,j))return
    const blok=[...spis.querySelectorAll('[data-jednostka]')].find(x=>x.dataset.jednostka===id)
    const pole=blok?.querySelector('[data-przenies]')
    if(!pole)return
    pole.closest('details').open=true
    pole.value=data
    pole.dispatchEvent(new Event('input',{bubbles:true}))
    pole.focus()
    pole.scrollIntoView({block:'center'})
  }
  function jednostka(dzien,t,j){
    const b=el(dzien,'div','','jednostka')
    if(mozna(t,j)){
      b.draggable=true
      b.ondragstart=e=>{
        if(e.target!==b)return
        e.dataTransfer.effectAllowed='move'
        e.dataTransfer.setData('application/x-biegamy-jednostka',String(j.id))
      }
    }
    b.dataset.jednostka=j.id
    b.dataset.stan=j.stan
    const autor=j.autor==='trener'?(cel?'Twój plan':'Trener'):cel?'Własny trening zawodnika':'Własny trening'
    el(b,'b',opis(j)).style.overflowWrap='anywhere'
    el(b,'p',[autor,j.wstrzymany?'Wstrzymany, na razie go nie zaczynaj':czesciowo(j)?'Zrobiony częściowo':STANY[j.stan],j.wykonanie&&(j.wykonanie.id?wynik(j.wykonanie)+(j.wykonanie.dzien!==j.data?' · '+dzienPl(j.wykonanie.dzien):''):''),j.wykonanie?.zlozony&&'razem z '+j.wykonanie.zlozony+' wpisów',j.wykonanie&&SPOSOBY[j.wykonanie.sposob]].filter(Boolean).join(' · '))
    if(j.podobny)el(b,'p',cel?'Zawodnik oznaczył ten trening jako pominięty, ale w dzienniku jest z tego dnia podobny trening. Zapytaj, zanim go rozliczysz.':'W dzienniku masz z tego dnia podobny trening. Jeśli to ten, wskaż go poniżej.','uwaga')
    if(!cel&&j.autor==='zawodnik'&&t.trener)el(b,'p',j.dlaTrenera?'Trener widzi ten trening w planie.':'Trener nie widzi tego treningu. Zobaczy go, jeśli zapiszesz go ponownie przy zgodzie na plan.','sub')
    if(j.przesunieto)el(b,'p',(cel?'Zawodnik przesunął z dnia ':'Przesunięto z dnia ')+dzienPl(j.przesunieto)+'.','sub')
    if(j.budowa){
      const s=el(b,'details')
      el(s,'summary','Struktura treningu')
      podgladBudowy(s,j.budowa,{el})
      if(!j.wstrzymany)przycisk(s,'Pobierz trening na zegarek (FIT)',async()=>{
        const [{fitTreningu},{pobierz}]=await Promise.all([import('./wymiana.mjs'),import('./eksport.mjs')])
        try{const f=fitTreningu(j.budowa,{nazwa:opis(j).slice(0,38),sport:POZABIEGOWE.includes(j.typ)?j.typ:'bieg'});pobierz('trening-'+j.data+'.fit',f.bajty,'application/octet-stream');return 'Pobrano plik · kroków '+f.krokow+(f.wNotatkach.length?'. Jako notatka przy kroku: '+f.wNotatkach.join(', '):'')+'. Plik trzeba samemu wgrać do zegarka.'}catch(e){if(e.kod!==400)throw e;return e.message}
      })
    }
    if(j.historia){
      const h=el(b,'details')
      el(h,'summary','Historia zmian · '+j.historia.length)
      for(const v of j.historia)el(h,'p',kiedy(v.czas)+' · '+v.autor+' · '+(v.zDnia?'przesunięcie z '+dzienPl(v.zDnia)+' na '+dzienPl(v.data):v.decyzja==='zapis'?dzienPl(v.data)+' · '+opis(v):v.decyzja)).style.overflowWrap='anywhere'
    }
    if(cel||j.stan==='odpoczynek'&&j.autor==='trener')return
    if(j.stan!=='odpoczynek'){
      if(j.reczna)przycisk(b,'Cofnij moją decyzję',()=>zmien('wykonanieTreningu',{id:j.id,wersja:j.wersja,nr:j.decyzja,stan:'cofnij',dostawca:null,wpis:null},'Cofnięto decyzję.'))
      if(j.wykonanie?.sposob==='automat')przycisk(b,'To nie był ten trening',()=>zmien('wykonanieTreningu',{id:j.id,wersja:j.wersja,nr:j.decyzja,stan:'niewykonany',dostawca:null,wpis:null},'Rozłączono. Trening z dziennika zostaje poza planem.'))
      if(!j.wykonanie)wykonaj(b,j)
    }
    if(!j.wykonanie&&!t.sam)przesun(b,t,j)
    if(!t.sam)kopiuj(b,t,j)
    if(j.autor!=='zawodnik')return
    formularzWlasny(b,t,j)
    przycisk(b,'Usuń z planu',async()=>prosto&&!await zapytaj('Usunąć trening „'+j.typ+'” z dnia '+dzienPl(j.data)+'? Możesz go przywrócić pod tygodniem.')?undefined:zmien('decyzjaWlasna',{id:j.id,wersja:t.wersje.wlasny,decyzja:'odwołano'},'Usunięto własny trening z planu. Możesz go przywrócić pod tygodniem.'))
  }
  // Co trzeba wiedzieć, zanim spojrzy się na dni: wstrzymanie, ból, treningi sprzed przerwy ze współpracą i dzień, w którym dwa plany się różnią.
  function uwagiPlanu(p,t,cel){
    const uwaga=(id,...zdania)=>{const u=el(p,'div','','uwaga');u.dataset.uwaga=id;for(const z of zdania)el(u,'p',z);return u}
    if(t.niepotwierdzony)uwaga('niepotwierdzony',cel?'Dane wróciły z kopii zapasowej i nie da się potwierdzić, czy to ostatnia wersja tego planu. Zawodnik na razie go nie dostaje, a zegarek nie dostaje treningów. Sprawdź plan i zapisz go jeszcze raz, choćby jeden trening: to potwierdzi całość.':'Dane wróciły z kopii zapasowej i nie da się potwierdzić, czy to ostatnia wersja planu. Poczekaj, aż trener zapisze go jeszcze raz. Własny plan zapisz jeszcze raz tutaj.')
    else if(t.wstrzymane)uwaga('wstrzymane','Treningi są wstrzymane. Plan zostaje, ale na razie nie zaczynaj żadnego z nich. Dalszy krok jest w „Pomoc i bezpieczeństwo”. Trener widzi plan tak jak zwykle i nie dostaje od nas informacji o wstrzymaniu.')
    if(cel&&t.bolTrwa)uwaga('bol',t.bolTrwa===1?'Zawodnik pokazał Ci zgłoszenie bólu, które trwa. Przeczytaj je, zanim zatwierdzisz trening.':'Zawodnik pokazał Ci zgłoszenia bólu, które trwają ('+t.bolTrwa+'). Przeczytaj je, zanim zatwierdzisz trening.')
    else if(t.bolTrwa?.length)uwaga('bol','Masz zgłoszony ból, który trwa: '+t.bolTrwa.map(b=>b.miejsce.toLowerCase()+' ('+b.nasilenie.toLowerCase()+')').join(', ')+'. Plan mógł powstać wcześniej i tego nie uwzględniać.')
    if(t.sprzedPrzerwy){
      const u=uwaga('przerwa','Trener wrócił po przerwie. Treningi, które zapisał wcześniej, nie wracają same. Zobaczysz je w planie dopiero wtedy, gdy trener je potwierdzi.')
      for(const j of t.sprzedPrzerwy)el(u,'p',dzienPl(j.data)+' · '+opis(j),'sub')
    }
    // Zawodnik ma to samo na liście konfliktów z kalendarza (kolizjeTygodnia).
    if(cel)for(const s of t.sprzeczne??[])uwaga('sprzeczne',dzienPl(s.data)+' · '+(s.rodzaj==='wolne'?'Dzień wolny i trening stoją w dwóch planach: Twoim i zawodnika. Ustalcie, co obowiązuje.':'Ten sam trening jest w Twoim planie i w planie zawodnika. Sprawdźcie, czy to nie jeden trening zapisany dwa razy.'))
  }
  async function pokaz(){
    const [t,kalendarz]=await Promise.all([api('tydzienPlanu',{...zakres,...(od?{od}:{})}),cel?null:api('mojKalendarz',od?{od}:{})])
    if(!spis.isConnected)return
    // Treningi z tej organizacji stoją niżej jako karty, które można zmieniać. Z innej tylko je widać.
    const inne=(kalendarz?.wpisy??[]).filter(w=>!['trening','aktywnosc'].includes(w.co)||w.organizacja)
    od=t.od
    pozycja.od=od
    belka.replaceChildren()
    spis.replaceChildren()
    el(belka,'h2',(t.podopieczny?t.podopieczny+' · ':'')+dzienPl(t.od)+' – '+dzienPl(t.do))
    przycisk(belka,'Poprzedni tydzień',()=>{od=dodaj(od,-7);return pokaz()})
    przycisk(belka,'Następny tydzień',()=>{od=dodaj(od,7);return pokaz()})
    przycisk(belka,'Ten tydzień',()=>{od=null;return pokaz()})
    const nastepny=t.jednostki.filter(j=>!j.wykonanie&&j.data>=t.dzis&&j.stan==='zaplanowany').sort((a,b)=>a.data.localeCompare(b.data))[0]
    uwagi.replaceChildren()
    uwagiPlanu(uwagi,t,cel)
    if(nastepny&&!t.wstrzymane)przycisk(belka,'Najbliższy w tym tygodniu · '+dzienPl(nastepny.data),()=>{
      const karta=[...spis.querySelectorAll('[data-jednostka]')].find(x=>x.dataset.jednostka===String(nastepny.id))
      if(karta){karta.tabIndex=-1;karta.focus();karta.scrollIntoView({block:'center'})}
    })
    if(kalendarz)miesiac(spis,{od:t.od,k:kalendarz,siatka:spis,opisz:opisWpisu,doTygodnia:pon=>{od=pon;return pokaz()}},{el,przycisk,api})
    const wybierz=dzien=>{
      wybor=dzien
      if(prosto){
        pozycja.od=dzien
        const dodaj=root.querySelector('[data-dodaj-dzien]')
        if(dodaj)dodaj.hidden=dzien>t.dzis
      }
      for(const d of siatka.children)d.hidden=d.dataset.dzien!==dzien
      for(const [i,b] of [...pas.querySelectorAll('button')].entries())b.setAttribute('aria-pressed',String(dodaj(t.od,i)===dzien))
    }
    const pas=pasTygodnia(spis,t,dzien=>{
      if(prosto)return wybierz(dzien)
      // Dzień, który już widać, nie ma dokąd się przewinąć. Ramka i fokus pokazują, że kliknięcie trafiło.
      const cel=spis.querySelector('[data-dzien="'+dzien+'"]')
      cel.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})
      cel.tabIndex=-1
      cel.focus({preventScroll:true})
    })
    if(prosto){
      const dni=[...pas.querySelectorAll('button')]
      pas.addEventListener('keydown',e=>{
        if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
        const i=dni.indexOf(e.target)
        if(i<0)return
        const j={ArrowLeft:Math.max(0,i-1),ArrowRight:Math.min(dni.length-1,i+1),Home:0,End:dni.length-1}[e.key]
        if(!Number.isInteger(j))return
        e.preventDefault()
        dni[j].focus()
        wybierz(dodaj(t.od,j))
      })
      for(const b of dni)b.title=b.getAttribute('aria-label')
    }
    pas.classList.add('sig-karta')
    if(kalendarz?.kolizje?.length)(await import('./widok-kalendarza.mjs')).kolizjeTygodnia(spis,kalendarz,{el})
    const siatka=el(spis,'div','','sig-kalendarz')
    for(let i=0;i<7;i++){
      const dzien=dodaj(t.od,i),d=el(siatka,'section','','zapis')
      d.dataset.dzien=dzien
      if(dzien===t.dzis)d.dataset.dzis=''
      const zJednostka=e=>e.dataTransfer.types.includes('application/x-biegamy-jednostka')
      d.ondragover=e=>{if(zJednostka(e)){e.preventDefault();d.dataset.cel=''}}
      d.ondragleave=()=>delete d.dataset.cel
      d.ondrop=e=>{
        delete d.dataset.cel
        if(!zJednostka(e))return
        e.preventDefault()
        przestaw(t,e.dataTransfer.getData('application/x-biegamy-jednostka'),dzien)
      }
      el(d,'h3',dzienPl(dzien)+(dzien===t.dzis?' · dziś':''))
      const j=t.jednostki.filter(x=>x.data===dzien),poza=t.pozaPlanem.filter(x=>x.dzien===dzien),obok=inne.filter(w=>w.dzien===dzien)
      wpisyKalendarza(d,obok.filter(w=>w.co==='start'),{el,przycisk,otworz})
      for(const x of j)jednostka(d,t,x)
      wpisyKalendarza(d,obok.filter(w=>w.co!=='start'),{el,przycisk,otworz,odwolaj:w=>zmien('odwolajKonsultacje',{id:w.id,wersja:w.wersja},'Odwołano. Trener zobaczy to w swoim kalendarzu.')})
      for(const w of poza)el(d,'p','Poza planem · '+wpis(w).split(' · ').slice(1).join(' · '))
      for(const w of (t.dawne??[]).filter(x=>x.data===dzien))el(d,'p','Z wcześniejszej współpracy · '+opis(w)+(w.wykonano===undefined?'':' · wykonano '+km(w.wykonano)),'sub')
      if(!j.length&&!poza.length&&!obok.length)el(d,'p','Bez planu i bez wpisów.','sub')
    }
    if(prosto){
      spis.classList.add('pf-selected')
      for(const d of siatka.children){
        const dzien=d.dataset.dzien
        const wpisy=[...t.pozaPlanem.filter(w=>w.dzien===dzien),...t.jednostki.filter(x=>x.data===dzien).map(x=>x.wykonanie)].filter(w=>w?.id&&w.dostawca)
        if(wpisy.length){
          const obszar=el(d,'div')
          const pokazWpisy=async()=>{
            const {rozmowaZawodnika}=await import('./widok-treningow.mjs')
            obszar.replaceChildren()
            for(const {id,dostawca} of wpisy){
              const r=await api('treningi',{id,dostawca})
              const w=r.wpisy[0]
              if(!w||w.dzien!==dzien||w.odcinki)continue
              const blok=el(obszar,'section')
              if(wpisy.length>1)el(blok,'h3',wpis(w))
              rozmowaZawodnika(blok,w,pokazWpisy,{el,lista,przycisk,api},r.zdrowie,r.wgladTrenera)
            }
            if(!obszar.childElementCount)przycisk(obszar,'Szczegóły w dzienniku',otworzDziennik)
          }
          przycisk(obszar,'Samopoczucie i odpowiedzi trenera',pokazWpisy)
        }
        if(dzien<=t.dzis){
          const b=el(d,'button','Zapisz aktywność')
          b.onclick=()=>root.pf.dodaj(dzien)
        }
        if(root.pf.trasy?.includes('Wiesław')){
          const pytanie=el(d,'button','Zapytaj o dzień')
        pytanie.onclick=async()=>{
          await root.pf.idz('Wiesław',undefined,dzien)
          const pole=document.querySelector('main .cz-pisz input')
          if(pole){pole.value='Co mam w planie '+dzien+'?';pole.focus({preventScroll:true})}
        }
        }
        if(!t.sam)formularzWlasny(d,t,null,dzien)
      }
      wybierz([wybor,t.dzis].find(x=>x>=t.od&&x<=t.do)??t.od)
      if(root.pf.dzienNaStart){
        delete root.pf.dzienNaStart
        siatka.querySelector('[data-dzien]:not([hidden]) h3').dataset.wybrany=''
      }
    }
    if(kalendarz?.brakuje.length)el(spis,'p','Nie wczytano: '+kalendarz.brakuje.join(', ')+'. Odśwież widok za chwilę.','uwaga')
    if(t.sam&&!cel)el(spis,'p','Jesteś swoim trenerem lub trenerką. Plan zmienisz w kalendarzu, w roli trenera.')
    if(!cel&&!t.sam){
      if(!prosto)formularzWlasny(spis,t,null,t.dzis>=t.od&&t.dzis<=t.do?t.dzis:t.od)
      for(const j of t.odwolane??[]){
        const r=el(spis,'div','','linia')
        el(r,'span',dzienPl(j.data)+' · '+opis(j)+' · usunięty z planu')
        przycisk(r,'Przywróć trening',()=>zmien('decyzjaWlasna',{id:j.id,wersja:t.wersje.wlasny,decyzja:'przywrócono'},'Przywrócono własny trening.'))
      }
      const {kopieIplany}=await import('./widok-samodzielny.mjs')
      await kopieIplany(spis,t,{el,przycisk,lista,api},async()=>{await pokaz();await odswiezRaport?.()})
    }
    if(otworzDziennik)przycisk(spis,'Otwórz dziennik treningów',otworzDziennik)
  }
  await pokaz()
  if(!cel){
    const {bloki}=await api('blokiPlanu',{})
    if(bloki.length){
      const d=el(root,'details','','reczny')
      el(d,'summary','Bloki planu od trenera · '+bloki.length)
      const {blokiLista}=await import('./widok-trenera.mjs')
      blokiLista(d,bloki,{el})
    }
  }
  odswiezRaport=await zestawienie(raport,cel,{el,przycisk,lista,api})
  if(!document.documentElement.hasAttribute('data-beta'))return
  const okres=el(root,'details','','reczny')
  okres.dataset.dlugi=''
  el(okres,'summary','Miesiąc, sezon i zmiana wielu treningów')
  okres.ontoggle=()=>{
    if(!okres.open||okres.dataset.gotowe)return
    okres.dataset.gotowe='1'
    przycisk.wykonaj(async()=>(await import('./widok-okresu.mjs')).widokOkresu(okres,cel,{el,przycisk,lista,api},async()=>{await pokaz();await odswiezRaport?.()}))
  }
}

// Plan obok wykonania w tej samej mierze. Brak planu albo pomiaru jest opisany słowem, nie zerem.
export function porownanie(r,grupy,{el}){
  for(const [g,nazwa] of Object.entries(GRUPY)){
    const w=grupy[g],p=w.plan
    if(!w.ile&&!p.jednostek)continue
    const l=el(r,'div','','linia')
    l.dataset.porownanie=g
    el(l,'b',nazwa)
    const miara=(m,s)=>[m?km(m):'',s?czas(s):''].filter(Boolean).join(' i ')
    el(l,'span','plan · '+(p.jednostek?ile(p.jednostek,'trening','treningi','treningów')+(miara(p.metry,p.sekundy)?' · '+miara(p.metry,p.sekundy):''):'brak'))
    el(l,'span','wykonano · '+(w.ile?ile(w.ile,'trening','treningi','treningów')+' · '+miara(w.metry,w.czas):'brak wpisów'))
  }
}

export function wierszeRaportu(r,x,{el}){
  for(const [g,nazwa] of Object.entries(GRUPY)){
    const w=x.grupy[g]
    if(!w.ile)continue
    const l=el(r,'div','','linia')
    el(l,'b',nazwa+' · '+w.ile)
    el(l,'span',[w.metry?km(w.metry)+(w.bezDystansu?' (bez dystansu: '+w.bezDystansu+')':''):'',czas(w.czas)].filter(Boolean).join(' · '))
    if(w.rodzaje.length>1||g==='bieg'||g==='inne')el(l,'span',w.rodzaje.map(z=>(z.rodzaj??'rodzaj nieoznaczony')+' · '+z.ile+' · '+(z.metry?km(z.metry)+' · ':'')+czas(z.czas)).join(' / '))
  }
  if(!Object.values(x.grupy).some(w=>w.ile))el(r,'p','Brak treningów w dzienniku w tym okresie.')
}
export function podstawaPrognozy(z){
  const skad=({zawody:'zawody',dziennik:'dziennik treningów',wpisany:'wpis ręczny'})[z.skad]??'źródło nieoznaczone'
  return 'Podstawa prognozy · '+z.dystans+' w '+czas(z.czas)+' · '+skad+' · '+(z.dzien?dzienPl(z.dzien)+' '+z.dzien.slice(0,4):'bez daty')
}
export function opisKopii(jednostki,procent){
  const suma=l=>{
    const metry=l.reduce((n,j)=>n+(j.metry??0),0),minuty=l.reduce((n,j)=>n+(j.minuty??0),0)
    return [metry?km(metry):'',minuty?minuty+' min':''].filter(Boolean).join(' · ')||'bez dystansu i czasu'
  }
  const stale=jednostki.filter(j=>j.odcinki).length
  // Decyzja sportowa 4 (RC2-08): interwałów nie skalujemy, bo tempo i liczba powtórzeń to dawka, a nie dystans. Człowiek ma zobaczyć, ile wyszło naprawdę.
  const metry=l=>l.reduce((n,j)=>n+(j.metry??0),0),bylo=metry(jednostki),wyszlo=bylo?Math.round(metry(jednostki.map(j=>skaluj(j,procent)))/bylo*100):procent
  return 'Przed · '+suma(jednostki)+' → Kopia · '+suma(jednostki.map(j=>skaluj(j,procent)))+
    (stale?' · Bez zmian z powodu odcinków: '+stale:'')+(stale&&wyszlo!==procent?' · Cały tydzień wychodzi '+wyszlo+'%, a nie '+procent+'%':'')
}
export function podgladKopii(d,proc,jednostki,el){
  const wynik=el(d,'output','','rc-kopia')
  const aktualizuj=()=>{wynik.textContent=proc.validity.valid&&Number.isInteger(proc.valueAsNumber)?opisKopii(jednostki,proc.valueAsNumber):'Wpisz od 30 do 200%.'}
  proc.addEventListener('input',aktualizuj)
  aktualizuj()
}
const procentMiary=m=>(100*m.wykonano/m.plan).toLocaleString('pl-PL',{maximumFractionDigits:1})+'%'
export function planRaportu(r,p,{el}){
  if(!p.jednostek)return el(r,'p','Bez planu w tym okresie.')
  const pas=el(r,'div','','rc-miary')
  const miara=(n,v,t)=>{const a=el(pas,'div');el(a,'span',n);el(a,'strong',v);el(a,'span',t)}
  miara('Wykonane jednostki',p.wykonane+' z '+p.jednostek,(p.czesciowe?'W tym częściowo · '+p.czesciowe+' · ':'')+'Nie wykonano · '+p.niewykonane+' · bez danych · '+p.brakDanych+' · przed nami · '+p.przedNami)
  for(const [n,m,f] of [['Dystans',p.dystans,km],['Czas',p.czas,czas]]){
    if(m.jednostek&&m.plan>0)miara(n+' w wykonanych jednostkach',procentMiary(m),f(m.wykonano)+' z '+f(m.plan)+' · porównano '+m.jednostek)
  }
  if(!p.dystans.jednostek&&!p.czas.jednostek)el(r,'p','Brak porównywalnych pomiarów wykonania i planu.','sub')
}
// Raport tygodnia, miesiąca i roku ze wszystkich aktywności.
export async function zestawienie(root,cel,{el,przycisk,lista,api}){
  const r=el(root,'div'),wynikRaportu=el(root,'div')
  el(r,'h2','Raport treningów')
  const wiersz=el(r,'div','','wiersz'),okres=lista(wiersz,'Okres raportu',[['tydzien','Tydzień'],['miesiac','Miesiąc'],['rok','Rok']],'tydzien')
  const data=Object.assign(el(el(wiersz,'label','Dzień z tego okresu'),'input'),{type:'date',required:true,min:'2000-01-01',max:'2099-12-31',value:dzis()})
  for(const n of [7,30,90])el(okres,'option','Ostatnie '+n+' dni').value=String(n)
  el(okres,'option','Sezon').value='sezon'
  el(okres,'option','Porównaj własne zakresy').value='porownaj'
  const dodatkowe=el(wiersz,'div','','wiersz')
  const poleDaty=(n,v)=>Object.assign(el(el(dodatkowe,'label',n),'input'),{type:'date',required:true,min:data.min,max:data.max,value:v})
  const koniecSezonu=poleDaty('Koniec sezonu',dzis()),odB=poleDaty('Drugi okres od',dodaj(dzis(),-7)),doB=poleDaty('Drugi okres do',dodaj(dzis(),-1))
  const ustaw=()=>{
    const dwa=okres.value==='porownaj',zakres=dwa||okres.value==='sezon'
    dodatkowe.hidden=!zakres
    odB.closest('label').hidden=doB.closest('label').hidden=!dwa
    data.closest('label').firstChild.textContent=zakres?'Początek okresu':+okres.value?'Ostatni dzień':'Dzień z tego okresu'
    koniecSezonu.closest('label').firstChild.textContent=dwa?'Koniec pierwszego okresu':'Koniec sezonu'
  }
  okres.addEventListener('change',ustaw)
  ustaw()
  wynikRaportu.dataset.raport=''
  let ostatni=null
  async function pokaz(){
    if(!data.reportValidity())return 'Wybierz dzień.'
    const dwa=okres.value==='porownaj'
    const poprawny=(a,b)=>a.reportValidity()&&b.reportValidity()&&a.value<=b.value&&b.valueAsNumber-a.valueAsNumber<=370*86400000
    if(((dwa||okres.value==='sezon')&&!poprawny(data,koniecSezonu))||(dwa&&!poprawny(odB,doB)))return 'Sprawdź kolejność dat. Każdy zakres może obejmować do 371 dni.'
    const [od,koniec]=+okres.value?[dodaj(data.value,1-Number(okres.value)),data.value]:granice(data.value,dwa?'sezon':okres.value,koniecSezonu.value)
    if(od<data.min)return 'Wybierz późniejszy koniec okresu.'
    const raport=(od,doDnia)=>api('raportTreningow',{...(cel?{cel}:{}),od,do:doDnia})
    const [x,y]=await Promise.all([raport(od,koniec),dwa?raport(odB.value,doB.value):null])
    if(!wynikRaportu.isConnected)return
    wynikRaportu.replaceChildren()
    if(y){
      const tabela=el(el(wynikRaportu,'div','','kalendarz-zespolu'),'table')
      el(tabela,'caption','Porównanie okresów · sumy za wybrane dni')
      const h=el(el(tabela,'thead'),'tr'),b=el(tabela,'tbody')
      for(const n of ['Miara',dzienZRokiem(od)+' – '+dzienZRokiem(koniec),dzienZRokiem(odB.value)+' – '+dzienZRokiem(doB.value)])el(h,'th',n).scope='col'
      const para=(n,f)=>{const r=el(b,'tr');el(r,'th',n).scope='row';for(const a of [x,y])el(r,'td',f(a))}
      para('Wykonane jednostki',a=>a.plan.wykonane+' z '+a.plan.jednostek)
      para('Dystans w wykonanych',a=>a.plan.dystans.plan?procentMiary(a.plan.dystans):'Brak danych')
      for(const [k,n] of Object.entries(GRUPY))para(n,a=>{const g=a.grupy[k];return g.ile?[g.ile+' ×',g.metry?km(g.metry):'',czas(g.czas)].filter(Boolean).join(' · '):'Bez treningów'})
    }
    el(wynikRaportu,'h3',(y?'Szczegóły pierwszego okresu · ':'')+dzienPl(od)+' '+od.slice(0,4)+' – '+dzienPl(koniec)+' '+koniec.slice(0,4))
    wierszeRaportu(wynikRaportu,x,{el})
    if(!cel){
      const suma=Object.values(x.grupy).reduce((n,g)=>n+g.ile,0),b=x.grupy.bieg
      if(suma){
        const karta=el(wynikRaportu,'div','','s4-moment')
        const nazwa={tydzien:'Mój tydzień',miesiac:'Mój miesiąc',rok:'Mój rok',sezon:'Mój sezon'}[okres.value]
        el(karta,'strong',nazwa)
        share(karta,nazwa,[...(b.metry&&!b.bezDystansu?[['Bieg',km(b.metry)]]:[]),['Treningi',String(suma)],...(b.czas?[['Czas biegu',czas(b.czas)]]:[])],'gory')
      }
    }
    if(x.plan.jednostek){el(wynikRaportu,'h3','Plan i wykonanie');porownanie(wynikRaportu,x.grupy,{el})}
    planRaportu(wynikRaportu,x.plan,{el})
    ostatni=x
    if(x.pozaPlanem&&x.plan.jednostek)el(wynikRaportu,'p','Treningi poza planem · '+x.pozaPlanem)
    if(x.bezRodzaju)el(wynikRaportu,'p','Biegi bez oznaczonego rodzaju · '+x.bezRodzaju+'. Liczą się do kilometrów, ale nie do odznak za rodzaj treningu.')
    if(x.tygodnie.length>1){
      const d=el(wynikRaportu,'details')
      el(d,'summary','Tydzień po tygodniu · '+x.tygodnie.length)
      for(const t of x.tygodnie){
        const l=el(d,'div','','linia'),g=Object.entries(GRUPY).filter(([k])=>t.grupy[k].ile).map(([k,n])=>n+' '+(t.grupy[k].metry?km(t.grupy[k].metry)+' · ':'')+czas(t.grupy[k].czas))
        el(l,'b',dzienPl(t.od)+' – '+dzienPl(t.do)+(t.pelny?'':' · niepełny'))
        el(l,'span',(g.join(' / ')||'brak treningów')+(t.plan.jednostek?' · plan '+t.plan.wykonane+' z '+t.plan.jednostek:''))
      }
    }
    el(wynikRaportu,'p','Kilometry biegowe mają wyłącznie biegi. Czasu różnych rodzajów nie sumujemy. „Brak danych” to trening bez powiązanego zapisu, a nie opuszczony.','sub')
  }
  przycisk(wiersz,'Pokaż raport',pokaz)
  if(document.documentElement.hasAttribute('data-beta')){
    przycisk(wiersz,'Drukuj albo zapisz PDF',()=>{drukuj('Raport treningów'+(ostatni?.podopieczny?' · '+ostatni.podopieczny:''),wynikRaportu)})
    przycisk(wiersz,'Pobierz tygodnie (CSV)',()=>{
      if(!ostatni?.tygodnie.length)return 'Brak tygodni w tym okresie.'
      pobierz('tygodnie-'+ostatni.tygodnie[0].od+'.csv',csv(NAGLOWKI.tygodnie,wierszeTygodni(ostatni.tygodnie)))
      return 'Pobrano tygodnie · '+ostatni.tygodnie.length+'.'
    })
  }
  await pokaz()
  return pokaz
}
