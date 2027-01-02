// „Co sądzisz o tym biegu?”: panel w szczegółach treningu. Liczy na urządzeniu, bez Wiesława, modelu i zapisu. Używa elementów ekranu, które dostaje od One.
// Przebieg wczytany raz zostaje w tej karcie przeglądarki przy swoim treningu. Gdy zmieni się konto, klub albo rola, znika.
import {calaAnaliza,kluczBiegu,poprzednikZ} from './calosc-biegu.mjs'
import {odpowiedzBiegu} from './odpowiedzi-biegu.mjs'
import {bezZdrowia,nowyKontekst,sprawdzKontekst} from './kontekst-biegu.mjs'
import {zegar} from './fakty-biegu.mjs'
export const PYTANIE='Co sądzisz o tym biegu?'
const ETYKIETY={hipoteza:'Przypuszczenie',brak:'Brak danych',uwaga:'Uwaga',granica:'Granica'},DNI=400,TRZYMAJ=4
const dodaj=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*864e5).toISOString().slice(0,10)
// ── Przebiegi tej karty ──
const trzymane=new Map
let wlasciciel=null
export function zapomnijPrzebiegi(){trzymane.clear();wlasciciel=null}
const znakKonta=k=>[k?.org,k?.konto,k?.rola].join('\u0001')
export async function trzymajPrzebieg(api,wpis,p){const z=znakKonta(await api('kontekst').catch(()=>null));if(z!==wlasciciel)zapomnijPrzebiegi();wlasciciel=z;const k=kluczBiegu(wpis);trzymane.delete(k);trzymane.set(k,p);if(trzymane.size>TRZYMAJ)trzymane.delete(trzymane.keys().next().value)}
export async function trzymanyPrzebieg(api,wpis){const z=znakKonta(await api('kontekst').catch(()=>null));if(z!==wlasciciel){zapomnijPrzebiegi();return null}return trzymane.get(kluczBiegu(wpis))??null}
// ── Dane z One ──
// Wpis z ekranu na postać, którą czyta silnik. Wpis bez godziny dostaje koniec swojego dnia, żeby plan z tego dnia był wcześniejszy.
export const zWpisu=w=>({dostawca:w.dostawca,id:w.id,wersja:w.rewizja??1,dzien:w.dzien,utc:w.utc??Date.parse(w.dzien+'T20:00:00Z'),grupa:w.grupa,metry:w.metry,czas:w.czas,...(w.ruch?{ruch:w.ruch}:{}),rodzaj:w.skad==='plan'?null:w.rodzaj??null,...(w.doWyjasnienia?{doWyjasnienia:true}:{}),...(w.szczegoly?{szczegoly:w.szczegoly}:{})})
// Dziennik stronami, najwyżej tyle, ile trzeba do porównania z rokiem temu.
export async function dziennikDo(api,zakres,dzien,dni=DNI){const l=[],granica=dodaj(dzien,-dni);let od=0,caly=false;for(let i=0;i<80;i++){const r=await api('treningi',{...zakres,...(od?{od}:{})});l.push(...r.wpisy);if(!r.dalej){caly=true;break}if(r.wpisy.at(-1)?.dzien<granica)break;od=r.dalej}return {wpisy:l.filter(w=>caly||w.dzien>=granica).map(zWpisu),od:caly?null:granica}}
// Jednostka planu tego biegu i jej wersje, każda ze swoimi odcinkami. Która obowiązywała w chwili biegu, rozstrzyga plan-biegu.mjs.
export function wersjeZPlanu(tydzien,w){
  const l=tydzien?.jednostki??[],moja=l.find(j=>j.wykonanie?.dostawca===w.dostawca&&j.wykonanie.id===w.id)??null
  if(!moja)return []
  const jedna=(j,kiedy)=>({wersja:j.wersja,kiedy,decyzja:j.decyzja??'zapis',data:j.data,typ:j.typ,metry:j.metry||null,sekundy:j.minuty?j.minuty*60:null,odcinki:j.odcinki??[],autor:j.autor??'trener'})
  return moja.historia?.length?moja.historia.map(h=>jedna(h,h.czas??0)):[jedna(moja,0)]
}
// Czy osoba, której dziennik jest otwarty, włączyła Wiesława (prywatne/wieslaw-sport.mjs). Bez prywatnego serwera i bez zgody odpowiedź brzmi „nie”.
const wlaczonyWieslaw=()=>{const k=globalThis.document?.documentElement?.dataset?.wieslaw;return k==='tak'}
// Trener czyta tę samą odpowiedź o cudzym biegu, więc zwroty do zawodnika zmieniają się w zdania o zawodniku. Liczb ta zamiana nie dotyka.
const DLA_TRENERA=[['Nie mam zgody na dane o tętnie, więc o nim nie mówię','Ta analiza nie pokazuje trenerowi tętna'],['na Twoim urządzeniu, z plików, które ma','na urządzeniu zawodnika'],['Nie znam Twoich stref tętna, a cudzych nie zakładam','Nie znam stref tętna zawodnika'],['nie znam Twoich stref tętna','nie znam stref tętna zawodnika'],['od Twoich zwykłych','od zwykłych biegów zawodnika'],['w Twoich biegach','w biegach zawodnika'],['od Twoich spokojnych','od spokojnych biegów zawodnika'],['Obowiązuje Twoja poprawka','Obowiązuje poprawka zawodnika']]
export const dlaTrenera=t=>DLA_TRENERA.reduce((x,[a,b])=>x.replaceAll(a,b),t)
// Pytania do stuknięcia. Zależą od treningu: w serii o powtórzenia, przy górkach o podbiegi, a o historię tylko wtedy, gdy jest dziennik.
const pytaniaDo=(a,{plik,api,trener})=>{
  const r=a.raport,s=!plik?[]:r.powtorzenia?[trener?'Jak wyglądały powtórzenia?':'Jak wyglądały moje powtórzenia?','Czy ostatnie powtórzenia były słabsze?','Jakie były przerwy?']:['Gdzie uciekło najwięcej czasu?','Jak wyglądała końcówka?',(r.trasa.podbiegi??[]).length?'Jak było na podbiegach?':trener?'Czy bieg był równy?':'Czy biegłem równo?']
  if(a.plan?.fakty?.length)s.push(trener?'Czy plan został wykonany?':'Czy wykonałem plan?');if(api)s.push(...(plik?['Co poszło lepiej niż poprzednio?']:[]),trener?'Czy są postępy?':'Czy robię postępy?');return s.slice(0,4)
}
// ── Ekran ──
// pokaz(moment,'mapa'?) zaznacza fragment na wykresie i mapie, odtworz(t) przesuwa powtórkę. Gdy ich nie ma, nie ma też przycisków.
// przebieg: gotowy, null albo funkcja, która poda go później. zDziennika=false: sam plik, bez wpisu, więc nie ma czego sprawdzać w dzienniku.
export function panelBiegu(cel,{el,przycisk,api,zakres={},osoba='ja'},{wpis,przebieg=null,pokaz=null,odtworz=null,plik=null,otwarty=false,zDziennika=true,dane={},znany=null}){
  const b=el(cel,'section'),w=zWpisu(wpis),naglowek=el(b,'div','','wiersz'),skrot=el(b,'div'),miejsce=el(b,'div')
  b.dataset.blok='co-sadzisz';skrot.dataset.blok='najwazniejsze';miejsce.setAttribute('aria-live','polite')
  let analiza=null,watek=null,ostatnie=null,dziennik=dane.dziennik??null,plan=dane.wersjePlanu??null,trwa=false
  // Trener (zakres.cel) widzi tylko to, co daje mu serwer. Zgoda na tętno jest osobna i ten ekran jej nie zna, więc z tętna nic tu dla niego nie liczymy.
  const trener=!!zakres.cel,tr=trener?dlaTrenera:t=>t,kto=trener?String(zakres.cel):osoba
  const odpowiedz=(a,pytanie)=>odpowiedzBiegu({...a,...(trener?bezZdrowia({raport:a.raport,plan:a.plan,historia:a.historia,watek}):{watek}),pytanie,zgody:{zdrowie:!trener}})
  const kontekst=nowyKontekst({osoba:kto,widz:osoba,wpis:w,zgody:{}})
  const podpowiedzi=a=>pytaniaDo(a,{plik:!!przebieg&&typeof przebieg!=='function',api,trener})
  async function policz(){
    if(typeof przebieg==='function')przebieg=await przebieg().catch(()=>null)
    if(api&&plan===null)plan=await api('tydzienPlanu',{...zakres,od:dodaj(w.dzien,-((new Date(w.dzien+'T00:00:00Z').getUTCDay()+6)%7))}).then(t=>wersjeZPlanu(t,w)).catch(()=>[])
    if(api&&dziennik===null){dziennik=await dziennikDo(api,zakres,w.dzien).catch(()=>null);analiza=null}
    if(!analiza)analiza=calaAnaliza({wpis:w,przebieg,wersjePlanu:plan??[],dziennik:dziennik?.wpisy??null,dziennikOd:dziennik?.od??null})
    return analiza
  }
  // Trening mógł się zmienić w innej karcie. Przed każdą odpowiedzią pytamy dziennik o ten jeden wpis.
  async function aktualny(){
    if(!api||!zDziennika)return null
    const r=await api('treningi',{...zakres,dostawca:wpis.dostawca,id:wpis.id}).catch(e=>e.message==='404'?{wpisy:[]}:trener&&e.message==='403'?{odmowa:true}:null)
    if(r?.odmowa){analiza=null;watek=null;dziennik=null;plan=null;skrot.replaceChildren();return 'Zawodnik nie udostępnia Ci już tych treningów.'}
    if(r===null)return 'Nie udało się sprawdzić dziennika. Spróbuj jeszcze raz.'
    const s=sprawdzKontekst(kontekst,{osoba:kto,widz:osoba,relacja:null,zgody:{},wpis:r.wpisy[0]?zWpisu(r.wpisy[0]):null});return s.wazny?null:s.zdanie+(s.powod==='wersja'?' Otwórz go ponownie.':'')
  }
  async function zapytaj(pytanie){
    if(trwa)return
    trwa=true;ostatnie=pytanie;miejsce.replaceChildren();el(miejsce,'p','Liczę…')
    try{
      const stare=await aktualny()
      if(!b.isConnected)return
      if(stare){miejsce.replaceChildren();return void el(miejsce,'p',stare,'uwaga')}
      const a=await policz();let o=odpowiedz(a,pytanie)
      // „Co poszło lepiej niż poprzednio”: plik poprzedniego biegu otwieramy dopiero przy tym pytaniu i tylko wtedy, gdy jest na tym urządzeniu.
      if(!trener&&o?.temat==='lepiej'&&!a.poprzednik&&a.historia?.poprzedni&&api){const pop=a.historia.poprzedni.wpis,p=await (znany??(x=>trzymanyPrzebieg(api,x)))(pop).catch(()=>null);if(p){a.poprzednik=poprzednikZ(pop,p);o=odpowiedz(a,pytanie)}}
      if(b.isConnected)rysuj(pytanie,o,a)
    }finally{trwa=false}
  }
  function rysuj(pytanie,o,a){
    miejsce.replaceChildren();skrot.querySelector?.('[data-podpowiedzi]')?.remove()
    el(miejsce,'h4',pytanie)
    if(!o)el(miejsce,'p','Nie wiem, o co pytasz w tym biegu. Zapytaj o tempo, tętno, kilometr, powtórzenia, plan, trasę albo wcześniejsze biegi.').dataset.czesc='brak'
    else{
      watek=o.watek
      for(const c of o.czesci){const p=el(miejsce,'p');p.dataset.czesc=c.rodzaj;if(ETYKIETY[c.rodzaj])el(p,'b',ETYKIETY[c.rodzaj]+': ');el(p,'span',tr(c.tekst))}
      const mom=o.momenty.slice(0,3)
      for(const m of mom){
        const r=el(miejsce,'div','','wiersz');r.dataset.moment=m.id
        el(r,'span',zegar(m.odS)+' – '+zegar(m.doS))
        if(pokaz&&m.dzialania.wykres)przycisk(r,'Pokaż na wykresie',async()=>{await pokaz(m)})
        if(pokaz&&m.dzialania.mapa)przycisk(r,'Pokaż na mapie',async()=>{await pokaz(m,'mapa')})
        if(odtworz&&m.dzialania.powtorka)przycisk(r,'Odtwórz ten fragment',async()=>{await odtworz(m.dzialania.powtorka.od)})
      }
      const f=o.fakty.filter(x=>x.wartosc!==null)
      if(f.length){const d=el(miejsce,'details','','sig-tabela');el(d,'summary','Skąd te liczby · '+f.length);const u=el(d,'ul');for(const x of f)el(u,'li',tr(x.nazwa+': '+x.zapis+'. Źródło: '+x.zrodlo+'. Sposób: '+x.metoda+'.'+(x.jakosc==='dobra'?'':' Jakość: '+x.jakosc+'.')))}
      if(!przebieg&&['najszybszy','najwolniejszy','kilometr','strata','ciagle','po-podbiegu','zakres','koncowka','poczatek','zwolnienie','rowno','powt','gory','powrot','tetno','kadencja','ogolne'].some(t=>o.temat.startsWith(t))){el(miejsce,'p',trener?'Kilometry i powtórzenia są w pliku z zegarka. Plik zostaje u zawodnika. Gdy Ci go przekaże, otworzysz go na górze tego dziennika.':'Kilometry, tętno, wykresy i mapa są w pliku z zegarka.','sub');if(plik)przycisk(miejsce,'Otwórz plik tego biegu',plik)}
    }
    const r=el(miejsce,'div','','wiersz'),s=podpowiedzi(a)
    for(const q of s)if(q!==pytanie)przycisk(r,q,()=>zapytaj(q))
    const f=el(miejsce,'div','','wiersz'),pole=Object.assign(el(el(f,'label','Zapytaj o ten bieg'),'input'),{type:'text',maxLength:200,autocomplete:'off'})
    const wyslij=()=>{if(pole.value.trim())return zapytaj(pole.value.trim())}
    pole.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();wyslij()}}
    przycisk(f,'Zapytaj',wyslij)
  }
  przycisk(naglowek,PYTANIE,()=>zapytaj(PYTANIE),'glowny')
  // Opcjonalny Wiesław na prywatnym serwerze. Przycisk jest tylko u osoby, która go włączyła, i tylko przy jej własnym zapisanym biegu.
  if(zDziennika&&api&&!zakres.cel&&w.grupa==='bieg'&&wlaczonyWieslaw())przycisk(naglowek,'Zapytaj Wiesława o ten bieg',async()=>{
    document.dispatchEvent(new CustomEvent('one-wieslaw-pytanie',{detail:{wpis,pokaz,odtworz,plik:async()=>typeof przebieg==='function'?przebieg():przebieg??trzymanyPrzebieg(api,wpis)}}))
  })
  // Po otwarciu pliku najważniejsze liczby są od razu, bez pytania i bez serwera. Liczymy je po narysowaniu ekranu.
  let kolejny=0
  function pokazSkrot(){
    const nr=++kolejny;skrot.replaceChildren();if(!przebieg||typeof przebieg==='function')return
    setTimeout(()=>{
      if(!b.isConnected||nr!==kolejny)return
      let o,a;try{a=calaAnaliza({wpis:w,przebieg});o=odpowiedz(a,'Najważniejsze')}catch{return}
      const l=o.czesci.filter(c=>c.rodzaj!=='brak'&&c.rodzaj!=='granica').slice(0,5);if(!l.length)return
      el(el(skrot,'p'),'b','Najważniejsze z tego biegu')
      for(const c of l)el(skrot,'p',(ETYKIETY[c.rodzaj]?ETYKIETY[c.rodzaj]+': ':'')+tr(c.tekst)).dataset.czesc=c.rodzaj
      if(!ostatnie){const r=el(skrot,'div','','wiersz');r.dataset.podpowiedzi='';for(const q of podpowiedzi(a))przycisk(r,q,()=>zapytaj(q))}
    },0)
  }
  pokazSkrot()
  const gotowe=otwarty?zapytaj(PYTANIE):null
  // Plik wczytany później: ten sam panel liczy od nowa i odpowiada jeszcze raz na ostatnie pytanie.
  const ustawPrzebieg=p=>{przebieg=p;analiza=null;pokazSkrot();return ostatnie?zapytaj(ostatnie):null}
  return {zapytaj,ustawPrzebieg,gotowe,element:b}
}
