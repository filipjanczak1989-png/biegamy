import {przebieg,miary,kilometry,okrazenia,najlepsze,roznice,czasW,trimp,LIMIT} from './przebieg.mjs'
import {podzial,analizaInterwalow,planIWykonanie} from './interwaly.mjs'
import {jedenPlik} from './jeden-plik.mjs'
import {kafel,plytki,rysuj,wykres,KOLORY} from './signature.mjs'
import {csv,pobierz} from './eksport.mjs'
import {klucz,dzienPl,dzienZRokiem,dodaj} from './widok-planu.mjs'
import {pole} from './widok-okresu.mjs'
import {panelBiegu,trzymajPrzebieg,trzymanyPrzebieg} from './sport-science/panel-biegu.mjs'

// Analiza treningu z pliku. Liczy przebieg.mjs w przeglądarce, plik nigdzie nie wychodzi. Wykresy, kafle i tabele to wspólne komponenty Astry II.
const ile=(n,m=0)=>n.toLocaleString('pl-PL',{maximumFractionDigits:m,minimumFractionDigits:0}),dwa=n=>String(n).padStart(2,'0')
export const zegar=s=>{const x=Math.round(s);return (x>=3600?Math.floor(x/3600)+':'+dwa(Math.floor(x%3600/60)):Math.floor(x/60))+':'+dwa(x%60)}
const tempo=t=>t?zegar(t)+' min/km':'—',km=m=>ile(m/1000,3)+' km',znak=(n,f)=>(n>0?'+':n<0?'−':'')+f(Math.abs(n))
const PARAMETRY=[['tempo','Tempo','min/km','v'],['tetno','Tętno','ud./min','tetno'],['wysokosc','Wysokość','m','wys'],['nachylenie','Nachylenie','%','nach'],['moc','Moc','W','moc'],['kadencja','Kadencja','kroków/min','kad'],['krok','Długość kroku','m','krok'],['temperatura','Temperatura','°C','temp'],['oscylacja','Oscylacja pionowa','mm','oscylacja'],['kontakt','Czas kontaktu z podłożem','ms','kontakt']]
const DYSTANSE=[[100,'100 m'],[200,'200 m'],[400,'400 m'],[800,'800 m'],[1000,'1 km'],[1500,'1500 m'],[1609.344,'mila'],[3000,'3 km'],[5000,'5 km'],[10000,'10 km'],[15000,'15 km'],[20000,'20 km'],[21097.5,'półmaraton'],[30000,'30 km'],[42195,'maraton'],[50000,'50 km'],[100000,'100 km']]
const PUNKTOW=360,ZRODLO={telefon:'telefon',gpx:'plik',fit:'plik FIT z planu',intervals:'zegarek',reczny:'wpis ręczny',biegamy:'BiegaMy.run'}
// Mapa i Replay (one/mapy, Astra Cloud I) wczytują się dopiero przy otwartym pliku. Gdy się nie uda, zostają wykresy i sam kształt trasy.
let mapy=null
const wczytajMapy=()=>mapy??=import('./mapy/widok.mjs').then(m=>{
  if(!document.querySelector('link[href="/mapy/mapa.css"]'))document.head.append(Object.assign(document.createElement('link'),{rel:'stylesheet',href:'/mapy/mapa.css'}))
  return m.szczegoly
}).catch(()=>{mapy=null;return null})
// Ten sam bieg poznajemy po starcie i długości. Zegarek ze złą strefą myli się o równe godziny, więc wtedy mówimy to wprost.
export function zgodnyZWpisem(p,w){
  if(p.utc===null||!w)return null
  const s=Math.abs(p.utc-w.utc)/1000,metry=!w.metry||!p.metry||Math.abs(p.metry-w.metry)<=Math.max(300,w.metry*.05)
  return s<=600&&metry?'zgodny':s<=600?'dystans':'start'
}

// Jeden wybór pliku na całą drogę: podsumowanie, zapis do dziennika, trasa, wykresy, odtwarzanie i odcinki. zapis(miejsce,plik,nr): panel zapisu od gospodarza.
// zapamietany: {bajty,nazwa} ze śladu trzymanego na tym urządzeniu. poOdczycie: gospodarz dowiaduje się, co właśnie otwarto.
export async function widokPrzebiegu(cel,{root,el,przycisk,lista,api},{trybZawodow=false,wpis=null,zapis=null,zapamietany=null,poOdczycie=()=>{},panel:wspolny=null}={}){
  const zakres=cel?{cel}:{},dol=el(root,'section')
  dol.dataset.blok='przebieg-pliku'
  dol.dataset.tylkoWidok=''
  const wstep=el(dol,'p',zapis?'FIT, GPX, TCX lub plik z BiegaMy Bieg. Zapis dopiero po potwierdzeniu.':'Podgląd pliku bez zapisu w dzienniku.')
  const zawod=trybZawodow&&!cel&&!wpis&&!zapamietany&&!wspolny
  if(zawod)el(dol,'small','Tryb zawodów · bez pobierania planu i historii','pf-tryb')
  // Wyłącznie nowy plik. Karta istniejącego wpisu zawsze sprawdza jego wersję i właściciela.
  let lokalnie=false,wyborTrybu
  const zwyklyPrzycisk=przycisk,opisDziennika=wstep.textContent
  function lokalnyPrzycisk(gdzie,tekst,akcja,klasa){
    const b=el(gdzie,'button',tekst,klasa)
    b.type='button'
    b.onclick=async()=>{
      b.disabled=true
      try{
        const opis=await akcja()
        if(typeof opis==='string'&&b.isConnected)stan.textContent=opis
      }catch{if(b.isConnected)stan.textContent='Nie udało się wykonać tej czynności na urządzeniu.'}
      finally{b.disabled=false}
    }
    return b
  }
  if(zawod){
    wyborTrybu=lokalnyPrzycisk(dol,'Analizuj na urządzeniu',async()=>{
      lokalnie=!lokalnie
      przycisk=lokalnie?lokalnyPrzycisk:zwyklyPrzycisk
      wyborTrybu.textContent=lokalnie?'Wróć do zwykłego podglądu':'Analizuj na urządzeniu'
      wstep.textContent=lokalnie?'Tryb zawodów · tylko dane z pliku. Bez historii, planu i zapisu. Zachowaj oryginał.':opisDziennika
      if(!lokalnie){
        delete dol.dataset.lokalnie
        stan.textContent=''
        return
      }
      stan.textContent='Przygotowuję analizę na urządzeniu…'
      const m=await wczytajMapy()
      if(!lokalnie)return
      if(!pliki.length)stan.textContent=m?'Gotowe. Wybierz plik treningu.':'Mapa jest niedostępna. Wykresy działają.'
      dol.dataset.lokalnie='gotowe'
    })
  }
  const wybor=Object.assign(el(el(dol,'label','Plik z treningiem'),'input'),{type:'file',accept:'.fit,.gpx,.tcx,.json',multiple:true}),stan=el(dol,'p'),miejsce=el(dol,'div')
  stan.setAttribute('role','status')
  const pliki=[]
  let nr=0
  let szczegoly=null,powtorka=null,ocen=null
  const sterowanie={pokaz(){},odtworz(){}}
  const wczytaj=async podane=>{
    const ktory=++nr,zle=[]
    let nowy=-1,byly=0
    stan.textContent='Czytam plik…'
    // Jedna klatka przerwy, żeby napis zdążył się pokazać przed liczeniem dużego pliku.
    await new Promise(r=>setTimeout(r,30))
    for(const f of (podane??[...wybor.files]).slice(0,30)){
      try{
        if(f.size>LIMIT)throw Object.assign(Error('Plik jest większy niż 25 MB.'),{kod:400})
        const b=f.bajty??new Uint8Array(await f.arrayBuffer()),skrot=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].join()
        const juz=pliki.findIndex(x=>x.skrot===skrot)
        if(juz>=0){byly++;nowy=juz;continue}
        const wejscie=jedenPlik(b,f.name),plik=wejscie.plik
        // Źródło podało samo podsumowanie: nie ma z czego rysować trasy ani wykresów i niczego nie udajemy.
        if(!plik){nowy=pliki.push({skrot,p:null,nazwa:f.name,wejscie,nr:0})-1;continue}
        for(const c of plik.czesci)pliki.push({skrot,p:przebieg(plik,c.nr),nazwa:f.name+(plik.czesci.length>1?' · '+c.dyscyplina:''),wejscie,nr:c.nr})
        nowy=pliki.length-plik.czesci.length+Math.max(0,plik.czesci.findIndex(c=>c.dyscyplina==='bieg'))
      }catch(e){zle.push(f.name+': '+(e.kod===400?e.message:'nie udało się odczytać.'))}
    }
    if(ktory!==nr||!dol.isConnected)return
    // Pole czyścimy, żeby ten sam plik dało się wskazać drugi raz, ale nazwa otwartego pliku zostaje na ekranie.
    if(nowy>=0)wybor.dataset.wczytany=pliki[nowy].nazwa
    wybor.value=''
    stan.textContent=[byly?'Ten sam plik jest już otwarty. Nie dodaję go drugi raz.':'',...zle].filter(Boolean).join(' ')
    if(nowy>=0){
      await pokaz(nowy)
      if(ktory===nr&&zawod&&!stan.textContent&&stanKarty.isConnected)stanKarty.scrollIntoView({block:'start'})
    }
  }
  wybor.onchange=()=>wczytaj()
  miejsce.classList.add('pf-bieg')
  const stanKarty=el(miejsce,'p','','pf-stan-biegu')
  stanKarty.setAttribute('role','status')
  const stanPliku=()=>{
    if(!stanKarty.isConnected)return
    if(lokalnie)stanKarty.textContent='Tryb zawodów · tylko na urządzeniu. '+(navigator.onLine===false?'Bez sieci. ':'')+'Zachowaj plik przed zamknięciem.'
    else if(wpis)stanKarty.textContent='Wpis w dzienniku · podgląd pomiarów z pliku'
    else if(pliki[indeks]?.zapisany)stanKarty.textContent='Zapisano w dzienniku · zachowaj plik z trasą.'
    else stanKarty.textContent='Podgląd · '+(navigator.onLine===false?'bez sieci. Brak automatycznego zapisu. ':'')+'Po zamknięciu możesz stracić podgląd. Zachowaj plik.'
  }
  stanKarty.remove()
  miejsce.addEventListener('stan-sieci',stanPliku)
  let indeks=-1
  miejsce.addEventListener('potwierdzenie-wpisu',()=>{
    if(pliki[indeks])pliki[indeks].zapisany=true
    stanPliku()
  })
  let odslona=0
  // Oddaje ekran przeglądarce: to, co już narysowane, widać, zanim zacznie się liczenie reszty.
  const klatka=()=>new Promise(r=>document.hidden?setTimeout(r,0):requestAnimationFrame(()=>setTimeout(r,0)))
  const znacznik=co=>{miejsce.dataset.gotowe=co;performance.mark('one-plik-'+co)}
  async function pokaz(ktory){
    indeks=ktory
    wstep.hidden=true
    if(wyborTrybu){
      wyborTrybu.hidden=true
      dol.querySelector('.pf-tryb').hidden=true
    }
    ocen=null
    const moja=++odslona,{p,wejscie,nr:czesc}=pliki[ktory],aktualna=()=>moja===odslona&&miejsce.isConnected
    miejsce.replaceChildren()
    delete miejsce.dataset.gotowe
    miejsce.append(stanKarty)
    stanPliku()
    if(lokalnie){
      const opcje=el(miejsce,'div','','wiersz')
      if(zapis)lokalnyPrzycisk(opcje,'Połącz z dziennikiem',async()=>{
        if(navigator.onLine===false){
          stan.textContent='Brak sieci. Podgląd pozostaje otwarty. Po odzyskaniu połączenia wybierz ponownie „Połącz z dziennikiem”.'
          return
        }
        if(!aktualna())return
        try{await api('kontekst')}catch{
          if(aktualna())stan.textContent='Brak połączenia z dziennikiem. Podgląd pozostał na urządzeniu. Spróbuj ponownie później.'
          return
        }
        if(!aktualna())return
        lokalnie=false
        wyborTrybu.textContent='Analizuj na urządzeniu'
        przycisk=zwyklyPrzycisk
        delete dol.dataset.lokalnie
        wstep.textContent='Tryb dziennika. Sprawdź trening i potwierdź zapis.'
        stan.textContent=''
        await pokaz(ktory)
      })
      lokalnyPrzycisk(opcje,'Zamknij podgląd',()=>zamknij(ktory))
    }
    if(pliki.length>1){
      const w=lista(miejsce,'Otwarty trening',pliki.map((x,i)=>[i,opisPliku(x)]),ktory)
      w.onchange=()=>pokaz(+w.value)
    }
    if(!p)return samoPodsumowanie(wejscie,ktory)
    const dzien=p.utc===null?null:new Date(p.utc).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}),m=miary(p)
    const h=el(miejsce,'h3',(dzien?dzienZRokiem(dzien)+' · ':'')+(p.dyscyplina==='nieznana'?'trening':p.dyscyplina)+(p.metry?' · '+km(p.metry):''))
    h.tabIndex=-1
    const zgodnosc=zgodnyZWpisem(p,wpis)
    if(zgodnosc==='start')el(miejsce,'p','Uwaga, ten plik ma inną godzinę startu niż trening w dzienniku. To może być inny bieg.','uwaga')
    else if(wpis)roznicaDystansu(miejsce,wpis,p)
    const skroty=el(miejsce,'div','','pf-do-biegu')
    const k=plytki(miejsce)
    k.classList.add('pf-miary')
    k.after(skroty)
    kafel(k,{nazwa:'Czas ruchu',wartosc:zegar(m.ruch),opis:p.przerwy.length?'z postojami '+zegar(m.czas):'bez postojów'})
    if(m.tempo)kafel(k,{nazwa:p.dyscyplina==='rower'?'Prędkość':'Śr. tempo',wartosc:p.dyscyplina==='rower'?ile(m.predkosc,1):zegar(m.tempo),jednostka:p.dyscyplina==='rower'?'km/h':' min/km',opis:p.dyscyplina==='rower'?'':(p.przerwy.length?'z postojami '+tempo(m.tempoCalkowite)+' · ':'')+ile(m.predkosc,1)+' km/h'})
    const reszta=el(miejsce,'details','','pf-inne-miary')
    el(reszta,'summary','Więcej pomiarów')
    const dodatkowe=plytki(reszta)
    dodatkowe.classList.add('pf-miary')
    if(m.tetno)kafel(dodatkowe,{nazwa:'Tętno',wartosc:ile(m.tetno.srednia),jednostka:'ud./min',opis:'najwyższe '+m.tetno.max+(m.tetno.pokrycie<.95?' · pomiar z '+Math.round(m.tetno.pokrycie*100)+'% czasu':'')})
    if(m.wGore!==null)kafel(dodatkowe,{nazwa:'W górę',wartosc:ile(m.wGore),jednostka:'m',opis:'w dół '+ile(m.wDol)+' m'})
    if(m.kadencja&&Math.round(m.kadencja.srednia)>0)kafel(dodatkowe,{nazwa:'Kadencja',wartosc:ile(m.kadencja.srednia),jednostka:p.dyscyplina==='rower'?'obr./min':'kroków/min'})
    if(m.moc)kafel(dodatkowe,{nazwa:'Moc',wartosc:ile(m.moc.srednia),jednostka:'W'})
    if(!dodatkowe.childElementCount)reszta.remove()
    for(const u of p.uwagi)el(miejsce,'p',u,'sub')
    if(!p.slad)el(miejsce,'p','W tym pliku nie ma trasy, tak jest na przykład po bieżni albo hali. Mapy nie pokazujemy, a wykresy i odcinki są niżej.','sub')
    // Najpierw liczby i decyzja o zapisie. Mapa i wykresy dużego pliku liczą się dłużej, więc dochodzą pod spodem.
    if(zapis&&!lokalnie){const z=el(miejsce,'section');z.dataset.blok='zapis-treningu';void zapis(z,wejscie,czesc,()=>zamknij(ktory))}
    znacznik('podsumowanie')
    poOdczycie(wejscie,p)
    const czekaj=el(miejsce,'p','Przygotowuję trasę i wykresy…','sub')
    h.focus({preventScroll:true})
    await klatka()
    szczegoly=cel?null:lokalnie?await mapy:await wczytajMapy()
    if(!aktualna())return
    czekaj.remove()
    // Wykresy i mapa mają jedną wspólną oś próbek, więc wskazanie punktu działa wszędzie naraz.
    let od=0,koniec=p.czas,A=null
    const jest=PARAMETRY.filter(x=>p.ma[x[0]]),widoczne=new Set(jest.slice(0,3).map(x=>x[0]))
    const wybory=el(miejsce,'div','','wiersz')
    wybory.setAttribute('role','group')
    wybory.setAttribute('aria-label','Które wykresy pokazać')
    for(const [n,nazwa] of jest){
      const e=el(wybory,'label'),z=Object.assign(el(e,'input'),{type:'checkbox',checked:widoczne.has(n)})
      e.append(' '+nazwa)
      z.onchange=()=>{widoczne[z.checked?'add':'delete'](n);wykresy()}
    }
    let trasa=null
    const rozmowa=cel||wspolny?null:el(miejsce,'div')
    const obraz=el(miejsce,'div'),suwaki=el(miejsce,'div','','wiersz'),frag=el(miejsce,'div')
    obraz.dataset.blok='wykresy';frag.dataset.blok='fragment'
    frag.setAttribute('aria-live','polite')
    const suwak=(n,v)=>Object.assign(el(el(suwaki,'label',n),'input'),{type:'range',min:0,max:Math.round(p.czas),step:1,value:v})
    const s1=suwak('Początek fragmentu',0),s2=suwak('Koniec fragmentu',Math.round(p.czas))
    let zOd=0,zDo=p.czas
    function zaznacz(a,b,ruszSuwaki=true){
      ;[zOd,zDo]=a<b?[a,b]:[b,a]
      if(zDo-zOd<5)zDo=Math.min(p.czas,zOd+5),zOd=Math.min(zOd,zDo-5)
      if(ruszSuwaki){s1.value=zOd;s2.value=zDo}
      s1.setAttribute('aria-valuetext',zegar(zOd));s2.setAttribute('aria-valuetext',zegar(zDo))
      fragment()
      obraz.dispatchEvent(new CustomEvent('fragment'))
    }
    s1.oninput=()=>zaznacz(Math.min(+s1.value,zDo-5),zDo,false)
    s2.oninput=()=>zaznacz(zOd,Math.max(+s2.value,zOd+5),false)
    const akcje=el(miejsce,'div','','wiersz')
    przycisk(akcje,'Powiększ fragment',()=>{od=zOd;koniec=zDo;wykresy();return 'Wykresy pokazują '+zegar(od)+' – '+zegar(koniec)+'.'})
    przycisk(akcje,'Pokaż cały trening',()=>{od=0;koniec=p.czas;zaznacz(0,p.czas);wykresy()})
    przycisk(akcje,'Porównaj z następnym fragmentem',()=>{A=[zOd,zDo];fragment();return 'Zapamiętano. Zaznacz teraz drugi fragment.'})
    function wykresy(){
      const n=Math.min(PUNKTOW,Math.max(2,Math.round(koniec-od))),dt=(koniec-od)/n,x=Array.from({length:n},(_,i)=>i),kubly=x.map(()=>[])
      for(const q of p.probki)if(q.t>=od&&q.t<=koniec)kubly[Math.min(n-1,Math.floor((q.t-od)/dt))].push(q)
      const t=i=>od+(i+.5)*dt,przerwa=i=>p.przerwy.some(q=>q.od<=t(i)-dt/2&&q.do>=t(i)+dt/2)
      const seria=pole=>kubly.map((l,i)=>{const v=l.map(q=>q[pole]).filter(v=>v!==undefined&&(!['v','kad','krok'].includes(pole)||v>0));return !v.length||przerwa(i)?null:v.reduce((a,b)=>a+b,0)/v.length})
      const etykieta=i=>zegar(t(i))+(p.metry?' · '+km(kubly[i].at(-1)?.d??0):'')
      obraz.replaceChildren()
      trasa?.abort()
      trasa=powtorka=null
      let pelna=false
      if(szczegoly){
        const host=el(obraz,'div')
        trasa=new AbortController()
        try{powtorka=szczegoly(host,p,{obraz,x,t,fragment:()=>[zOd,zDo],signal:trasa.signal,dostep:()=>host.isConnected});pelna=true}
        catch{trasa.abort();trasa=powtorka=null;host.remove()}
      }
      if(!pelna&&p.slad){
        if(!cel)el(obraz,'p','Odtwarzanie teraz się nie wczytało. Wykresy i kształt trasy działają.','sub')
        mapa(x,t)
      }
      for(const [nr,[nazwa,opis,jednostka,pole]] of jest.filter(q=>widoczne.has(q[0])).entries()){
        let w=seria(pole)
        const rower=nazwa==='tempo'&&p.dyscyplina==='rower'
        if(nazwa==='tempo')w=w.map(v=>v===null?null:rower?v*3.6:v<.8?null:1000/v)
        if(!w.some(v=>v!==null))continue
        const f=nazwa==='tempo'&&!rower?zegar:v=>ile(v,['krok'].includes(nazwa)?2:['nachylenie','temperatura','oscylacja'].includes(nazwa)||rower?1:0)
        const k=wykres(obraz,{tytul:rower?'Prędkość':opis,opis:rower?'km/h':jednostka,x,etykieta,krotko:i=>zegar(t(i)),serie:[{nazwa:opis,wartosci:w,kolor:[KOLORY.forma,KOLORY.druga,KOLORY.reszta][nr%3]}],wartosc:v=>f(v)+(nazwa==='tempo'&&!rower?' min/km':' '+(rower?'km/h':jednostka)),osY:f,wysokosc:170,odwrotnie:nazwa==='tempo'&&!rower})
        zaznaczanie(k,x,t)
      }
    }
    // Przeciągnięcie myszą albo palcem po wykresie zaznacza fragment. To samo robią oba suwaki, także z klawiatury.
    function zaznaczanie(k,x,t){
      let pierwszy=null,ostatni=null
      const s=k.querySelector('svg')
      obraz.addEventListener('ds-odczyt',e=>{if(e.detail.k===k)ostatni=e.detail.i})
      s.style.touchAction='pan-y'
      s.addEventListener('pointerdown',e=>{pierwszy=ostatni;s.setPointerCapture(e.pointerId)})
      s.addEventListener('pointerup',()=>{if(pierwszy!==null&&ostatni!==null&&Math.abs(ostatni-pierwszy)>2)zaznacz(t(Math.min(pierwszy,ostatni)),t(Math.max(pierwszy,ostatni)));pierwszy=null})
    }
    function mapa(x,t){
      const pkt=p.probki.filter(q=>q.lat!==undefined&&!q.skok),co=Math.max(1,Math.floor(pkt.length/1500)),l=pkt.filter((_,i)=>i%co===0||i===pkt.length-1),lat0=l[0].lat,cos=Math.cos(lat0*Math.PI/180)
      const X=q=>(q.lon-l[0].lon)*cos,Y=q=>lat0-q.lat,xs=l.map(X),ys=l.map(Y),x0=Math.min(...xs),y0=Math.min(...ys),sz=Math.max(Math.max(...xs)-x0,Math.max(...ys)-y0,1e-5),W=600,H=300,skala=Math.min((W-40)/Math.max(Math.max(...xs)-x0,1e-5),(H-40)/Math.max(Math.max(...ys)-y0,1e-5),(W-40)/sz*4)
      const mx=(W-(Math.max(...xs)-x0)*skala)/2,my=(H-(Math.max(...ys)-y0)*skala)/2,P=q=>[(mx+(X(q)-x0)*skala).toFixed(1),(my+(Y(q)-y0)*skala).toFixed(1)],d=z=>z.map((q,i)=>(i?'L':'M')+P(q).join(' ')).join('')
      const f=el(obraz,'figure'),s=rysuj(f,'svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':'Kształt trasy. Wskazany punkt wykresu widać na trasie.',style:'width:100%;height:auto;max-height:320px'})
      f.dataset.blok='mapa'
      rysuj(s,'path',{d:d(l),fill:'none',stroke:'currentColor','stroke-opacity':.35,'stroke-width':3,'stroke-linejoin':'round'})
      const czesc=rysuj(s,'path',{fill:'none',stroke:KOLORY.forma,'stroke-width':4,'stroke-linejoin':'round'}),meta=P(l[0])
      rysuj(s,'circle',{cx:meta[0],cy:meta[1],r:5,fill:KOLORY.druga})
      const punkt=rysuj(s,'circle',{r:7,fill:KOLORY.forma,stroke:'#fff','stroke-width':2,visibility:'hidden'})
      const zazn=()=>czesc.setAttribute('d',d(l.filter(q=>q.t>=zOd&&q.t<=zDo)))
      zazn()
      obraz.addEventListener('fragment',zazn)
      obraz.addEventListener('ds-odczyt',e=>{
        const {i}=e.detail
        if(i===null)return punkt.setAttribute('visibility','hidden')
        const czas=t(i),q=l.reduce((a,b)=>Math.abs(b.t-czas)<Math.abs(a.t-czas)?b:a),[cx,cy]=P(q)
        for(const [n,v] of Object.entries({cx,cy,visibility:'visible'}))punkt.setAttribute(n,v)
      })
      el(f,'figcaption','Kształt trasy z pliku. Niebieska kropka to start. Podkładu mapy nie pobieramy, żeby nikt nie poznał Twojej trasy.')
    }
    const slowa=x=>[x.metry!==null?km(x.metry):'',zegar(x.ruch)+(x.czas-x.ruch>1?' ruchu, '+zegar(x.czas)+' z postojami':''),x.tempo?p.dyscyplina==='rower'?ile(x.predkosc,1)+' km/h':tempo(x.tempo):'',x.tetno?'tętno '+ile(x.tetno.srednia)+' (najwyższe '+x.tetno.max+')':'',x.moc?ile(x.moc.srednia)+' W':'',x.kadencja?'kadencja '+ile(x.kadencja.srednia):'',x.krok?'krok '+ile(x.krok.srednia,2)+' m':'',x.wGore?'w górę '+x.wGore+' m':''].filter(Boolean).join(' · ')
    function fragment(){
      frag.replaceChildren()
      const b=miary(p,zOd,zDo)
      el(frag,'h4','Fragment '+zegar(zOd)+' – '+zegar(zDo))
      el(frag,'p',slowa(b))
      if(!A)return
      const a=miary(p,...A),r=roznice(a,b)
      el(frag,'p','Pierwszy fragment '+zegar(A[0])+' – '+zegar(A[1])+' · '+slowa(a))
      el(frag,'p','Różnica drugiego wobec pierwszego · '+([r.tempo===null?'':'tempo '+znak(Math.round(r.tempo),v=>v+' s/km'),r.tetno===null?'':'tętno '+znak(Math.round(r.tetno),v=>v+' ud./min'),r.moc===null?'':'moc '+znak(Math.round(r.moc),v=>v+' W'),r.kadencja===null?'':'kadencja '+znak(Math.round(r.kadencja),String)].filter(Boolean).join(' · ')||'brak wspólnych pomiarów')).dataset.roznica=''
    }
    wykresy()
    // Przełączanie wykresów buduje ponownie mapę, dlatego szukamy celu dopiero po dotknięciu.
    const doCelu=(nazwa,szukaj)=>{
      const b=el(skroty,'button',nazwa)
      b.type='button'
      b.onclick=()=>{
        const x=szukaj()
        if(!x)return
        if(!x.matches('button,input,select,summary'))x.tabIndex=-1
        x.focus({preventScroll:true})
        x.scrollIntoView({block:'center'})
      }
    }
    const odtwarzanie=()=>obraz.querySelector('.bm-trasa .bm-pasek button')
    if(p.slad&&obraz.querySelector('[data-blok=mapa]'))doCelu('Mapa',()=>obraz.querySelector('canvas')??obraz)
    if(odtwarzanie())doCelu('Powtórka',odtwarzanie)
    if(jest.length)doCelu('Wykresy',()=>obraz.querySelector('.sig-wykres')??wybory)
    znacznik('wykresy')
    await klatka()
    if(!aktualna())return
    fragment()
    interwalyPliku(ktory,dzien)
    tabele(p,dzien)
    const podzial=miejsce.querySelector('[data-blok=odcinki]')
    if(podzial?.children.length>1)doCelu(p.metry?'Kilometry i odcinki':'Odcinki',()=>podzial.querySelector('select,summary')??podzial)
    if(rozmowa&&dzien&&p.dyscyplina==='bieg'){
      skroty.after(rozmowa)
      const kontakt=miejsce.closest('.pf-screen')?.querySelector('.s4-kontakt')
      if(!lokalnie&&kontakt&&document.documentElement.hasAttribute('data-czeslaw')){
        const otworz=el(miejsce,'button','Rozmowa z Wiesławem','pf-zapytaj')
        otworz.type='button'
        rozmowa.after(otworz)
        otworz.onclick=()=>{
          if(!kontakt.isConnected)return
          const decyzja=el(miejsce,'div','','pf-decyzja')
          otworz.after(decyzja)
          otworz.hidden=true
          el(decyzja,'p','Otwierasz osobną rozmowę bez przekazania trasy. Podgląd zniknie. Zachowaj plik.')
          const zostan=el(decyzja,'button','Zostań przy biegu')
          const dalej=el(decyzja,'button','Otwórz rozmowę')
          zostan.type=dalej.type='button'
          zostan.onclick=()=>{decyzja.remove();otworz.hidden=false;otworz.focus()}
          dalej.onclick=()=>{zostan.onclick();kontakt.click()}
          zostan.focus()
        }
        if(document.documentElement.hasAttribute('data-director')&&!document.documentElement.dataset.postac){
          void import('./widok-postaci.mjs').then(({portretAlive})=>{
            if(otworz.isConnected)portretAlive(otworz,true)
          }).catch(()=>{})
        }
      }
    }
    if(p.ma.tetno)obciazenieTetna(p)
    if(!lokalnie&&!cel&&dzien)komentarz(dzien,()=>[zOd,zDo],p)
    const przewin=gdzie=>(obraz.querySelector(gdzie==='mapa'?'[data-blok="mapa"]':'.sig-wykres')??obraz).scrollIntoView({block:'center'})
    Object.assign(sterowanie,{pokaz(m,gdzie){zaznacz(m.odS,Math.max(m.doS,m.odS+5));przewin(gdzie)},odtworz(t){powtorka?.seek(t);przewin('mapa')}})
    if(!cel&&dzien&&p.dyscyplina==='bieg'){ocen=()=>ocena(rozmowa,p,dzien,zgodnosc,aktualna);await ocen()}
    znacznik('calosc')
  }
  // „Co sądzisz o tym biegu?”. Otwarty plik szuka swojego wpisu w dzienniku. Bez wpisu analiza dotyczy samego pliku.
  async function ocena(gdzie,p,dzien,zgodnosc,aktualna){
    let w=wpis&&zgodnosc==='zgodny'?wpis:null
    if(!lokalnie&&!wpis&&p.utc!==null)w=(await api('treningi').catch(()=>null))?.wpisy.find(x=>x.grupa==='bieg'&&x.utc&&zgodnyZWpisem(p,x)==='zgodny')??null
    if(w)await trzymajPrzebieg(api,w,p)
    if(!aktualna())return
    if(wspolny)return w&&wspolny.ustawPrzebieg(p)
    const m=miary(p)
    gdzie.replaceChildren()
    panelBiegu(gdzie,{el,przycisk,api:lokalnie?null:api,zakres},{wpis:w??{dostawca:'plik',id:String(p.utc),dzien,utc:p.utc,grupa:'bieg',metry:p.metry===null?null:Math.round(p.metry),czas:Math.round(p.czas),ruch:Math.round(m.ruch),rodzaj:null},przebieg:p,pokaz:sterowanie.pokaz,odtworz:p.slad&&powtorka?sterowanie.odtworz:null,zDziennika:!!w})
  }
  // Ten sam bieg właśnie trafił do dziennika: panel zna od teraz jego plan i historię.
  miejsce.addEventListener('zapisano',()=>void ocen?.())
  // Rezygnacja z zapisu: podgląd znika, a ten sam plik można potem wczytać od nowa.
  function zamknij(ktory){
    odslona++
    ocen=null
    delete wybor.dataset.wczytany
    wybor.value=''
    const {skrot}=pliki[ktory]
    for(let i=pliki.length-1;i>=0;i--)if(pliki[i].skrot===skrot)pliki.splice(i,1)
    miejsce.replaceChildren()
    delete miejsce.dataset.gotowe
    stan.textContent='Podgląd zamknięty. Nic nie zapisano.'
    if(lokalnie&&pliki.length)return pokaz(pliki.length-1)
    if(!pliki.length){
      wstep.hidden=false
      if(wyborTrybu){
        wyborTrybu.hidden=false
        dol.querySelector('.pf-tryb').hidden=false
      }
    }
  }
  // Plik bez próbek, na przykład podsumowanie z telefonu bez trasy.
  function samoPodsumowanie(wejscie,ktory){
    const t=wejscie.telefon??wejscie.podsumowanie,dzien=new Date(t.utc).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}),h=el(miejsce,'h3',dzienZRokiem(dzien)+' · bieg · '+km(t.metry)),k=plytki(miejsce)
    h.tabIndex=-1
    kafel(k,{nazwa:'Czas',wartosc:zegar(t.czas),opis:t.ruch?'w ruchu '+zegar(t.ruch):''})
    if(t.metry&&(t.ruch||t.czas))kafel(k,{nazwa:'Tempo',wartosc:zegar((t.ruch||t.czas)*1000/t.metry),jednostka:' min/km'})
    el(miejsce,'p','Ten plik zawiera samo podsumowanie, bez trasy i próbek. Mapy, wykresów ani odtwarzania nie da się z niego zrobić.'+(wejscie.telefon?' W aplikacji BiegaMy Bieg możesz zapisać ten sam trening „Z trasą”.':''),'sub').dataset.samoPodsumowanie=''
    if(t.szacowane>0)el(miejsce,'p','W tym '+ile(t.szacowane)+' m oszacowanych bez sygnału GPS.','sub')
    if(zapis&&!lokalnie){const z=el(miejsce,'section');z.dataset.blok='zapis-treningu';void zapis(z,wejscie,0,()=>zamknij(ktory))}
    znacznik('calosc')
    poOdczycie(wejscie,null)
    h.focus({preventScroll:true})
  }
  // Dwa różne dystanse jednego biegu zawsze mają zdanie, skąd się wzięły. Trasy na mapie poprawka dystansu nie zmienia.
  function roznicaDystansu(gdzie,w,p){
    if(!w.metry||!p.metry||Math.abs(p.metry-w.metry)<Math.max(30,w.metry*.005))return
    const skad=w.poprawiono?'Dystans w dzienniku poprawiono ręcznie.':w.pomiarZ?'W dzienniku jest pomiar z innego źródła: '+(ZRODLO[w.pomiarZ]??'inne urządzenie')+'.':w.wPlikuCm?'W pliku były dwa dystanse i przy zapisie wybrano jeden z nich.':['gpx','tcx'].includes(w.zrodloImportu??(w.dostawca==='gpx'?'gpx':''))||p.dystans==='ślad GPS'?'Dystans ze śladu GPS i dystans z licznika urządzenia zwykle trochę się różnią.':'Różnica bierze się z ręcznej poprawki, innego urządzenia albo oficjalnego dystansu zawodów.'
    el(gdzie,'p','W dzienniku '+km(w.metry)+', w tym pliku '+km(p.metry)+'. '+skad+' Do sum i rekordów liczy się dystans z dziennika. Trasa na mapie pochodzi z pliku i się nie zmienia.','uwaga').dataset.roznicaDystansu=''
  }
  const opisPliku=({p,nazwa})=>!p?nazwa:(p.utc===null?'':dzienPl(new Date(p.utc).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}))+' · ')+(p.metry?km(p.metry)+' · ':'')+nazwa
  function tabela(r,tytul,naglowki,wiersze,otwarta=false){
    const d=el(r,'details','','sig-tabela'),t=(el(d,'summary',tytul),el(el(d,'div'),'table')),h=el(el(t,'thead'),'tr'),b=el(t,'tbody')
    d.open=otwarta
    el(t,'caption',tytul)
    for(const n of naglowki)el(h,'th',n).scope='col'
    for(const w of wiersze){const tr=el(b,'tr');w.forEach((x,i)=>{const c=el(tr,i?'td':'th',x);if(!i)c.scope='row'})}
    return d
  }
  function tabele(p,dzien){
    const miejsceT=el(miejsce,'section'),kad=x=>x.kadencja?ile(x.kadencja.srednia):'—',het=x=>x.tetno?ile(x.tetno.srednia)+' / '+x.tetno.max:'—'
    miejsceT.dataset.blok='odcinki'
    el(miejsceT,'h4','Odcinki')
    if(p.metry){
      const krok=lista(miejsceT,'Podziel co',[[500,'500 m'],[1000,'1 km'],[2000,'2 km'],[5000,'5 km'],[10000,'10 km']],p.metry>60000?5000:1000),kilo=el(miejsceT,'div')
      const rys=()=>{
        kilo.replaceChildren()
        const l=kilometry(p,+krok.value),naj=l.filter(x=>!x.niepelny&&x.tempo).sort((a,b)=>a.tempo-b.tempo)[0]
        tabela(kilo,'Co '+(krok.value>=1000?krok.value/1000+' km':krok.value+' m')+' · '+l.length,['Odcinek','Tempo','Czas','Tętno śr. / maks.','W górę','Kadencja'],l.map(x=>[km(Math.min(p.metry,x.nr*krok.value))+(x.niepelny?' (niepełny)':x===naj?' (najszybszy)':''),tempo(x.tempo),zegar(x.czas),het(x),x.wGore===null?'—':x.wGore+' m',kad(x)]),true)
        przycisk(kilo,'Pobierz odcinki (CSV)',()=>{pobierz('odcinki.csv',csv(['Odcinek','Dystans (m)','Czas (s)','Czas ruchu (s)','Tempo (s/km)','Tętno średnie','Tętno najwyższe','W górę (m)','Kadencja'],l.map(x=>[x.nr,Math.round(x.metry),Math.round(x.czas),Math.round(x.ruch),x.tempo?Math.round(x.tempo):null,x.tetno?Math.round(x.tetno.srednia):null,x.tetno?.max??null,x.wGore,x.kadencja?Math.round(x.kadencja.srednia):null])));return 'Pobrano odcinki.'})
      }
      krok.onchange=rys
      rys()
    }
    const o=okrazenia(p)
    if(o.length>1)tabela(miejsceT,'Okrążenia z urządzenia · '+o.length,['Okrążenie','Dystans','Czas','Tempo','Tętno śr. / maks.'],o.map(x=>[x.nr+' · '+x.rodzaj,x.metry===null?'—':km(x.metry),zegar(x.czas),tempo(x.tempo),het(x)]))
    if(p.metry&&p.dyscyplina!=='rower'){
      const n=najlepsze(p,DYSTANSE.map(x=>x[0]))
      if(n.length){
        const d=tabela(miejsceT,'Najszybsze odcinki tego treningu',['Dystans','Czas','Tempo','Od'],n.map(x=>[DYSTANSE.find(y=>y[0]===x.metry)[1],zegar(x.czas),tempo(x.czas/x.metry*1000),zegar(x.od)]))
        // Wynik z odcinka zapisuje się tylko na wyraźne kliknięcie i idzie do rekordów treningowych, nigdy do zawodów.
        const zapisz=n.filter(x=>x.metry>=400)
        if(!lokalnie&&!cel&&zapisz.length&&dzien&&p.dyscyplina==='bieg'){
          const w=lista(d,'Odcinek do rekordów',zapisz.map(x=>[String(x.metry),DYSTANSE.find(y=>y[0]===x.metry)[1]+' · '+zegar(x.czas)]),String(zapisz.at(-1).metry))
          przycisk(d,'Zapisz odcinek w rekordach treningowych',async()=>{const x=zapisz.find(x=>String(x.metry)===w.value);try{await api('zapiszTeczke',{rodzaj:'wynik',id:klucz(),wersja:0,dane:{metry:x.metry,setne:Math.round(x.czas*100),dzien,zrodlo:'odcinek',nazwa:'z pliku'}})}catch(e){if(e.message!=='400')throw e;return 'Tego odcinka nie zapisuję: czas nie pasuje do dystansu.'}return 'Zapisano wynik na '+DYSTANSE.find(y=>y[0]===x.metry)[1]+' w rekordach treningowych.'})
        }
        el(d,'p',p.dystans==='ślad GPS'?'Dystans pochodzi ze śladu GPS, który myli się zwykle o 1–2%. Na 100 i 200 m to za duży błąd, żeby mówić o rekordzie.':'Dystans podało urządzenie. Na krótkich odcinkach jego błąd bywa większy niż różnica między wynikami.','sub')
      }
    }
    if(p.przerwy.length)tabela(miejsceT,'Postoje · '+p.przerwy.length,['Od','Trwał','Skąd wiadomo'],p.przerwy.map(x=>[zegar(x.od),zegar(x.do-x.od),x.skad==='stoper'?'zatrzymany stoper albo przerwa w zapisie':'brak ruchu']))
  }
  function interwalyPliku(ktory,dzien){
    const {p}=pliki[ktory],w=p.dyscyplina==='rower'?null:podzial(p),b=el(miejsce,'section')
    b.dataset.blok='interwaly'
    el(b,'h4','Powtórzenia')
    if(!w)return el(b,'p','Nie widzę tu powtórzeń: tempo nie dzieli się na wyraźnie szybkie i wolne części. Jeśli to były interwały, naciskaj okrążenie na zegarku na początku i na końcu każdego odcinka.')
    el(b,'p',{'kroki zegarka':'Podział z kroków treningu zapisanych przez zegarek.',okrążenia:'Podział z okrążeń naciśniętych na zegarku.',tempo:'Podział odczytany z samego tempa. Granice powtórzeń mogą się różnić o kilka sekund.'}[w.skad],'sub')
    const r=el(b,'div','','wiersz'),f=pole(r,el),od=f('Założone tempo od (min:s)','text',{pattern:'[0-9]{1,2}:[0-5][0-9]',placeholder:'3:55'}),koniec=f('do','text',{pattern:'[0-9]{1,2}:[0-5][0-9]',placeholder:'4:05'})
    const inne=pliki.flatMap((x,i)=>i===ktory||!x.p?[]:[[i,opisPliku(x)]]),poprz=inne.length?lista(r,'Porównaj z treningiem',[['','Bez porównania'],...inne],''):null,wynik=el(b,'div')
    if(!inne.length)el(b,'p','Otwórz drugi plik z podobnym treningiem, a porównam oba.','sub')
    let plan=null
    const sek=x=>{const m=/^(\d{1,2}):([0-5]\d)$/.exec(x.value.trim());return m?+m[1]*60+ +m[2]:null}
    const rys=()=>{
      if(![od,koniec].every(x=>x.reportValidity()))return 'Tempo wpisz jako minuty i sekundy, na przykład 4:05.'
      const a=sek(od),z=sek(koniec)??a,cel=a?{od:Math.min(a,z),do:Math.max(a,z)}:null,q=poprz?.value?podzial(pliki[+poprz.value].p):null
      const x=analizaInterwalow(w,{cel,poprzednie:q?analizaInterwalow(q):null})
      wynik.replaceChildren()
      if(x.stan==='policzone')el(wynik,'p',x.powtorzenia.length+' powtórzeń · łączne tempo '+tempo(x.tempo)+' · najszybsze '+x.najlepsze+'., najwolniejsze '+x.najslabsze+'. · z każdym kolejnym '+(Math.abs(x.nachylenie)<.5?'tempo się nie zmieniało':znak(Math.round(x.nachylenie*10)/10,v=>ile(v,1)+' s/km')))
      tabela(wynik,'Każde powtórzenie osobno',['Nr','Dystans','Czas','Tempo','Tętno śr. / maks.',...(cel?['Wobec założenia']:[]),'Wobec poprzedniego','Przerwa po','Spadek tętna'],x.powtorzenia.map(y=>[String(y.nr),y.metry===null?'—':ile(y.metry)+' m',zegar(y.czas),tempo(y.tempo),y.tetno?ile(y.tetno.srednia)+' / '+y.tetno.max:'—',...(cel?[y.wobecCelu===null?'—':y.wobecCelu?znak(Math.round(y.wobecCelu),v=>v+' s/km'):'w zakresie']:[]),y.wobecPoprzedniego===null?'—':znak(Math.round(y.wobecPoprzedniego),v=>v+' s/km'),y.przerwa?zegar(y.przerwa.czas):'—',y.przerwa&&y.przerwa.spadek!==null?String(y.przerwa.spadek):'—']),true)
      if(poprz?.value&&!q)el(wynik,'p','W wybranym treningu nie ma powtórzeń do porównania.')
      for(const y of x.pytania){
        const s=el(wynik,'div','','zapis')
        s.dataset.pytanie=y.pytanie
        el(s,'b',y.pytanie)
        el(s,'p',y.obserwacja)
        if(y.hipoteza)el(s,'p','Możliwe wyjaśnienie: '+y.hipoteza,'sub').dataset.hipoteza=''
      }
      if(plan)planObok(wynik,plan,w)
    }
    przycisk(r,'Porównaj z założeniem',rys)
    if(poprz)poprz.onchange=rys
    rys()
    if(!lokalnie&&dzien)dniaZPlanu(dzien).then(j=>{
      if(!j||!wynik.isConnected)return
      plan=j
      const t=j.odcinki.find(o=>['Interwał','Podbieg','Fartlek'].includes(o.rodzaj)&&o.tempo)
      if(t&&!od.value){od.value=zegar(t.tempo);koniec.value=zegar(t.tempoDo??t.tempo)}
      rys()
    }).catch(()=>{})
  }
  async function dniaZPlanu(dzien){
    const r=await api('tydzienPlanu',{...zakres,od:dodaj(dzien,-((new Date(dzien+'T00:00:00Z').getUTCDay()+6)%7))})
    return r.jednostki?.find(j=>j.data===dzien&&j.odcinki?.some(o=>['Interwał','Podbieg','Fartlek'].includes(o.rodzaj)))
  }
  function planObok(r,j,w){
    const x=planIWykonanie(j.odcinki,w)
    if(!x)return
    if(!x.zgodne)return el(r,'p','W planie na ten dzień powtórzeń jest '+x.plan+', a w pliku '+x.jest+'. Nie zgaduję, które ominięto.').dataset.plan=''
    tabela(r,'Plan i wykonanie · '+j.typ,['Nr','Plan','Wykonanie','Różnica długości'],x.pary.map(y=>[String(y.nr),(y.metry?y.metry+' m':zegar(y.sekundy))+(y.tempo?' · '+zegar(y.tempo)+(y.tempoDo>y.tempo?'–'+zegar(y.tempoDo):'')+' min/km':''),ile(y.wykonano.metry)+' m · '+zegar(y.wykonano.czas)+' · '+tempo(y.wykonano.tempo),y.dlugosc===null?'—':znak(Math.round(y.dlugosc*100),v=>v+'%')])).dataset.plan=''
  }
  // Tętno maksymalne i spoczynkowe wpisuje osoba, tylko do tego rachunku. Nie zapisujemy ich, bo to dane o zdrowiu.
  function obciazenieTetna(p){
    const d=el(miejsce,'details','','reczny'),r=(el(d,'summary','Obciążenie z tętna (TRIMP)'),el(d,'div','','wiersz')),f=pole(r,el)
    const maks=f('Tętno maksymalne','number',{min:120,max:240,step:1,required:true}),sp=f('Tętno spoczynkowe','number',{min:25,max:110,step:1,required:true}),w=lista(r,'Wzór',[['1.92','Banister, wersja męska'],['1.67','Banister, wersja żeńska']],'1.92'),o=el(d,'p','Obie liczby zostają w tej karcie i znikają po jej zamknięciu.','sub')
    przycisk(d,'Policz TRIMP',()=>{
      if(![maks,sp].every(x=>x.reportValidity()))return 'Uzupełnij oba tętna.'
      let x
      try{x=trimp(p,{maks:maks.valueAsNumber,spoczynkowe:sp.valueAsNumber,wykladnik:+w.value})}catch(e){if(e.kod!==400)throw e;return e.message}
      o.textContent=x.stan==='policzone'?'TRIMP '+ile(x.trimp,1)+'. To inna skala niż punkty BiegaMy, więc nie dodawaj ich do siebie.':'Tętno zapisało się tylko przez '+Math.round(x.pokrycie*100)+'% czasu ruchu. Do policzenia trzeba 90%.'
    })
  }
  // Komentarz zapisuje się przy wpisie w dzienniku: czas, dystans i słowa. Pomiary z pliku zostają na urządzeniu.
  function komentarz(dzien,fragm,p){
    const d=el(miejsce,'details','','reczny')
    d.dataset.blok='komentarz-fragmentu'
    el(d,'summary','Napisz komentarz do zaznaczonego fragmentu')
    d.ontoggle=()=>{
      if(!d.open||d.children.length>1)return
      const b=el(d,'div','Szukam tego treningu w dzienniku…')
      let gotowe=false
      przycisk.wykonaj(async()=>{
        const wpisy=[]
        for(let od=0,i=0;i<40;i++){
          const r=await api('treningi',od?{od}:{})
          wpisy.push(...r.wpisy.filter(w=>w.dzien===dzien))
          if(!r.dalej||r.wpisy.at(-1)?.dzien<dzien)break
          od=r.dalej
        }
        b.textContent=''
        gotowe=true
        if(!wpisy.length)return el(b,'p','W dzienniku nie ma treningu z tego dnia. Dodaj go najpierw, wtedy komentarz będzie miał swoje miejsce.')
        const w=lista(b,'Trening w dzienniku',wpisy.map(x=>[x.dostawca+'/'+x.id,[x.rodzaj??'Bieg',x.metry?km(x.metry):zegar(x.czas)].join(' · ')]),wpisy[0].dostawca+'/'+wpisy[0].id),t=el(el(b,'label','Komentarz'),'textarea')
        Object.assign(t,{maxLength:300,rows:2,required:true})
        el(b,'p','Zobaczy go też trener, jeśli ma Twoją zgodę na treningi. Zapisujemy czas i dystans fragmentu oraz ten tekst.','sub')
        przycisk(b,'Zapisz komentarz',async()=>{
          if(!t.value.trim())return 'Wpisz komentarz.'
          const [a,z]=fragm(),x=miary(p,a,z),m=p.metry===null?null:miary(p,0,Math.max(1,a)).metry
          await api('zapiszTeczke',{rodzaj:'fragment',id:klucz(),wersja:0,dane:{wpis:w.value,od:Math.round(a),do:Math.round(z),odM:a<1?0:m===null?null:Math.round(m),doM:x.metry===null?null:Math.round((a<1?0:m)+x.metry),tekst:t.value.trim()}})
          t.value=''
          return 'Komentarz jest przy treningu w dzienniku.'
        },'glowny')
      // Bez odpowiedzi serwera i w trakcie innej czynności formularz się zamyka, żeby następne otwarcie zaczęło od nowa.
      }).finally(()=>{if(!gotowe){b.remove();d.open=false}})
    }
  }
  // Trasa zapamiętana na tym urządzeniu otwiera się od razu, bez wybierania pliku.
  if(zapamietany){
    wstep.hidden=wybor.closest('label').hidden=true
    await wczytaj([{name:zapamietany.nazwa,size:zapamietany.bajty.length,bajty:zapamietany.bajty}])
  }else if(wpis&&!cel){
    // Ten bieg był już otwarty w tej karcie przeglądarki: pokazujemy go bez ponownego wskazywania pliku.
    const p=await trzymanyPrzebieg(api,wpis)
    if(p&&dol.isConnected&&!pliki.length){pliki.push({skrot:null,p,nazwa:'wczytany wcześniej',wejscie:null,nr:0});await pokaz(0)}
  }
  return sterowanie
}
export function komentarzeFragmentow(blok,w,fragmenty,{el,przycisk,api},odswiez,cel){
  for(const x of fragmenty.filter(f=>f.wpis===w.dostawca+'/'+w.id).sort((a,b)=>a.od-b.od)){
    const l=el(blok,'div','','linia')
    l.dataset.fragment=''
    el(l,'span',zegar(x.od)+' – '+zegar(x.do)+(x.odM===null||x.doM===null?'':' ('+km(x.odM)+' – '+km(x.doM)+')')+' · '+x.tekst).style.overflowWrap='anywhere'
    if(!cel)przycisk(l,'Usuń komentarz',async()=>{await api('zapiszTeczke',{rodzaj:'fragment',id:x.id,wersja:x.wersja,dane:null});await odswiez();return 'Usunięto komentarz.'})
  }
}
