// Ograniczony dekoder FIT Activity. Współrzędne i rekordy GPS zostają w pliku.
// Lap: start w sekundach FIT, czas całkowity i aktywny w ms, cm, bpm, W,
// cykle/min, intensity, lap_trigger, opcjonalny ułamek w 1/128 cyklu.
// Etykieta konkretnej próbki kontrolnej. Skrót z klienta nie poświadcza urządzenia.
export const probnyHash='dc0218c5845970be70e9114dfd738c2f3a4fa81f68a655932398ca279f046afa'
const probki=new Set([probnyHash,
  'e6d502588238ab9c8ab377dc952073c249b15e097dd246c7cdf0c0c6d9959386',
  'e745200666fd959425947d9dc5c5a74375edf35cecadb06a3696f803e27f92c6',
  '69eddfdbbb99396d7142e65e32e39f44941cd3dc5ae1e318a9717edd0534db1c'
])
export const czyProbka=hash=>probki.has(hash)
export const limitPliku=25*1024*1024
function sprawdz(ok,tekst='Sprawdź dane okrążeń.'){
  if(!ok)throw Object.assign(Error(tekst),{kod:400})
}
export function crc(b){
  let x=0
  for(const n of b){
    x^=n
    for(let i=0;i<8;i++)x=x&1?(x>>>1)^0xa001:x>>>1
  }
  return x
}
// slad: dystans i czas całego biegu, które zegarek podał obok okrążeń (podsumowanie sesji i ostatni punkt zapisu). Uszkodzony plik może stracić okrążenie,
// a wtedy suma okrążeń jest za mała, choć w tym samym pliku stoi pełny dystans.
export function czytajFit(b,slad={}){
  sprawdz(b instanceof Uint8Array&&b.length>=14&&b.length<=limitPliku,'Plik FIT musi mieć od 14 bajtów do 25 MB.')
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength)
  let i=b[0]
  const end=b.length-2
  sprawdz([12,14].includes(i)&&String.fromCharCode(...b.slice(8,12))==='.FIT'&&v.getUint32(4,true)===end-i,'Nieprawidłowy nagłówek FIT.')
  sprawdz((i===12||!v.getUint16(12,true)||!crc(b.subarray(0,14)))&&!crc(b),'Niezgodna suma kontrolna FIT.')
  const typy=[],lapy=[]
  let aktywnosc=false,sesje=0
  const probki=[],stoper=[]
  while(i<end){
    const h=b[i++],id=h&15
    sprawdz(!(h&128),'Skompresowane znaczniki czasu FIT nie są jeszcze obsługiwane.')
    if(h&64){
      sprawdz(i+5<=end&&b[i+1]<=1)
      const le=b[i+1]===0,numer=v.getUint16(i+2,le),pola=[]
      const liczba=b[i+4]
      i+=5
      const dodaj=(n,extra)=>{
        sprawdz(i+3*n<=end)
        for(let j=0;j<n;j++,i+=3){
          sprawdz(b[i+1]>0)
          pola.push([extra?-1:b[i],b[i+1],b[i+2]])
        }
      }
      dodaj(liczba,false)
      if(h&32)dodaj(b[i++],true)
      typy[id]={numer,le,pola}
      continue
    }
    sprawdz(typy[id])
    const {numer,le,pola}=typy[id]
    const w={},p={}
    for(const [nr,n,t] of pola){
      sprawdz(i+n<=end)
      if((numer===20||numer===21)&&n===4&&t===134&&(nr===253||nr===5&&numer===20)){const x=v.getUint32(i,le);if(x!==2**32-1)p[nr===5?'cm':'t']=x}
      if(numer===20&&n===4&&t===133&&nr<2){const x=v.getInt32(i,le);if(x!==2**31-1)p[nr?'dl':'sz']=x*180/2**31}
      if(numer===20&&n===1&&t===2&&nr===4&&b[i]!==255)p.kad=b[i]*2
      if(numer===21&&n===1&&nr<2)p[nr?'stan':'co']=b[i]
      const typ=numer===0&&nr===0||numer===18&&nr===5?0:numer===19?
        ({2:134,7:134,8:134,9:134,15:2,17:2,19:132,23:0,24:0,25:0,80:2})[nr]:undefined
      if(typ!==undefined){
        sprawdz(t===typ&&n===(t===134?4:t===132?2:1)&&!Object.hasOwn(w,nr))
        const x=n===4?v.getUint32(i,le):n===2?v.getUint16(i,le):b[i]
        w[nr]=x===2**(8*n)-1?null:x
      }
      const obok=n===4&&t===134&&(numer===18&&nr===9?'sesjaCm':numer===18&&nr===7?'sesjaMs':numer===18&&nr===8?'ruchMs':numer===18&&nr===2?'startS':numer===20&&nr===5?'zapisCm':null)
      if(obok){const x=v.getUint32(i,le);if(x!==2**32-1)slad[obok]=Math.max(slad[obok]??0,x)}
      i+=n
    }
    if(numer===20&&p.t!==undefined)probki.push(p)
    if(numer===21&&p.co===0&&p.t!==undefined)stoper.push(p)
    if(numer===0){sprawdz(!aktywnosc&&w[0]===4);aktywnosc=true}
    if(numer===18)sprawdz(++sesje===1&&w[5]===1,'Wybierz pojedynczą sesję biegową.')
    if(numer===19){
      sprawdz(w[25]==null||w[25]===1)
      const lap=[2,7,8,9,15,19,17,23,24].map(n=>w[n]??null)
      if(w[80]!=null){
        sprawdz(w[80]<128)
        if(w[17]!=null&&w[80])lap.push(w[80])
      }
      lapy.push(lap)
      sprawdz(lapy.length<=40,'Obsługujemy do 40 okrążeń.')
    }
  }
  sprawdz(aktywnosc&&sesje===1&&lapy.length,'Brak sesji z okrążeniami FIT.')
  sprawdzLapy(lapy)
  const jakosc=jakoscZapisu(probki,stoper)
  if(jakosc)slad.jakosc=jakosc
  return lapy
}
// Dwa miejsca, w których suma się zgadza, a przebieg nie jest cały (Astra III, F07 i F12): licznik dystansu cofnął się bez postoju albo przez dłuższą chwilę nie ma
// próbek, choć stoper szedł. Tylko do powiedzenia człowiekowi przed zapisem. Dystansu, czasu ani podziału nie zmieniamy i niczego nie dopisujemy.
// probki: {t,cm} w sekundach i centymetrach, stoper: {t,stan} (1 i 4 to stop, 0 to start). Zwraca null, gdy zapis jest cały.
// slad: droga po śladzie GPS różni się od dystansu z zegarka o ćwierć i co najmniej 300 m (F16, F20). kad: kroków na minutę więcej, niż da się biec (F15).
export const JAKOSC=Object.freeze({cofniecieCm:500,lukaS:30,razy:10,sladM:300,sladCzesc:.25,kadencja:260})
const metryMiedzy=(a,b)=>{const r=Math.PI/180,h=Math.sin((b.sz-a.sz)*r/2)**2+Math.cos(a.sz*r)*Math.cos(b.sz*r)*Math.sin((b.dl-a.dl)*r/2)**2;return 12742000*Math.asin(Math.min(1,Math.sqrt(h)))}
// Droga po śladzie obok dystansu z licznika, tylko tam, gdzie plik ma jedno i drugie. null: zgadzają się albo nie ma czego porównać.
export function sladObokLicznika(probki){
  const l=probki.filter(x=>x.cm!==undefined&&Number.isFinite(x.sz)&&Number.isFinite(x.dl)&&Math.abs(x.sz)<=90&&Math.abs(x.dl)<=180&&(x.sz||x.dl))
  if(l.length<10||l.length<probki.length/2)return null
  let slad=0,licznik=0
  for(let i=1;i<l.length;i++){
    const a=l[i-1],b=l[i]
    // Luka i cofnięty licznik same rozsuwają te dwie drogi. Porównujemy tylko to, co jest po obu stronach.
    if(b.t-a.t>=JAKOSC.lukaS||b.cm<=a.cm-JAKOSC.cofniecieCm)continue
    slad+=metryMiedzy(a,b);licznik+=Math.max(0,b.cm-a.cm)/100
  }
  const roznica=Math.abs(slad-licznik)
  return roznica>=JAKOSC.sladM&&roznica>=JAKOSC.sladCzesc*Math.max(slad,licznik)?{slad:Math.round(slad),licznik:Math.round(licznik)}:null
}
export const kadencjaNiewiarygodna=kad=>{const l=kad.filter(x=>x>0).sort((a,b)=>a-b);return l.length>=10&&l[l.length>>1]>JAKOSC.kadencja?Math.round(l[l.length>>1]):null}
export function jakoscZapisu(probki,stoper=[]){
  const l=probki.filter((x,i)=>!i||x.t>probki[i-1].t),postoje=[]
  if(l.length<10)return null
  let stop=null
  for(const z of stoper){if([1,4].includes(z.stan))stop??=z.t;else if(z.stan===0&&stop!==null){postoje.push([stop,z.t]);stop=null}}
  const odstepy=l.slice(1).map((x,i)=>x.t-l[i].t).sort((a,b)=>a-b),zwykly=odstepy[odstepy.length>>1],cofniecia=[],luki=[]
  for(let i=1;i<l.length;i++){
    const a=l[i-1],b=l[i],od=a.t-l[0].t,koniec=b.t-l[0].t
    if(a.cm!==undefined&&b.cm!==undefined&&a.cm-b.cm>=JAKOSC.cofniecieCm)cofniecia.push({s:koniec,zCm:a.cm,naCm:b.cm})
    const wPostoju=postoje.reduce((n,[p,k])=>n+Math.max(0,Math.min(b.t,k)-Math.max(a.t,p)),0),bez=b.t-a.t-wPostoju
    if(bez>=JAKOSC.lukaS&&bez>zwykly*JAKOSC.razy)luki.push({od,do:koniec,s:bez,cm:a.cm!==undefined&&b.cm!==undefined&&b.cm>=a.cm?b.cm-a.cm:null})
  }
  // Człowiek dostał już zdanie o luce albo cofniętym liczniku, więc drugiego nie dokładamy. Znak przy biegu zostaje, bo reszta zapisu dalej sobie przeczy.
  const sprzeczny=sladObokLicznika(l),slad=sprzeczny&&(cofniecia.length||luki.length)?{...sprzeczny,obok:true}:sprzeczny,kadencja=kadencjaNiewiarygodna(l.map(x=>x.kad??0))
  return cofniecia.length||luki.length||slad||kadencja?{cofniecia,luki,...(slad?{slad}:{}),...(kadencja?{kadencja}:{})}:null
}
const zegarS=s=>{const x=Math.round(s),h=Math.floor(x/3600);return (h?h+':'+String(Math.floor(x%3600/60)).padStart(2,'0'):Math.floor(x/60))+':'+String(x%60).padStart(2,'0')},kmS=cm=>(cm/1e5).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km'
export const zdaniaJakosci=j=>!j?[]:[
  ...j.cofniecia.map(x=>'W '+zegarS(x.s)+' licznik dystansu w zegarku cofnął się z '+kmS(x.zCm)+' do '+kmS(x.naCm)+', chociaż nie było postoju. Dystans całego biegu zostaje z podsumowania, ale tempa z tego miejsca nie da się ocenić.'),
  ...j.luki.map(x=>'Między '+zegarS(x.od)+' a '+zegarS(x.do)+' w pliku nie ma zapisu przez '+zegarS(x.s)+(x.cm?', a przybyło '+kmS(x.cm):'')+'. To nie jest postój. Nie wiadomo, jak wyglądał ten fragment, więc nic o nim nie dopisujemy.'),
  ...j.slad&&!j.slad.obok?['Ślad GPS i licznik zegarka się nie zgadzają: po śladzie '+kmS(j.slad.slad*100)+', według licznika '+kmS(j.slad.licznik*100)+'. Zapisujemy dystans '+(j.slad.zeSladu?'ze śladu':'z licznika')+'. Sprawdź, czy to ten bieg i ta trasa. Na bieżni i pod dachem to zwykła rzecz.']:[],
  ...j.kadencja?['Kadencja w pliku to około '+j.kadencja+' kroków na minutę. Tak się nie da biec, więc nie bierzemy jej do analizy. Dystans i czas zostają.']:[]
]
export function sprawdzLapy(lapy,dokladne=false){
  sprawdz(Array.isArray(lapy)&&lapy.length>0&&lapy.length<=40)
  let koniec=0
  for(const w of lapy){
    sprawdz(Array.isArray(w)&&(w.length===9||w.length===10&&w[6]!=null&&w[9]>0))
    const [start,czas,ruch,cm]=w
    const limity=[4294967294,172800000,172800000,1000000000,254,65534,254,254,254,127]
    sprawdz(w.every((x,j)=>x===null&&j>=2||Number.isSafeInteger(x)&&x>=0&&x<=limity[j]))
    sprawdz(start>0&&czas>0&&ruch<=czas&&w[4]!==0)
    sprawdz(start>=koniec,'Okrążenia nachodzą na siebie lub są w złej kolejności.')
    koniec=start+(dokladne?czas/1000:Math.max(1,Math.floor(czas/1000)))
    sprawdz(koniec-lapy[0][0]<=172800)
  }
}
// Okrążenia bez tętna, gdy osoba nie zgodziła się na jego zapisywanie. Dystans, czas, moc i kadencja zostają.
export const bezTetna=lapy=>lapy.map(w=>w[4]===null?w:[...w.slice(0,4),null,...w.slice(5)])
export function kroki(bloki){
  const wynik=[]
  bloki.forEach((b,i)=>{
    for(let raz=1;raz<=b.powtorzenia;raz++){
      const dane={etap:i+1,raz}
      wynik.push({...dane,nazwa:b.rodzaj+' '+raz,metry:b.metry,sekundy:b.sekundy})
      if(raz<b.powtorzenia&&(b.przerwa||b.truchtSek||b.postojSek))
        wynik.push({...dane,pauza:true,nazwa:'Przerwa '+raz,metry:b.przerwa||undefined,sekundy:b.truchtSek||b.postojSek})
    }
  })
  return wynik
}
export function miary(w){
  const [,czas,ruch,cm,tetno,moc,cykle,intensywnosc,trigger,ulamek=0]=w
  const kadencja=cykle==null?null:cykle+ulamek/128
  const metry=cm===null?null:cm/100
  const sekundy=ruch===null?null:ruch/1000
  const tempo=metry&&sekundy?1000*sekundy/metry:null
  const typ=trigger===0?'ręczne':[1,2,3,4,5,6].includes(trigger)?'automatyczne':trigger===7?'koniec sesji':'urządzenie'
  return {metry,sekundy,tempo,tetno,moc,kadencja,typ,intensywnosc,czasLapu:czas/1000}
}
export function zgodnosc(w,k){
  const m=miary(w)
  const czas=k.pauza?m.czasLapu:m.sekundy
  const cel=k.metry??k.sekundy
  const wartosc=k.metry?m.metry:czas
  if(!wartosc)return null
  return (wartosc-cel)/cel
}
// Uporządkowane dopasowanie z lukami po obu stronach. Identyczne
// powtórzenia bez dodatkowych oznaczeń zawsze wymagają decyzji zawodnika.
export function proponuj(lapy,kroki){
  return analizujLapy(lapy,kroki).mapa
}
export function analizujLapy(lapy,kroki){
  sprawdzLapy(lapy)
  const n=lapy.length,m=kroki.length
  const dp=Array.from({length:n+1},()=>new Float64Array(m+1))
  const wybor=Array.from({length:n},()=>new Uint8Array(m))
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--){
    const k=kroki[j],w=lapy[i],typ=w[7]
    const d=zgodnosc(w,k)
    const znany=[0,1,2,3,4,5].includes(typ)
    const pasuje=!znany||[1,4].includes(typ)===!!k.pauza
    const pkt=d!==null&&Math.abs(d)<=0.15&&pasuje?dp[i+1][j+1]+1-Math.abs(d):-1
    const max=Math.max(pkt,dp[i+1][j],dp[i][j+1])
    dp[i][j]=max
    // Zachowaj wszystkie równorzędne przejścia, także pominięcia.
    const remis=x=>Math.abs(max-x)<1e-10
    wybor[i][j]=(remis(pkt)?1:0)|(remis(dp[i+1][j])?2:0)|(remis(dp[i][j+1])?4:0)
  }
  const mapa=Array(n).fill(0)
  for(let i=0,j=0;i<n&&j<m;){
    const ruch=wybor[i][j]
    if(ruch&1)mapa[i++]=++j
    else if(ruch&2)i++
    else j++
  }
  // Zaczynamy od pierwszej pary. Nie liczymy ścieżek, jedynie
  // osiągalne przypisania każdego okrążenia w optymalnych ścieżkach.
  let od=new Uint8Array(m+1)
  od[0]=1
  const warianty=[]
  for(let i=0;i<n;i++){
    const dalej=new Uint8Array(m+1)
    const numery=[]
    let pomin=false
    for(let j=0;j<=m;j++){
      if(!od[j])continue
      const ruch=j===m?2:wybor[i][j]
      if(ruch&1){numery.push(j+1);dalej[j+1]=1}
      if(ruch&2){pomin=true;dalej[j]=1}
      if(ruch&4)od[j+1]=1
    }
    warianty.push(pomin?[0,...numery]:numery)
    od=dalej
  }
  return {mapa,warianty}
}

export function przypisz(lapy,bloki,mapa){
  const lista=kroki(bloki)
  sprawdzLapy(lapy)
  sprawdz(Array.isArray(mapa)&&mapa.length===lapy.length)
  let ostatni=0
  return lapy.map((w,i)=>{
    const nr=mapa[i],k=lista[nr-1],m=miary(w)
    sprawdz(Number.isSafeInteger(nr)&&(!nr||k&&nr>ostatni),'Wybierz etapy w kolejności, bez powtórzeń.')
    if(nr){
      sprawdz(zgodnosc(w,k)!==null,'Brakuje wymaganej miary dla etapu.')
      ostatni=nr
    }
    const etap=k?(k.pauza?-k.etap:k.etap):0
    return {...m,etap,raz:k?.raz??i+1,lap:i+1,start:w[0],
      roznicaCelu:k?zgodnosc(w,k):null}
  })
}
export function bilans(wpisy,bloki){
  const etapy=wpisy.filter(x=>x.etap>0)
  const przerwy=wpisy.filter(x=>x.etap<0)
  const suma=(lista,k)=>lista.length&&lista.every(x=>x[k]!=null)?lista.reduce((s,x)=>s+x[k],0):null
  const metry=suma(etapy,'metry'),sekundy=suma(etapy,'sekundy')
  const razem=bloki.reduce((n,x)=>n+x.powtorzenia,0)
  const zgodne=etapy.filter(w=>Math.abs(w.roznicaCelu)<=0.15).length
  return {metry,sekundy,tempo:metry&&sekundy?sekundy*1000/metry:null,
    przerwy:suma(przerwy,'czasLapu'),ile:etapy.length,razem,zgodne}
}

// GPX 1.1 • tylko jawne segmenty pojedynczego śladu. Dystans 2D na kuli
// o R=6371000 m. Przerwy między segmentami i wysokość nie wchodzą do sumy.
export function czytajGpx(b){
  sprawdz(b instanceof Uint8Array&&b.length&&b.length<=limitPliku)
  const xml=new TextDecoder('utf-8',{fatal:true}).decode(b)
  sprawdz(!/<!DOCTYPE|<!ENTITY|<\?(?!xml\s)|\0/i.test(xml),'Niedozwolona deklaracja w GPX.')
  const ns='http://www.topografix.com/GPX/1/1'
  const root=new DOMParser().parseFromString(xml,'application/xml').documentElement
  const dzieci=(el,n)=>Array.from(el.children).filter(x=>x.namespaceURI===ns&&x.localName===n)
  const trasy=dzieci(root,'trk')
  sprawdz(root.namespaceURI===ns&&root.localName==='gpx'&&root.getAttribute('version')==='1.1'&&trasy.length===1,'Wybierz GPX 1.1 z jednym śladem.')
  const segmenty=dzieci(trasy[0],'trkseg')
  sprawdz(segmenty.length>0&&segmenty.length<=40,'Wybierz od 1 do 40 segmentów GPX.')
  let liczba=0
  function kat(pole,limit){
    sprawdz(typeof pole==='string'&&/^[+-]?\d+(?:\.\d+)?$/.test(pole)&&Math.abs(Number(pole))<=limit,'Błędne współrzędne GPX.')
    return Number(pole)*Math.PI/180
  }
  const lapy=segmenty.map(s=>{
    const punkty=dzieci(s,'trkpt')
    liczba+=punkty.length
    sprawdz(punkty.length>=2&&liczba<=40000,'Potrzeba co najmniej dwóch punktów na segment i najwyżej 40 000 na plik.')
    let a,b,start,t,d=0
    for(const punkt of punkty){
      const lat=kat(punkt.getAttribute('lat'),90),lon=kat(punkt.getAttribute('lon'),180)
      const czasy=dzieci(punkt,'time')
      const iso=czasy[0]?.textContent.trim()
      sprawdz(czasy.length===1&&/^20\d\d-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d)$/.test(iso),'Każdy punkt GPX wymaga czasu ze strefą.')
      const czas=Date.parse(iso),data=iso.slice(0,10)
      sprawdz(Number.isFinite(czas)&&new Date(data).toISOString().startsWith(data)&&(t===undefined||czas>t),'Błędna data lub kolejność punktów GPX.')
      if(t===undefined){
        sprawdz(czas%1000===0,'Początek segmentu wymaga pełnej sekundy.')
        start=czas
      }else{
        const h=Math.sin((lat-a)/2)**2+Math.cos(lat)*Math.cos(a)*Math.sin((lon-b)/2)**2
        d+=12742000*Math.asin(Math.sqrt(Math.min(1,h)))
      }
      a=lat;b=lon;t=czas
    }
    sprawdz(Math.round(d*100)>0,'Brak mierzalnego dystansu segmentu.')
    return [(start-Date.UTC(1989,11,31))/1000,t-start,null,Math.round(d*100),null,null,null,null,null]
  })
  sprawdzLapy(lapy,true)
  return lapy
}

// TCX v2 zamieniamy na ślad GPX i liczymy tą samą drogą, więc ten sam bieg z obu plików daje ten sam wynik. Okrążenia rozdzielone przerwą
// do 10 sekund to jeden ciągły ślad. Dystansu i kalorii wpisanych w pliku nie bierzemy.
export function tcxNaGpx(xml,slad={}){
  sprawdz(!/<!DOCTYPE|<!ENTITY|<\?(?!xml\s)|\0/i.test(xml),'Niedozwolona deklaracja w TCX.')
  const ns='http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2'
  const root=new DOMParser().parseFromString(xml,'application/xml').documentElement
  const dzieci=(el,n)=>Array.from(el.children).filter(x=>x.namespaceURI===ns&&x.localName===n),jedno=(el,n)=>dzieci(el,n)[0]
  sprawdz(root.namespaceURI===ns&&root.localName==='TrainingCenterDatabase','Wybierz TCX w wersji 2.')
  const treningi=dzieci(root,'Activities').flatMap(a=>dzieci(a,'Activity'))
  sprawdz(treningi.length===1,'Plik TCX ma mieć jeden trening.')
  sprawdz(treningi[0].getAttribute('Sport')==='Running','Z pliku TCX czytamy tylko bieg.')
  const punkty=dzieci(treningi[0],'Lap').flatMap(l=>dzieci(l,'Track')).flatMap(t=>dzieci(t,'Trackpoint')).map(p=>{
    const m=jedno(p,'Position')
    return m&&{czas:jedno(p,'Time')?.textContent.trim(),lat:jedno(m,'LatitudeDegrees')?.textContent.trim(),lon:jedno(m,'LongitudeDegrees')?.textContent.trim(),metry:jedno(p,'DistanceMeters')?.textContent.trim()}
  }).filter(Boolean)
  sprawdz(punkty.length>1,'Ten plik TCX nie ma śladu trasy. Bieg z bieżni dopisz ręcznie.')
  const liczba=t=>/^[+-]?\d{1,3}(?:\.\d+)?$/.test(t??''),czasP=t=>/^[0-9T:.Z+-]{20,35}$/.test(t??'')?Date.parse(t):NaN,segmenty=[]
  let t=-Infinity
  for(const p of punkty){
    const c=czasP(p.czas)
    sprawdz(Number.isFinite(c)&&liczba(p.lat)&&liczba(p.lon)&&c>=t,'Błędna data, kolejność albo współrzędne w TCX.')
    if(c===t)continue
    if(c-t>10000)segmenty.push([])
    segmenty.at(-1).push('<trkpt lat="'+p.lat+'" lon="'+p.lon+'"><time>'+p.czas+'</time></trkpt>')
    t=c
  }
  // TCX też niesie licznik zegarka obok śladu. Dystans dalej liczymy ze śladu, ale o sprzeczności mówimy tak samo jak przy FIT.
  const obok=sladObokLicznika(punkty.map(p=>({t:czasP(p.czas)/1000,...(/^\d{1,7}(?:\.\d+)?$/.test(p.metry??'')?{cm:Math.round(p.metry*100)}:{}),sz:+p.lat,dl:+p.lon})).filter((x,i,l)=>!i||x.t>l[i-1].t))
  if(obok)slad.jakosc={cofniecia:[],luki:[],slad:{...obok,zeSladu:true}}
  return '<gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1" creator="One"><trk>'+segmenty.filter(s=>s.length>1).map(s=>'<trkseg>'+s.join('')+'</trkseg>').join('')+'</trk></gpx>'
}
export function czytajTcx(b,slad={}){
  sprawdz(b instanceof Uint8Array&&b.length&&b.length<=limitPliku)
  const gpx=new TextEncoder().encode(tcxNaGpx(new TextDecoder('utf-8',{fatal:true}).decode(b),slad))
  sprawdz(gpx.length<=limitPliku,'Plik TCX jest za długi.')
  return czytajGpx(gpx)
}

// Ten sam bieg według różnych miejsc pliku: suma okrążeń, podsumowanie sesji i ostatni punkt zapisu. Różnica od 50 m i 1 procentu albo od 30 s i 1 procentu
// jest za duża na zaokrąglenia. null: wszystko się zgadza albo zegarek nie podał całości.
const inaczej=(a,b,prog)=>Math.abs(a-b)>=Math.max(prog,Math.max(a,b)/100)
export function rozbieznosc(lapy,slad){
  const suma=lapy.reduce((a,w)=>a+(w[3]??0),0),odLapu=(lapy.at(-1)[0]-lapy[0][0])*1000+lapy.at(-1)[1],start=slad.startS>0&&slad.startS<=lapy[0][0]?slad.startS:lapy[0][0]
  const ms=slad.sesjaMs>0&&slad.sesjaMs<=172800000?slad.sesjaMs:odLapu,inny=(a,b)=>inaczej(a.cm,b.cm,5000)||inaczej(a.ms,b.ms,30000)
  const okrazenia={cm:suma,ms:odLapu},calosci=[]
  for(const cm of [slad.sesjaCm,slad.zapisCm].map((x,i)=>x>0&&x<=1e9?x:i?null:suma)){
    if(cm===null)continue
    const c={cm,ms,start}
    if(inny(c,okrazenia)&&calosci.every(x=>inny(c,x)))calosci.push(c)
  }
  return calosci.length?{okrazenia,calosci}:null
}
// Cały bieg jako jeden odcinek: początek, dystans i czas z podsumowania zegarka, bez podziału na okrążenia, które się z nim nie zgadzają.
export function calyZapis({cm,ms,start},slad){
  return [[start,ms,slad.ruchMs>0&&slad.ruchMs<=ms?slad.ruchMs:null,cm,null,null,null,null,null]]
}
// Bieg z pliku FIT bez planu. Tętno, moc i kadencja nie wychodzą z przeglądarki, więc serwer ich nie przyjmie. Czas w ruchu zna stoper zegarka.
export const bezPomiarow=lapy=>lapy.map(w=>[...w.slice(0,4),null,null,null,null,null])
export function podsumujFit(lapy){
  sprawdzLapy(lapy)
  sprawdz(lapy.every(w=>w.length===9&&w.slice(4).every(n=>n===null)),'Plik zawiera pomiary, których tu nie zapisujemy.')
  const utc=Date.UTC(1989,11,31)+lapy[0][0]*1000
  const ms=(lapy.at(-1)[0]-lapy[0][0])*1000+lapy.at(-1)[1],cm=lapy.reduce((a,w)=>a+(w[3]??0),0)
  const metry=Math.round(cm/100),czas=Math.round(ms/1000)
  sprawdz(utc>=Date.UTC(2000,0,1)&&metry>0&&metry<=10000000&&czas>0&&czas<=172800,'Sprawdź początek, dystans i czas biegu.')
  const ruch=lapy.every(w=>w[2]!==null)?Math.min(czas,Math.round(lapy.reduce((a,w)=>a+w[2],0)/1000))||null:null
  return {utc,metry,czas,cm,ms,lukaMs:Math.max(0,ms-lapy.reduce((a,w)=>a+w[1],0)),ruch}
}
export function podsumujGpx(lapy){
  sprawdzLapy(lapy,true)
  sprawdz(lapy.every(w=>w[2]===null&&w[3]>0&&w.slice(4).every(n=>n===null)),'GPX wymaga segmentów bez danych stopera.')
  const utc=Date.UTC(1989,11,31)+lapy[0][0]*1000
  const ms=(lapy.at(-1)[0]-lapy[0][0])*1000+lapy.at(-1)[1]
  const cm=lapy.reduce((a,w)=>a+w[3],0)
  const metry=Math.round(cm/100),czas=Math.round(ms/1000)
  sprawdz(utc>=Date.UTC(2000,0,1)&&metry>0&&metry<=10000000&&czas>0,'Sprawdź początek, dystans i czas śladu.')
  return {utc,metry,czas,cm,ms,lukaMs:ms-lapy.reduce((a,w)=>a+w[1],0)}
}
