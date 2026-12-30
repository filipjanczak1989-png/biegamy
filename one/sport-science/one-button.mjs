// Podłączenie kalkulatora sportowego do rozmowy jednym przyciskiem (laboratorium Let's Talk Cloud III: lab.mjs, tools.mjs). Moduł laboratoryjny.
// Niczego nie wysyła i nie zna modelu. Daje trzy rzeczy: porty w postaci, której oczekuje tools.mjs, jedno wywołanie z argumentami
// oraz dwie kontrole liczb: czy argumenty wybrane przez model stoją w pytaniu i czy wypowiedź nie niesie liczby spoza wyniku.
import {wywolaj,dopowiedz,narzedzia,KONTRAKT_KALKULATORA,KONTRAKT_WATKU} from './kalkulator.mjs'
import {przeliczenie,odcinek,czytelny,czasTrwaniaZ,dystansZTekstu,tempoZTekstu,opisDystansu,czasSlowem,tempoSlowem,dystansSlowem,portWzorcowy} from './jednostki.mjs'
export const KONTRAKT_ONE_BUTTON='biegamy-kalkulator-one-button-v2'
const PRZEDROSTEK='kalkulator_',POLA_BEZ_LICZB=new Set(['od','do','dzien','skala','strategia','jednostka','nazwa','rodzaj','odniesienia','usun','funkcja'])
// Liczby z tekstu: 46:40 i 1:45:30 w całości, poza tym liczby z przecinkiem albo kropką. „3×1000” i „3x1000” to dwie liczby.
const liczby=t=>(String(t??'').match(/\d+(?::\d{2}){1,2}|\d+(?:[.,]\d+)?/g)??[]).map(x=>x.replace(',','.').replace(/^(\d+)\.0+$/,'$1').replace(/^0+(?=\d)/,''))
const zArgumentow=(a,klucz=null,w=[])=>{
  if(a===null||a===undefined||POLA_BEZ_LICZB.has(klucz))return w
  if(typeof a==='number'){w.push(String(a));return w}
  if(typeof a==='string'){w.push(...liczby(a));return w}
  if(typeof a==='object')for(const [k,v] of Array.isArray(a)?a.entries():Object.entries(a))zArgumentow(v,Array.isArray(a)?klucz:k,w)
  return w
}
// Każda liczba w argumentach musi stać w pytaniu osoby. Model przepisuje, nie liczy: 2800 sekund zamiast „46 minut i 40 sekund” nie przejdzie,
// tak samo liczba z poprzedniej tury albo z pamięci modelu. Zero części czasu („godziny”: 0) nie musi padać.
export function argumentyZPytania(tekst,argumenty){
  const wPytaniu=new Set(liczby(tekst)),brak=[...new Set(zArgumentow(argumenty).filter(x=>x!=='0'&&!wPytaniu.has(x)&&!wPytaniu.has(x.replace(/^0:/,''))))]
  return {ok:!brak.length,brak}
}
const zapisy=(o,w=[])=>{
  if(o&&typeof o==='object')for(const [k,v] of Object.entries(o)){if((k==='zapis'||k==='od'||k==='do'||k==='dzien'||k==='nazwa')&&typeof v==='string')w.push(v);else if(k==='zapis'&&v&&typeof v==='object')w.push(...Object.values(v).filter(x=>typeof x==='string'));else zapisy(v,w)}
  return w
}
// Każda liczba w gotowej wypowiedzi musi pochodzić z zapisów wyniku (liczby, tabela, przedziały, wejście). Liczba spoza wyniku to liczba policzona
// albo zmieniona po drodze: wypowiedź nie wychodzi.
export function sprawdzWypowiedz(wypowiedz,wynik){
  const dozwolone=new Set(zapisy({liczby:wynik?.liczby,tabela:wynik?.tabela,wejscie:wynik?.wejscie,pytanie:wynik?.pytanie?{zapis:wynik.pytanie.opis}:null}).flatMap(liczby)),obce=[...new Set(liczby(wypowiedz).filter(x=>!dozwolone.has(x)))]
  return {ok:!obce.length,obce}
}
// dane: () => {zapisy, jednostki, treningi, dzis, rekordy?} dla konta związanego przez gospodarza. port: portObliczen z One (opcjonalny).
export function kalkulatorOneButton({dane=()=>null,port}={}){
  const licz=(nazwa,argumenty)=>wywolaj(String(nazwa??'').replace(PRZEDROSTEK,''),argumenty,{dane:dane(),port})
  // Postać z tools.mjs: ({revision,today}) → {source,data}. Bez liczb nie ma data, więc tools.mjs odda „unavailable”.
  const jakoPort=(nazwa,argumenty={})=>()=>{const w=licz(nazwa,argumenty);return w.liczby.some(l=>l.wartosc!==null)?{source:KONTRAKT_KALKULATORA+' • '+w.funkcja,data:w}:{source:KONTRAKT_KALKULATORA,data:null}}
  return {kontrakt:KONTRAKT_ONE_BUTTON,narzedzia:narzedzia(),
    // Porty bez argumentów: liczą z dziennika konta. Międzyczasy wymagają liczb z pytania, więc idą przez wywolaj.
    porty:{intervals:jakoPort('interwaly_wykonanie'),load:jakoPort('obciazenie')},
    // Jedno wywołanie z argumentami wybranymi przez orkiestratora albo model. Z tekstem pytania argumenty są najpierw sprawdzane.
    wywolaj(nazwa,argumenty,{pytanie=null,watek=null}={}){
      if(pytanie!==null){
        const k=argumentyZPytania(pytanie,argumenty)
        if(!k.ok)return {kontrakt:KONTRAKT_KALKULATORA,funkcja:String(nazwa??'').replace(PRZEDROSTEK,''),stan:'dopytaj',wejscie:{},liczby:[],zalozenia:[],uwagi:[],
          pytanie:{co:'liczba spoza pytania',opis:'W argumentach są liczby, których nie ma w pytaniu: '+k.brak.join(', ')+'. Poproś osobę o podanie ich cyframi.',brak:k.brak}}
      }
      // Dopowiedzenie: liczby w zmianach muszą stać w bieżącym zdaniu osoby, a liczby z poprzedniego wyniku idą przez odniesienia, bez przepisywania.
      if(String(nazwa??'').replace(PRZEDROSTEK,'')==='dopowiedz')return dopowiedz(watek,argumenty,{dane:dane(),port})
      return licz(nazwa,argumenty)
    },
    // Port tekstowy dla sterownika: zdanie osoby i wątek z poprzedniej tury → gotowa treść albo pytanie zwrotne, zawsze z nowym wątkiem.
    odpowiedz:(tekst,{watek=null}={})=>odpowiedzTekstem(tekst,{watek,port}),
    sprawdzWypowiedz}
}

// ── Port tekstowy: pytanie, dopowiedzenie i odpowiedź na pytanie zwrotne ──
// Wątek jest wartością: gospodarz dostaje go w wyniku i oddaje przy następnym zdaniu. Trzyma jedno ostatnie obliczenie i najwyżej jedno pytanie zwrotne.
// Stany: 'policzone' (tresc do powiedzenia), 'dopytaj' (tresc jest pytaniem do osoby), 'nie moje' (zdanie nie jest o liczeniu; wątek zostaje bez zmian).
const KROTKIE=10,TAK=/^(?:tak|no tak|no|zgadza sie|dokladnie|owszem|sekundy|o sekundy|chodzi o sekundy|tak sekundy)\b/,W_TYM_TEMPIE=/\b(?:w |z )?(?:tym|takim|tym samym|takim samym) temp\w*|\btym tempem|\btak samo szybko/
const REPS=/(\d{1,2}) ?(?:x|×|razy)(?: po)? ?(.+)$/,PRZERWA=/\b(?:z |i |na |plus )?(?:przerw\w*|pauz\w*|odpoczyn\w*|trucht\w*)(?: (?:po|w|na|przez))? ?(.*)$/
const czasPrzerwy=t=>{const a=/(\d{1,2}):(\d{2})/.exec(t);if(a)return +a[2]>59?null:{minuty:+a[1],sekundy:+a[2]};const m=/(\d{1,2}) ?min\w*(?: (?:i )?(\d{1,2}) ?s(?:ek\w*)?\b)?/.exec(t);if(m)return {minuty:+m[1],sekundy:m[2]?+m[2]:0};const x=/(\d{1,3}) ?s(?:ek\w*)?\b/.exec(t);return x?{sekundy:+x[1]}:null}
const zap=(w,n)=>w.liczby.find(l=>l.nazwa===n)?.zapis??null,wart=(w,n)=>w.liczby.find(l=>l.nazwa===n)?.wartosc??null
// Tempo z wartości dokładnej: gdy nie jest pełną sekundą, obok zapisu stoi liczba, z której liczono.
const tempoDokladnie=s=>tempoSlowem(s)+(Math.abs(s-Math.round(s))>1e-9?' (dokładnie '+s.toLocaleString('pl-PL',{maximumFractionDigits:1})+' s/km)':'')
// Rozpis interwałów: liczba powtórzeń, dystans, tempo i przerwa. Liczy kalkulator (interwaly_plan), tu powstaje tylko zdanie.
function zdanieInterwalow(r,port){
  const w=wywolaj('interwaly_plan',{odcinki:[{powtorzenia:r.ile,dystans:{wartosc:r.metry,jednostka:'m'},tempo:{wartosc:r.tempoS,jednostka:'s/km'},...(r.przerwa?{przerwaCzas:r.przerwa}:r.przerwaM?{przerwaDystans:{wartosc:r.przerwaM,jednostka:'m'}}:{})}]},{port})
  if(w.stan==='dopytaj'||w.stan==='błąd wywołania')return {stan:'dopytaj',co:w.pytanie.co,zdanie:'Nie policzę tego rozpisu: '+w.pytanie.opis.replace(/^odcinki\[0\]\.?/,'')+'.'}
  const przerw=wart(w,'liczba przerw'),cp=zap(w,'czas przerw')
  return {stan:'policzone',ostatni:{rodzaj:'interwały',rozpis:r},zdanie:r.ile+' × '+dystansSlowem(r.metry)+' w tempie '+tempoDokladnie(r.tempoS)+': biegu '+zap(w,'czas odcinków')+' ('+zap(w,'dystans odcinków')+')'+
    (przerw&&cp?', '+przerw+' '+(przerw===1?'przerwa':przerw<5?'przerwy':'przerw')+' to '+cp+', razem '+zap(w,'czas całego treningu')+'. Po ostatnim powtórzeniu nie ma przerwy.':r.przerwaM?'. Czasu przerw w metrach nie policzę bez tempa truchtu.':'. Przerw nie podano, więc to sam czas biegu.')}
}
function interwalyZTekstu(t,port){
  const x=REPS.exec(t);if(!x)return null
  const p=PRZERWA.exec(x[2]),praca=p?x[2].slice(0,p.index):x[2],tp=tempoZTekstu(praca,port),d=dystansZTekstu(tp?.reszta??praca)
  if(!d||d.stan||!tp||tp.stan||d.czesci.length!==1)return null
  const przerwa=p?czasPrzerwy(p[1]):null,pd=p&&!przerwa?dystansZTekstu(p[1]):null
  if(p&&!przerwa&&!(pd&&!pd.stan))return {stan:'dopytaj',co:'przerwa',zdanie:'Jak długa jest przerwa? Podaj ją w minutach i sekundach albo w metrach.'}
  return zdanieInterwalow({ile:+x[1],metry:d.metry,tempoS:tp.sKm,...(przerwa?{przerwa}:pd?{przerwaM:pd.metry}:{})},port)
}
// Dopowiedzenie do rozpisu: zmienia się jedna rzecz (tempo, liczba powtórzeń, dystans odcinka albo przerwa), reszta zostaje.
function dopowiedzenieInterwalow(t,r,port){
  const ile=/(\d{1,2}) ?(?:x|×|razy|powtorzen\w*)/.exec(t),p=PRZERWA.exec(t),przed=p?t.slice(0,p.index):t,tp=tempoZTekstu(przed,port),d=ile?null:dystansZTekstu(tp?.reszta??przed),przerwa=p?czasPrzerwy(p[1]):null
  if(tp?.stan)return {stan:'dopytaj',co:tp.co,zapis:tp.zapis,zdanie:'Nie jestem pewien tempa „'+tp.zapis+'”. Podaj je w minutach i sekundach na kilometr.'}
  if(!ile&&!tp&&!przerwa&&!(d&&!d.stan))return null
  return zdanieInterwalow({...r,...(ile?{ile:+ile[1]}:{}),...(tp?{tempoS:tp.sKm}:{}),...(d&&!d.stan&&d.czesci.length===1?{metry:d.metry}:{}),...(przerwa?{przerwa,przerwaM:undefined}:{})},port)
}
function swieze(t,ostatni,port){
  const i=interwalyZTekstu(t,port)
  if(i)return i
  const krotkie=t.split(/[^a-z0-9:.,/]+/).filter(Boolean).length<=KROTKIE
  if(ostatni?.rodzaj==='interwały'&&krotkie&&/^\W*(?:a|i|to|albo)\b/.test(t)){const x=dopowiedzenieInterwalow(t,ostatni.rozpis,port);if(x)return x}
  // „5 km z planowanych 8 km”: dwie liczby z pytania, ocena z kalkulatora. Dwa fakty w jednym zdaniu: trening się odbył, a dystans jest niepełny.
  const zp=/\bplan/.test(t)?/^(.*?\d[^,;]*?) (?:z|na|zamiast) ((?:za)?planowan\w* |plan\w* )?(\d.*)$/.exec(t):null
  if(zp){
    const a=dystansZTekstu(zp[1]),b=dystansZTekstu(zp[3])
    if(a&&b&&!a.stan&&!b.stan&&a.czesci.length===1&&b.czesci.length===1){
      const w=wywolaj('ocena_wykonania',{plan:{dystans:{wartosc:b.metry,jednostka:'m'}},wykonanie:{dystans:{wartosc:a.metry,jednostka:'m'}}},{port})
      if(w.stan==='policzone'){
        const k=w.ocena.klasa,r=zap(w,'różnica')
        return {stan:'policzone',ostatni,zdanie:zap(w,'wykonano')+' z planowanych '+zap(w,'plan')+' to '+zap(w,'realizacja')+' dystansu'+(r==='bez różnicy'?'':', '+(r.startsWith('−')?r.slice(1)+' mniej':r.slice(1)+' więcej'))+'. Trening się odbył; '+
          (k==='częściowo'?'w rozliczeniu planu liczy się jako zrobiony częściowo.':k==='ponad plan'?'w rozliczeniu planu liczy się jako zrobiony ponad plan.':w.ocena.pelny?'plan dystansu jest zrobiony w całości.':'liczy się jako wykonany, ale dystans jest niepełny.')}
      }
    }
  }
  const p=przeliczenie(t,{port,samodzielnie:true})
  if(p)return p.stan==='policzone'?{stan:'policzone',zdanie:p.zdanie,ostatni:p.rodzaj==='tempo z czasu'?{rodzaj:'tempo z czasu',metry:p.metry,sekundy:p.sekundy,tempoS:p.tempoS,opis:p.pokazane.dystans}:p.rodzaj==='tempo i prędkość'?{rodzaj:'tempo',tempoS:p.tempoS}:ostatni}:p
  // Dopowiedzenie do poprzedniego obliczenia: krótkie zdanie, które samo nie jest pełnym pytaniem.
  if(ostatni&&krotkie&&ostatni.tempoS){
    // „a w 45 minut?” to czas. „a przy 4:30?” i samo „4:30” to tempo: tym zajmuje się odcinek().
    const tp=tempoZTekstu(t,port),jawneTempo=!!tp&&!tp.stan&&(/\b(?:po|przy|temp\w*)\b|\//.test(t)||!/\d ?(?:min|godz|h\b|s\b|sek)/.test(t))
    const trwanie=jawneTempo?null:czasTrwaniaZ(/\b(?:w|za|na) \d/.test(t)?t:/\d ?(?:min|godz|h\b|s\b|sek)/.test(t)?t.replace(/(\d)/,'w $1'):t),d=dystansZTekstu(trwanie&&!trwanie.stan?trwanie.reszta:t)
    if(W_TYM_TEMPIE.test(t)&&d&&!d.stan&&!(tp&&!tp.stan)){
      const w=wywolaj('czas',{dystans:{wartosc:d.metry,jednostka:'m'},tempo:{wartosc:ostatni.tempoS,jednostka:'s/km'}},{port})
      if(w.stan==='policzone')return {stan:'policzone',zdanie:opisDystansu(d)+' w tempie '+tempoDokladnie(ostatni.tempoS)+' to '+zap(w,'czas')+'.',ostatni:{rodzaj:'tempo z czasu',metry:d.metry,sekundy:wart(w,'czas'),tempoS:ostatni.tempoS,opis:opisDystansu(d)}}
      return {stan:'dopytaj',co:w.pytanie?.co??'zakres dystansu',zdanie:'Tego dystansu nie policzę: '+(w.pytanie?.opis??'jest poza zakresem')+'.'}
    }
    if(ostatni.metry&&trwanie&&!(d&&!d.stan)&&!(tp&&!tp.stan&&!tp.domyslna)){
      if(trwanie.stan)return {stan:'dopytaj',co:trwanie.co,zapis:trwanie.zapis,zdanie:'Nie jestem pewien czasu „'+trwanie.zapis+'”. Podaj go z dwukropkiem, na przykład 46:40.'}
      const w=wywolaj('tempo',{dystans:{wartosc:ostatni.metry,jednostka:'m'},czas:{sekundy:trwanie.sekundy}},{port})
      if(w.stan==='policzone')return {stan:'policzone',zdanie:czasSlowem(trwanie.sekundy)+' na '+ostatni.opis+' to '+zap(w,'tempo')+', czyli '+zap(w,'prędkość')+'.',ostatni:{rodzaj:'tempo z czasu',metry:ostatni.metry,sekundy:trwanie.sekundy,tempoS:wart(w,'tempo'),opis:ostatni.opis}}
      return {stan:'dopytaj',co:w.pytanie?.co??'zakres tempa',zdanie:'Z takiego czasu na '+ostatni.opis+' wychodzi tempo poza zakresem biegu i marszu. Sprawdź czas.'}
    }
    // Sam nowy dystans po „tempie z czasu”: to samo tempo czy ten sam czas? Dwie różne liczby, więc pytamy.
    if(ostatni.rodzaj==='tempo z czasu'&&ostatni.sekundy&&d&&!d.stan&&!trwanie&&!(tp&&!tp.stan)&&/^\W*(?:a|i|to)\b/.test(t))
      return {stan:'dopytaj',co:'tempo czy czas',zdanie:opisDystansu(d)+' w tym samym tempie, '+tempoSlowem(ostatni.tempoS)+', czy w tym samym czasie, '+czasSlowem(ostatni.sekundy)+'?',oczekuje:{metry:d.metry,opis:opisDystansu(d)}}
  }
  const byl=ostatni?.odcinek??(ostatni?.tempoS&&ostatni.metry&&krotkie?{co:'odcinek',metry:ostatni.metry,czesci:[{jednostka:ostatni.metry<1000?'m':'km',metry:ostatni.metry}],tempo:{zapis:tempoSlowem(ostatni.tempoS),jednostka:'min/km',wartosc:ostatni.tempoS,sKm:ostatni.tempoS}}:null)
  const o=odcinek(t,{byl:krotkie?byl:null,port})
  if(o)return o.stan==='policzone'?{stan:'policzone',zdanie:o.zdanie,ostatni:{rodzaj:'odcinek',metry:o.metry,sekundy:o.sekundy,tempoS:o.tempoS,opis:o.pokazane.dystans,odcinek:o.watek}}:o
  return null
}
export function odpowiedzTekstem(tekst,{watek=null,port=portWzorcowy}={}){
  const t=czytelny(tekst),w=watek?.kontrakt===KONTRAKT_WATKU&&watek.tekstowy?watek:null,ostatni=w?.ostatni??null,zr=KONTRAKT_ONE_BUTTON+' • '+(port.zrodlo??'port')
  const oddaj=(r,pytanieDo)=>r.stan==='policzone'?{kontrakt:KONTRAKT_ONE_BUTTON,stan:'policzone',tresc:r.zdanie,zrodlo:zr,watek:{kontrakt:KONTRAKT_WATKU,tekstowy:true,ostatni:r.ostatni??ostatni,pytanie:null}}
    :{kontrakt:KONTRAKT_ONE_BUTTON,stan:'dopytaj',tresc:r.zdanie,co:r.co,zrodlo:zr,watek:{kontrakt:KONTRAKT_WATKU,tekstowy:true,ostatni,pytanie:{co:r.co,zapis:r.zapis??null,tekst:pytanieDo,oczekuje:r.oczekuje??null,proby:(w?.pytanie?.tekst===pytanieDo?w.pytanie.proby:0)+1}}}
  // 1. Odpowiedź na pytanie zwrotne: brakująca albo poprawiona część wraca do zdania, o które pytaliśmy, i całość liczy się od nowa.
  const q=w?.pytanie
  if(q){
    let proba=null
    if(q.co==='tempo czy czas'&&q.oczekuje&&ostatni){
      const tempo=/\btemp/.test(t),czas=/\bczas/.test(t)
      if(tempo!==czas){
        const k=tempo?wywolaj('czas',{dystans:{wartosc:q.oczekuje.metry,jednostka:'m'},tempo:{wartosc:ostatni.tempoS,jednostka:'s/km'}},{port}):wywolaj('tempo',{dystans:{wartosc:q.oczekuje.metry,jednostka:'m'},czas:{sekundy:ostatni.sekundy}},{port})
        if(k.stan==='policzone')return oddaj({stan:'policzone',zdanie:tempo?q.oczekuje.opis+' w tempie '+tempoDokladnie(ostatni.tempoS)+' to '+zap(k,'czas')+'.':czasSlowem(ostatni.sekundy)+' na '+q.oczekuje.opis+' to '+zap(k,'tempo')+', czyli '+zap(k,'prędkość')+'.',
          ostatni:{rodzaj:'tempo z czasu',metry:q.oczekuje.metry,sekundy:tempo?wart(k,'czas'):ostatni.sekundy,tempoS:tempo?ostatni.tempoS:wart(k,'tempo'),opis:q.oczekuje.opis}})
      }
    }else if(q.zapis&&q.tekst.includes(q.zapis)&&['tempo','czas','zapis czasu','sekundy bez jednostki','jednostka prędkości'].includes(q.co)){
      const czysta=t.replace(/^\W*(?:tak,? |nie,? |chodzi o |to |mialo byc |powinno byc )+/,'').replace(/[.?! ]+$/,'')
      if(q.co==='sekundy bez jednostki'&&TAK.test(t))proba=q.tekst.replace(q.zapis,q.zapis+' sekund')
      else if(q.co==='jednostka prędkości'&&/\bmil|\bmph/.test(t))proba=q.tekst.replace(q.zapis,q.zapis+' mph')
      else if(q.co==='jednostka prędkości'&&/\bkilometr|\bkm/.test(t))proba=q.tekst.replace(q.zapis,q.zapis+' km/h')
      else if(czysta&&/\d/.test(czysta))proba=q.tekst.replace(q.zapis,czysta)
    }else if(q.tekst&&/\d|maraton|dych|piatk/.test(t))proba=q.tekst.replace(/[?.! ]+$/,'')+' '+t
    if(proba){const r=swieze(proba,ostatni,port);if(r?.stan==='policzone')return oddaj(r)}
  }
  // 2. Nowe pytanie albo dopowiedzenie do ostatniego obliczenia.
  const r=swieze(t,ostatni,port)
  if(r)return oddaj(r,t)
  // 3. Pytanie zwrotne bez zrozumiałej odpowiedzi: pytamy jeszcze raz, najwyżej dwa razy. Potem zdanie nie jest nasze.
  if(q&&q.proby<2&&t.split(/\s+/).length<=KROTKIE&&/\d|\btak\b|\bnie\b/.test(t))return {kontrakt:KONTRAKT_ONE_BUTTON,stan:'dopytaj',tresc:'Dalej nie mam pewności. '+({'sekundy bez jednostki':'Podaj czas z dwukropkiem, na przykład 46:40.','zapis czasu':'Podaj czas z dwukropkiem, na przykład 46:40.','tempo czy czas':'Powiedz „w tym samym tempie” albo „w tym samym czasie”.'}[q.co]??'Podaj brakującą liczbę z jednostką.'),co:q.co,zrodlo:zr,watek:{...w,pytanie:{...q,proby:q.proby+1}}}
  return {kontrakt:KONTRAKT_ONE_BUTTON,stan:'nie moje',tresc:null,zrodlo:null,watek:w?{...w,pytanie:null}:null}
}
