// Rozmowa wieloturowa o liczbach (Sports Brain II). Kontrakt narzędzi dla pytań, które odnoszą się do wcześniejszych obliczeń:
// „a gdybym pobiegł trochę wolniej?”, „co muszę poprawić?”, „dlaczego dziś spokojnie?”, „a ile to wychodzi na kilometr?”, „a na stadionie?”,
// „pomyliłem się, chodziło mi o zeszły tydzień”, „porównaj z moim poprzednim startem”, „czy realizuję plan trenera?”.
// Rejestr obliczeń nie jest pamięcią rozmowy (ta należy do Cloud III): to zwykła wartość JSON, którą wołający podaje i odbiera. Każde obliczenie
// dostaje numer (o1, o2…), więc odwołanie i korekta są jednoznaczne. Żadna funkcja nie zmienia planu ani dziennika i żadna nie zgaduje: gdy brakuje
// liczby, okresu albo celu, wynikiem jest pytanie; gdy One czegoś nie przechowuje (zamiar trenera), wynik mówi to wprost.
import {wywolaj,dopowiedz,L,pusta,watekZ,metryZ,sekundyZ,KONTRAKT_WATKU,FUNKCJE} from './kalkulator.mjs'
import {aktywne,srodowisko,dodaj,dni} from './dziennik.mjs'
import {granice} from './statystyki.mjs'
import {metryTreningu,czasTreningu,zPlanu} from '../rodzaje.mjs'
import {OKRAZENIE,czasSlowem,dystansSlowem,portWzorcowy} from './jednostki.mjs'
import {odpowiedzTekstem} from './one-button.mjs'
import {NARZEDZIA_SEZONU as N_SEZ,KOD_SEZONU as K_SEZ} from './sezon.mjs'
import {NARZEDZIA_LAT,KOD_LAT,okresLatZeSlow,skalaZeSlow} from './lata.mjs'
const NARZEDZIA_SEZONU=[...N_SEZ,...NARZEDZIA_LAT],KOD_SEZONU={...K_SEZ,...KOD_LAT}
export const KONTRAKT_ROZMOWY='biegamy-rozmowa-sportowa-v1',KONTRAKT_REJESTRU='biegamy-rejestr-obliczen-v1',POJEMNOSC=8
const kopia=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x)),z3=n=>Math.round(n*1000)/1000,lp=(n,m)=>n.toLocaleString('pl-PL',{maximumFractionDigits:m})
const DANE=new Set(FUNKCJE.filter(f=>f.dane).map(f=>f.nazwa)),Z_DANYCH=new Set(['porownaj_start','plan_trenera','dlaczego',...NARZEDZIA_SEZONU.map(f=>f.nazwa)])

// ── Rejestr obliczeń ──
export const nowyRejestr=()=>({kontrakt:KONTRAKT_REJESTRU,nastepny:1,wpisy:[],oczekuje:null})
// Obliczeniem jest wynik z liczbami. Pytanie zwrotne nie dostaje numeru: zostaje w polu oczekuje, żeby odpowiedź na nie trafiła we właściwe miejsce.
// zakres mówi, skąd są liczby: 'pytanie' (osoba podała je sama) albo 'sport' (plan i dziennik z One, objęte zgodą na dane sportowe).
export function zapiszObliczenie(rejestr,wynik,{zastepuje=null,wariantDo=null,pochodneOd=null,zakres=null}={}){
  const r=kopia(rejestr?.kontrakt===KONTRAKT_REJESTRU?rejestr:nowyRejestr())
  if(!['policzone','czesciowe','sprzeczne'].includes(wynik.stan)){r.oczekuje=wynik.stan==='dopytaj'&&wynik.pytanie?{funkcja:wynik.funkcja,pytanie:kopia(wynik.pytanie),watek:kopia(wynik.watek??null)}:null;return {rejestr:r,id:null}}
  const id='o'+r.nastepny++
  if(zastepuje){const s=r.wpisy.find(x=>x.id===zastepuje);if(s){s.wazne=false;s.zastapione=id}}
  // Zakres dziedziczy się: przeliczenie, wariant i korekta obliczenia z danych sportowych też są danymi sportowymi (XXIII-02).
  const zrodlowe=[zastepuje,wariantDo,pochodneOd].filter(Boolean).map(x=>r.wpisy.find(w=>w.id===x)).filter(Boolean)
  r.wpisy.push({id,funkcja:wynik.funkcja,stan:wynik.stan,zakres:zakres??wynik.zakres??(DANE.has(wynik.funkcja)||Z_DANYCH.has(wynik.funkcja)||wynik.zDanych||zrodlowe.some(w=>w.zakres==='sport')?'sport':'pytanie'),wazne:true,...(zastepuje?{zastepuje}:{}),...(wariantDo?{wariantDo}:{}),...(pochodneOd?{pochodneOd}:{}),
    argumenty:kopia(wynik.watek?.argumenty??null),liczby:(wynik.liczby??[]).filter(l=>l.wartosc!==null).map(l=>({nazwa:l.nazwa,wartosc:l.wartosc,jednostka:l.jednostka,zapis:l.zapis})),watek:kopia(wynik.watek??null)})
  r.oczekuje=null
  // Gdy rejestr jest pełny, najpierw wypadają obliczenia poprawione, potem przeliczenia i warianty, na końcu najstarsze wyniki.
  while(r.wpisy.length>POJEMNOSC){const i=[x=>!x.wazne,x=>x.pochodneOd||x.wariantDo,()=>true].map(f=>r.wpisy.slice(0,-1).findIndex(f)).find(i=>i>=0);r.wpisy.splice(i,1)}
  return {rejestr:r,id}
}
// Odwołanie: numer obliczenia albo słowo. 'ostatnie' to ostatnie ważne obliczenie, które nie jest wariantem „co gdyby” ani przeliczeniem innego obliczenia
// (na kilometr, na stadionie, do celu): warianty i przeliczenia liczy się zawsze od wyniku, nigdy jedno od drugiego. Obliczenie poprawione prowadzi do tego, które je zastąpiło, i wynik to mówi.
export function wskaz(rejestr,ktore='ostatnie'){
  const l=rejestr?.wpisy??[]
  if(ktore==='ostatnie'||ktore==='poprzednie'){
    const p=l.filter(x=>x.wazne&&!x.wariantDo&&!x.pochodneOd),e=ktore==='ostatnie'?p.at(-1):p.at(-2)
    return e?{wpis:e,uwagi:[]}:{blad:l.length?'nie ma '+(ktore==='ostatnie'?'ważnego':'wcześniejszego')+' obliczenia, do którego można się odnieść':'w tej rozmowie nie było jeszcze obliczenia'}
  }
  if(ktore==='wariant'){const e=l.filter(x=>x.wazne&&x.wariantDo).at(-1);return e?{wpis:e,uwagi:[]}:{blad:'w tej rozmowie nie było wariantu „co gdyby”'}}
  let e=l.find(x=>x.id===ktore);const uwagi=[]
  if(!e)return {blad:/^o\d+$/.test(String(ktore))&&+String(ktore).slice(1)<(rejestr?.nastepny??1)?'obliczenie '+ktore+' wypadło z rejestru (mieści '+POJEMNOSC+' ostatnich); potrzebne pełne pytanie':'nie ma obliczenia „'+ktore+'”'}
  while(e&&!e.wazne&&e.zastapione){const n=l.find(x=>x.id===e.zastapione);if(!n)break;uwagi.push('obliczenie '+e.id+' zostało poprawione; użyto '+n.id);e=n}
  return {wpis:e,uwagi}
}
const liczba=(e,...nazwy)=>{for(const n of nazwy){const x=e.liczby.find(l=>l.nazwa===n);if(x)return x}return null}
const zArg=(e,pole,f)=>{try{return e.argumenty?.[pole]!==undefined?f(e.argumenty[pole]):null}catch{return null}}
// Dystans, czas i tempo obliczenia: najpierw dokładna liczba wyniku, potem argument, z którym je wywołano.
export function wielkosci(e){
  const metry=liczba(e,'dystans')?.wartosc??zArg(e,'dystans',d=>metryZ(d).metry)??liczba(e,'dystans odcinków')?.wartosc??null
  const sekundy=liczba(e,'czas','czas końcowy','czas całości','czas odcinków')?.wartosc??zArg(e,'czas',c=>sekundyZ(c).sekundy)??null
  const tempo=liczba(e,'tempo','tempo średnie','tempo całkowite','tempo z dystansu i czasu')?.wartosc??(metry&&sekundy?sekundy*1000/metry:null)
  return {metry,sekundy,tempo:tempo===null?null:z3(tempo),odcinki:!!liczba(e,'czas odcinków')}
}
const dopytaj=(funkcja,co,opis,reszta={})=>pusta(funkcja,'dopytaj',{pytanie:{co,opis,...reszta}})
const odniesienie=(w,e,uwagi=[])=>({...w,odniesienie:{obliczenie:e.id,funkcja:e.funkcja},uwagi:[...(w.uwagi??[]),...uwagi]})

// ── Okres ze słów. Granice liczy One (statystyki.mjs: granice); tu jest tylko wybór dnia odniesienia. ──
export function okresZeSlow(tekst,dzis){
  const t=String(tekst).toLowerCase(),tydz=granice('tydzien',dzis),mies=granice('miesiac',dzis),n=/ostatni(?:e|ch)?\s+(\d{1,3})\s+dni/.exec(t)
  if(n)return {od:dodaj(dzis,1-+n[1]),do:dzis,nazwa:'ostatnie '+n[1]+' dni'}
  if(/(zeszł|poprzedni|ubiegł|ostatni)\w*\s+tydzie|tydzień temu|w zeszłym tygodniu/.test(t)){const g=granice('tydzien',dodaj(tydz[0],-1));return {od:g[0],do:g[1],nazwa:'poprzedni tydzień'}}
  if(/(zeszł|poprzedni|ubiegł|ostatni)\w*\s+miesi/.test(t)){const g=granice('miesiac',dodaj(mies[0],-1));return {od:g[0],do:g[1],nazwa:'poprzedni miesiąc'}}
  if(/(t(en|ym)|bieżąc\w+|obecn\w+)\s+tygod|tym tygodniu/.test(t))return {od:tydz[0],do:tydz[1],nazwa:'bieżący tydzień'}
  if(/(t(en|ym)|bieżąc\w+|obecn\w+)\s+miesi/.test(t))return {od:mies[0],do:mies[1],nazwa:'bieżący miesiąc'}
  if(/przedwczoraj/.test(t))return {od:dodaj(dzis,-2),do:dodaj(dzis,-2),nazwa:'przedwczoraj'}
  if(/wczoraj/.test(t))return {od:dodaj(dzis,-1),do:dodaj(dzis,-1),nazwa:'wczoraj'}
  if(/dzi(ś|siaj)/.test(t))return {od:dzis,do:dzis,nazwa:'dziś'}
  return null
}

// ── Narzędzia ──
const PROPOZYCJE_TEMPA=[5,10,15]
// Tylko rodzaje, których nazwa rozstrzyga. Bieg długi, fartlek i trening mieszany nie są ani „spokojne”, ani „mocne”: narzędzie tego nie ocenia.
const SPOKOJNE=new Set(['Spokojny','Regeneracja','Dzień wolny']),MOCNE=new Set(['Tempo','Interwały','Rytmy','Podbiegi','Progresja','Start'])
const KOD={
  // „A ile to wychodzi na kilometr?”: tempo z dokładnych liczb wskazanego obliczenia. Dla interwałów to tempo odcinków, bez przerw.
  na_kilometr(a,{rejestr,port}){
    const s=wskaz(rejestr,a.obliczenie);if(s.blad)return dopytaj('na_kilometr','brak obliczenia',s.blad)
    const e=s.wpis,w=wielkosci(e)
    if(w.tempo===null)return dopytaj('na_kilometr','brak dystansu','obliczenie '+e.id+' ('+e.funkcja+') nie ma dystansu i czasu ani tempa: nie da się podać tempa na kilometr',{pole:'dystans'})
    const r=wywolaj('przelicz',{tempo:{wartosc:w.tempo,jednostka:'s/km'}},{port})
    const ruch=liczba(e,'tempo w ruchu'),calk=liczba(e,'tempo całkowite')
    return odniesienie({...r,funkcja:'na_kilometr',zalozenia:[...r.zalozenia,...(w.odcinki?['tempo dotyczy samych odcinków: przerwy nie są wliczone']:[])]},e,[...s.uwagi,...(ruch&&calk?['obliczenie '+e.id+' ma dwa tempa: podano tempo z czasu całkowitego ('+calk.zapis+'); tempo w ruchu to '+ruch.zapis]:[])])
  },
  // „A na stadionie?”: okrążenia i czas okrążenia z dystansu i tempa wskazanego obliczenia. Bez dystansu jest tylko czas okrążenia.
  na_stadionie(a,{rejestr,port}){
    const s=wskaz(rejestr,a.obliczenie);if(s.blad)return dopytaj('na_stadionie','brak obliczenia',s.blad)
    const e=s.wpis,w=wielkosci(e),okr=a.okrazenie??OKRAZENIE,tor='okrążenie '+okr+' m to pierwszy tor mierzony 30 cm od krawężnika; na dalszych torach okrążenie jest dłuższe'
    if(w.tempo===null)return dopytaj('na_stadionie','brak dystansu','obliczenie '+e.id+' ('+e.funkcja+') nie ma dystansu i czasu ani tempa: nie da się przeliczyć go na okrążenia',{pole:'dystans'})
    if(w.metry===null||w.odcinki){
      const r=wywolaj('przelicz',{tempo:{wartosc:w.tempo,jednostka:'s/km'}},{port}),t=w.tempo*okr/1000
      return odniesienie({...r,funkcja:'na_stadionie',liczby:[L('czas okrążenia',t,'s','tempo × długość okrążenia ('+okr+' m)'),...r.liczby.filter(l=>l.nazwa==='tempo')],zalozenia:[tor,w.odcinki?'czas okrążenia dotyczy tempa odcinków; liczba okrążeń zależy od rozpisu':'obliczenie nie ma dystansu: jest czas okrążenia, liczby okrążeń nie ma']},e,s.uwagi)
    }
    const r=wywolaj('okrazenia',{dystans:{wartosc:w.metry,jednostka:'m'},...(w.sekundy!==null?{czas:{sekundy:w.sekundy}}:{tempo:{wartosc:w.tempo,jednostka:'s/km'}}),...(a.okrazenie?{okrazenie:a.okrazenie}:{})},{port})
    return odniesienie({...r,funkcja:'na_stadionie',zalozenia:[...r.zalozenia,tor]},e,[...s.uwagi,...(e.funkcja==='statystyki'?['obliczenie '+e.id+' to suma okresu: okrążenia dotyczą całego dystansu okresu, nie jednego biegu']:[])])
  },
  // „A gdybym pobiegł trochę wolniej?”: wariant liczony od wyniku. „Trochę” nie jest liczbą: wynikiem jest pytanie, a obok niego trzy policzone
  // przykłady, żeby model mógł pokazać skalę, nie udając, że zna zamiar osoby.
  co_gdyby(a,{rejestr,port}){
    const s=wskaz(rejestr,a.obliczenie);if(s.blad)return dopytaj('co_gdyby','brak obliczenia',s.blad)
    if(KOD_SEZONU[s.wpis.funkcja])return odniesienie(dopytaj('co_gdyby','wariant','obliczenie '+s.wpis.id+' dotyczy sezonu: warianty sezonu liczy narzędzie sezon_gdyby (wykonane, czestosc albo skrocenie)',{propozycje:['sezon_gdyby: wykonane','sezon_gdyby: czestosc','sezon_gdyby: skrocenie']}),s.wpis,s.uwagi)
    const e=s.wpis,wielkosc=a.wielkosc??'tempo',plus=['wolniej','dluzej','dalej'].includes(a.kierunek)?1:-1,pole={tempo:'oSekundNaKm',czas:'oSekund',dystans:'oMetrow'}[wielkosc]
    if(!pole||!['wolniej','szybciej','dluzej','krocej','dalej','blizej'].includes(a.kierunek))return pusta('co_gdyby','błąd wywołania',{pytanie:{co:'argumenty',opis:'wielkosc: tempo, czas albo dystans; kierunek: wolniej, szybciej, dluzej, krocej, dalej, blizej'}})
    const licz=z=>dopowiedz(e.watek,{wzgledne:{[wielkosc]:z}},{port}),o=a.o??null
    const zmiana=o&&typeof o==='object'?(typeof o.procent==='number'?{oProcent:plus*Math.abs(o.procent)}:typeof o.wartosc==='number'?{[pole]:plus*Math.abs(o.wartosc)}:null):null
    if(!zmiana){
      const przyklady=wielkosc==='tempo'?PROPOZYCJE_TEMPA.map(x=>{const w=licz({oSekundNaKm:plus*x});return w.stan==='policzone'?{zmiana:(plus>0?'+':'−')+x+' s/km',liczby:w.liczby.filter(l=>l.wartosc!==null).slice(0,3).map(l=>({nazwa:l.nazwa,wartosc:l.wartosc,jednostka:l.jednostka,zapis:l.zapis})),roznice:(w.coGdyby?.porownanie??[]).map(p=>({nazwa:p.nazwa,zapisRoznicy:p.zapisRoznicy}))}:null}).filter(Boolean):[]
      return odniesienie(dopytaj('co_gdyby','o ile','„'+(a.slowo??a.kierunek)+'” nie jest liczbą: o ile '+a.kierunek+'? Poniżej trzy przykłady policzone od wyniku '+e.id+'; żaden nie jest odpowiedzią osoby',{pole:'o',propozycje:PROPOZYCJE_TEMPA.map(x=>x+' s/km'),przyklady}),e,s.uwagi)
    }
    const w=licz(zmiana)
    return odniesienie({...w,funkcja:w.stan==='policzone'?w.funkcja:'co_gdyby',wariant:true},e,[...s.uwagi,...(a.bezJednostki&&wielkosc==='tempo'?['liczba bez jednostki: przyjęto sekundy na kilometr']:[])])
  },
  // Korekta: „pomyliłem się, chodziło mi o zeszły tydzień”, „nie, 47:40”. Poprzednie obliczenie przestaje być ważne, nowe dostaje własny numer.
  popraw(a,{rejestr,dane,port,odbiorca,zgody}){
    const s=wskaz(rejestr,a.obliczenie);if(s.blad)return dopytaj('popraw','brak obliczenia',s.blad)
    const e=s.wpis,zmiany={...(a.zmiany??{})},usun=[...(a.usun??[])]
    if(KOD_SEZONU[e.funkcja]){
      const ma=Object.hasOwn(NARZEDZIA_SEZONU.find(x=>x.nazwa===e.funkcja).wejscie.properties,'od'),stare=e.argumenty??{}
      if(a.okres!==undefined&&KOD_LAT[e.funkcja]){
        const slowa=typeof a.okres==='string',o=slowa?okresLatZeSlow(a.okres,dane?.dzis??''):a.okres,nie=t=>odniesienie(dopytaj('popraw','okres',t,{pole:'okres'}),e,s.uwagi)
        if(e.funkcja==='okres_podsumowanie'){if(!o)return nie('nie rozpoznaję okresu: podaj rok, sezon, tydzień, miesiąc, ostatnie N dni albo daty od i do');zmiany.okres=o}
        else if(e.funkcja==='lata_wolniej'){const n=o?.rodzaj==='ostatnie'?o.dni:o?.rodzaj==='miesiac'?30:o?.rodzaj==='tydzien'?7:null;if(!n)return nie('to porównanie liczy się w dniach: podaj liczbę dni od 7 do 180, tydzień albo miesiąc');zmiany.dni=n}
        else if(['lata_rekord','lata_postep'].includes(e.funkcja))return nie('obliczenie '+e.id+' ('+e.funkcja+') nie ma okresu do poprawienia'+(e.funkcja==='lata_rekord'?': można poprawić datę startu (zmiany.start)':''))
        else{const sk=slowa?skalaZeSlow(a.okres):null;if(!sk)return nie('to porównanie ma trzy skale: rok kalendarzowy, sezon od 1 listopada albo ostatnie 365 dni');zmiany.skala=sk}
      }
      if(a.okres!==undefined&&!KOD_LAT[e.funkcja]){
        if(e.funkcja==='sezon_zmiana'){
          const o=typeof a.okres==='string'?okresZeSlow(a.okres,dane?.dzis):a.okres
          if(!o?.od||!o?.do)return odniesienie(dopytaj('popraw','okres','nie rozpoznaję okresu: podaj daty od i do albo: poprzedni tydzień, poprzedni miesiąc, ostatnie N dni',{pole:'okres'}),e,s.uwagi)
          const w=KOD_SEZONU.sezon_zmiana({b:{od:o.od,do:o.do}},{dane,odbiorca,zgody})
          return odniesienie({...w,poprawia:e.id,uwagi:[...w.uwagi,'poprawiony okres ('+o.od+' – '+o.do+') porównano z okresem tej samej długości bezpośrednio przed nim'],korekta:{pola:['b'],bylo:{b:stare.b??null},jest:{b:{od:o.od,do:o.do}},poprzedniWynikNiewazny:['policzone','czesciowe'].includes(w.stan),porownanie:[]}},e,s.uwagi)
        }
        if(!ma)return odniesienie(dopytaj('popraw','brak okresu',e.funkcja==='sezon_zmiana'?'obliczenie '+e.id+' porównuje dwa okresy: podaj, który poprawić (zmiany.a albo zmiany.b z datami od i do)':'obliczenie '+e.id+' ('+e.funkcja+') nie dotyczy okresu: można poprawić datę startu (zmiany.start)'),e,s.uwagi)
        const o=typeof a.okres==='string'?okresZeSlow(a.okres,dane?.dzis):a.okres
        if(!o||!/^\d{4}-\d{2}-\d{2}$/.test(o.od??'')||!/^\d{4}-\d{2}-\d{2}$/.test(o.do??''))return odniesienie(dopytaj('popraw','okres','nie rozpoznaję okresu: podaj daty od i do albo: poprzedni tydzień, bieżący tydzień, poprzedni miesiąc, ostatnie N dni',{pole:'okres'}),e,s.uwagi)
        zmiany.od=o.od;zmiany.do=o.do
      }
      if(!Object.keys(zmiany).length)return odniesienie(dopytaj('popraw','co poprawić','nie podano, co było pomyłką: okres, data startu albo liczba'),e,s.uwagi)
      const nowe={...stare,...zmiany};for(const k of usun)delete nowe[k]
      const w=KOD_SEZONU[e.funkcja](nowe,{dane,odbiorca,zgody})
      return odniesienie({...w,poprawia:e.id,korekta:{pola:Object.keys(zmiany),bylo:Object.fromEntries(Object.keys(zmiany).map(k=>[k,stare[k]??null])),jest:kopia(zmiany),poprzedniWynikNiewazny:['policzone','czesciowe'].includes(w.stan),porownanie:[]}},e,s.uwagi)
    }
    if(a.okres!==undefined&&['dlaczego','wyjasnij_jednostke'].includes(e.funkcja)){
      const o=typeof a.okres==='string'?okresZeSlow(a.okres,dane?.dzis):a.okres
      if(!o||o.od!==o.do)return odniesienie(dopytaj('popraw','dzień','obliczenie '+e.id+' dotyczy jednego dnia: podaj dzień (wczoraj, przedwczoraj, dziś albo datę), nie okres',{pole:'okres'}),e,s.uwagi)
      const w=KOD.dlaczego({...(e.argumenty??{}),dzien:o.od},{dane})
      return odniesienie({...w,poprawia:e.id,korekta:{pola:['dzien'],bylo:{dzien:e.argumenty?.dzien??dane?.dzis??null},jest:{dzien:o.od},poprzedniWynikNiewazny:['policzone','czesciowe'].includes(w.stan),porownanie:[]}},e,s.uwagi)
    }
    if(a.okres!==undefined){
      const f=FUNKCJE.find(x=>x.nazwa===e.funkcja)??(e.funkcja==='plan_trenera'?{wejscie:{properties:{od:1,do:1}}}:null)
      if(!f||!Object.hasOwn(f.wejscie.properties,'od'))return odniesienie(dopytaj('popraw','brak okresu','obliczenie '+e.id+' ('+e.funkcja+') nie dotyczy okresu: nie ma w nim czego przesunąć na inny tydzień'),e,s.uwagi)
      const o=typeof a.okres==='string'?okresZeSlow(a.okres,dane?.dzis):a.okres
      if(!o||!/^\d{4}-\d{2}-\d{2}$/.test(o.od??'')||!/^\d{4}-\d{2}-\d{2}$/.test(o.do??''))return odniesienie(dopytaj('popraw','okres','nie rozpoznaję okresu „'+String(typeof a.okres==='string'?a.okres:JSON.stringify(a.okres)).slice(0,60)+'”: podaj daty od i do albo: poprzedni tydzień, bieżący tydzień, poprzedni miesiąc, ostatnie N dni',{pole:'okres'}),e,s.uwagi)
      zmiany.od=o.od;zmiany.do=o.do;usun.push('skala')
    }
    if(!Object.keys(zmiany).length)return odniesienie(dopytaj('popraw','co poprawić','nie podano, która liczba albo który okres był pomyłką'),e,s.uwagi)
    const w=e.funkcja==='plan_trenera'?(x=>({...x,korekta:{pola:Object.keys(zmiany),bylo:{od:e.argumenty?.od??null,do:e.argumenty?.do??null},jest:kopia(zmiany),poprzedniWynikNiewazny:['policzone','czesciowe'].includes(x.stan),porownanie:[]}}))(KOD.plan_trenera({...(e.argumenty??{}),skala:undefined,...zmiany},{dane}))
      :dopowiedz(e.watek,{zmiany,usun,korekta:true},{dane,port})
    return odniesienie({...w,poprawia:e.id},e,s.uwagi)
  },
  // „Co muszę poprawić?”: różnica między wynikiem a celem, w liczbach. Bez celu jest pytanie, względem czego. Narzędzie nie doradza treningu.
  do_celu(a,{rejestr,dane,port}){
    let teraz=null,skad=null,e=null,uwagi=[]
    if(a.wynik!==undefined){const d=metryZ(a.wynik.dystans,'wynik.dystans'),c=sekundyZ(a.wynik.czas,'wynik.czas');teraz={metry:d.metry,sekundy:c.sekundy};skad='liczby podane w pytaniu'}
    else if(rejestr?.wpisy?.length&&a.obliczenie!==null){const s=wskaz(rejestr,a.obliczenie);if(!s.blad){const w=wielkosci(s.wpis);if(w.metry&&w.sekundy&&!w.odcinki){teraz={metry:w.metry,sekundy:w.sekundy};skad='obliczenie '+s.wpis.id;e=s.wpis;uwagi=s.uwagi}}}
    if(a.cel===undefined||a.cel===null||a.cel.czas===undefined)return (w=>e?odniesienie(w,e,uwagi):w)(dopytaj('do_celu','względem czego','„poprawić” wymaga punktu odniesienia: względem jakiego celu? Narzędzie nie zna zamiarów osoby ani trenera',{pole:'cel',propozycje:['czas docelowy na dystansie (cel.czas)','plan z One: funkcje plan_wykonanie albo plan_trenera','poprzedni start: funkcja porownaj_start']}))
    const celS=sekundyZ(a.cel.czas,'cel.czas').sekundy,celM=a.cel.dystans!==undefined?metryZ(a.cel.dystans,'cel.dystans').metry:teraz?.metry??null
    if(celM===null)return dopytaj('do_celu','brak dystansu','cel ma czas, ale nie ma dystansu, a w rozmowie nie ma wyniku, z którego można go wziąć',{pole:'cel.dystans'})
    if(!teraz&&dane){
      const {wpisy}=aktywne(dane.zapisy??[]),k=wpisy.filter(w=>w.grupa==='bieg'&&w.dzien<=dane.dzis&&metryTreningu(w)!==null&&czasTreningu(w)!==null&&w.metry>=celM*.999&&w.metry<=celM*1.02&&dni(w.dzien,dane.dzis)<=183).sort((x,y)=>x.czas/x.metry-y.czas/y.metry)[0]
      if(k){teraz={metry:k.metry,sekundy:k.czas};skad='dziennik One: najszybszy bieg na tym dystansie z ostatnich 183 dni, '+k.dzien}
    }
    if(!teraz)return dopytaj('do_celu','brak wyniku','nie ma wyniku, który można porównać z celem: podaj swój czas na tym dystansie',{pole:'wynik'})
    const tT=teraz.sekundy*1000/teraz.metry,tC=celS*1000/celM,tenSam=Math.abs(teraz.metry-celM)<=celM*.02,zr={zrodlo:skad},zc={zrodlo:'cel podany w pytaniu'}
    return (w=>e?odniesienie(w,e,uwagi):w)({...pusta('do_celu','policzone'),wejscie:{teraz,cel:{metry:celM,sekundy:celS},tenSamDystans:tenSam},zDanych:skad.startsWith('dziennik'),
      liczby:[L('tempo teraz',tT,'s/km','czas ÷ dystans wyniku',zr),L('tempo na cel',tC,'s/km','czas celu ÷ dystans celu',zc),{...L('różnica tempa',tT-tC,'s/km','tempo teraz − tempo na cel; dodatnia: trzeba biec szybciej'),zapis:(tT>tC?'':'−')+lp(Math.abs(z3(tT-tC)),1)+' s/km'},
        L('różnica na okrążeniu 400 m',Math.abs(tT-tC)*.4,'s','różnica tempa × 0,4 km'),...(tenSam?[L('różnica czasu',Math.abs(teraz.sekundy-celS),'s','czas wyniku − czas celu'),L('różnica w procentach',100*Math.abs(teraz.sekundy-celS)/teraz.sekundy,'%','różnica czasu ÷ czas wyniku')]:[])],
      kierunek:tT>tC?'do celu brakuje':tT<tC?'wynik jest lepszy od celu':'wynik równy celowi',
      zalozenia:['to różnica liczbowa między wynikiem a celem: narzędzie nie mówi, jak trenować ani czy cel jest osiągalny',...(tenSam?[]:['wynik i cel są na różnych dystansach: porównane jest tylko tempo na kilometr, a utrzymanie tempa na dłuższym dystansie nie jest założone'])],watek:watekZ('do_celu',a,'policzone',[],null)})
  },
  // „Porównaj z moim poprzednim startem”: dwa ostatnie starty na tym samym dystansie albo wynik z rozmowy wobec ostatniego startu na tym dystansie.
  porownaj_start(a,{rejestr,dane}){
    if(!dane?.zapisy)return pusta('porownaj_start','brak danych',{pytanie:{co:'dane',opis:'funkcja potrzebuje dziennika osoby'}})
    const {wpisy}=aktywne(dane.zapisy),starty=wpisy.filter(w=>srodowisko(w)==='zawody'&&w.dzien<=dane.dzis&&metryTreningu(w)!==null&&czasTreningu(w)!==null),opis=s=>dystansSlowem(s.metry)+' ('+s.dzien+')'
    if(!starty.length)return pusta('porownaj_start','brak danych',{pytanie:{co:'dane',opis:'w dzienniku nie ma biegu oznaczonego jako start'}})
    const blisko=(x,y)=>Math.abs(x-y)<=Math.max(x,y)*.02
    let nowy,stary,e=null,uwagi=[]
    if(a.obliczenie!==undefined&&a.obliczenie!==null){
      const s=wskaz(rejestr,a.obliczenie);if(s.blad)return dopytaj('porownaj_start','brak obliczenia',s.blad)
      const w=wielkosci(s.wpis);e=s.wpis;uwagi=s.uwagi
      if(!w.metry||!w.sekundy||w.odcinki)return odniesienie(dopytaj('porownaj_start','brak dystansu','obliczenie '+e.id+' nie jest wynikiem na dystansie (dystans i czas): nie ma czego porównać ze startem'),e,uwagi)
      nowy={metry:w.metry,czas:w.sekundy,dzien:null,skad:'obliczenie '+e.id};stary=starty.filter(x=>blisko(x.metry,w.metry)).at(-1)
      if(!stary)return odniesienie(pusta('porownaj_start','brak danych',{pytanie:{co:'dane',opis:'nie ma startu na dystansie '+dystansSlowem(w.metry)+'; starty w dzienniku: '+starty.map(opis).join(', ')}}),e,uwagi)
    }else{
      const cel=a.dystans!==undefined?metryZ(a.dystans).metry:null,l=cel===null?starty:starty.filter(x=>blisko(x.metry,cel))
      if(!l.length)return pusta('porownaj_start','brak danych',{pytanie:{co:'dane',opis:'nie ma startu na dystansie '+dystansSlowem(cel)+'; starty w dzienniku: '+starty.map(opis).join(', ')}})
      const o=l.at(-1);nowy={metry:o.metry,czas:o.czas,dzien:o.dzien,skad:'dziennik One: start '+o.dzien,podejscia:o.pomiary?.podejscia};stary=starty.filter(x=>x!==o&&x.dzien<=o.dzien&&blisko(x.metry,o.metry)).at(-1)
      if(!stary)return pusta('porownaj_start','brak danych',{wejscie:{ostatni:{dzien:o.dzien,metry:o.metry,sekundy:o.czas}},zDanych:true,pytanie:{co:'dane',opis:'ostatni start to '+opis(o)+' i jest jedynym startem na tym dystansie: nie ma z czym go porównać. Pozostałe starty: '+(starty.filter(x=>x!==o).map(opis).join(', ')||'brak')+'. Czasów z różnych dystansów narzędzie nie porównuje'}})
    }
    const tN=nowy.czas*1000/nowy.metry,tS=stary.czas*1000/stary.metry,zn={zrodlo:nowy.skad},zs={zrodlo:'dziennik One: start '+stary.dzien},znak=v=>v>0?'+':v<0?'−':''
    const w={...pusta('porownaj_start','policzone'),zDanych:true,wejscie:{nowszy:{dzien:nowy.dzien,metry:nowy.metry,sekundy:nowy.czas},wczesniejszy:{dzien:stary.dzien,metry:stary.metry,sekundy:stary.czas}},
      liczby:[L(nowy.dzien?'ostatni start: czas':'wynik: czas',nowy.czas,'s','czas całkowity z zapisu',zn),L('poprzedni start: czas',stary.czas,'s','czas całkowity z zapisu',zs),
        {...L('różnica czasu',nowy.czas-stary.czas,'s','czas nowszy − czas wcześniejszy; ujemna: szybciej'),zapis:znak(nowy.czas-stary.czas)+czasSlowem(Math.abs(nowy.czas-stary.czas))},
        L(nowy.dzien?'ostatni start: tempo':'wynik: tempo',tN,'s/km','czas ÷ dystans z zapisu',zn),L('poprzedni start: tempo',tS,'s/km','czas ÷ dystans z zapisu',zs),
        {...L('różnica tempa',tN-tS,'s/km','tempo nowsze − tempo wcześniejsze; ujemna: szybciej'),zapis:znak(z3(tN-tS))+lp(Math.abs(z3(tN-tS)),1)+' s/km'},
        ...(nowy.dzien?[L('dni między startami',dni(stary.dzien,nowy.dzien),'dni','data nowszego startu − data wcześniejszego')]:[]),
        ...(typeof nowy.podejscia==='number'&&typeof stary.pomiary?.podejscia==='number'?[L('ostatni start: podejścia',nowy.podejscia,'m','suma podejść z zapisu',zn),L('poprzedni start: podejścia',stary.pomiary.podejscia,'m','suma podejść z zapisu',zs)]:[])],
      zalozenia:['czasy pochodzą z zapisów w dzienniku, nie z oficjalnych wyników','trasa, pogoda i profil obu startów nie są porównywane','dystanse z zapisów mogą się różnić do 2%: porównane jest też tempo na kilometr'],watek:watekZ('porownaj_start',a,'policzone',[],null)}
    return e?odniesienie(w,e,uwagi):w
  },
  // „Czy realizuję plan trenera?”: rozliczenie tylko z jednostek, których autorem jest trener. Własny plan osoby nie jest planem trenera.
  plan_trenera(a,{dane}){
    if(!dane?.jednostki)return pusta('plan_trenera','brak danych',{pytanie:{co:'dane',opis:'funkcja potrzebuje planu osoby'}})
    const wszystkie=dane.jednostki.filter(j=>j.data<=dane.dzis),trener=dane.jednostki.filter(j=>j.autor==='trener'),bezAutora=wszystkie.filter(j=>!j.autor).length
    if(!trener.length)return pusta('plan_trenera','brak danych',{zDanych:true,pytanie:{co:'dane',opis:!wszystkie.length?'osoba nie ma planu w One':bezAutora===wszystkie.length?'plan nie mówi, kto ułożył jednostki: nie wiadomo, czy to plan trenera':'w planie nie ma jednostek od trenera: plan ułożyła sama osoba. Rozliczenie własnego planu daje funkcja plan_wykonanie'}})
    const {skala,...okres}=a,domyslny=okres.od===undefined&&okres.do===undefined&&skala===undefined,arg=domyslny?{od:dodaj(dane.dzis,-27),do:dane.dzis}:{...okres,...(skala!==undefined?{skala}:{})}
    const w=wywolaj('plan_wykonanie',arg,{dane:{...dane,jednostki:trener}})
    return {...w,funkcja:'plan_trenera',zDanych:true,watek:watekZ('plan_trenera',arg,w.stan,w.liczby,null),uwagi:[...w.uwagi,'liczone z jednostek, których autorem jest trener ('+trener.filter(j=>j.data<=dane.dzis).length+' z '+wszystkie.length+' jednostek planu do dziś)',...(domyslny?['okres nie został podany: przyjęto ostatnie 28 dni ('+arg.od+' – '+arg.do+')']:[])],
      zalozenia:[...w.zalozenia,'liczby mówią, co wykonano względem planu; oceny trenera ani jego zamiaru One nie przechowuje']}
  },
  // „Dlaczego dziś spokojnie?”: fakty o jednostce z dnia (wyjasnij_jednostke) i sprawdzenie, czy założenie pytania zgadza się z planem.
  dlaczego(a,{dane}){
    const dzien=a.dzien??dane?.dzis,w=wywolaj('wyjasnij_jednostke',dzien?{dzien}:{},{dane})
    if(w.stan!=='policzone'&&w.stan!=='czesciowe')return {...w,funkcja:'dlaczego'}
    const typ=w.wejscie.jednostka.typ,r=zPlanu(typ),klasa=SPOKOJNE.has(r)?'spokojny':MOCNE.has(r)?'mocny':null,zgodne=a.oczekiwany===undefined||klasa===null?null:a.oczekiwany===klasa
    return {...w,funkcja:'dlaczego',zDanych:true,watek:watekZ('dlaczego',{...a,dzien},w.stan,w.liczby,null),...(a.oczekiwany!==undefined?{zalozeniePytania:{oczekiwany:a.oczekiwany,wPlanie:typ,zgodne}}:{}),
      uwagi:[...w.uwagi,...(zgodne===false?['pytanie zakłada trening '+(a.oczekiwany==='spokojny'?'spokojny':'mocny')+', a w planie na '+w.wejscie.jednostka.dzien+' jest: '+typ]:a.oczekiwany!==undefined&&zgodne===null?['plan na '+w.wejscie.jednostka.dzien+' to '+typ+': sama nazwa nie mówi, czy to trening spokojny, czy mocny']:[])]}
  },
}
const DZIEN={type:'string',pattern:'^\\d{4}-\\d{2}-\\d{2}$'},S=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false})
const OBL={type:'string',description:'Które obliczenie: numer z rejestru („o3”) albo „ostatnie”, „poprzednie”, „wariant”. Domyślnie „ostatnie”: ostatnie ważne obliczenie, które nie jest wariantem ani przeliczeniem.'}
const KALK=n=>FUNKCJE.find(f=>f.nazwa===n).wejscie.properties
export const NARZEDZIA_ROZMOWY=[
  {nazwa:'na_kilometr',dane:false,opis:'Tempo na kilometr (oraz na milę i czas okrążenia) z dokładnych liczb wcześniejszego obliczenia. Dla pytań „a ile to wychodzi na kilometr?”.',wejscie:S({obliczenie:OBL})},
  {nazwa:'na_stadionie',dane:false,opis:'Liczba okrążeń i czas okrążenia dla wcześniejszego obliczenia. Dla pytań „a na stadionie?”, „ile to okrążeń?”.',wejscie:S({obliczenie:OBL,okrazenie:{type:'number',minimum:100,maximum:1000}})},
  {nazwa:'co_gdyby',dane:false,opis:'Wariant „co by było, gdyby” liczony od wyniku wcześniejszego obliczenia. Gdy osoba nie podała liczby („trochę wolniej”), nie wpisuj własnej: pomiń pole o, a narzędzie odda pytanie i trzy przykłady.',
    wejscie:S({obliczenie:OBL,wielkosc:{enum:['tempo','czas','dystans']},kierunek:{enum:['wolniej','szybciej','dluzej','krocej','dalej','blizej']},bezJednostki:{type:'boolean',description:'osoba podała samą liczbę bez jednostki; wynik zaznaczy przyjętą jednostkę'},o:{type:'object',description:'O ile: {wartosc} w sekundach na kilometr, sekundach albo metrach, albo {procent}. Tylko liczba, którą podała osoba.',properties:{wartosc:{type:'number',exclusiveMinimum:0},procent:{type:'number',exclusiveMinimum:0}},additionalProperties:false},slowo:{type:'string',description:'słowo osoby, gdy liczby nie było: „trochę”, „odrobinę”'}},['kierunek'])},
  {nazwa:'popraw',dane:false,opis:'Korekta wcześniejszego obliczenia: poprawiona liczba (zmiany) albo inny okres (okres: słowami albo {od, do}). Poprzednie obliczenie przestaje być ważne.',wejscie:S({obliczenie:OBL,zmiany:{type:'object'},usun:{type:'array',items:{type:'string'}},okres:{oneOf:[{type:'string'},S({od:DZIEN,do:DZIEN},['od','do'])]}})},
  {nazwa:'do_celu',dane:false,opis:'Różnica między wynikiem a celem w liczbach: tempo, czas, okrążenie. Dla pytań „co muszę poprawić?”, „ile mi brakuje?”. Bez celu oddaje pytanie; nie doradza treningu.',wejscie:S({obliczenie:OBL,wynik:S({dystans:KALK('tempo').dystans,czas:KALK('tempo').czas},['dystans','czas']),cel:S({dystans:KALK('tempo').dystans,czas:KALK('tempo').czas})})},
  {nazwa:'porownaj_start',dane:true,opis:'Porównanie dwóch ostatnich startów na tym samym dystansie albo wyniku z rozmowy z ostatnim startem na tym dystansie. Czasów z różnych dystansów nie porównuje.',wejscie:S({obliczenie:OBL,dystans:KALK('tempo').dystans})},
  {nazwa:'plan_trenera',dane:true,opis:'Realizacja planu ułożonego przez trenera: jednostki i dystans. Własny plan osoby nie jest tu liczony. Bez okresu liczy ostatnie 28 dni i mówi o tym.',wejscie:S({od:DZIEN,do:DZIEN,skala:KALK('plan_wykonanie').skala})},
  {nazwa:'dlaczego',dane:true,opis:'Fakty do pytań „dlaczego dziś spokojnie?”, „po co ten trening?”: jednostka z dnia, jej miejsce w tygodniu i obciążenie. Zamiaru autora planu One nie przechowuje i wynik mówi to wprost.',wejscie:S({dzien:DZIEN,oczekiwany:{enum:['spokojny','mocny'],description:'co zakłada pytanie; narzędzie sprawdzi, czy plan mówi to samo'}})}]
export const narzedziaRozmowy=()=>NARZEDZIA_ROZMOWY.map(f=>({name:'rozmowa_'+f.nazwa,description:f.opis+(f.dane?' Wymaga dziennika albo planu osoby.':''),input_schema:f.wejscie}))

// Jedno wywołanie: narzędzie rozmowy albo funkcja kalkulatora. Wynik trafia do rejestru i wraca z numerem obliczenia.
// odbiorca: 'wlasciciel' albo 'trener' (analizy sezonu pomijają wtedy biegi sprzed zgody); zgody: aktualne zgody osoby (zdrowie włącza zgłoszenia w odchyleniach).
export function krok(rejestr,nazwa,argumenty={},{dane=null,port=portWzorcowy,odbiorca='wlasciciel',zgody=null}={}){
  const r0=rejestr?.kontrakt===KONTRAKT_REJESTRU?rejestr:nowyRejestr(),f=NARZEDZIA_ROZMOWY.find(x=>x.nazwa===nazwa)??NARZEDZIA_SEZONU.find(x=>x.nazwa===nazwa)
  let w
  if(f){
    const obce=Object.keys(argumenty??{}).filter(k=>!Object.hasOwn(f.wejscie.properties,k)),brak=f.wejscie.required.filter(k=>argumenty?.[k]===undefined)
    if(obce.length)w=pusta(nazwa,'błąd wywołania',{pytanie:{co:'argumenty',opis:'nieznane pola: '+obce.join(', ')}})
    else if(brak.length)w=pusta(nazwa,'dopytaj',{pytanie:{co:'brak pola',opis:'brakuje: '+brak.join(', '),pole:brak[0]}})
    else if(f.dane&&!dane)w=pusta(nazwa,'brak danych',{pytanie:{co:'dane',opis:'funkcja potrzebuje dziennika albo planu osoby'}})
    else try{w=(KOD[nazwa]??KOD_SEZONU[nazwa])(argumenty,{rejestr:r0,dane,port,odbiorca,zgody})}catch(e){w=e?.stan?pusta(nazwa,e.stan,{pytanie:{co:e.co,opis:e.message}}):pusta(nazwa,'błąd wywołania',{pytanie:{co:'wyjątek',opis:String(e.message).slice(0,200)}})}
    if(!w.watek||w.watek.kontrakt!==KONTRAKT_WATKU)w={...w,watek:watekZ(w.funkcja,argumenty,w.stan,w.liczby,w.pytanie)}
  }else w=wywolaj(nazwa,argumenty,{dane,port})
  const z=zapiszObliczenie(r0,w,{zastepuje:w.poprawia&&['policzone','czesciowe'].includes(w.stan)?w.poprawia:null,wariantDo:w.wariant||w.coGdyby?w.odniesienie?.obliczenie??wskaz(r0).wpis?.id??null:null,pochodneOd:['na_kilometr','na_stadionie','do_celu'].includes(nazwa)?w.odniesienie?.obliczenie??null:null})
  return {wynik:{...w,obliczenie:z.id},rejestr:z.rejestr,id:z.id}
}
export const kontraktRozmowy=()=>({kontrakt:KONTRAKT_ROZMOWY,rejestr:{kontrakt:KONTRAKT_REJESTRU,pojemnosc:POJEMNOSC,wpis:['id','funkcja','stan','zakres','wazne','zastepuje','zastapione','wariantDo','pochodneOd','argumenty','liczby','watek'],
    odwolania:{'oN':'numer obliczenia','ostatnie':'ostatnie ważne obliczenie, które nie jest wariantem ani przeliczeniem','poprzednie':'ważne obliczenie przed ostatnim','wariant':'ostatni wariant „co gdyby”'},
    zasady:['pytanie zwrotne nie dostaje numeru; czeka w polu oczekuje','korekta tworzy nowe obliczenie, a poprzednie traci ważność i wskazuje następcę','wariant i przeliczenie liczą się zawsze od wyniku, nigdy od poprzedniego wariantu ani przeliczenia','zakres danych dziedziczy się: przeliczenie, wariant i korekta obliczenia z danych sportowych mają zakres sport','odwołanie do obliczenia, które wypadło z rejestru, kończy się pytaniem, a nie liczbą','rejestr nie jest pamięcią rozmowy: przechowuje go wołający']},
  narzedzia:narzedziaRozmowy(),
  pytania:[['A gdybym pobiegł trochę wolniej?','co_gdyby bez pola o: pytanie „o ile” i trzy przykłady'],['Co muszę poprawić?','do_celu: bez celu pytanie „względem czego”'],['Dlaczego dziś spokojnie?','dlaczego z oczekiwany: spokojny; pole nieWiadomo mówi, że zamiaru autora planu nie ma'],
    ['A ile to wychodzi na kilometr?','na_kilometr'],['A na stadionie?','na_stadionie'],['Pomyliłem się, chodziło mi o zeszły tydzień','popraw z polem okres'],['Porównaj z moim poprzednim startem','porownaj_start'],['Czy realizuję plan trenera?','plan_trenera']]})

// ── Port tekstowy: te same pytania bez modelu (do testów i do trybu oszczędnego). Zdania układa poziomy.mjs. ──
const LICZBY_SLOWAMI={'pięć':5,'dziesięć':10,'piętnaście':15,'dwadzieścia':20,'trzydzieści':30}
export function rozpoznaj(tekst,{rejestr,dane}={}){
  const t=String(tekst).toLowerCase().replace(/[?!.„”"]/g,' ').replace(/\s+/g,' ').trim(),jest=!!rejestr?.wpisy?.some(x=>x.wazne)
  if(/(czego|co).*(brakuje|niewiarygodn|nie wiadomo).*(dan|zapis)|jakoś[ćc] danych|wiarygodn\w* (dan|zapis)/.test(t))return {nazwa:'sezon_dane',argumenty:{}}
  if(/(skróc|krótsz|krócej)/.test(t)&&/(co|gdyb|zmieni|da[łl]oby)/.test(t)){const pr=/(\d+(?:[.,]\d+)?)\s*(%|procent)/.exec(t),km=/do (\d+(?:[.,]\d+)?)\s*(km|kilometr)/.exec(t);return {nazwa:'sezon_gdyby',argumenty:{wariant:'skrocenie',...(pr?{procent:+pr[1].replace(',','.')}:km?{doMetrow:+km[1].replace(',','.')*1000}:{})}}}
  if(/rekord|życiówk/.test(t)&&/(czy|tylko|tras|podobn|poprawi|pobi)/.test(t))return {nazwa:'lata_rekord',argumenty:{}}
  if(/(dlaczego|czemu|skąd|z czego).*(wolniej|słabiej|gorzej)|biegam (ostatnio |teraz )?(coraz )?wolniej/.test(t)){const o=dane?okresLatZeSlow(t,dane.dzis):null,n=o?.rodzaj==='ostatnie'?o.dni:o?.rodzaj==='miesiac'?30:null;return {nazwa:'lata_wolniej',argumenty:n>=7&&n<=180?{dni:n}:{}}}
  if(/gdzie.*(strac|ubył|zgubi)|najwięcej (strac|ubył)|(który|kiedy).*(najsłabsz|najmniej (biega|przebieg))/.test(t))return {nazwa:'lata_strata',argumenty:skalaZeSlow(t)?{skala:skalaZeSlow(t)}:{}}
  if(/(rok|sezon)\w*.*(lepsz|gorsz|lepiej|gorzej).*(poprzedni|zeszł|ubiegł|niż)|rok do roku|sezon do sezonu|(w porównaniu|porównaj|wobec).*(zeszł|poprzedni|ubiegł)\w* (rok|sezon)/.test(t))return {nazwa:'lata_porownanie',argumenty:{skala:/sezon/.test(t)?'sezon':'rok'}}
  if(/(regularn|systematyczn)/.test(t)&&/(zmieni|bardziej|mniej|niż|wcześniej|poprzedni|zeszł|kiedyś)/.test(t))return {nazwa:'lata_regularnosc',argumenty:skalaZeSlow(t)?{skala:skalaZeSlow(t)}:{}}
  if(/(czy|jak).*(robię|mam|widać|są|idą).*post[ęe]p|czy (się )?(rozwijam|poprawiam)|czy biegam (coraz )?lepiej|idę do przodu/.test(t)&&!/(start|zawod|wynik|rekord)/.test(t))return {nazwa:'lata_postep',argumenty:{}}
  if(dane&&/(podsumuj|podsumowanie|ile.*(przebieg|biega|kilometr|km))/.test(t)&&/(\brok|roku|sezon|20\d\d)/.test(t)&&okresLatZeSlow(t,dane.dzis))return {nazwa:'okres_podsumowanie',argumenty:{okres:okresLatZeSlow(t,dane.dzis)}}
  if(/gdyb/.test(t)&&/(nie opuszcza|wykona\w* (wszystk|cały|caly)|zrobi\w* (wszystk|cały plan)|nie odpuszcza)/.test(t))return {nazwa:'sezon_gdyby',argumenty:{wariant:'wykonane'}}
  if(/gdyb/.test(t)&&/(\d+|dwa|trzy|cztery|pięć|sześć) raz\w* w tygodniu/.test(t)){const n=/(\d+|dwa|trzy|cztery|pięć|sześć) raz/.exec(t)[1];return {nazwa:'sezon_gdyby',argumenty:{wariant:'czestosc',biegowNaTydzien:{dwa:2,trzy:3,cztery:4,'pięć':5,'sześć':6}[n]??+n}}}
  if(/(dlaczego|czemu|skąd|z czego).*(opuszcza|odchyle|nie realizuj|nie wykon|odpuszcza|wypada)|przyczyn\w* odchyle/.test(t))return {nazwa:'sezon_odchylenia',argumenty:{}}
  if(/co się zmieni/.test(t)){const kr=dane&&/ostatni\w* (tydzie|tygod)/.test(t)?7:dane&&/ostatni\w* miesi/.test(t)?30:0,o=kr?{od:dodaj(dane.dzis,1-kr),do:dane.dzis}:dane?okresZeSlow(t,dane.dzis):null;return {nazwa:'sezon_zmiana',argumenty:o?{b:{od:o.od,do:o.do}}:{}}}
  if(/przygotowa/.test(t)&&/(por[óo]wnaj|różni|wobec|poprzedni|jak wyglądał)/.test(t))return {nazwa:'sezon_przygotowania',argumenty:{}}
  if(/(czy|naprawdę).*(poprawi|lepiej|szybsz|postęp|progres).*(start|zawod|wynik)|czy (to|ten wynik) (jest )?(poprawa|postęp)|poprawi\w+ się.*czy.*(warunk|tras|pogod)|(warunk|tras|pogod)\w*.*czy.*poprawi/.test(t))return {nazwa:'sezon_starty',argumenty:{}}
  if(/(jak|podsumuj).*(sezon|rok)|sezon w liczbach|regularn|progresj/.test(t))return {nazwa:'sezon_przeglad',argumenty:{}}
  if(/dlaczego|po co|czemu/.test(t)&&/(dzi(ś|siaj)|jutro|ten trening|taki trening|akurat|zaplanowa)/.test(t))return {nazwa:'dlaczego',argumenty:{...(/jutro/.test(t)&&dane?{dzien:dodaj(dane.dzis,1)}:{}),...(/spokojn|wolno|lekko|luźn/.test(t)?{oczekiwany:'spokojny'}:/mocn|ciężk|szybk|interwał/.test(t)?{oczekiwany:'mocny'}:{})}}
  if(/plan\w* trenera|od trenera|trener\w* (plan|zada)/.test(t)&&/(realizuj|trzymam|wykonuj|robię|idzie)/.test(t)){const o=dane?okresZeSlow(t,dane.dzis):null;return {nazwa:'plan_trenera',argumenty:o?{od:o.od,do:o.do}:{}}}
  if(/por[óo]wnaj/.test(t)&&/start|zawod|wyścig/.test(t))return {nazwa:'porownaj_start',argumenty:jest&&/\b(to|ten wynik|ten czas)\b/.test(t)?{obliczenie:'ostatnie'}:{}}
  if(/(pomyli|chodziło mi o|miał[oa]? być|nie ten)/.test(t)&&okresZeSlow(t,dane?.dzis??'2000-01-01'))return {nazwa:'popraw',argumenty:{okres:dane?okresZeSlow(t,dane.dzis):String(tekst)}}
  if(/(co|ile).*(poprawi|brakuje|urwać|zejść)/.test(t)){
    const c=/(\d{1,2}:\d{2}:\d{2}|\d{1,3}:\d{2})/.exec(t),m=/(\d{1,3}) minut/.exec(t)
    return {nazwa:'do_celu',argumenty:c?{cel:{czas:{zapis:c[1]}}}:m?{cel:{czas:{minuty:+m[1]}}}:{}}
  }
  if(/^a? ?(ile )?to (wychodzi|jest)? ?.*(na|za) (kilometr|km)\b/.test(t)&&!/\d/.test(t)||jest&&/(na|za) (kilometr|km)\b/.test(t)&&/(ile|wychodzi|to jest|jakie)/.test(t)&&!/\d/.test(t))return {nazwa:'na_kilometr',argumenty:{}}
  if((jest||/^a (na|ile)/.test(t))&&/(stadion|okrąże|bieżni lekko|na torze)/.test(t)&&!/\d\s*(km|m\b)/.test(t))return {nazwa:'na_stadionie',argumenty:{}}
  if((jest||/^a gdyb/.test(t)&&!/\d\s*(km|m\b)/.test(t))&&/gdyb/.test(t)&&/(wolniej|szybciej)/.test(t)){
    const kierunek=/wolniej/.test(t)?'wolniej':'szybciej',p=/(\d+(?:[.,]\d+)?)\s*(%|procent)/.exec(t),n=/(\d+(?:[.,]\d+)?)\s*(s\b|sek)/.exec(t),s=Object.entries(LICZBY_SLOWAMI).find(([k])=>new RegExp('\\b'+k+' sek').test(t))
    return {nazwa:'co_gdyby',argumenty:{kierunek,...(p?{o:{procent:+p[1].replace(',','.')}}:n?{o:{wartosc:+n[1].replace(',','.')}}:s?{o:{wartosc:s[1]}}:{slowo:/(trochę|troszkę|odrobinę|nieco|ciut)/.exec(t)?.[1]??kierunek})}}
  }
  if(dane&&/(ile|jak).*(przebieg|biega|kilometr|km)/.test(t)&&okresZeSlow(t,dane.dzis)){const o=okresZeSlow(t,dane.dzis);return {nazwa:'statystyki',argumenty:{od:o.od,do:o.do}}}
  return null
}
// Obliczenie portu tekstowego w postaci kanonicznej: to samo liczy funkcja kalkulatora, więc rejestr dostaje pełne liczby z zapisem, źródłem i wątkiem.
function kanon(o,port){
  if(!o)return null
  const m=x=>({wartosc:x,jednostka:'m'})
  if(o.rozpis){const r=o.rozpis,p=r.przerwa?(r.przerwa.minuty??0)*60+(r.przerwa.sekundy??0):0;return wywolaj('interwaly_plan',{odcinki:[{powtorzenia:r.ile,dystans:m(r.metry),tempo:{wartosc:r.tempoS,jednostka:'s/km'},...(p>0?{przerwaCzas:{sekundy:p}}:{})}]},{port})}
  if(o.wariant&&o.metry)return wywolaj('czas',{dystans:m(o.metry),tempo:{wartosc:o.wariant.tempoS,jednostka:'s/km'}},{port})
  if(o.metry&&o.sekundy)return wywolaj('tempo',{dystans:m(o.metry),czas:{sekundy:o.sekundy}},{port})
  if(o.metry&&o.tempoS)return wywolaj('czas',{dystans:m(o.metry),tempo:{wartosc:o.tempoS,jednostka:'s/km'}},{port})
  return null
}
// Odpowiedź na jedno zdanie: {stan, wynik, rejestr, id}. Zdanie spoza tych pytań idzie do portu kalkulatora (one-button.mjs) z wątkiem ostatniego obliczenia.
export function odpowiedzRozmowy(tekst,{rejestr=null,dane=null,port=portWzorcowy}={}){
  const r0=rejestr?.kontrakt===KONTRAKT_REJESTRU?rejestr:nowyRejestr(),co=rozpoznaj(tekst,{rejestr:r0,dane})
  if(co){const k=krok(r0,co.nazwa,co.argumenty,{dane,port});return {stan:k.wynik.stan==='policzone'||k.wynik.stan==='czesciowe'?'policzone':k.wynik.stan,wynik:k.wynik,rejestr:k.rejestr,id:k.id,narzedzie:co.nazwa}}
  // Odpowiedź na pytanie „o ile?”: sama liczba trafia do wariantu, na który czeka rejestr.
  const o=r0.oczekuje,n=/^\s*(?:o\s+)?(\d+(?:[.,]\d+)?)\s*(%|procent|s\b|sek\w*)?/.exec(String(tekst).toLowerCase())
  if(o?.funkcja==='co_gdyby'&&o.pytanie.co==='o ile'&&n){const k=krok(r0,'co_gdyby',{kierunek:/szybciej/.test(o.pytanie.opis)?'szybciej':'wolniej',o:n[2]&&/%|procent/.test(n[2])?{procent:+n[1].replace(',','.')}:{wartosc:+n[1].replace(',','.')},...(n[2]?{}:{bezJednostki:true})},{dane,port});return {stan:k.wynik.stan==='policzone'?'policzone':k.wynik.stan,wynik:k.wynik,rejestr:k.rejestr,id:k.id,narzedzie:'co_gdyby'}}
  const ost=wskaz(r0).wpis,liczace=r0.wpisy.filter(x=>x.wazne&&x.watekTekstowy).at(-1)??null,poprawka=/^\s*(nie[, ]|pomyłka|pomyli|poprawka)/i.test(tekst)
  // Poprawka liczby („nie, 47:40”) po obliczeniu innego rodzaju jest dwuznaczna: zamiast zgadywać, której liczby dotyczy, port pyta.
  if(poprawka&&liczace&&ost&&ost.id!==liczace.id&&!r0.oczekuje?.watek?.tekstowy){
    const w=pusta('popraw','dopytaj',{pytanie:{co:'które obliczenie',opis:'po obliczeniu '+liczace.id+' były następne: poprawka dotyczy obliczenia '+liczace.id+' ('+liczace.liczby.slice(0,2).map(l=>l.nazwa+' '+l.zapis).join(', ')+')?',propozycje:[liczace.id],poprawka:String(tekst)}})
    return {stan:'dopytaj',wynik:{...w,obliczenie:null},rejestr:{...kopia(r0),oczekuje:{funkcja:'popraw',pytanie:w.pytanie,watek:null}},id:null,narzedzie:'popraw'}
  }
  const potwierdzona=o?.funkcja==='popraw'&&o.pytanie.co==='które obliczenie'&&/^\s*(tak|zgadza|dokładnie|o\d+)/i.test(tekst)?o.pytanie.poprawka:null,baza=potwierdzona?liczace:ost
  const wt=o?.watek?.tekstowy?o.watek:baza?.watekTekstowy??null,t=odpowiedzTekstem(potwierdzona??tekst,{watek:wt,port})
  if(t.stan==='nie moje')return {stan:'nie moje',wynik:null,rejestr:r0,id:null,narzedzie:null,tresc:t.tresc??null}
  const k=t.stan==='policzone'?kanon(t.watek?.ostatni,port):null,wynik=k?{...k,watekTekstowy:t.watek}:{...pusta('tekst',t.stan),watek:t.watek,watekTekstowy:t.watek,pytanie:t.stan==='dopytaj'?{co:t.watek?.pytanie?.co??t.co??'dopytaj',opis:t.tresc}:null}
  const z=zapiszObliczenie(r0,wynik,{zastepuje:(poprawka||potwierdzona)&&baza&&t.stan==='policzone'?baza.id:null,wariantDo:/gdyb/i.test(tekst)&&ost&&t.stan==='policzone'?ost.id:null})
  if(z.id)z.rejestr.wpisy.at(-1).watekTekstowy=kopia(t.watek)
  else if(t.stan==='dopytaj')z.rejestr.oczekuje={funkcja:'tekst',pytanie:wynik.pytanie,watek:kopia(t.watek)}
  return {stan:t.stan,wynik:{...wynik,obliczenie:z.id},rejestr:z.rejestr,id:z.id,narzedzie:'kalkulator',tresc:t.tresc}
}
