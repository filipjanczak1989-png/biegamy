// Głos pomocnika. Jeden sterownik (../one-button/sterownik.mjs) dostaje usta przez ustaZeStanem(): te same metody co dotąd, a obok prawdziwy stan odtwarzania
// dla Astry II (ruch ust). Druga część to miejsce na lokalny silnik polskiej syntezy. Bez importów z Node: plik działa w przeglądarce i w próbach.
export const KONTRAKT_GLOSU='wieslaw-glos-v1'
// Trzy warianty rozmowy i ich niezależny STOP. Każdy zatrzymuje swoje, a żaden nie zatrzymuje treningu: STOP treningu ma własną drogę w One.
export const WARIANTY=Object.freeze({
  pisze:{nazwa:'Piszę i czytam',tryb:'pisze',mikrofon:false,lektor:false,stop:'przerywa oczekiwanie na odpowiedź'},
  'pisze-glos':{nazwa:'Piszę i słucham',tryb:'pisze-glos',mikrofon:false,lektor:true,stop:'przerywa oczekiwanie i ucina lektora'},
  rozmowa:{nazwa:'Mówię i słucham',tryb:'rozmowa',mikrofon:true,lektor:true,stop:'przerywa oczekiwanie, ucina lektora i zamyka mikrofon'}})
// Stan mowy: {wersja, nr, faza, ruchUst, granice, slowo, kod}. faza: 'przygotowanie' | 'mowi' | 'pauza' | 'koniec' | 'przerwano' | 'blad'.
// ruchUst jest prawdą wyłącznie między prawdziwym początkiem dźwięku a jego końcem, pauzą albo przerwaniem. Samo zlecenie odczytu nie porusza ust.
// granice: 'nieznane' do pierwszego słowa, potem 'slowa'. Na końcu odczytu bez żadnej granicy 'brak' i Astra II może szacować rytm, ale tylko gdy ruchUst.
export function ustaZeStanem(usta,naMowe=()=>{}){
  let nr=0,biezacy=null,stan=Object.freeze({wersja:1,nr:0,faza:'koniec',ruchUst:false,granice:'nieznane',slowo:null,kod:null})
  const oddaj=z=>{stan=Object.freeze({wersja:1,nr,faza:z.faza,ruchUst:z.faza==='mowi',granice:z.granice??stan.granice,slowo:z.slowo??null,kod:z.kod??null});try{naMowe(stan)}catch{}}
  // Każdy odczyt kończy się dokładnie raz. Zdarzenia spóźnione i z poprzedniego odczytu nie zmieniają stanu.
  const zamknij=(o,faza,kod=null)=>{if(!o||o.koniec)return false;o.koniec=true;if(biezacy===o){biezacy=null;oddaj({faza,kod,granice:o.slow?'slowa':faza==='koniec'?'brak':stan.granice})}return true}
  return {...usta,
    stan:()=>stan,
    mow(tekst,o={}){
      zamknij(biezacy,'przerwano','nowy-odczyt')
      const moj={koniec:false,slow:0,ruszyl:false};biezacy=moj;nr++
      const zywy=()=>!moj.koniec&&biezacy===moj
      oddaj({faza:'przygotowanie',granice:'nieznane'})
      const rusz=()=>{if(zywy()&&!moj.ruszyl){moj.ruszyl=true;oddaj({faza:'mowi'})}}
      let odtwarzacz
      try{
        odtwarzacz=usta.mow(tekst,{...o,
          naStart:()=>{rusz();o.naStart?.()},
          naGranica:s=>{if(!zywy()||!moj.ruszyl)return;moj.slow++;oddaj({faza:'mowi',granice:'slowa',slowo:s})},
          naPauza:()=>{if(zywy()&&moj.ruszyl)oddaj({faza:'pauza'})},
          naWznowienie:()=>{if(zywy()&&moj.ruszyl)oddaj({faza:'mowi'})},
          naKoniec:()=>{zamknij(moj,'koniec');o.naKoniec?.()},
          naBlad:k=>{zamknij(moj,'blad',String(k??'nieznany').slice(0,40));o.naBlad?.(k)}})
      }catch(e){zamknij(moj,'blad','brak-glosu');throw e}
      return {...odtwarzacz,przerwij(){zamknij(moj,'przerwano','stop');odtwarzacz?.przerwij?.()}}
    },
    cisza(){zamknij(biezacy,'przerwano','cisza');usta.cisza?.()}
  }
}
// Wyraz twarzy z odpowiedzi: gotowe znaczniki, żeby widok nie czytał i nie interpretował tekstu. poprawka jest jawna także dla poleceń załatwionych lokalnie.
export function znakiOdpowiedzi(r){
  const d=r?.diag??{},t=[...(d.tryby??[]),...(d.sygnaly??[])],zm=d.zmianyPamieci??[]
  return Object.freeze({wersja:1,cisza:r?.silent===true,ochrona:r?.held===true||r?.stop===true,poprawka:zm.some(x=>x.co==='poprawiono')||t.includes('sprzeciw')||t.includes('niezrozumienie')||d.kod==='dopytanie',
    pamiec:zm.length>0||d.kod==='pamiec',ironia:t.includes('ironia'),powaga:['rzeczowo','sluchanie','wygadanie'].some(x=>t.includes(x)),zart:d.zamiar==='zart'&&!t.includes('rzeczowo')})
}
// Lokalny silnik polskiej syntezy. silnik: {nazwa, gotowy():boolean, syntezuj(zdanie,{glos,sygnal}) → Promise<{dzwiek, granice?:[{ms,od,dlugosc}]}>, glosy?():[nazwa]}.
// odtwarzacz: {graj(dzwiek,{naStart,naKoniec,naBlad}) → {przerwij(), pauza?(), wznow?()}}. Zdanie po zdaniu, następne przygotowuje się w trakcie czytania.
// Gdy silnik nie jest gotowy albo zawiedzie przed pierwszym dźwiękiem, czyta zapas (zwykle ustaChrome). W połowie odpowiedzi głos się nie zmienia.
export function ustaLokalne({silnik,odtwarzacz,zapas=null,zegar={za:(ms,f)=>{const t=setTimeout(f,ms);return ()=>clearTimeout(t)}},limitMs=6000}){
  let nr=0,ster=null,gra=null,glos=null,budziki=[]
  const gotowy=()=>{try{return silnik?.gotowy?.()===true}catch{return false}}
  const stop=()=>{nr++;ster?.abort();ster=null;for(const b of budziki)b();budziki=[];const g=gra;gra=null;try{g?.przerwij()}catch{}}
  const zCzasem=(f,sygnal)=>new Promise((ok,zle)=>{const b=zegar.za(limitMs,()=>zle(Error('czas')));sygnal.addEventListener('abort',()=>{b();zle(Error('przerwano'))},{once:true});f().then(w=>{b();ok(w)},e=>{b();zle(e)})})
  return {
    glosy:()=>gotowy()?silnik.glosy?.()??[silnik.nazwa]:zapas?.glosy?.()??[],
    wybierz(n){if(gotowy())glos=n;else zapas?.wybierz?.(n)},
    nazwa:()=>gotowy()?glos??silnik.nazwa:zapas?.nazwa?.()??null,
    dostepne:()=>gotowy()||Boolean(zapas?.dostepne?.()),
    mow(tekst,o={}){
      stop()
      if(!gotowy()){if(!zapas?.dostepne?.())throw Error('Brak głosu');return zapas.mow(tekst,o)}
      const moje=nr,zdania=String(tekst).split(/(?<=[.!?…])\s+/).filter(Boolean),s=ster=new AbortController();let ruszyl=false,zastepczy=null
      if(!zdania.length)throw Error('Brak tekstu')
      const zrob=i=>{const p=zCzasem(()=>Promise.resolve(silnik.syntezuj(zdania[i],{glos,sygnal:s.signal})),s.signal);p.catch(()=>{});return p}
      const zle=k=>{
        if(moje!==nr)return
        stop()
        if(!ruszyl&&zapas?.dostepne?.())try{zastepczy=zapas.mow(tekst,o);return}catch{}
        o.naBlad?.(k)
      }
      const dalej=async(i,gotowe)=>{
        let d;try{d=await gotowe}catch(e){return zle(e?.message==='czas'?'limit-syntezy':'synteza-lokalna')}
        if(moje!==nr)return
        const nast=i+1<zdania.length?zrob(i+1):null
        try{
          gra=odtwarzacz.graj(d.dzwiek,{
            naStart(){if(moje!==nr)return;if(!ruszyl){ruszyl=true;o.naStart?.()}
              for(const g of d.granice??[])if(Number.isFinite(g.ms)&&g.ms>=0)budziki.push(zegar.za(g.ms,()=>{if(moje===nr)o.naGranica?.({zdanie:i,od:g.od??0,dlugosc:g.dlugosc??null})}))},
            naKoniec(){if(moje!==nr)return;for(const b of budziki)b();budziki=[];if(nast)dalej(i+1,nast);else{nr++;gra=null;ster=null;o.naKoniec?.()}},
            naBlad:()=>zle('odtwarzanie')})
        }catch{zle('odtwarzanie')}
      }
      dalej(0,zrob(0))
      return {przerwij(){if(zastepczy)zastepczy.przerwij?.();else if(moje===nr)stop()}}
    },
    cisza(){stop();zapas?.cisza?.()}
  }
}
// Połączenie z silnikiem działającym na tym samym komputerze. Każdy inny adres jest odrzucany: tekst odpowiedzi nie wychodzi z komputera.
export function silnikNaKomputerze({adres,nazwa='lokalny polski głos',pobierz=globalThis.fetch}){
  const u=new URL(adres);if(u.protocol!=='http:'||!['127.0.0.1','[::1]','localhost'].includes(u.hostname)||u.username||u.password)throw Error('Silnik głosu musi działać na tym komputerze')
  let zyje=false
  return {nazwa,gotowy:()=>zyje,
    async sprawdz(){try{const r=await pobierz(new URL('stan',u),{redirect:'error',signal:AbortSignal.timeout(1500)});const s=r.ok?await r.json():null;zyje=s?.gotowy===true&&s?.jezyk==='pl'}catch{zyje=false}return zyje},
    async syntezuj(tekst,{glos,sygnal}){const r=await pobierz(new URL('mow',u),{method:'POST',redirect:'error',headers:{'content-type':'application/json'},body:JSON.stringify({tekst,glos}),signal:sygnal});if(!r.ok){zyje=false;throw Error('silnik')}const w=await r.json();return {dzwiek:w.dzwiek,granice:Array.isArray(w.granice)?w.granice:[]}}}
}
// Odłączenie słuchawek albo mikrofonu: gdy ubyło urządzenia dźwięku, lektor milknie, a sesja z mikrofonem się kończy. Nic nie rusza potem samo.
// Bez zgody na mikrofon przeglądarka nie podaje nazw, więc liczy się także sama liczba urządzeń. Zwraca funkcję odpinającą.
export function pilnujUrzadzen(urzadzenia,rozmowa){
  if(!urzadzenia?.addEventListener||!urzadzenia.enumerateDevices)return ()=>{}
  const spis=async()=>(await urzadzenia.enumerateDevices()).filter(x=>x.kind!=='videoinput').map(x=>x.kind+'|'+x.deviceId+'|'+x.groupId).sort()
  let bylo=null,numer=0;spis().then(l=>{bylo??=l},()=>{})
  const zmiana=async()=>{
    const moj=++numer;let jest;try{jest=await spis()}catch{jest=[]}
    if(moj!==numer)return
    const stare=bylo;bylo=jest
    // Nieznany stan poprzedni też znaczy: przerwij. Cisza jest bezpieczniejsza niż głos z głośnika.
    if(stare!==null&&jest.length>=stare.length&&stare.every(x=>jest.includes(x)))return
    rozmowa.uniewaznij('urzadzenie-odlaczone')
  }
  urzadzenia.addEventListener('devicechange',zmiana);return ()=>{numer++;urzadzenia.removeEventListener('devicechange',zmiana)}
}
