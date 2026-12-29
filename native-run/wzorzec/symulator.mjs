// NR-01, laboratorium. Symulator GPS: syntetyczne trasy o znanej długości, biegacz o zadanym przebiegu prędkości i odbiornik z opisanymi wadami.
// Wynikiem jest surowy zapis odbiornika (odbiornik), który dziennik() zamienia na zdarzenia native-run-v1, oraz prawda: ile metrów i ile czasu było naprawdę. Wszystko deterministyczne, z ziarna.
// To nie jest model prawdziwego odbiornika w telefonie. Szum ma rozkład, który wybraliśmy sami; pomiar w terenie jest osobnym zadaniem.
const R=6371008.8,DEG=180/Math.PI
export const los=ziarno=>()=>{ziarno|=0;ziarno=ziarno+0x6D2B79F5|0;let t=Math.imul(ziarno^ziarno>>>15,1|ziarno);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const gauss=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r())
// Punkt lokalny (x na wschód, y na północ, metry) na współrzędne. Odcinki wzdłuż południków i równoleżników mają długość dokładną.
export const naMapie=([x,y],lat0=52.2,lon0=21)=>{const lat=lat0+y/R*DEG;return {lat,lon:lon0+x/(R*Math.cos(lat/DEG))*DEG}}
// Trasa to łamana zamknięta albo otwarta. Łuki są łamaną o boku do 0,25 m, a długość liczymy z tej samej łamanej, więc jest znana co do milimetra.
export function trasa(wierzcholki,zamknieta=false){
  const p=zamknieta?[...wierzcholki,wierzcholki[0]]:wierzcholki,s=[0]
  for(let i=1;i<p.length;i++)s.push(s[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]))
  const dlugosc=s.at(-1)
  let ostatni=0
  // Położenie po przebyciu d metrów. Trasa zamknięta się zapętla, otwarta zawraca na końcach.
  function w(d){
    let u=d%(zamknieta?dlugosc:2*dlugosc)
    if(!zamknieta&&u>dlugosc)u=2*dlugosc-u
    if(s[ostatni]>u)ostatni=0
    while(ostatni<s.length-2&&s[ostatni+1]<u)ostatni++
    const i=ostatni,f=s[i+1]>s[i]?(u-s[i])/(s[i+1]-s[i]):0
    return [p[i][0]+f*(p[i+1][0]-p[i][0]),p[i][1]+f*(p[i+1][1]-p[i][1])]
  }
  return {dlugosc,zamknieta,w}
}
const luk=(sx,sy,r,od,kat,krok=.25)=>{const n=Math.max(2,Math.ceil(Math.abs(kat)*r/krok));return Array.from({length:n+1},(_,i)=>[sx+r*Math.cos(od+kat*i/n),sy+r*Math.sin(od+kat*i/n)])}
export const TRASY={
  // Prosta na północ: długość po południku jest dokładna na kuli.
  prosta:(metry=100000)=>trasa([[0,0],[0,metry]]),
  // Wahadło: tam i z powrotem po tej samej prostej, nawrót w miejscu.
  wahadlo:(metry=60,ile=40)=>trasa(Array.from({length:ile+1},(_,i)=>[i%2?metry:0,0])),
  // Bieżnia 400 m: dwie proste po 84,39 m i dwa łuki o promieniu 36,80 m (linia pomiaru pierwszego toru).
  stadion:()=>trasa([...luk(42.195,36.8,36.8,-Math.PI/2,Math.PI),...luk(-42.195,36.8,36.8,Math.PI/2,Math.PI)],true),
  kolo:(r=100)=>trasa(luk(0,r,r,-Math.PI/2,2*Math.PI).slice(0,-1),true),
  // Kwartał ulic z ostrymi narożnikami.
  kwartal:(bok=250)=>trasa([[0,0],[bok,0],[bok,bok],[0,bok]],true),
  // Zakręty co kilkadziesiąt metrów: zygzak o znanym boku.
  zygzak:(bok=40,ile=50)=>trasa(Array.from({length:ile+1},(_,i)=>[i%2?bok*Math.SQRT1_2:0,i*bok*Math.SQRT1_2])),
  // Pętla parkowa: prostokąt z zaokrąglonymi rogami.
  petla:(a=600,b=300,r=30)=>trasa([...luk(a-r,r,r,-Math.PI/2,Math.PI/2),...luk(a-r,b-r,r,0,Math.PI/2),...luk(r,b-r,r,Math.PI/2,Math.PI/2),...luk(r,r,r,Math.PI,Math.PI/2)],true),
  // Agrafka: tam i z powrotem z nawrotem o 180 stopni.
  agrafka:(metry=500)=>trasa([[0,0],[metry,0]]),
}
// Przebieg biegacza: lista odcinków {metry, tempo} albo {sekundy, tempo} albo {postoj: sekundy}. Zwraca drogę w funkcji czasu (ms) i czas całości.
export function przebieg(odcinki){
  const wezly=[[0,0]]
  for(const o of odcinki){
    const [t,d]=wezly.at(-1)
    if(o.postoj)wezly.push([t+o.postoj*1000,d])
    else if(o.metry)wezly.push([t+o.metry*o.tempo,d+o.metry])
    else wezly.push([t+o.sekundy*1000,d+o.sekundy*1000/o.tempo])
  }
  let i=0
  const droga=t=>{
    if(t>=wezly.at(-1)[0])return wezly.at(-1)[1]
    if(wezly[i][0]>t)i=0
    while(wezly[i+1][0]<=t)i++
    const [t0,d0]=wezly[i],[t1,d1]=wezly[i+1]
    return d0+(t-t0)/(t1-t0)*(d1-d0)
  }
  // Chwila, w której droga osiąga d metrów (pierwsza taka), do wzorca etapów.
  const kiedy=d=>{const k=wezly.findIndex(w=>w[1]>=d);if(k<=0)return k===0?0:null;const [t0,d0]=wezly[k-1],[t1,d1]=wezly[k];return t0+(d-d0)/(d1-d0)*(t1-t0)}
  const postojMs=odcinki.reduce((n,o)=>n+(o.postoj??0)*1000,0)
  return {droga,kiedy,ms:wezly.at(-1)[0],metry:wezly.at(-1)[1],postojMs,wezly}
}
const wOknie=(okna,t)=>okna?.find(o=>t>=o.od*1000&&t<o.do*1000)
// Odbiornik. Opcje (czasy w sekundach od startu):
//   odstep        ms między próbkami albo funkcja (r) => ms; domyślnie 1000
//   szum          m, odchylenie błędu położenia; dryf: m, błąd wolnozmienny (AR(1)); dryfCzas: ms, czas korelacji dryfu (domyślnie 20 000)
//   dokladnosc    m, wartość zgłaszana przez odbiornik (domyślnie max(3, 1,5 × (szum + dryf)))
//   cisza         [{od, do}] brak próbek (tunel); slabe: [{od, do, szum, dryf, dokladnosc}] las i wysoka zabudowa
//   skoki         [{t, metry, ile}] próbki przesunięte o tyle metrów (ile=1: pojedynczy błąd)
//   przesuniecie  [{od, metry}] od tej chwili wszystkie próbki przesunięte (odbiornik „przeskoczył” na stałe)
//   duplikaty     co która próbka jest wysłana drugi raz z nowym numerem; powtorki: co które zdarzenie jest dostarczone ponownie z tym samym numerem
//   zegar         [{t, ms}] przestawienie zegara UTC; restart: [{t, mono}] restart telefonu: nowy rozruch, czas monotoniczny od nowa (razem z oknem martwy)
//   martwy        [{od, do}] proces nie działa: nie ma próbek ani tików
//   paczki        {od, do, co} próbki z tego okna przychodzą paczkami co tyle sekund, po zdarzeniach tik
//   predkosc      true: próbka niesie prędkość z odbiornika; wysokosc: d => m n.p.m., szumWys, dokladnoscWys, zrodloWys
//   tetno, kadencja: t => wartość albo null
//   zdarzenia     [{t, typ}] okrazenie, pauza, wznow, kontekst (z polami)
export function odbiornik(tr,bieg,o={}){
  const r=los(o.ziarno??1),zd=[],utc0=o.utc0??Date.UTC(2027,3,10,6,0,0),mono0=o.mono0??7200000
  let nr=0,rozruch=1,monoPrzes=mono0,utcPrzes=utc0,dx=0,dy=0
  const dodaj=(t,typ,pola={})=>{zd.push({nr:nr++,typ,mono:Math.round(t+monoPrzes),utc:Math.round(t+utcPrzes),rozruch,...pola});return zd.at(-1)}
  const reczne=[...(o.zdarzenia??[])].sort((a,b)=>a.t-b.t),zegar=[...(o.zegar??[])],restart=[...(o.restart??[])],skoki=o.skoki??[],koniec=o.koniecMs??bieg.ms
  const przestaw=t=>{
    while(zegar.length&&zegar[0].t*1000<=t)utcPrzes+=zegar.shift().ms
    while(restart.length&&restart[0].t*1000<=t){const x=restart.shift();rozruch++;monoPrzes=(x.mono??30000)-t}
  }
  dodaj(0,'start')
  let t=0,nast=0,licznik=0,paczka=[]
  const wypusc=()=>{for(const p of paczka)zd.push({...p,nr:nr++});paczka=[]}
  for(let sek=0;;sek++){
    // Siatka sekundowa dla tików; próbki mają własny rytm.
    const tKoniec=Math.min((sek+1)*1000,koniec)
    // Ostatni odczyt przypada na koniec biegu, gdy rytm odczytów na niego trafia.
    while(nast<tKoniec||nast===koniec&&tKoniec===koniec){
      t=nast
      przestaw(t)
      while(reczne.length&&reczne[0].t*1000<=t){const {t:tz,typ,...pola}=reczne.shift();dodaj(tz*1000,typ,pola)}
      const slabe=wOknie(o.slabe,t),szum=slabe?.szum??o.szum??0,dryf=slabe?.dryf??o.dryf??0
      // Dryf: błąd, który zmienia się powoli, jak przy odbiciach od budynków.
      const a=Math.exp(-(typeof o.odstep==='number'?o.odstep:1000)/(slabe?.dryfCzas??o.dryfCzas??20000));dx=a*dx+Math.sqrt(1-a*a)*dryf*gauss(r);dy=a*dy+Math.sqrt(1-a*a)*dryf*gauss(r)
      if(!wOknie(o.cisza,t)&&!wOknie(o.martwy,t)){
        let [x,y]=tr.w(bieg.droga(t));x+=dx+szum*gauss(r);y+=dy+szum*gauss(r)
        const skok=skoki.find(k=>t>=k.t*1000&&t<(k.t+(k.ile??1))*1000);if(skok){x+=skok.metry*(skok.kierunek?.[0]??1);y+=skok.metry*(skok.kierunek?.[1]??0)}
        for(const k of o.przesuniecie??[])if(t>=k.od*1000&&!(t>=k.do*1000))x+=k.metry
        const d=bieg.droga(t),v=(bieg.droga(t+500)-bieg.droga(Math.max(0,t-500)))/(t<500?(t+500)/1000:1)
        const pola={...naMapie([x,y],o.lat0,o.lon0),dokladnosc:slabe?.dokladnosc??o.dokladnosc??Math.max(3,Math.round(1.5*(szum+dryf))),
          ...(o.predkosc?{predkosc:Math.max(0,v+.1*gauss(r))}:{}),
          ...(o.wysokosc?{wysokosc:o.wysokosc(d)+(o.szumWys??0)*gauss(r),...(o.dokladnoscWys!==undefined?{dokladnoscWys:o.dokladnoscWys}:{}),...(o.zrodloWys?{zrodloWys:o.zrodloWys}:{})}:{}),
          ...(o.tetno?{tetno:o.tetno(t/1000)}:{}),...(o.kadencja?{kadencja:o.kadencja(t/1000)}:{})}
        const wPaczce=o.paczki&&t>=o.paczki.od*1000&&t<o.paczki.do*1000
        if(wPaczce)paczka.push({typ:'probka',mono:Math.round(t+monoPrzes),utc:Math.round(t+utcPrzes),rozruch,...pola})
        else{
          const z=dodaj(t,'probka',pola);licznik++
          if(o.duplikaty&&licznik%o.duplikaty===0)zd.push({...z,nr:nr++})
          if(o.powtorki&&licznik%o.powtorki===0)zd.push({...z})
        }
      }
      nast+=Math.max(100,Math.round(typeof o.odstep==='function'?o.odstep(r,t):o.odstep??1000))
    }
    if(tKoniec>=koniec)break
    while(reczne.length&&reczne[0].t*1000<=tKoniec){const {t:tz,typ,...pola}=reczne.shift();dodaj(tz*1000,typ,pola)}
    przestaw(tKoniec)
    if(!wOknie(o.martwy,tKoniec))dodaj(tKoniec,'tik')
    if(paczka.length&&(!(o.paczki&&tKoniec<o.paczki.do*1000)||sek%o.paczki.co===o.paczki.co-1))wypusc()
  }
  wypusc()
  for(const {t:tz,typ,...pola} of reczne)dodaj(tz*1000,typ,pola)
  if(o.stop!==false)dodaj(koniec,'stop')
  for(const z of zd)if(Number.isNaN(z.utc))delete z.utc
  return zd
}
// Surowy zapis odbiornika na zdarzenia native-run-v1, tak jak zrobiłaby to aplikacja:
//   czas t liczony od startu z zegara monotonicznego; restart telefonu to zdarzenie przerwa z długością z czasu ściennego (zegar 'utc'),
//   zabity proces (ponad 3 s bez żadnego zdarzenia) to przerwa z zegara monotonicznego,
//   zdarzenie dostarczone ponownie zachowuje swój numer, tętno i kadencja idą osobnym zdarzeniem 'czujnik' (propozycja do kontraktu, patrz PROPOZYCJE.md).
const TYP={probka:'polozenie',tik:'takt',stop:'zakoncz',pauza:'pauza',wznow:'wznow',okrazenie:'okrazenie'}
export function dziennik(zd,{plan=null,rodzaj='Bieg'}={}){
  const wynik=[],numery=new Map(),sesja='00000000-0000-4000-8000-0000000000aa'
  let nr=0,t=0,mono=zd[0].mono,utc=zd[0].utc,rozruch=zd[0].rozruch,rozruchPop=rozruch
  const daj=(typ,pola={})=>wynik.push({v:1,sesja,nr:++nr,t,typ,...pola})
  for(const z of zd){
    if(numery.has(z.nr)){wynik.push({...numery.get(z.nr)});continue}
    if(z.typ==='start'){daj('start',{utc:z.utc,wlasciciel:'syntetyczny',uruchomienie:'u1',rodzaj,plan,aplikacja:'symulator'});numery.set(z.nr,wynik.at(-1));continue}
    const od=t
    if(z.rozruch!==rozruch){rozruch=z.rozruch;t+=Math.max(0,z.utc-utc);daj('przerwa',{od,do:t,powod:'restart',zegar:'utc'})}
    else{
      t+=Math.max(0,z.mono-mono)
      if(t-od>3000)daj('przerwa',{od,do:t,powod:'proces',zegar:'monotoniczny'})
    }
    // Odczyt dostarczony z opóźnieniem (paczka) dostaje czas dziennika z chwili dostarczenia: t nie może się cofać.
    mono=z.rozruch!==rozruchPop?z.mono:Math.max(mono,z.mono);rozruchPop=z.rozruch;utc=z.utc??utc
    if(!TYP[z.typ])continue
    daj(TYP[z.typ],z.typ==='probka'?{lat:z.lat,lon:z.lon,dokl:z.dokladnosc,...(z.predkosc!==undefined?{predkosc:z.predkosc}:{}),...(z.wysokosc!==undefined?{wys:z.wysokosc,wysDokl:z.dokladnoscWys??3}:{})}:z.typ==='stop'?{utc:z.utc??utc}:{})
    numery.set(z.nr,wynik.at(-1))
    if(z.tetno!==undefined||z.kadencja!==undefined)daj('czujnik',{...(z.tetno!==undefined?{tetno:z.tetno}:{}),...(z.kadencja!==undefined?{kadencja:z.kadencja}:{})})
  }
  return wynik
}
