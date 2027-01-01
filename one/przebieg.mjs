// Przebieg jednego treningu z pliku FIT, GPX albo TCX: próbki co sekundę lub rzadziej, okrążenia, przerwy. Bez sieci, bazy i ekranu.
// Plik czyta przeglądarka i tam zostają trasa oraz tętno. Opis i granice: dokumenty/ANALIZA-BIEGU.md.
// Zasada: czego urządzenie nie zapisało, tego nie ma. Każda miara mówi, z jakiej części czasu powstała.
import {JAKOSC,jakoscZapisu,kadencjaNiewiarygodna,zdaniaJakosci} from './lapy.mjs'
export const LIMIT=25*1024*1024
const PROBEK=400000
function wymagaj(ok,opis='Nie umiem odczytać tego pliku.'){
  if(!ok)throw Object.assign(Error(opis),{kod:400})
}
export const DYSCYPLINY={1:'bieg',2:'rower',5:'pływanie',11:'marsz',17:'marsz'}
const EPOKA=Date.UTC(1989,11,31)
const R=6371000,rad=x=>x*Math.PI/180
export const odleglosc=(a,b)=>{
  const h=Math.sin(rad(b.lat-a.lat)/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(rad(b.lon-a.lon)/2)**2
  return 2*R*Math.asin(Math.sqrt(Math.min(1,h)))
}

// ── FIT ──
// Pola wiadomości record: [nazwa, dzielnik, przesunięcie, ze znakiem].
const REC={0:['lat',2**31/180,0,1],1:['lon',2**31/180,0,1],2:['wys',5,500],3:['tetno',1,0],4:['kad',1,0],5:['d',100,0],6:['v',1000,0],7:['moc',1,0],13:['temp',1,0,1],39:['oscylacja',10,0],41:['kontakt',10,0],53:['kadU',128,0],73:['v2',1000,0],78:['wys2',5,500],85:['krok',10,0]}
function suma(b){
  let x=0
  for(const n of b){x^=n;for(let i=0;i<8;i++)x=x&1?(x>>>1)^0xa001:x>>>1}
  return x
}
function czytajFit(b){
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength)
  let i=b[0]
  wymagaj([12,14].includes(i)&&String.fromCharCode(...b.subarray(8,12))==='.FIT','To nie jest plik FIT.')
  const koniec=i+v.getUint32(4,true)
  wymagaj(koniec+2<=b.length,'Plik FIT jest urwany. Pobierz go z zegarka jeszcze raz.')
  wymagaj(!suma(b.subarray(0,koniec+2)),'Plik FIT jest uszkodzony: nie zgadza się suma kontrolna.')
  const typy=[],rekordy=[],lapy=[],sesje=[],zdarzenia=[]
  let czas=null
  while(i<koniec){
    const h=b[i++],skrocony=!!(h&128),id=skrocony?h>>5&3:h&15
    if(!skrocony&&h&64){
      wymagaj(i+5<=koniec)
      const le=b[i+1]===0,numer=v.getUint16(i+2,le),pola=[],ile=b[i+4]
      i+=5
      const dodaj=(n,obce)=>{wymagaj(i+3*n<=koniec);for(let j=0;j<n;j++,i+=3)pola.push([obce?-1:b[i],b[i+1],b[i+2]])}
      dodaj(ile,false)
      if(h&32)dodaj(b[i++],true)
      typy[id]={numer,le,pola}
      continue
    }
    const typ=typy[id]
    wymagaj(typ)
    const w={}
    for(const [nr,n,t] of typ.pola){
      wymagaj(i+n<=koniec)
      if(nr>=0&&(n===1||n===2||n===4)){
        const znak=[1,131,133].includes(t),x=n===4?znak?v.getInt32(i,typ.le):v.getUint32(i,typ.le):n===2?znak?v.getInt16(i,typ.le):v.getUint16(i,typ.le):znak?v.getInt8(i):b[i]
        if(x!==(znak?2**(8*n-1)-1:2**(8*n)-1))w[nr]=x
      }
      i+=n
    }
    // Skrócony nagłówek niesie pięć najmłodszych bitów czasu.
    if(skrocony&&czas!==null)w[253]=czas+((h&31)-(czas&31)+32)%32
    if(w[253]!==undefined)czas=w[253]
    if(typ.numer===20)rekordy.push(w)
    else if(typ.numer===19)lapy.push(w)
    else if(typ.numer===18)sesje.push(w)
    else if(typ.numer===21&&w[0]===0)zdarzenia.push(w)
    wymagaj(rekordy.length<=PROBEK,'Ten plik ma za dużo próbek.')
  }
  const probki=rekordy.filter(w=>w[253]!==undefined).map(w=>{
    const p={t:w[253]}
    for(const [nr,[n,dziel,przes]] of Object.entries(REC))if(w[nr]!==undefined)p[n]=w[nr]/dziel-przes
    if(p.wys2!==undefined)p.wys=p.wys2
    if(p.v2!==undefined)p.v=p.v2
    if(p.kad!==undefined)p.kad+=p.kadU??0
    if(p.krok!==undefined)p.krok/=1000
    delete p.wys2;delete p.v2;delete p.kadU
    return p
  })
  // Stop i start stopera zapisuje samo urządzenie, więc te przerwy są pewne.
  const stopy=[]
  let stop=null
  for(const z of zdarzenia){
    if([1,4].includes(z[1])&&stop===null)stop=z[253]
    if(z[1]===0&&stop!==null){if(z[253]>stop)stopy.push([stop,z[253]]);stop=null}
  }
  return {format:'FIT',utc:EPOKA,probki,stopy,
    lapy:lapy.filter(w=>w[2]!==undefined&&w[7]>0).map(w=>({od:w[2],do:w[2]+w[7]/1000,rodzaj:w[24]===0?'ręczne':w[24]===7?'koniec':'automatyczne',...(w[23]===undefined?{}:{przerwa:[1,4].includes(w[23]),zKroku:true})})),
    czesci:sesje.filter(w=>w[2]!==undefined&&w[7]>0).map(w=>({od:w[2],do:w[2]+w[7]/1000,dyscyplina:DYSCYPLINY[w[5]]??'inna',wewnatrz:[1,6,14,17].includes(w[6]),...(w[8]?{stoper:w[8]/1000}:{}),...(w[9]?{metry:w[9]/100}:{})}))}
}

// ── GPX i TCX ──
// Mały czytnik znaczników bez encji i deklaracji, wspólny dla przeglądarki i testów.
export function drzewo(xml){
  wymagaj(!/<!DOCTYPE|<!ENTITY|<!\[CDATA\[|\0/i.test(xml),'Ten plik zawiera niedozwolone deklaracje.')
  const korzen={n:'',a:{},d:[],t:''},stos=[korzen],re=/<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<(\/?)([\w.:-]+)((?:\s+[\w.:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/gy
  let gdzie=0
  for(let m;(m=re.exec(xml));){
    gdzie=re.lastIndex
    const [,zamyka,nazwa,atrybuty,sam,tekst]=m,g=stos.at(-1)
    if(tekst!==undefined){g.t+=tekst;continue}
    if(!nazwa)continue
    const n=nazwa.replace(/^.*:/,'')
    if(zamyka){wymagaj(stos.length>1&&g.n===n,'Plik jest urwany albo uszkodzony.');stos.pop();continue}
    const e={n,a:{},d:[],t:''}
    for(const [,k,v1,v2] of atrybuty.matchAll(/([\w.:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g))e.a[k.replace(/^.*:/,'')]=v1??v2
    g.d.push(e)
    if(!sam){stos.push(e);wymagaj(stos.length<40)}
  }
  wymagaj(stos.length===1&&gdzie===xml.length&&korzen.d.length===1,'Plik jest urwany albo uszkodzony.')
  return korzen.d[0]
}
const dz=(e,n)=>e?e.d.filter(x=>x.n===n):[],pierwszy=(e,...s)=>s.reduce((x,n)=>x&&dz(x,n)[0],e)
const wszedzie=(e,n)=>{for(const x of e?.d??[]){if(x.n===n)return x;const y=wszedzie(x,n);if(y)return y}}
const num=e=>{const t=e?.t.trim();return t&&/^[+-]?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(t)?Number(t):undefined}
const CZAS=/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(Z|[+-]\d\d:\d\d)?$/
// Bez strefy czasowej znamy odstępy między próbkami, ale nie godzinę startu.
const czasPliku=(t,o)=>{
  const m=CZAS.exec(t?.trim()??'')
  if(!m)return NaN
  if(!m[1])o.bezStrefy=true
  return Date.parse(m[1]?m[0]:m[0]+'Z')/1000
}
const czysta=o=>{for(const k of Object.keys(o))if(o[k]===undefined)delete o[k];return o}
const sport=t=>/run/i.test(t??'')?'bieg':/bik|cycl|ride/i.test(t??'')?'rower':/swim/i.test(t??'')?'pływanie':/walk|hik/i.test(t??'')?'marsz':t?'inna':'nieznana'
function czytajGpx(k,o){
  const slady=dz(k,'trk'),probki=[],stopy=[],czesci=[],segmenty=[]
  wymagaj(slady.length,'Ten GPX to sama trasa bez treningu. Można z niej wczytać profil do planu startu.')
  for(const s of slady){
    const od=probki.length
    for(const [nr,seg] of dz(s,'trkseg').entries()){
      const przed=nr&&probki.at(-1)
      segmenty.push(probki.length)
      for(const x of dz(seg,'trkpt')){
        const e=pierwszy(x,'extensions')
        probki.push(czysta({t:czasPliku(pierwszy(x,'time')?.t,o),lat:Number(x.a.lat),lon:Number(x.a.lon),wys:num(pierwszy(x,'ele')),tetno:num(wszedzie(e,'hr')),kad:num(wszedzie(e,'cad')),temp:num(wszedzie(e,'atemp')),moc:num(wszedzie(e,'power')??wszedzie(e,'PowerInWatts'))}))
      }
      const po=probki[przed?probki.indexOf(przed)+1:-1]
      if(przed&&po&&po.t>przed.t)stopy.push([przed.t,po.t])
    }
    if(probki.length>od)czesci.push({od:probki[od].t,do:probki.at(-1).t,dyscyplina:sport(pierwszy(s,'type')?.t)})
  }
  return {format:'GPX',utc:0,probki,stopy,lapy:[],czesci,segmenty}
}
// Plik z aplikacji BiegaMy Bieg z trasą. Dystans każdej próbki policzył silnik telefonu, ten sam, który podał wynik, więc mapa i podsumowanie nie mogą się rozejść.
export function czytajTelefon(o,nazwa=''){
  const s=o.slad,t=o.trening,liczba=(x,a,b)=>typeof x==='number'&&Number.isFinite(x)&&x>=a&&x<=b,para=w=>Array.isArray(w)&&liczba(w[0],0,31622400)&&liczba(w[1],w[0],31622400)
  wymagaj(s?.v===1&&Array.isArray(s.probki)&&s.probki.length>=2&&s.probki.length<=PROBEK&&Array.isArray(s.przerwy)&&s.przerwy.every(para)&&Array.isArray(s.okrazenia)&&s.okrazenia.every(para)&&liczba(t?.utc,1,4102444800000),'Ślad w tym pliku jest uszkodzony.')
  let przed=-1
  const probki=s.probki.map(w=>{
    wymagaj(Array.isArray(w)&&liczba(w[0],0,31622400)&&w[0]>przed&&liczba(w[1],0,1e7)&&(w[2]===null&&w[3]===null||liczba(w[2],-90,90)&&liczba(w[3],-180,180))&&(w[4]==null||liczba(w[4],-500,9000)),'Ślad w tym pliku jest uszkodzony.')
    przed=w[0]
    return czysta({t:w[0],d:w[1],lat:w[2]??undefined,lon:w[3]??undefined,wys:w[4]??undefined})
  })
  const koniec=probki.at(-1).t
  return {nazwa,format:'telefon',bezStrefy:false,czesci:[{nr:0,dyscyplina:'bieg',utc:t.utc,sekundy:Math.round(koniec)}],
    surowe:{format:'telefon',utc:t.utc,probki,stopy:s.przerwy.map(w=>[w[0],w[1]]),lapy:s.okrazenia.map(w=>({od:w[0],do:w[1],rodzaj:'ręczne'})),czesci:[{od:0,do:koniec,dyscyplina:'bieg'}]}}
}
function czytajTcx(k,o){
  const probki=[],lapy=[],czesci=[],stopy=[]
  for(const a of k.d.filter(x=>x.n==='Activities').flatMap(x=>[...dz(x,'Activity'),...dz(x,'MultiSportSession').flatMap(m=>[...dz(m,'FirstSport'),...dz(m,'NextSport')]).flatMap(m=>dz(m,'Activity'))])){
    const od=probki.length
    for(const l of dz(a,'Lap')){
      const p=probki.length
      for(const x of dz(l,'Track').flatMap(t=>dz(t,'Trackpoint'))){
        const m=pierwszy(x,'Position'),e=pierwszy(x,'Extensions')
        probki.push(czysta({t:czasPliku(pierwszy(x,'Time')?.t,o),lat:num(pierwszy(m,'LatitudeDegrees')),lon:num(pierwszy(m,'LongitudeDegrees')),wys:num(pierwszy(x,'AltitudeMeters')),d:num(pierwszy(x,'DistanceMeters')),tetno:num(pierwszy(x,'HeartRateBpm','Value')),
          kad:num(pierwszy(x,'Cadence')??wszedzie(e,'RunCadence')),v:num(wszedzie(e,'Speed')),moc:num(wszedzie(e,'Watts'))}))
      }
      const start=czasPliku(l.a.StartTime,o),trwa=num(pierwszy(l,'TotalTimeSeconds')),t=pierwszy(l,'TriggerMethod')?.t.trim()
      if(trwa>0&&Number.isFinite(start))lapy.push({od:start,do:start+trwa,rodzaj:t==='Manual'?'ręczne':'automatyczne',...(pierwszy(l,'Intensity')?.t.trim()==='Resting'?{przerwa:true,zKroku:true}:{})})
      if(p&&probki[p]&&p>od&&probki[p].t-probki[p-1].t>10)stopy.push([probki[p-1].t,probki[p].t])
    }
    if(probki.length>od)czesci.push({od:probki[od].t,do:probki.at(-1).t,dyscyplina:sport(a.a.Sport)})
  }
  wymagaj(probki.length,'Ten plik TCX nie ma żadnych próbek.')
  return {format:'TCX',utc:0,probki,stopy,lapy,czesci}
}

// ── Wspólna postać ──
// Najszybszy ruch, który uznajemy za pomiar, w m/s. Szybszy skok to błąd odbiornika: zostaje na wykresie dystansu, ale nie robi rekordów.
const SZYBKO={bieg:11,marsz:8,'pływanie':4,rower:30,inna:40,nieznana:40}
export const POLA={tempo:'v',tetno:'tetno',wysokosc:'wys',nachylenie:'nach',moc:'moc',kadencja:'kad',krok:'krok',temperatura:'temp',oscylacja:'oscylacja',kontakt:'kontakt'}
export function czytajPrzebieg(b,nazwa=''){
  wymagaj(b instanceof Uint8Array&&b.length>20,'Ten plik jest pusty.')
  wymagaj(b.length<=LIMIT,'Plik jest większy niż 25 MB.')
  const o={}
  let s
  if(String.fromCharCode(...b.subarray(8,12))==='.FIT')s=czytajFit(b)
  else{
    let xml
    try{xml=new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{wymagaj(false,'Wybierz plik FIT, GPX albo TCX.')}
    wymagaj(/<(?:\w+:)?(gpx|TrainingCenterDatabase)[\s>]/.test(xml.slice(0,4000)),'Wybierz plik FIT, GPX albo TCX.')
    const k=drzewo(xml.replace(/^\ufeff/,''))
    s=k.n==='gpx'?czytajGpx(k,o):czytajTcx(k,o)
  }
  wymagaj(s.probki.length>=2,'Ten plik nie ma przebiegu treningu.')
  wymagaj(s.probki.length<=PROBEK,'Ten plik ma za dużo próbek.')
  if(!s.czesci.length)s.czesci=[{od:s.probki[0].t,do:s.probki.at(-1).t,dyscyplina:'nieznana'}]
  return {nazwa,format:s.format,bezStrefy:!!o.bezStrefy,czesci:s.czesci.map(({od,do:koniec,...c},i)=>({...c,nr:i,utc:o.bezStrefy?null:s.utc+od*1000,sekundy:Math.round(koniec-od)})),surowe:s}
}
// Jedna część pliku gotowa do liczenia. t w sekundach od startu, d w metrach od startu, v w m/s, kad w krokach na minutę.
export function przebieg(plik,nr=0){
  const s=plik.surowe,c=s.czesci[nr]
  wymagaj(c)
  const uwagi=[],l=[]
  let cofniete=0,ostatni=-Infinity
  for(const p of s.probki){
    if(!Number.isFinite(p.t)||p.t<c.od||p.t>c.do+1)continue
    if(p.t<=ostatni){cofniete++;continue}
    ostatni=p.t
    const x={...p,t:p.t-c.od}
    if(x.lat!==undefined&&!(Math.abs(x.lat)<=90&&Math.abs(x.lon)<=180)||x.lat===0&&x.lon===0){delete x.lat;delete x.lon}
    if(x.tetno!==undefined&&!(x.tetno>=25&&x.tetno<=250))delete x.tetno
    l.push(x)
  }
  wymagaj(l.length>=2,'Ta część pliku nie ma próbek.')
  if(cofniete)uwagi.push('Pominięte próbki z powtórzonym albo cofniętym czasem: '+cofniete+'.')
  if(plik.bezStrefy)uwagi.push('Plik nie podaje strefy czasowej, więc nie znamy godziny startu. Czasy w środku treningu są prawidłowe.')
  // Dystans z urządzenia, a gdy go nie ma, ze śladu. Nigdy nie mieszamy obu.
  const zUrzadzenia=l.filter(x=>x.d!==undefined).length>=l.length*.5,maSlad=l.filter(x=>x.lat!==undefined).length>=2
  let d=0,ost=null,skoki=0
  const szybko=SZYBKO[c.dyscyplina]??40,baza=zUrzadzenia?l.find(x=>x.d!==undefined).d:0
  for(const x of l){
    if(zUrzadzenia){
      const nowy=x.d===undefined?null:x.d-baza
      if(nowy!==null){if(nowy-d>szybko*Math.max(1,x.t-(ost?.t??0))){x.skok=true;skoki++}d=Math.max(d,nowy);ost=x}
    }else if(maSlad&&x.lat!==undefined){
      if(ost){const m=odleglosc(ost,x);if(m>szybko*Math.max(1,x.t-ost.t)){x.skok=true;skoki++}d+=m}
      ost=x
    }
    x.d=d
  }
  const dystans=zUrzadzenia?'urządzenie':maSlad?'ślad GPS':null
  if(!dystans)uwagi.push('W pliku nie ma dystansu ani śladu, więc nie policzę tempa.')
  else if(!maSlad)uwagi.push('W pliku nie ma śladu GPS. Dystans podało urządzenie.')
  if(skoki)uwagi.push('Miejsca, w których pozycja przeskoczyła szybciej, niż da się biec: '+skoki+'. Nie liczą się do najlepszych odcinków.')
  // Kadencja biegu bywa liczona dla jednej nogi. FIT zawsze, w GPX i TCX poznajemy to po wartości.
  const kad=l.map(x=>x.kad).filter(x=>x>0).sort((a,b)=>a-b),polowa=kad[kad.length>>1]
  const razy=['bieg','marsz'].includes(c.dyscyplina)&&(plik.format==='FIT'||polowa<120)?2:1
  for(const x of l)if(x.kad!==undefined)x.kad*=razy
  // Kadencji, z którą nie da się biec, nie liczymy ani do średniej, ani do długości kroku (F15). Tak samo jak tętna spoza ludzkich granic.
  const zaSzybka=['bieg','marsz'].includes(c.dyscyplina)?kadencjaNiewiarygodna(l.map(x=>x.kad??0)):null
  if(zaSzybka){
    for(const x of l)if(x.kad>JAKOSC.kadencja){delete x.kad;delete x.krok}
    uwagi.push(...zdaniaJakosci({cofniecia:[],luki:[],kadencja:zaSzybka}))
  }
  // Przerwy: stoper zatrzymany przez urządzenie, dziura w zapisie albo co najmniej 10 sekund prawie bez ruchu.
  // Licznik, który się cofnął, wygląda na wykresie jak postój. Człowiek ma o tym wiedzieć, zanim oceni tempo (F07, F12).
  if(zUrzadzenia)for(const z of zdaniaJakosci(jakoscZapisu(s.probki.filter(x=>x.t>=c.od&&x.t<=c.do+1).map(x=>({t:x.t,...(x.d===undefined?{}:{cm:Math.round(x.d*100)}),...(x.lat===undefined?{}:{sz:x.lat,dl:x.lon})})),s.stopy.flatMap(([a,b])=>[{t:a,stan:4},{t:b,stan:0}]))))uwagi.push(z)
  const przerwy=s.stopy.filter(([a,b])=>a>=c.od&&b<=c.do+1).map(([a,b])=>({od:a-c.od,do:b-c.od,skad:'stoper'}))
  if(dystans){
    let stoi=null
    const zamknij=k=>{if(stoi!==null&&k-stoi>=10)przerwy.push({od:stoi,do:k,skad:'brak ruchu'});stoi=null}
    for(let i=1;i<l.length;i++){
      const dt=l[i].t-l[i-1].t,wolno=(l[i].d-l[i-1].d)/dt<.5
      if(wolno)stoi??=l[i-1].t
      else zamknij(l[i-1].t)
    }
    zamknij(l.at(-1).t)
  }
  przerwy.sort((a,b)=>a.od-b.od)
  const zlozone=[]
  for(const x of przerwy){const y=zlozone.at(-1);if(y&&x.od<=y.do){y.do=Math.max(y.do,x.do);if(x.skad==='stoper')y.skad='stoper'}else zlozone.push({...x})}
  // Tempo chwilowe z okna około 10 sekund, bez przechodzenia przez przerwę. Surowa prędkość odbiornika skacze za mocno, żeby ją czytać.
  if(dystans)for(let i=0,a=0,b=0;i<l.length;i++){
    while(l[a].t<l[i].t-5)a++
    while(b<l.length-1&&l[b+1].t<=l[i].t+5)b++
    const p=zlozone.find(x=>x.od<l[b].t&&x.do>l[a].t)
    if(p&&l[i].t>=p.od&&l[i].t<=p.do){l[i].v=0;continue}
    const A=p&&p.do<=l[i].t?Math.max(a,l.findIndex(x=>x.t>=p.do)):a,B=p&&p.od>=l[i].t?Math.min(b,l.findLastIndex(x=>x.t<=p.od)):b
    l[i].v=l[B].t>l[A].t?(l[B].d-l[A].d)/(l[B].t-l[A].t):undefined
  }
  else for(const x of l)delete x.v
  // Nachylenie z odcinka co najmniej 50 m. Wysokość z zegarka faluje, więc krótszy odcinek pokazywałby szum.
  if(dystans&&l.some(x=>x.wys!==undefined))for(let i=0,a=0,b=0;i<l.length;i++){
    while(a<i&&l[i].d-l[a+1].d>=25)a++
    while(b<l.length-1&&l[b].d-l[i].d<25)b++
    const m=l[b].d-l[a].d
    if(m>=40&&l[a].wys!==undefined&&l[b].wys!==undefined)l[i].nach=(l[b].wys-l[a].wys)/m*100
  }
  if(['bieg','marsz'].includes(c.dyscyplina))for(const x of l)if(x.krok===undefined&&x.v>1&&x.kad>0)x.krok=x.v*60/x.kad,x.krokLiczony=true
  const koniec=l.at(-1).t
  return {format:plik.format,nazwa:plik.nazwa,dyscyplina:c.dyscyplina,wewnatrz:!!c.wewnatrz,utc:plik.bezStrefy?null:s.utc+c.od*1000,czas:koniec,metry:dystans?l.at(-1).d:null,dystans,stoper:c.stoper??null,
    probki:l,przerwy:zlozone,ma:Object.fromEntries(Object.entries(POLA).map(([n,k])=>[n,l.some(x=>x[k]!==undefined&&(k!=='v'||x.v>0))])),slad:maSlad,krokLiczony:l.some(x=>x.krokLiczony),uwagi,
    okrazenia:s.lapy.filter(x=>x.od>=c.od-1&&x.od<c.do).map(x=>({...x,od:Math.max(0,x.od-c.od),do:Math.min(koniec,x.do-c.od)})).filter(x=>x.do>x.od)}
}

// ── Miary fragmentu ──
const szukaj=(l,t,k='t')=>{let a=0,b=l.length-1;while(a<b){const s=a+b>>1;if(l[s][k]<t)a=s+1;else b=s}return a}
export function dystansW(p,t){
  const l=p.probki,i=szukaj(l,t)
  if(!i||l[i].t<=t)return l[i].d
  const a=l[i-1],b=l[i]
  return a.d+(b.d-a.d)*(t-a.t)/(b.t-a.t)
}
export function czasW(p,d){
  const l=p.probki,i=szukaj(l,d,'d')
  if(!i)return l[0].t
  const a=l[i-1],b=l[i]
  return b.d>a.d?a.t+(b.t-a.t)*Math.max(0,Math.min(1,(d-a.d)/(b.d-a.d))):b.t
}
const przerwyW=(p,a,b)=>p.przerwy.reduce((n,x)=>n+Math.max(0,Math.min(b,x.do)-Math.max(a,x.od)),0)
// Średnie ważone czasem. Próbka trwa do następnej, ale najwyżej 10 sekund, żeby dziura w zapisie nie udawała pomiaru.
export function miary(p,od=0,koniec=p.czas){
  od=Math.max(0,od);koniec=Math.min(p.czas,koniec)
  wymagaj(koniec>od,'Zaznacz dłuższy fragment.')
  const l=p.probki,i0=Math.max(0,szukaj(l,od)-1),ruch=koniec-od-przerwyW(p,od,koniec),metry=p.metry===null?null:dystansW(p,koniec)-dystansW(p,od),z={}
  let w0=null,wGore=0,wDol=0
  for(let i=i0;i<l.length&&l[i].t<koniec;i++){
    const x=l[i],a=Math.max(od,x.t),b=Math.min(koniec,l[i+1]?.t??x.t,x.t+10),dt=b-a
    if(dt>0)for(const k of ['tetno','moc','kad','krok','temp','oscylacja','kontakt'])if(x[k]!==undefined&&!(['kad','krok'].includes(k)&&!(x.v>.5))){
      const m=z[k]??={s:0,n:0,min:Infinity,max:-Infinity}
      m.s+=x[k]*dt;m.n+=dt;m.min=Math.min(m.min,x[k]);m.max=Math.max(m.max,x[k])
    }
    // Przewyższenie liczymy z progiem 2 m, bo drobne falowanie wysokości sumowałoby się w góry, których nie było.
    if(x.wys!==undefined&&x.t>=od){if(w0===null)w0=x.wys;else if(x.wys-w0>=2){wGore+=x.wys-w0;w0=x.wys}else if(w0-x.wys>=2){wDol+=w0-x.wys;w0=x.wys}}
  }
  const m=k=>z[k]&&z[k].n>=Math.min(5,(koniec-od)/2)?{srednia:z[k].s/z[k].n,min:z[k].min,max:z[k].max,pokrycie:Math.min(1,z[k].n/Math.max(1,ruch))}:null
  return {od,do:koniec,czas:koniec-od,ruch,metry,tempo:metry>0&&ruch>0?ruch/metry*1000:null,tempoCalkowite:metry>0?(koniec-od)/metry*1000:null,predkosc:metry>0&&ruch>0?metry/ruch*3.6:null,
    tetno:m('tetno'),moc:m('moc'),kadencja:m('kad'),krok:m('krok'),temperatura:m('temp'),oscylacja:m('oscylacja'),kontakt:m('kontakt'),wGore:p.ma.wysokosc?Math.round(wGore):null,wDol:p.ma.wysokosc?Math.round(wDol):null}
}
// Równe odcinki liczone z dystansu. Ostatni jest krótszy i ma to napisane.
export function kilometry(p,krok=1000){
  if(!(p.metry>0))return []
  wymagaj(krok>=100&&p.metry/krok<=1000)
  const g=[]
  for(let d=0;d<p.metry-1;d+=krok)g.push([czasW(p,d),czasW(p,Math.min(p.metry,d+krok)),d+krok>p.metry+1])
  return g.filter(([a,b])=>b>a).map(([a,b,niepelny],i)=>({nr:i+1,...miary(p,a,b),...(niepelny?{niepelny:true}:{})}))
}
export const okrazenia=p=>p.okrazenia.map((x,i)=>({nr:i+1,rodzaj:x.rodzaj,...(x.przerwa!==undefined?{przerwa:x.przerwa}:{}),...miary(p,x.od,x.do)}))
// Najszybszy fragment danej długości, z postojami w środku. Fragment ze skokiem pozycji odpada w całości.
export function najlepsze(p,dystanse){
  const l=p.probki
  if(!(p.metry>0))return []
  const skoki=[]
  l.forEach((x,i)=>{if(x.skok)skoki.push([l[i-1]?.d??0,x.d])})
  const czysty=(a,b)=>!skoki.some(([x,y])=>x<b&&y>a)
  return dystanse.filter(m=>m<=p.metry+.5).map(m=>{
    let naj=null
    const proba=od=>{
      if(od<0||od+m>p.metry+.5||!czysty(od,od+m))return
      const a=czasOd(p,od),b=czasW(p,Math.min(p.metry,od+m)),t=b-a
      if(t>0&&(!naj||t<naj.czas))naj={metry:m,czas:t,od:a,do:b}
    }
    for(const x of l){proba(x.d);proba(x.d-m)}
    return naj
  }).filter(Boolean)
}
// Początek fragmentu to ostatnia chwila na tym dystansie: postój przed ruszeniem nie wchodzi do wyniku.
const czasOd=(p,d)=>{
  const l=p.probki,i=ostatniNie(l,d),a=l[i],b=l[i+1]
  return !b||b.d<=a.d?a.t:a.t+(b.t-a.t)*Math.max(0,(d-a.d)/(b.d-a.d))
}
const ostatniNie=(l,d)=>{let a=0,b=l.length-1;while(a<b){const s=a+b+1>>1;if(l[s].d<=d)a=s;else b=s-1}return a}
// Porównanie dwóch fragmentów. Różnica stoi tylko przy miarach, które mają oba.
export function roznice(a,b){
  const r=(x,y)=>x==null||y==null?null:y-x
  return {tempo:r(a.tempo,b.tempo),tetno:r(a.tetno?.srednia,b.tetno?.srednia),moc:r(a.moc?.srednia,b.moc?.srednia),kadencja:r(a.kadencja?.srednia,b.kadencja?.srednia),krok:r(a.krok?.srednia,b.krok?.srednia)}
}
// Czas w pięciu strefach tętna albo tempa. Granice podaje człowiek albo profil, plik ich nie zna.
export function czasWStrefach(p,pole,granice,od=0,koniec=p.czas){
  const l=p.probki,w=Array(granice.length+1).fill(0)
  let bez=0
  for(let i=Math.max(0,szukaj(l,od)-1);i<l.length-1&&l[i].t<koniec;i++){
    const dt=Math.min(koniec,l[i+1].t,l[i].t+10)-Math.max(od,l[i].t),x=l[i][pole]
    if(dt<=0)continue
    if(x===undefined||pole==='v'&&!(x>0))bez+=dt
    else w[granice.filter(g=>x>=g).length]+=dt
  }
  return {strefy:w,bez}
}
// TRIMP Banistera: minuty ruchu × rezerwa tętna × waga wykładnicza. Wymaga tętna maksymalnego i spoczynkowego podanych przez osobę.
// Wykładnik 1,92 opisano dla mężczyzn, 1,67 dla kobiet. To inna skala niż punkty BiegaMy i nie wolno ich dodawać.
export function trimp(p,{maks,spoczynkowe,wykladnik=1.92}){
  wymagaj(maks>spoczynkowe+20&&maks<=240&&spoczynkowe>=25&&[1.92,1.67].includes(wykladnik),'Sprawdź tętno maksymalne i spoczynkowe.')
  const l=p.probki
  let s=0,n=0
  for(let i=0;i<l.length-1;i++){
    const dt=Math.min(l[i+1].t-l[i].t,10)-przerwyW(p,l[i].t,Math.min(l[i+1].t,l[i].t+10)),x=l[i].tetno
    if(!(dt>0)||x===undefined)continue
    const r=Math.max(0,Math.min(1,(x-spoczynkowe)/(maks-spoczynkowe)))
    s+=dt/60*r*.64*Math.exp(wykladnik*r)
    n+=dt
  }
  const ruch=p.czas-przerwyW(p,0,p.czas)
  if(n<ruch*.9)return {stan:'za mało danych',pokrycie:ruch?n/ruch:0}
  return {stan:'policzone',trimp:Math.round(s*10)/10,pokrycie:Math.min(1,n/ruch)}
}
// Profil samej trasy (GPX bez czasu): odcinki co „krok” metrów z sumą podejść. Bez wysokości w pliku podejść nie zgadujemy.
export function profilTrasy(b,krok=5000){
  wymagaj(b.length<=LIMIT,'Plik jest za duży.')
  const k=drzewo(new TextDecoder().decode(b).replace(/^\uFEFF/,'').trim())
  wymagaj(k.n==='gpx','Profil wczytasz z pliku GPX.')
  const l=[...dz(k,'trk').flatMap(t=>dz(t,'trkseg')).flatMap(s=>dz(s,'trkpt')),...dz(k,'rte').flatMap(t=>dz(t,'rtept'))].map(x=>({lat:Number(x.a.lat),lon:Number(x.a.lon),wys:num(pierwszy(x,'ele'))}))
  wymagaj(l.length>1&&l.every(x=>Math.abs(x.lat)<=90&&Math.abs(x.lon)<=180),'W tym pliku nie ma trasy.')
  const maWys=l.every(x=>x.wys!==undefined),odcinki=[]
  let d=0,w0=l[0].wys,o={od:0,wGore:0,wDol:0}
  for(let i=1;i<l.length;i++){
    d+=odleglosc(l[i-1],l[i])
    const r=maWys?l[i].wys-w0:0
    if(Math.abs(r)>=3){o[r>0?'wGore':'wDol']+=Math.abs(r);w0=l[i].wys}
    if(d>=o.od+krok||i===l.length-1){odcinki.push({od:Math.round(o.od),do:Math.round(d),wGore:maWys?Math.round(o.wGore):null,wDol:maWys?Math.round(o.wDol):null});o={od:d,wGore:0,wDol:0}}
  }
  const s=n=>maWys?odcinki.reduce((x,v)=>x+v[n],0):null
  return {metry:Math.round(d),wGore:s('wGore'),wDol:s('wDol'),odcinki}
}
