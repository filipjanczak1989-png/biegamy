// Fakty dla integratora. Brak decyzji o rekordach, klasie rekordu lub prognozie.
const sprawdz=(ok,pole)=>{if(!ok)throw new RangeError('Sprawdź pole '+pole+'.')}
const ma=(x,k)=>Object.hasOwn(x,k)
const obiekt=x=>!!x&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype
const liczba=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
const identyfikator=x=>typeof x==='string'&&/^[a-zA-Z0-9._/-]{1,120}$/.test(x)
const zrodla=['ocr','reczny','zegarek','fit','gpx','tcx','world','organizator']
const miejsca=['stadion','ulica','bieznia-mechaniczna','teren','world']
const charaktery=['zawody','trening','start-treningowy']
const statusy=['ukończony','DNS','DNF']
const pomiary=['nominalneMm','zmierzoneMm','calkowiteCs','ruchCs','oficjalneCs']
const pola=['dzien','utc','fragment','charakter','miejsce','status','odcinki',...pomiary]
const klucze=['zakres','idSesji','id','zrodlo','potwierdzono','metoda','precyzja',...pola]

// Tekst nie przechodzi przez parseFloat ani toFixed. Bez zaokrąglania nadmiarowych cyfr.
export function milimetry(wartosc,jednostka='m'){
  sprawdz(['km','m'].includes(jednostka)&&['string','number'].includes(typeof wartosc),'jednostka dystansu')
  const m=/^(\d{1,8})(?:[.,](\d{1,6}))?$/.exec(String(wartosc))
  const n=jednostka==='km'?6:3
  sprawdz(m&&(m[2]?.length??0)<=n,'dystans')
  const mm=Number(m[1]+(m[2]??'').padEnd(n,'0'))
  sprawdz(liczba(mm,0,1e10),'dystans')
  return mm
}
export function setne(t){
  const m=typeof t==='string'&&/^(?:(\d{1,3}):([0-5]\d):|(\d{1,4}):)([0-5]\d)(?:[.,](\d{1,2}))?$/.exec(t)
  sprawdz(m,'czas min:ss,cc lub h:mm:ss,cc')
  return ((Number(m[1]??0)*60+Number(m[2]??m[3]))*60+Number(m[4]))*100+Number((m[5]??'').padEnd(2,'0'))
}
export const zegarCs=n=>{
  sprawdz(liczba(n,0,Number.MAX_SAFE_INTEGER),'setne')
  const dwa=x=>String(x).padStart(2,'0')
  return (n>=360000?Math.floor(n/360000)+':':'')+dwa(Math.floor(n/6000)%60)+':'+dwa(Math.floor(n/100)%60)+','+dwa(n%100)
}

function odcinki(w){
  sprawdz(Array.isArray(w.odcinki)&&liczba(w.odcinki.length,1,1000),'odcinki')
  let mm=0,cs=0
  for(const x of w.odcinki){
    sprawdz(obiekt(x)&&Object.keys(x).sort().join()==='czasCs,ile,metryMm,rodzajOdcinka','struktura odcinka')
    sprawdz(['powtorzenie','miedzyczas','przerwa'].includes(x.rodzajOdcinka)&&liczba(x.ile,1,x.rodzajOdcinka==='miedzyczas'?1:100),'rodzajOdcinka i liczba')
    sprawdz(liczba(x.metryMm,x.rodzajOdcinka==='przerwa'?0:1,1e10)&&liczba(x.czasCs,1,17280000),'pomiar odcinka')
    mm+=x.ile*x.metryMm
    cs+=x.ile*x.czasCs
  }
  sprawdz(mm<=(w.zmierzoneMm??1e10)&&cs<=(w.calkowiteCs??17280000),'suma odcinków')
}

function zgodnosc(w){
  if(w.ruchCs!=null&&w.calkowiteCs!=null)sprawdz(w.ruchCs<=w.calkowiteCs,'czas ruchu')
  if(w.miejsce==='world')sprawdz(!['gps','tasma'].includes(w.metoda),'pomiar wirtualny')
  if(w.status==='DNS')sprawdz(!['zmierzoneMm','calkowiteCs','ruchCs','oficjalneCs','odcinki'].some(k=>w[k]!=null),'DNS bez wykonania')
  if(w.oficjalneCs!=null)sprawdz(w.status==='ukończony'&&['zawody','start-treningowy'].includes(w.charakter),'oficjalny wynik ukończonego startu')
  if(w.odcinki!=null)odcinki(w)
}

// Zakres to niejawny identyfikator organizacji i zawodnika od gospodarza, nigdy z obrazu.
// idSesji nadaje gospodarz po rozstrzygnięciu duplikatu. Nie jest skrótem daty i dystansu.
export function dowod(x){
  sprawdz(obiekt(x)&&Object.keys(x).every(k=>klucze.includes(k)),'schemat')
  sprawdz(identyfikator(x.zakres)&&identyfikator(x.idSesji)&&identyfikator(x.id),'identyfikatory')
  sprawdz(zrodla.includes(x.zrodlo)&&typeof x.potwierdzono==='boolean','źródło i decyzja')
  sprawdz(typeof x.dzien==='string'&&/^20\d\d-\d\d-\d\d$/.test(x.dzien)&&Number.isFinite(Date.parse(x.dzien))&&new Date(x.dzien).toISOString().slice(0,10)===x.dzien,'dzień')
  if(x.utc!=null)sprawdz(liczba(x.utc,Date.UTC(1999,11,31),Date.UTC(2101,0,1))&&Math.abs(x.utc-Date.parse(x.dzien))<=36*3600000,'chwila startu')
  for(const [k,l] of [['charakter',charaktery],['miejsce',miejsca],['status',statusy],['metoda',['gps','tasma','czujnik','deklaracja','organizator','symulacja']]])
    if(x[k]!=null)sprawdz(l.includes(x[k]),k)
  if(x.fragment!=null)sprawdz(['calosc','odcinek'].includes(x.fragment),'fragment')
  if(x.zrodlo==='world'||x.metoda==='symulacja')sprawdz(x.miejsce==='world','World')
  if(x.metoda==='tasma')sprawdz(x.miejsce==='bieznia-mechaniczna','taśma')
  for(const k of pomiary)if(x[k]!=null)sprawdz(liczba(x[k],k==='ruchCs'?0:1,k.endsWith('Mm')?1e10:17280000),k)
  if(x.precyzja!=null){
    sprawdz(obiekt(x.precyzja),'precyzja')
    for(const [k,v] of Object.entries(x.precyzja))sprawdz(pomiary.includes(k)&&x[k]!=null&&liczba(v,1,1e10)&&x[k]%v===0,'rozdzielczość '+k)
  }
  zgodnosc(x)
  return structuredClone(x)
}

const tresc=x=>JSON.stringify(x,(_,v)=>obiekt(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v)
export function pakietSportowy(lista,wybor={}){
  sprawdz(Array.isArray(lista)&&liczba(lista.length,1,32)&&obiekt(wybor)&&Object.keys(wybor).every(k=>pomiary.includes(k)||['utc','odcinki'].includes(k)),'partia')
  const unikalne=new Map()
  for(const x of lista){
    const w=dowod(x),klucz=w.zrodlo+':'+w.id
    sprawdz(!unikalne.has(klucz)||tresc(unikalne.get(klucz))===tresc(w),'zmiana wersji źródła')
    unikalne.set(klucz,w)
  }
  const dowody=[...unikalne.values()],{zakres,idSesji}=dowody[0]
  sprawdz(dowody.every(x=>x.zakres===zakres&&x.idSesji===idSesji),'inna osoba lub sesja')
  sprawdz(!dowody.some(w=>w.miejsce==='world')||dowody.every(w=>w.miejsce==='world'),'oddziel World od realnych źródeł')
  const fakty={},pochodzenie={},konflikty=[]
  for(const k of pola){
    const l=[...unikalne].filter(([,w])=>w[k]!=null)
    if(!l.length){sprawdz(!ma(wybor,k),k);continue}
    const rozne=new Set(l.map(([,w])=>tresc(w[k]))).size>1
    if(rozne&&!ma(wybor,k)){konflikty.push(k);continue}
    const z=ma(wybor,k)?l.find(([id])=>id===wybor[k]):l[0]
    sprawdz(z,'wybór pomiaru '+k)
    fakty[k]=structuredClone(z[1][k])
    pochodzenie[k]=l.filter(([,w])=>tresc(w[k])===tresc(fakty[k])).map(([id])=>id)
  }
  const braki=['charakter','miejsce','status'].filter(k=>!fakty[k]&&!konflikty.includes(k))
  if(fakty.status==='ukończony'){
    if(!fakty.calkowiteCs&&!fakty.oficjalneCs)braki.push('czas')
    if(!fakty.zmierzoneMm&&!fakty.nominalneMm)braki.push('dystans')
  }
  if(!konflikty.length)zgodnosc(fakty)
  const gotowe=!konflikty.length&&!braki.length&&dowody.every(w=>w.potwierdzono)
  return {wersja:1,zakres,idSesji,dowody,fakty,pochodzenie,konflikty,braki,gotowe,
    oficjalnyOdOrganizatora:false}
}

// Pełne sekundy i metry podglądu nie odzyskują utraconych ułamków.
export function zPodgladu(p,opis){
  sprawdz(p?.wersja===1&&!p.bledy.length&&['Bieg','bieg','Running','Run'].includes(p.dane.sport),'podgląd biegu')
  sprawdz(!Object.values(p.pochodzenie).includes('niepewne'),'niezweryfikowane pola')
  const {dzien,utc,metry,czas,ruch,odcinkiReczne}=p.dane
  return pelneJednostki({dzien,utc,metry,czas,ruch,odcinkiReczne},{...opis,zrodlo:p.zrodlo})
}

function pelneJednostki(w,opis){
  const x={...opis,dzien:w.dzien??opis.dzien,utc:w.utc??opis.utc,precyzja:{}}
  for(const [k,v,n] of [['zmierzoneMm',w.metry,1000],['calkowiteCs',w.czas,100],['ruchCs',w.ruch,100]]){
    if(v==null)continue
    sprawdz(Number.isSafeInteger(v)&&(opis[k]==null||opis[k]===v*n),k)
    x[k]=v*n
    x.precyzja[k]=n
  }
  if(w.odcinkiReczne)x.odcinki=w.odcinkiReczne.map(o=>({rodzajOdcinka:o.rodzajOdcinka,ile:o.ile,metryMm:o.metry*1000,czasCs:o.czas*100}))
  return dowod(x)
}

// Tylko jawne etykiety, nigdy wnioskowanie z rekordu, nazwy pliku albo samego braku GPS.
export function sygnalyOcr(teksty){
  const fakty={},precyzja={},konflikty=new Set()
  function dodaj(k,v,krok){
    if(ma(fakty,k)&&fakty[k]!==v)konflikty.add(k)
    else{fakty[k]=v;if(krok)precyzja[k]=Math.min(krok,precyzja[k]??krok)}
  }
  for(const tekst of teksty){
    for(const linia of tekst.slice(0,20000).split('\n')){
      const s=linia.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ł','l').trim()
      if(/^(?:lap|laps|split|splits|miedzyczas|miedzyczasy|okrazenie|okrazenia)\b/.test(s))break
      for(const [k,v,re] of [
        ['miejsce','world',/\bbiegamy world\b/],['miejsce','bieznia-mechaniczna',/\b(treadmill|bieznia mechaniczna)\b/],
        ['miejsce','stadion',/\b(stadion|na stadionie|track run|running track)\b/],['miejsce','ulica',/\b(bieg uliczny|road race|road run)\b/],
        ['charakter','start-treningowy',/\b(start treningowy|training race)\b/],
        ['charakter','trening',/^(?:trening zwykly|zwykly trening|training run)$/],
        ['charakter','zawody',/^(?:zawody|race|competition)(?:$|\s*[:–-])/],
        ['status','DNF',/\b(dnf|did not finish|nie ukonczono)\b/],
        ['status','DNS',/\b(dns|did not start|nie wystartowano)\b/],
        ['status','ukończony',/^(?:status\s*:?\s*)?(?:finished|finisher|ukonczony|ukonczono)$/]
      ])if(re.test(s))dodaj(k,v)
      const czas=s.match(/^(czas oficjalny|official time|czas calkowity|elapsed time|total time|czas (?:w )?ruchu|moving time)\s*:?\s*(\d[\d:,.]*)$/)
      if(czas){
        const k=/ofic|official/.test(czas[1])?'oficjalneCs':/ruch|moving/.test(czas[1])?'ruchCs':'calkowiteCs'
        const cyfry=czas[2].split(/[.,]/)[1]?.length??0
        try{dodaj(k,setne(czas[2]),10**(2-cyfry))}catch{konflikty.add(k)}
      }
      const m=s.match(/^(dystans nominalny|race distance|dystans|distance)\s*:?\s*(\d[\d.,]*)\s*(m|km)$/)
      if(m){
        const k=/nominalny|race/.test(m[1])?'nominalneMm':'zmierzoneMm'
        const cyfry=m[2].split(/[.,]/)[1]?.length??0
        try{dodaj(k,milimetry(m[2],m[3]),10**((m[3]==='km'?6:3)-cyfry))}catch{konflikty.add(k)}
      }
    }
  }
  return {fakty,precyzja,konflikty:[...konflikty]}
}

export function zOcr(teksty,opis){
  const {fakty,konflikty,precyzja}=sygnalyOcr(teksty)
  sprawdz(!konflikty.length,'rozbieżne obrazy')
  return dowod({...opis,...fakty,precyzja,zrodlo:'ocr',potwierdzono:false})
}

// Przekazanie kompletnej partii po sprawdzeniu kontekstu przez gospodarza.
// Wywołujący musi zweryfikować tożsamość, uprawnienia oraz źródło organizatora poza danymi użytkownika.
export function doSilnika(lista,{zakres,idSesji,wybor={},zweryfikuj}){
  const p=pakietSportowy(lista,wybor)
  sprawdz(p.gotowe&&p.zakres===zakres&&p.idSesji===idSesji,'nierozstrzygnięte fakty lub zakres')
  sprawdz(typeof zweryfikuj==='function'&&p.dowody.every(w=>zweryfikuj(structuredClone(w))===true),'potwierdzenie źródła')
  p.oficjalnyOdOrganizatora=p.dowody.some(w=>w.zrodlo==='organizator'&&w.oficjalneCs!=null&&w.oficjalneCs===p.fakty.oficjalneCs)
  return p
}

// Zatwierdzony wpis jest odrębnym dowodem. Korekta nazwy nie powinna zmieniać jego pochodzenia.
export function zDziennikaOne(w,opis,szczegoly={}){
  sprawdz(w.grupa==='bieg'&&w.id&&w.dzien,'wpis biegu')
  const kanal={reczny:'reczny',intervals:'zegarek',fit:'fit',gpx:'gpx'}[w.dostawca]
  sprawdz(!!kanal&&(!w.zrodloImportu||
    w.zrodloImportu==='ocr'&&kanal==='reczny'||['tcx','fit'].includes(w.zrodloImportu)&&kanal==='gpx'),'dostawca')
  const x={...opis,id:w.id,zrodlo:w.zrodloImportu??kanal,dzien:w.dzien,utc:w.utc,fragment:'calosc',precyzja:{}}
  if(szczegoly.teren==='Bieżnia mechaniczna'||szczegoly.nawierzchnia==='Taśma'){
    sprawdz(!x.miejsce||x.miejsce==='bieznia-mechaniczna','sprzeczna nawierzchnia')
    x.miejsce='bieznia-mechaniczna'
  }
  return pelneJednostki(w,x)
}
