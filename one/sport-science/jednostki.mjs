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
  {jednostka:'okrążenie',r:new RegExp(PRZED+'(?:'+L+' ?)?(?:okrazen\\w*|kolk\\w*|kolek)(?: (?:na |dookola )?(?:stadion\\w*|biezni\\w*))?(?: po (\\d{2,4}) ?m(?:etr\\w*)?)?','g'),metry:x=>(x[1]?liczba(x[1]):1)*(x[2]?+x[2]:OKRAZENIE),ile:x=>x[1]?liczba(x[1]):1,po:x=>x[2]?+x[2]:OKRAZENIE},
  {jednostka:'km',r:new RegExp(PRZED+L+' ?(?:km|kilometr\\w*)\\b','g'),metry:x=>Math.round(liczba(x[1])*1000)},
  {jednostka:'mila',r:new RegExp(PRZED+L+' ?(?:mi|mila|mile|mili|mil)\\b','g'),metry:x=>liczba(x[1])*MILA,ile:x=>liczba(x[1])},
  {jednostka:'mila',r:/\b(?:jedna |jedną )?(?:mila|mile)\b(?! na)/g,metry:()=>MILA,ile:()=>1},
  {jednostka:'m',r:new RegExp(PRZED+'(\\d{2,6}) ?(?:m|mtr|metr\\w*)\\b','g'),metry:x=>+x[1]},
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
  if(d.czesci.length===1){const c=d.czesci[0];return c.jednostka==='okrążenie'?okrazenia(c.ile)+' po '+c.po+' m ('+razem+')':czescSlowem(c)}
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
  'brak dystansu':()=>'Na jakim dystansie? Podaj go w metrach, kilometrach, milach albo okrążeniach.'}

// byl: poprzedni wynik tej funkcji (pole watek) albo null. Zwraca stan 'policzone', 'dopytaj' albo null, gdy pytanie nie jest o odcinek.
// watek po 'dopytaj' jest dokładnie tym, co weszło: błędne dopowiedzenie nie zmienia poprzedniego odcinka.
export function odcinek(tekst,{byl=null,port=portWzorcowy}={}){
  const t=plaski(tekst)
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
  if(!tp)return /\b(tempi?e?|przy|(?:prze|po)?biegnij|ile zajmie|ile potrwa|jaki czas)\b/.test(t)||dystans.czesci.some(c=>['mila','okrążenie'].includes(c.jednostka))?dopytaj('brak tempa',opisDystansu(d)):null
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
// ── Wejście dla wątku rozmowy (propozycja integracji, INTEGRACJA-JEDNOSTKI.md) ──
// Dotychczasowy czytnik odcinka (czeslaw/watek.mjs: odcinekZ) zna metry, kilometry i tempo na kilometr, także dyktowane. Ta funkcja bierze tylko to,
// czego on nie zna albo czyta źle: mile, prędkości, bieżnię, tempo na 100 m i okrążenie, okrążenia, złe jednostki i dopowiedzenie z niemożliwym tempem.
// undefined: pytanie zostaje przy dotychczasowym czytniku. Obiekt: gotowy wątek w jego postaci (co, dzien, dystans, metry, tempo), z polem jednostki.
const OBCE=/\bmi\b|\bmil[aeiy]?\b|\bmph\b|km ?\/ ?h\b|\bkmh\b|na godzine|\bm ?\/ ?s\b|na 100 ?m|na setke|na sto metrow|okrazen|\bkolk|\bkolek\b|biezni|\bpredkosc|\bjard|\byd\b|\bstop\w*|\bft\b|\bwezl|na metr\b|km ?\/ ?min|\d ?kg\b/
const ZNANE_Z_TEMPEM=/(?:pol)?maraton\w*.*\d{1,2}[:.]\d{2}|\d{1,2}[:.]\d{2}.*(?:pol)?maraton/
const ZLE_SEKUNDY=/(?<![\d:.,])\d{1,2}[:.][6-9]\d(?![\d:])/
export function odcinekObcy(tekst,byl=null,port=portWzorcowy){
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
  zaokraglenia:{czas:'do pełnej sekundy, raz, z niezaokrąglonego tempa',tempo:'do pełnej sekundy na kilometr, tylko do pokazania',dystans:'do metra (kilometry z trzema miejscami); półmaraton 21,0975 km'}})
