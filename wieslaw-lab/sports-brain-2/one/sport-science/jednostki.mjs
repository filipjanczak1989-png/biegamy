// Jednostki odcinka dla Wiesława (RC XVII, ustalenia 03–05). Czyta z pytania dystans i tempo w dowolnych jednostkach, sprowadza je do metrów
// i sekund na kilometr, a liczy wyłącznie przez port obliczeń One (kontrakt wieslaw-port-obliczen-v1: czasOdcinka, tempoOdcinka, dystans, tempoNaKm).
// Trzy zasady:
//   1. Jednostka należy do liczby. „8:00 na milę” to nie „8:00 na kilometr”: 400 m daje 1:59, a nie 3:12.
//   2. Liczba, której nie da się przeczytać („4:75”, bieżnia bez jednostki, jardy), kończy się pytaniem. Poprzedni poprawny odcinek zostaje bez zmian.
//   3. To, co widać, jest tym, z czego policzono: 1,05 km zostaje 1,05 km, mila to 1,609 km, półmaraton 21,0975 km, maraton 42,195 km.
// Same obliczenia i zdania o odcinku. Bez danych osoby, bez zdrowia, bez silnika rozmów.
export const KONTRAKT_JEDNOSTEK='biegamy-jednostki-odcinka-v1'
export const MILA=1609.344,OKRAZENIE=400,POLMARATON=21097.5,MARATON=42195
// Granice, w których liczba jest tempem biegu albo marszu i dystansem jednego odcinka. Poza nimi Wiesław pyta, zamiast liczyć.
export const GRANICE=Object.freeze({tempoOd:120,tempoDo:1200,metryOd:10,metryDo:300000})
// Port zastępczy o tych samych wzorach co one/czeslaw/rachunek.mjs: portObliczen. Służy próbom na gałęzi, na której portu jeszcze nie ma.
const dodatnie=(...l)=>l.every(n=>Number.isFinite(n)&&n>0)
export const portWzorcowy=Object.freeze({zrodlo:'wzorzec-kontraktu',
  czasOdcinka:({metry,tempoS}={})=>dodatnie(metry,tempoS)?metry*tempoS/1000:null,
  tempoOdcinka:({metry,sekundy}={})=>dodatnie(metry,sekundy)?sekundy*1000/metry:null,
  dystans:({sekundy,tempoS}={})=>dodatnie(sekundy,tempoS)?sekundy*1000/tempoS:null,
  tempoNaKm:({tempoNaMile}={})=>dodatnie(tempoNaMile)?tempoNaMile/1.609344:null})

const plaski=t=>String(t??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/[?!;]+/g,' ').replace(/\s+/g,' ').trim()
const liczba=s=>Number(String(s).replace(',','.'))
// Liczebniki słowami (0–999) i zwroty czasu zamieniamy na cyfry przed czytaniem, bo mowa zamieniona na tekst często je tak zapisuje.
// „czterdzieści sześć minut i czterdzieści sekund” → „46 minut i 40 sekund”, „po cztery trzydzieści” → „po 4:30”, „w półtorej godziny” → „w 1 godzine 30 minut”.
const JEDNOSCI={zero:0,jeden:1,jedna:1,jedno:1,jednego:1,dwa:2,dwie:2,dwoch:2,trzy:3,trzech:3,cztery:4,czterech:4,piec:5,pieciu:5,szesc:6,szesciu:6,siedem:7,siedmiu:7,osiem:8,osmiu:8,dziewiec:9,dziewieciu:9,dziesiec:10,dziesieciu:10,jedenascie:11,dwanascie:12,trzynascie:13,czternascie:14,
  pietnascie:15,pietnastu:15,szesnascie:16,siedemnascie:17,osiemnascie:18,dziewietnascie:19},DZIESIATKI={dwadziescia:20,dwudziestu:20,trzydziesci:30,trzydziestu:30,czterdziesci:40,czterdziestu:40,piecdziesiat:50,piecdziesieciu:50,szescdziesiat:60,siedemdziesiat:70,osiemdziesiat:80,dziewiecdziesiat:90},
  SETKI={sto:100,dwiescie:200,trzysta:300,czterysta:400,piecset:500,szescset:600,siedemset:700,osiemset:800,dziewiecset:900}
const SLOWO=new RegExp('\\b(?:(?:'+Object.keys(SETKI).join('|')+')(?: (?:'+Object.keys(DZIESIATKI).join('|')+'))?(?: (?:'+Object.keys(JEDNOSCI).join('|')+'))?|(?:'+Object.keys(DZIESIATKI).join('|')+')(?: (?:'+Object.keys(JEDNOSCI).join('|')+'))?|(?:'+Object.keys(JEDNOSCI).filter(k=>!['jeden','jedna','jedno','jednego'].includes(k)).join('|')+')|(?:jeden|jedna|jedno|jednego)(?= (?:km|kilometr|metr|mil|minut|sekund|godzin|okrazen|raz)))\\b','g')
export const cyframi=t=>t.replace(SLOWO,x=>String(x.split(' ').reduce((n,w)=>n+(SETKI[w]??DZIESIATKI[w]??JEDNOSCI[w]??0),0)))
  .replace(/\bpoltorej godziny\b/g,'1 godzine 30 minut').replace(/\bpol godziny\b/g,'30 minut').replace(/\bkwadrans\w*/g,'15 minut').replace(/\b(w|za) godzine\b(?! \d)/g,'$1 1 godzine').replace(/\b(w|za) minute\b(?! \d)/g,'$1 1 minute')
  .replace(/\b(po|tempie|tempo|przy) (\d{1,2}) (\d{2})\b(?! ?(?:km|kilometr|m\b|metr|mil|min|s\b|sek|h\b|godz|x\b|razy))/g,'$1 $2:$3').replace(/(?<![\d:.,])(\d{1,2}) (\d{2}) (?=na (?:km|kilometr|mile)\b)/g,'$1:$2 ')
export const czytelny=t=>cyframi(plaski(t))
const lp=(n,m)=>n.toLocaleString('pl-PL',{maximumFractionDigits:m})
const L='(\\d{1,4}(?:[.,]\\d{1,3})?)',CZAS='(\\d{1,2})[:.](\\d{2})(?![\\d:])',PRZED='(?<![\\d:.,])'
// ── Prezentacja ──
export const czasSlowem=s=>{const x=Math.round(s),h=Math.floor(x/3600),m=Math.floor(x%3600/60),r=String(x%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+r:m+':'+r}
export const tempoSlowem=sKm=>czasSlowem(sKm)+'/km'
// Kilometry z dokładnością do metra, a gdy dystans ma pół metra (półmaraton), do dziesiątej części metra. Nigdy „1,1 km” zamiast 1,05 km.
// Mila jest liczona jako 1609,344 m i pokazywana jako 1,609 km obok słowa „mila”, które niesie dokładną wartość.
const kmDokladnie=m=>lp(m/1000,!Number.isInteger(m)&&Number.isInteger(m*2)?4:3)+' km'
export function dystansSlowem(metry){
  if(metry===POLMARATON)return 'półmaraton (21,0975 km)'
  if(metry===MARATON)return 'maraton (42,195 km)'
  return metry<1000?lp(metry,1)+' m':kmDokladnie(metry)
}
const mile=n=>lp(n,3)+' '+(n===1?'mila':!Number.isInteger(n)?'mili':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?'mile':'mil')
const okrazenia=n=>lp(n,2)+' '+(n===1?'okrążenie':!Number.isInteger(n)?'okrążenia':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?'okrążenia':'okrążeń')

// ── Tempo i prędkość z pytania ──
// Kolejność ma znaczenie: najpierw zapisy z jednostką, na końcu samo „w tempie 4:30”, które z umowy znaczy minuty na kilometr.
const NA='(?: ?min(?:ut\\w*)?)? ?(?:/ ?|na )'
const TEMPA=[
  {jednostka:'min/mi',r:new RegExp(PRZED+CZAS+NA+'(?:mi|mile|mila|mil)\\b'),czas:true},
  {jednostka:'min/mi',r:new RegExp(PRZED+'(\\d{1,2}) ?min(?:ut\\w*)? ?(?:/ ?|na )(?:mi|mile|mila|mil)\\b'),minuty:true},
  {jednostka:'min/100 m',r:new RegExp(PRZED+CZAS+NA+'(?:100 ?m(?:etr\\w*)?|setke|sto metrow)\\b'),czas:true},
  {jednostka:'s/100 m',r:new RegExp(PRZED+'(\\d{2,3}) ?s(?:ek\\w*)? ?(?:/ ?|na )(?:100 ?m(?:etr\\w*)?|setke|sto metrow)\\b'),sekundy:true},
  {jednostka:'min/okrążenie',r:new RegExp(PRZED+CZAS+NA+'(?:okrazeni\\w*|kolk\\w*|400 ?m(?:etr\\w*)?)\\b'),czas:true},
  {jednostka:'min/km',r:new RegExp(PRZED+CZAS+NA+'(?:km|kilometr\\w*)\\b'),czas:true},
  {jednostka:'min/km',r:new RegExp(PRZED+'(\\d{1,2}) ?min(?:ut\\w*)? ?(?:/ ?|na )(?:km|kilometr\\w*)\\b'),minuty:true},
  {jednostka:'km/h',r:new RegExp(PRZED+L+' ?(?:km ?/ ?h|kmh|km ?/ ?godz\\w*|(?:km|kilometr\\w*) na godzine)\\b'),predkosc:1000},
  {jednostka:'mph',r:new RegExp(PRZED+L+' ?(?:mph|mi ?/ ?h|mil\\w* na godzine)\\b'),predkosc:MILA},
  {jednostka:'m/s',r:new RegExp(PRZED+L+' ?(?:m ?/ ?s|metr\\w* na sekunde)\\b'),predkosc:3600},
  {jednostka:'min/km',r:new RegExp('(?:\\btemp\\w*|\\bpo|\\bprzy)(?: (?:okolo|rowno|na|to))? '+CZAS+'(?! ?(?:/|na )\\w)'),czas:true,domyslna:true}]
// Zapisy, które wyglądają jak tempo albo dystans, ale mają jednostkę, z której nie da się policzyć biegu.
const ZLE_TEMPO=new RegExp(PRZED+CZAS+NA+'(?:h|godz\\w*|s|sek\\w*|m|metr\\w*|kg)\\b|'+PRZED+L+' ?(?:km ?/ ?min|kg|mil\\w* na minute|wezl\\w*|kn)\\b')
const ZLY_DYSTANS=new RegExp(PRZED+L+' ?(?:jard\\w*|yd|stop\\w*|ft|cal\\w*|kg|litr\\w*|l)\\b')
const BIEZNIA=/\bbiezni\w*/,SAMA_PREDKOSC=new RegExp('(?:\\bpredkosc\\w*|\\bustawion\\w*|\\bbiezni\\w*)(?: (?:na|to|rowno|okolo))? '+L+'(?![\\d:]|[.,]\\d| ?(?:km|kilometr|m\\b|metr|mi\\b|mil|mph|proc|%|min|s\\b|sek))')
function tempoZ(t,port){
  const zle=ZLE_TEMPO.exec(t)
  if(zle)return {stan:'dopytaj',co:'jednostka tempa',zapis:zle[0].trim()}
  for(const w of TEMPA){
    const x=w.r.exec(t)
    if(!x)continue
    const reszta=t.replace(x[0],' ')
    if(w.predkosc){
      const v=liczba(x[1]),sKm=port.tempoOdcinka({metry:v*w.predkosc,sekundy:3600})
      return {zapis:lp(v,2)+' '+w.jednostka,jednostka:w.jednostka,wartosc:v,sKm,reszta}
    }
    if(w.czas&&+x[2]>59)return {stan:'dopytaj',co:'tempo',zapis:x[1]+':'+x[2],reszta}
    const s=w.minuty?+x[1]*60:w.sekundy?+x[1]:+x[1]*60+ +x[2],zapis=czasSlowem(s)
    const sKm=w.jednostka==='min/mi'?port.tempoNaKm({tempoNaMile:s}):w.jednostka.endsWith('/100 m')?port.tempoOdcinka({metry:100,sekundy:s}):w.jednostka==='min/okrążenie'?port.tempoOdcinka({metry:OKRAZENIE,sekundy:s}):s
    return {zapis:zapis+({'min/mi':'/milę','min/100 m':'/100 m','s/100 m':'/100 m','min/okrążenie':' na okrążenie 400 m','min/km':'/km'})[w.jednostka],jednostka:w.jednostka,wartosc:s,sKm,reszta,...(w.domyslna?{domyslna:true}:{})}
  }
  // Bieżnia albo „prędkość 12” bez jednostki: polskie bieżnie pokazują km/h, ale wiele ma też mile. Nie zgadujemy.
  const sama=SAMA_PREDKOSC.exec(t)
  if(sama)return {stan:'dopytaj',co:'jednostka prędkości',zapis:lp(liczba(sama[1]),2)}
  // Samo „4:30” albo „4:75” jako dopowiedzenie do poprzedniego odcinka.
  const samo=new RegExp('^\\W*(?:a |to |nie,? |w |przy |po )*'+CZAS+'\\W*$').exec(t)
  if(samo)return +samo[2]>59?{stan:'dopytaj',co:'tempo',zapis:samo[1]+':'+samo[2],reszta:''}:{zapis:czasSlowem(+samo[1]*60+ +samo[2])+'/km',jednostka:'min/km',wartosc:+samo[1]*60+ +samo[2],sKm:+samo[1]*60+ +samo[2],reszta:'',domyslna:true}
  return null
}
// ── Dystans z pytania: części w różnych jednostkach sumują się („1 mila i 200 m”, „2 km 500 m”) ──
const CZESCI=[
  {jednostka:'okrążenie',r:new RegExp(PRZED+'(?:'+L+' ?)?(?:okrazen\\w*|kolk\\w*|kolek)(?: (?:na |dookola )?(?:stadion\\w*|biezni\\w*))?(?: (?:po )?(\\d{2,4}) ?m(?:etr\\w*)?\\b)?','g'),metry:x=>(x[1]?liczba(x[1]):1)*(x[2]?+x[2]:OKRAZENIE),ile:x=>x[1]?liczba(x[1]):1,po:x=>x[2]?+x[2]:OKRAZENIE},
  {jednostka:'km',r:new RegExp(PRZED+L+' ?(?:km|kilometr\\w*)\\b','g'),metry:x=>Math.round(liczba(x[1])*1000)},
  {jednostka:'mila',r:new RegExp(PRZED+L+' ?(?:mi|mila|mile|mili|mil)\\b','g'),metry:x=>liczba(x[1])*MILA,ile:x=>liczba(x[1])},
  {jednostka:'mila',r:/(?<!na )\b(?:jedna )?(?:mila|mile)\b(?! na)/g,metry:()=>MILA,ile:()=>1},
  {jednostka:'m',r:new RegExp(PRZED+'(\\d{2,6}) ?(?:m|mtr|metr\\w*)\\b','g'),metry:x=>+x[1]},
  {jednostka:'km',r:/\bdych(?:a|e|y|ę)\b/g,metry:()=>10000},
  {jednostka:'km',r:/\bpiatk(?:a|e|i)\b/g,metry:()=>5000},
  {jednostka:'półmaraton',r:/\bpolmaraton\w*/g,metry:()=>POLMARATON},
  {jednostka:'maraton',r:/(?<!pol)\bmaraton\w*/g,metry:()=>MARATON}]
function dystansZ(t){
  const zly=ZLY_DYSTANS.exec(t)
  if(zly)return {stan:'dopytaj',co:'jednostka dystansu',zapis:zly[0].trim()}
  let reszta=t
  const czesci=[]
  for(const c of CZESCI){
    reszta=reszta.replace(c.r,(...x)=>{czesci.push({jednostka:c.jednostka,metry:c.metry(x),...(c.ile?{ile:c.ile(x)}:{}),...(c.po?{po:c.po(x)}:{})});return ' '})
  }
  if(!czesci.length)return null
  return {czesci,metry:czesci.reduce((n,c)=>n+c.metry,0)}
}
const czescSlowem=c=>c.jednostka==='mila'?mile(c.ile)+' ('+dystansSlowem(c.metry)+')':c.jednostka==='okrążenie'?okrazenia(c.ile)+' po '+c.po+' m':dystansSlowem(c.metry)
function opisDystansu(d){
  const razem=dystansSlowem(d.metry)
  if(d.czesci.length===1){const c=d.czesci[0];return c.jednostka==='okrążenie'?c.ile===1?'okrążenie '+c.po+' m':okrazenia(c.ile)+' po '+c.po+' m ('+razem+')':czescSlowem(c)}
  return d.czesci.map(czescSlowem).join(' i ')+', razem '+razem
}
const NIE_O_ODCINKU=/\b(wczoraj\w*|ostatni\w*|dzis\w*|jutr\w*|(?:prze|po)?bieg(?:l|la|lam|lem|am|alam|alem)|zrobil\w*|plan\w*|rekord\w*|zyciow\w*|dodaj|dopisz|wpisz|zapisz|zaplanuj|zmien|ustaw|przesun|cel\w*)\b/
const PYTANIA={
  'tempo':z=>'Nie jestem pewien tempa „'+z+'”: sekund może być najwyżej 59. Podaj je jeszcze raz w minutach i sekundach, na przykład 4:45/km.',
  'jednostka tempa':z=>'Z zapisu „'+z+'” nie policzę tempa biegu. Podaj tempo w min/km albo min/milę, albo prędkość w km/h lub mph.',
  'jednostka prędkości':z=>z+' to kilometry na godzinę czy mile na godzinę? Bieżnie pokazują jedno albo drugie, a różnica jest duża.',
  'jednostka dystansu':z=>'Nie liczę w jednostce z zapisu „'+z+'”. Podaj dystans w metrach, kilometrach, milach albo okrążeniach.',
  'zakres tempa':z=>'Tempo '+z+' jest poza zakresem biegu i marszu (od 2:00 do 20:00 na kilometr). Sprawdź liczbę i jednostkę.',
  'zakres dystansu':z=>z+' to nie jest długość jednego odcinka, którą umiem policzyć. Kilometry czy metry?',
  'brak tempa':z=>'W jakim tempie? Podaj je, na przykład 5:00/km, a policzę czas na '+z+'.',
  'czas':z=>'Nie jestem pewien czasu „'+z+'”: minut i sekund może być najwyżej 59. Podaj go jeszcze raz, na przykład 1:12:30 albo 21:30.',
  'zapis czasu':z=>'„'+z+'”: chodzi o '+z.replace(/[.,]/,' min ')+' s czy o '+z.replace('.',',')+' min? Podaj czas z dwukropkiem, na przykład 46:40.',
  'sekundy bez jednostki':z=>'„'+z+'”: druga liczba to sekundy? Podaj czas z dwukropkiem, na przykład 46:40.',
  'brak dystansu':()=>'Na jakim dystansie? Podaj go w metrach, kilometrach, milach albo okrążeniach.'}

// byl: poprzedni wynik tej funkcji (pole watek) albo null. Zwraca stan 'policzone', 'dopytaj' albo null, gdy pytanie nie jest o odcinek.
// watek po 'dopytaj' jest dokładnie tym, co weszło: błędne dopowiedzenie nie zmienia poprzedniego odcinka.
export function odcinek(tekst,{byl=null,port=portWzorcowy}={}){
  const t=czytelny(tekst)
  if(NIE_O_ODCINKU.test(t))return null
  const tempo=tempoZ(t,port),dystans=dystansZ(tempo?.reszta??t)
  // Zapis w pytaniu zwrotnym wraca z polskimi znakami: czytamy tekst bez nich, ale człowiekowi oddajemy jego słowa.
  const POLSKIE=[[/jardow/,'jardów'],[/godzine/,'godzinę'],[/\bstop\b/,'stóp'],[/wezlow/,'węzłów'],[/wezly/,'węzły'],[/mile\b/,'milę'],[/minute/,'minutę']],ladnie=z=>POLSKIE.reduce((x,[r,n])=>x.replace(r,n),z)
  const dopytaj=(co,zapis)=>({kontrakt:KONTRAKT_JEDNOSTEK,stan:'dopytaj',co,zapis:ladnie(zapis),zdanie:PYTANIA[co](ladnie(zapis)),watek:byl})
  if(!tempo&&!dystans)return null
  if(dystans?.stan)return dopytaj(dystans.co,dystans.zapis)
  if(tempo?.stan&&(dystans||byl))return dopytaj(tempo.co,tempo.zapis)
  if(tempo?.stan)return dopytaj(tempo.co,tempo.zapis)
  // Dopowiedzenie bierze brakującą część z poprzedniego poprawnego odcinka. Bez poprzedniego odcinka pyta o to, czego brakuje.
  const d=dystans??(byl?{czesci:byl.czesci,metry:byl.metry}:null),tp=tempo??(byl?.tempo??null)
  if(!d)return tempo.domyslna&&!byl?null:dopytaj('brak dystansu','')
  if(!(d.metry>=GRANICE.metryOd&&d.metry<=GRANICE.metryDo))return dopytaj('zakres dystansu',opisDystansu(d))
  if(!tp)return /\b(tempi?e?|przy|(?:prze|po)?biegnij|ile zajmie|ile potrwa|jaki czas)\b/.test(t)&&!czasTrwaniaZ(t)?dopytaj('brak tempa',opisDystansu(d)):null
  if(!(tp.sKm>=GRANICE.tempoOd&&tp.sKm<=GRANICE.tempoDo))return dopytaj('zakres tempa',tp.zapis+(tp.jednostka==='min/km'?'':' ('+tempoSlowem(tp.sKm)+')'))
  const sekundy=port.czasOdcinka({metry:d.metry,tempoS:tp.sKm})
  if(sekundy===null)return dopytaj('brak tempa',opisDystansu(d))
  const wTempie=tp.zapis+(tp.jednostka==='min/km'?'':' ('+tempoSlowem(tp.sKm)+')')
  return {kontrakt:KONTRAKT_JEDNOSTEK,stan:'policzone',zrodlo:port.zrodlo??null,metry:d.metry,tempoS:tp.sKm,sekundy,
    wejscie:{dystans:d.czesci,tempo:{zapis:tp.zapis,jednostka:tp.jednostka,wartosc:tp.wartosc}},
    pokazane:{dystans:opisDystansu(d),tempo:wTempie,czas:czasSlowem(sekundy)},
    zdanie:opisDystansu(d)+' w tempie '+wTempie+' to '+czasSlowem(sekundy)+'.',
    watek:{co:'odcinek',metry:d.metry,czesci:d.czesci,tempo:{zapis:tp.zapis,jednostka:tp.jednostka,wartosc:tp.wartosc,sKm:tp.sKm}}}
}
// ── Czas trwania z pytania: „w 46:40”, „w 1:45:00”, „46:40 na 10 km”, „w 25 minut” ──
// Czas słowami musi nieść wszystkie części: „46 minut i 40 sekund” to 2800 s, a nie 46 minut. Wzorce słowne stoją przed krótszymi, żeby krótszy nie uciął sekund.
const I='(?:,| i)? ?',NIE_TEMPO='(?! ?(?:\\/|na (?:km|kilometr|mil|100|setk|okrazen|kolk)))'
const TRWANIE=[
  {slownie:true,r:new RegExp('(?<![\\d:.,])(\\d{1,2}) ?(?:h|godz\\w*)'+I+'(\\d{1,2}) ?min\\w*(?:'+I+'(\\d{1,2}) ?(?:s|sek\\w*)\\b)?'+NIE_TEMPO),s:x=>+x[1]*3600+ +x[2]*60+(x[3]?+x[3]:0),zle:x=>+x[2]>59||+x[3]>59,zapis:x=>x[0].trim()},
  // Godzina i sekundy bez minut („1 godzinę i 30 sekund”): sekundy nie mogą zniknąć (ESC-01).
  {slownie:true,r:new RegExp('(?<![\\d:.,])(\\d{1,2}) ?(?:h|godz\\w*)'+I+'(\\d{1,2}) ?(?:s|sek\\w*)\\b'),s:x=>+x[1]*3600+ +x[2],zle:x=>+x[2]>59,zapis:x=>x[0].trim()},
  // „46 minut 40” bez słowa po drugiej liczbie: to mogą być sekundy, ale nikt tego nie powiedział (ESC-02).
  {r:/(?<![\d:.,])(\d{1,3}) ?min\w* (?:i )?(\d{1,2})(?![\d:.,]| ?(?:km|kilometr|m\b|metr|mil|mi\b|s\b|sek|min|h\b|godz|proc|%|x\b|razy|okraz|kolk))/,s:()=>null,zle:()=>true,co:'sekundy bez jednostki',zapis:x=>x[0].trim()},
  {slownie:true,r:new RegExp('(?<![\\d:.,])(\\d{1,3}) ?min\\w*'+I+'(\\d{1,2}) ?(?:s|sek\\w*)\\b'+NIE_TEMPO),s:x=>+x[1]*60+ +x[2],zle:x=>+x[2]>59,zapis:x=>x[0].trim()},
  {slownie:true,r:/(?<![\d:.,])(\d{1,3})['’] ?(\d{1,2})(?:''|"|”|’’)?(?![\d:])/,s:x=>+x[1]*60+ +x[2],zle:x=>+x[2]>59,zapis:x=>x[0].trim()},
  // „w 46.40” albo „w 46,40” bez jednostki: 46 minut 40 sekund czy 46,4 minuty. Nie zgadujemy.
  {r:/\bw (\d{1,3})[.,](\d{1,2})(?![\d:])(?! ?(?:km|kilometr|m\b|metr|mil|min|h\b|godz|s\b|sek|\/|na ))/,s:()=>null,zle:()=>true,co:'zapis czasu',zapis:x=>x[0].slice(2)},
  {r:/(?<![\d:.,])(\d{1,2}):(\d{2}):(\d{2})(?![\d:])/,s:x=>+x[1]*3600+ +x[2]*60+ +x[3],zle:x=>+x[2]>59||+x[3]>59,zapis:x=>x[0]},
  {r:/(?:\b(?:w|za|na|czas\w*|wynik\w*) )(\d{1,3}):(\d{2})(?![\d:])(?! ?(?:\/|na (?:km|kilometr|mil|100|setk|okrazen|kolk)))/,s:x=>+x[1]*60+ +x[2],zle:x=>+x[2]>59,zapis:x=>x[1]+':'+x[2]},
  {r:/^\W*(\d{1,3}):(\d{2})(?![\d:]) na (?=\d|pol|maraton|okrazen|kolk)/,s:x=>+x[1]*60+ +x[2],zle:x=>+x[2]>59,zapis:x=>x[1]+':'+x[2]},
  {r:/\bw (\d{1,2}) ?(?:h|godz\w*)(?: (\d{1,2}) ?min\w*)?/,s:x=>+x[1]*3600+(x[2]?+x[2]*60:0),zle:x=>x[2]>59,zapis:x=>x[0].slice(2)},
  {r:/\bw (\d{1,3}) ?min(?:ut\w*)?(?: (\d{1,2}) ?s(?:ek\w*)?)?\b(?! ?(?:\/|na ))/,s:x=>+x[1]*60+(x[2]?+x[2]:0),zle:x=>x[2]>59,zapis:x=>x[0].slice(2)},
  {slownie:true,r:/\bw (\d{1,3}) ?(?:s|sek\w*)\b(?! ?(?:\/|na ))/,s:x=>+x[1],zle:()=>false,zapis:x=>x[0].slice(2)}]
function czasTrwaniaZ(t){
  for(const w of TRWANIE){const x=w.r.exec(t);if(x)return w.zle(x)?{stan:'dopytaj',co:w.co??'czas',zapis:w.zapis(x),reszta:t.replace(x[0],' ')}:{sekundy:w.s(x),reszta:t.replace(x[0],' '),...(w.slownie?{slownie:true}:{})}}
  return null
}
// ── Przeliczenia i tempo z czasu (bez danych osoby, bez wątku) ──
// Trzy pytania: „10 km w 46:40 to jakie tempo?”, „5 mil to ile kilometrów?”, „12 km/h to jakie tempo?”. Odpowiedź powstaje wyłącznie z liczb w pytaniu:
// ostatni trening, plan i rekord nie są tu czytane. null: to nie jest takie pytanie albo dotychczasowa reguła One liczy je dobrze (metry i kilometry
// z jednym miejscem po przecinku i poprawnym czasem), więc zostaje przy niej.
const O_TEMPO=/\btemp|min ?\/ ?km|km ?\/ ?h|\bkmh\b|\bpredkosc|\bile to\b|\bto ile\b|jak szybko|\bmph\b|na mile|na kilometr/,Z_TEMPEM=/\btempi?e\b|\bprzy\b|\bpo \d/
const CEL=/\btemp|km ?\/ ?h|\bkmh\b|\bpredkosc|na godzine|kilometr|\bkm\b|\bmil|\bmi\b|\bmph\b|\bile to\b|\bto ile\b/
const jednoMiejsce=m=>Number.isInteger(m)&&m%100===0
const PYTA_O_DYSTANS=/\bto ile\b|\bile to\b|\bile (?:kilometr\w*|km|metr\w*|mil\w*) (?:to|ma|maja|jest)\b|\bw (?:kilometrach|milach|metrach)\b|\bna (?:kilometry|mile|metry)\b/
const O_DZIENNIKU=/\b(wczoraj\w*|ostatni\w*|dzis\w*|jutr\w*|plan\w*|rekord\w*|zyciow\w*|dodaj|dopisz|wpisz|zapisz|zaplanuj|zmien|ustaw|przesun|cel\w*)\b/
// samodzielnie: true, gdy za modułem nie stoją reguły One (port tekstowy One Button). Wtedy liczy też „10 km w 46:40”, które w One 1.4.5 zostaje przy regułach wydania.
export function przeliczenie(tekst,{port=portWzorcowy,samodzielnie=false}={}){
  // Słowo o dzienniku, planie albo zapisie oddaje pytanie regułom One. Sam czasownik („przebiegłem 10 km w 46 minut i 40 sekund, jakie to tempo?”)
  // nie: liczby stoją w pytaniu, więc tempo z czasu da się policzyć bez dziennika. Pozostałe przeliczenia przy czasowniku zostają przy regułach One.
  const t=czytelny(tekst),wlasny=NIE_O_ODCINKU.test(t),slowami=t!==plaski(tekst)
  if(O_DZIENNIKU.test(t))return null
  // Dwa odcinki w jednym pytaniu („400 m po 4:30 i 800 m po 5:00”): oba wyniki, każdy policzony osobno (LICZ-02). Trzeciego nie zgadujemy.
  const czesci=t.split(/ i potem | a potem |, potem | oraz | i (?=\d|pol|maraton|dych|piatk|jedn)|;/).map(x=>x.trim()).filter(Boolean)
  if(czesci.length===2&&!wlasny){
    const w=czesci.map(c=>{const o=odcinek(c,{port});return o?.stan==='policzone'&&dystansZ(c)&&tempoZ(c,port)&&!tempoZ(c,port).stan?o:null})
    if(w.every(Boolean))return {kontrakt:KONTRAKT_JEDNOSTEK,rodzaj:'dwa odcinki',stan:'policzone',zrodlo:port.zrodlo??null,odcinki:w.map(o=>({metry:o.metry,tempoS:o.tempoS,sekundy:o.sekundy,pokazane:o.pokazane})),sekundy:w[0].sekundy+w[1].sekundy,metry:w[0].metry+w[1].metry,
      zdanie:w.map(o=>o.zdanie.replace(/\.$/,'')).join('; ')+'. Razem '+czasSlowem(w[0].sekundy+w[1].sekundy)+' biegu, bez przerwy między odcinkami.'}
  }
  const pytaj=(co,zapis)=>({kontrakt:KONTRAKT_JEDNOSTEK,rodzaj:'przeliczenie',stan:'dopytaj',co,zapis,zdanie:PYTANIA[co](zapis)}),gotowe=(rodzaj,pola,zdanie)=>({kontrakt:KONTRAKT_JEDNOSTEK,rodzaj,stan:'policzone',zrodlo:port.zrodlo??null,...pola,zdanie})
  // 1. Tempo i prędkość w innych jednostkach. Tylko zapis z jednostką: samo „4:30” nie jest pytaniem o przeliczenie.
  const tp=tempoZ(t,port)
  if(!wlasny&&tp&&!tp.domyslna&&tp.reszta!==undefined&&!dystansZ(tp.reszta)&&!czasTrwaniaZ(tp.reszta)&&CEL.test(tp.reszta)){
    if(tp.stan)return pytaj(tp.co,tp.zapis)
    if(!(tp.sKm>=GRANICE.tempoOd&&tp.sKm<=GRANICE.tempoDo))return pytaj('zakres tempa',tp.zapis+(tp.jednostka==='min/km'?'':' ('+tempoSlowem(tp.sKm)+')'))
    const v=port.dystans({sekundy:3600,tempoS:tp.sKm}),metryczne=[tp.jednostka==='min/km'?null:tempoSlowem(tp.sKm),tp.jednostka==='km/h'?null:lp(v/1000,1)+' km/h'].filter(Boolean)
    const mile=[tp.jednostka==='min/mi'?null:czasSlowem(tp.sKm*MILA/1000)+'/milę',tp.jednostka==='mph'?null:lp(v/MILA,1)+' mph'].filter(Boolean)
    return gotowe('tempo i prędkość',{tempoS:tp.sKm,wejscie:{zapis:tp.zapis,jednostka:tp.jednostka,wartosc:tp.wartosc}},tp.zapis+' to '+metryczne.join(', czyli ')+'; w milach: '+mile.join(', czyli ')+'.')
  }
  // 2. Tempo z dystansu i czasu.
  const trwanie=!Z_TEMPEM.test(t)&&!(tp&&!tp.domyslna&&!tp.stan)?czasTrwaniaZ(t):null
  if(trwanie){
    const d=dystansZ(trwanie.reszta)
    if(d?.stan)return pytaj(d.co,d.zapis)
    if(d&&(trwanie.stan||O_TEMPO.test(t)||samodzielnie&&!/\b(?:ile|jaki|jaka|jak) (?:to )?(?:metr|kilometr|km|dystans|daleko)/.test(t))){
      if(trwanie.stan)return pytaj(trwanie.co,trwanie.zapis)
      if(!(d.metry>=GRANICE.metryOd&&d.metry<=GRANICE.metryDo))return pytaj('zakres dystansu',opisDystansu(d))
      const obce=d.czesci.some(c=>!['m','km'].includes(c.jednostka))
      if(!obce&&jednoMiejsce(d.metry)&&!trwanie.slownie&&!wlasny&&!slowami&&!samodzielnie)return null
      const sKm=port.tempoOdcinka({metry:d.metry,sekundy:trwanie.sekundy})
      // Na odcinku do 400 m dopuszczalny jest sprint (od 1:30/km); na dłuższym tempo szybsze niż 2:00/km jest pomyłką w danych.
      if(!(sKm>=(d.metry<=400?90:GRANICE.tempoOd)&&sKm<=GRANICE.tempoDo))return pytaj('zakres tempa',tempoSlowem(sKm))
      const kmh=lp(port.dystans({sekundy:3600,tempoS:sKm})/1000,1)+' km/h',wMilach=d.czesci.some(c=>c.jednostka==='mila')
      return gotowe('tempo z czasu',{metry:d.metry,sekundy:trwanie.sekundy,tempoS:sKm,pokazane:{dystans:opisDystansu(d),czas:czasSlowem(trwanie.sekundy),tempo:tempoSlowem(sKm)}},
        czasSlowem(trwanie.sekundy)+' na '+opisDystansu(d)+' to '+(wMilach?czasSlowem(port.tempoOdcinka({metry:d.metry/MILA*1000,sekundy:trwanie.sekundy}))+'/milę, czyli '+tempoSlowem(sKm)+' ('+kmh+').':tempoSlowem(sKm)+', czyli '+kmh+'.'))
    }
  }
  // 2b. Dystans z czasu i tempa („ile metrów przebiegnę w 3 minuty 30 sekund po 4:00/km?”).
  if(tp&&!tp.stan&&tp.reszta!==undefined&&/\bile (?:to )?(?:metr|kilometr|km)|\bjaki dystans|\bjak daleko|\bile przebiegn/.test(t)){
    const c=czasTrwaniaZ(tp.reszta)
    if(c&&!dystansZ(c.reszta??tp.reszta)){
      if(c.stan)return pytaj(c.co,c.zapis)
      if(!(tp.sKm>=GRANICE.tempoOd&&tp.sKm<=GRANICE.tempoDo))return pytaj('zakres tempa',tp.zapis)
      const metry=port.dystans({sekundy:c.sekundy,tempoS:tp.sKm})
      return gotowe('dystans z czasu',{metry,sekundy:c.sekundy,tempoS:tp.sKm},czasSlowem(c.sekundy)+' w tempie '+tp.zapis+(tp.jednostka==='min/km'?'':' ('+tempoSlowem(tp.sKm)+')')+' to '+dystansSlowem(metry)+'.')
    }
  }
  // 3. Dystans w innych jednostkach. Tylko gdy ktoś wprost pyta o przeliczenie: samo słowo „maraton” albo „mi” w zdaniu to za mało.
  if(!wlasny&&!tp&&!czasTrwaniaZ(t)){
    const d=dystansZ(t)
    if(d?.stan)return PYTA_O_DYSTANS.test(t)?pytaj(d.co,d.zapis):null
    if(!d||!PYTA_O_DYSTANS.test(t)||/\bzajmie|\bpotrwa|\bczas/.test(t))return null
    const reszta=CZESCI.reduce((x,c)=>x.replace(c.r,' '),t),zMil=d.czesci.some(c=>c.jednostka==='mila'),obce=d.czesci.some(c=>!['m','km'].includes(c.jednostka))
    if(/\bmil(?:e|i|ach)?\b/.test(reszta)&&!zMil)return gotowe('dystans',{metry:d.metry},opisDystansu(d)+' to '+mile(Math.round(d.metry/MILA*1000)/1000)+'.')
    if(obce){
      const c=d.czesci.length===1?d.czesci[0]:null
      return gotowe('dystans',{metry:d.metry},(c?.jednostka==='mila'?mile(c.ile)+' to '+dystansSlowem(d.metry):c?.jednostka==='okrążenie'?okrazenia(c.ile)+' po '+c.po+' m to '+dystansSlowem(d.metry):opisDystansu(d))+'.')
    }
  }
  return null
}
// ── Trening z niepełnym pomiarem ──
// Trzy liczby treningu: dystans, czas całkowity i czas w ruchu. Każda jest pomiarem albo jej nie ma: zero, null, tekst, NaN, wartość ujemna i ruch dłuższy
// od całego czasu nie stają się liczbą. Tempo całkowite i tempo w ruchu stoją osobno, a brak mówi, czego nie da się powiedzieć i dlaczego.
const POMIAR={metry:10000000,sekundy:366*86400},wazne=(x,g)=>typeof x==='number'&&Number.isFinite(x)&&x>0&&x<=g,puste=x=>x==null||x===0
export {plaski,tempoZ as tempoZTekstu,dystansZ as dystansZTekstu,czasTrwaniaZ,opisDystansu,PYTANIA}
export function tempoTreningu(w,{port=portWzorcowy}={}){
  const m=wazne(w?.metry,POMIAR.metry)?w.metry:null,c=wazne(w?.czas,POMIAR.sekundy)?w.czas:null,r=wazne(w?.ruch,POMIAR.sekundy)&&!(c!==null&&w.ruch>c)?w.ruch:null
  const braki=[...(m===null?[puste(w?.metry)?'brak dystansu':'dystans odrzucony']:[]),...(c===null?[puste(w?.czas)?'brak czasu':'czas odrzucony']:[]),...(r===null?[puste(w?.ruch)?'brak czasu w ruchu':c!==null&&w.ruch>c?'czas w ruchu dłuższy od całego':'czas w ruchu odrzucony']:[])]
  const calkowite=m!==null&&c!==null?port.tempoOdcinka({metry:m,sekundy:c}):null,wRuchu=m!==null&&r!==null?port.tempoOdcinka({metry:m,sekundy:r}):null,postoj=c!==null&&r!==null?c-r:null
  const co=m!==null?dystansSlowem(m)+(c!==null?' w '+czasSlowem(c):''):c!==null?'Czas '+czasSlowem(c)+', bez dystansu':''
  const zdania=[]
  if(calkowite!==null)zdania.push(co+': tempo całkowite '+tempoSlowem(calkowite)+(wRuchu!==null?', w ruchu '+tempoSlowem(wRuchu)+(postoj>0?', postoje '+czasSlowem(postoj):', bez postojów'):'')+'.')
  else if(wRuchu!==null)zdania.push(dystansSlowem(m)+', '+czasSlowem(r)+' w ruchu: tempo w ruchu '+tempoSlowem(wRuchu)+'.')
  else zdania.push((co?co+': t':'T')+'empa nie policzę.')
  const DLACZEGO={'brak dystansu':'Trening nie ma dystansu.','dystans odrzucony':'Dystans w zapisie nie jest liczbą, której można użyć.','brak czasu':'Trening nie ma czasu.','czas odrzucony':'Czas w zapisie nie jest liczbą, której można użyć.',
    'brak czasu w ruchu':'Czasu w ruchu nie ma w pomiarze, więc tempa w ruchu i postojów nie podaję.','czas w ruchu dłuższy od całego':'Czas w ruchu jest dłuższy od całego czasu, więc go nie używam.','czas w ruchu odrzucony':'Czas w ruchu w zapisie nie jest liczbą, której można użyć.'}
  for(const b of braki)zdania.push(DLACZEGO[b])
  return {kontrakt:KONTRAKT_JEDNOSTEK,rodzaj:'tempo treningu',stan:!braki.length?'pełny':calkowite!==null||wRuchu!==null?'niepełny':'brak',metry:m,czas:c,ruch:r,
    tempoCalkowite:calkowite,tempoWRuchu:wRuchu,postoj,braki,zdanie:zdania.join(' ')}
}
// ── Wejście dla wątku rozmowy (propozycja integracji, INTEGRACJA-JEDNOSTKI.md) ──
// Dotychczasowy czytnik odcinka (czeslaw/watek.mjs: odcinekZ) zna metry, kilometry i tempo na kilometr, także dyktowane. Ta funkcja bierze tylko to,
// czego on nie zna albo czyta źle: mile, prędkości, bieżnię, tempo na 100 m i okrążenie, okrążenia, złe jednostki i dopowiedzenie z niemożliwym tempem.
// undefined: pytanie zostaje przy dotychczasowym czytniku. Obiekt: gotowy wątek w jego postaci (co, dzien, dystans, metry, tempo), z polem jednostki.
const OBCE=/\bmi\b|\bmil[aeiy]?\b|\bmph\b|km ?\/ ?h\b|\bkmh\b|na godzine|\bm ?\/ ?s\b|na 100 ?m|na setke|na sto metrow|okrazen|\bkolk|\bkolek\b|biezni|\bpredkosc|\bjard|\byd\b|\bstop\w*|\bft\b|\bwezl|na metr\b|km ?\/ ?min|\d ?kg\b/
const ZNANE_Z_TEMPEM=/(?:pol)?maraton\w*.*\d{1,2}[:.]\d{2}|\d{1,2}[:.]\d{2}.*(?:pol)?maraton/
const ZLE_SEKUNDY=/(?<![\d:.,])\d{1,2}[:.][6-9]\d(?![\d:])/
export function odcinekObcy(tekst,byl=null,port=portWzorcowy){
  // Przeliczenie jednostek i tempo z czasu to nie odcinek: nie zmieniają wątku i odpowiada na nie przeliczenie().
  if(przeliczenie(tekst,{port}))return undefined
  const t=plaski(tekst),krotkie=t.split(/[^a-z0-9:.,/]+/).filter(Boolean).length<=6
  // Poprzedni odcinek w postaci tego modułu: z jego własnego wątku albo z odcinka policzonego przez dotychczasowy czytnik.
  const poprzedni=byl?.jednostki?.watek??(byl?.co==='odcinek'&&byl.metry&&byl.tempo?{co:'odcinek',metry:byl.metry,czesci:[{jednostka:byl.metry<1000?'m':'km',metry:byl.metry}],tempo:{zapis:czasSlowem(byl.tempo)+'/km',jednostka:'min/km',wartosc:byl.tempo,sKm:byl.tempo}}:null)
  const zleDopowiedzenie=!!poprzedni&&krotkie&&ZLE_SEKUNDY.test(t)&&!/\d ?(?:m|metr\w*|km|kilometr\w*)\b/.test(t)
  if(!OBCE.test(t)&&!ZNANE_Z_TEMPEM.test(t)&&!zleDopowiedzenie)return undefined
  const o=odcinek(t,{byl:krotkie||OBCE.test(t)?poprzedni:null,port})
  if(!o)return undefined
  // Pytanie zwrotne nie zmienia liczb poprzedniego odcinka: metry i tempo zostają, zmienia się tylko to, co Wiesław ma powiedzieć.
  if(o.stan==='dopytaj')return byl?.co==='odcinek'?{...byl,jednostki:o}:{co:'odcinek',dzien:null,dystans:null,metry:null,tempo:null,jednostki:o}
  return {co:'odcinek',dzien:null,dystans:null,metry:o.metry,tempo:o.tempoS,jednostki:o}
}
// Kontrakt dla Cloud III i Klaudiusza I: co moduł przyjmuje, co oddaje i czego wymaga od portu.
export const kontraktJednostek=()=>({kontrakt:KONTRAKT_JEDNOSTEK,port:{kontrakt:'wieslaw-port-obliczen-v1',funkcje:['czasOdcinka','tempoOdcinka','dystans','tempoNaKm']},
  stale:{MILA,OKRAZENIE,POLMARATON,MARATON},granice:GRANICE,
  dystans:['m','km','mila (mi, mila, mile, mili, mil)','okrążenie (domyślnie 400 m, „po 200 m” zmienia długość)','półmaraton','maraton','części w różnych jednostkach sumują się'],
  tempo:['min/km','min/mi (na milę, /mi, min/mi)','min/100 m i s/100 m','min/okrążenie (400 m)','km/h','mph','m/s','samo „w tempie 4:30” znaczy min/km'],
  dopytaj:Object.keys(PYTANIA),
  funkcje:{odcinek:'czas odcinka z dystansu i tempa, z wątkiem',przeliczenie:'tempo z dystansu i czasu, tempo i prędkość w innych jednostkach, dystans w innych jednostkach; bez danych osoby',
    tempoTreningu:'tempo całkowite i w ruchu jednego treningu z niepełnym pomiarem',odcinekObcy:'wejście dla wątku rozmowy'},
  zaokraglenia:{czas:'do pełnej sekundy, raz, z niezaokrąglonego tempa',tempo:'do pełnej sekundy na kilometr, tylko do pokazania',dystans:'do metra (kilometry z trzema miejscami); półmaraton 21,0975 km'}})
