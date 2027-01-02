import {roznicaZegara} from './wybor-pomiaru.mjs'
import {zdaniaJakosci,bezPomiarow,calyZapis,rozbieznosc,czyProbka,podsumujFit,podsumujGpx,czytajGpx,czytajTcx,czytajFit,limitPliku,miary,kroki,analizujLapy,przypisz,zgodnosc,bezTetna} from './lapy.mjs'
import {prosbaOZgode} from './odczucia.mjs'
import {czas} from './widok-planu.mjs'
import {km} from './wartosci-treningu.mjs'
const dzienSlownie=d=>new Date(d+'T12:00:00Z').toLocaleDateString('pl-PL',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})

const fmt=n=>Number(n.toFixed(2)).toLocaleString('pl-PL')
const wartosc=(n,j)=>n==null?'':fmt(n)+' '+j
const znak=n=>(n>0?'+':'')+fmt(n)
export function opisKadencji({kadencja:k},sport,jednostka){
  if(!Number.isFinite(k)||k<0)return ''
  if(jednostka==='kroki/min'&&sport==='bieg')return wartosc(k,'kroków/min')
  if(jednostka!=='cykle/min')return ''
  if(sport==='rower')return wartosc(k,'obr./min')
  return wartosc(k,'cykli/min')+(sport==='bieg'?' · '+wartosc(k*2,'kroków/min'):'')
}
export function metryka(w){
  if(w.typ==="segment GPX")return "Segment GPX "+w.lap+" · dystans szacowany · "+fmt(w.czasLapu)+" s między punktami"
  return ['FIT '+w.lap+' · '+w.typ,wartosc(w.tetno,'ud./min'),wartosc(w.moc,'W'),
    opisKadencji(w,w.sport,w.jednostkaKadencji),w.etap<0?'przerwa '+fmt(w.czasLapu)+' s':''].filter(Boolean).join(' · ')
}
export function raportFit(panel,r,b,el){
  const s=r.bilans
  el(panel,'p',r.plik.format==='gpx'?'GPX · dystans szacowany ze śladu, bez pomiaru czasu ruchu':r.plik.proba?'Próba syntetyczna FIT':'Plik FIT · dane niezweryfikowane')
  el(panel,'strong','Etapy z pomiarem · '+s.ile+' z '+s.razem)
  el(panel,'p','W granicach 15% czasu lub dystansu · '+s.zgodne+' z '+s.razem+
    '. To pokrycie planu, nie potwierdzenie ukończenia.')
  const sumy=[wartosc(s.metry,'m'),wartosc(s.sekundy,'s')].filter(Boolean)
  el(panel,'p','Odcinki bez przerw · '+(sumy.join(' · ')||'niepełne pomiary'))
  const ilePrzerw=kroki(b.odcinki).filter(x=>x.pauza).length
  if(ilePrzerw){
    const liczba=r.wpisy.filter(x=>x.etap<0).length
    const pomiar=s.przerwy!==null?'Przerwy '+fmt(s.przerwy)+' s':'Brak pomiaru przerw'
    el(panel,'p',pomiar+' · zmierzono '+liczba+' z '+ilePrzerw)
  }
  for(const [i,blok] of b.odcinki.entries()){
    if(blok.powtorzenia<2)continue
    const tempa=r.wpisy.filter(x=>x.etap===i+1&&Number.isFinite(x.tempo)).map(x=>x.tempo)
    if(tempa.length<2)continue
    const rozstep=Math.max(...tempa)-Math.min(...tempa)
    if(panel){
      const wykres=el(panel,'figure','','sig-tempo')
      el(wykres,'figcaption',(i+1)+'. '+blok.rodzaj+' · tempo zmierzonych powtórzeń (s/km)')
      const max=Math.max(...tempa)
      for(const w of r.wpisy){
        if(w.etap!==i+1||!Number.isFinite(w.tempo))continue
        const pasek=el(wykres,'div')
        el(pasek,'span',(r.plik.format==='gpx'?'GPX ':'FIT ')+w.lap)
        const slupek=el(pasek,'progress')
        slupek.max=max
        slupek.value=w.tempo
        slupek.setAttribute('aria-hidden','true')
        el(pasek,'b',fmt(w.tempo))
      }
    }
    el(panel,'p',(i+1)+'. '+blok.rodzaj+' · Rozstęp tempa '+fmt(rozstep)+' s/km · '+tempa.length+' z '+blok.powtorzenia+' powtórzeń z tempem')
  }
  const poprzedni=new Map(),opisy=new Map()
  for(const w of r.wpisy){
    if(w.etap<=0)continue
    const cel=b.odcinki[w.etap-1]
    const p=poprzedni.get(w.etap),opis=[]
    poprzedni.set(w.etap,w)
    if(cel.tempo&&w.tempo){
      const roznica=w.tempo-Math.min(cel.tempoDo??cel.tempo,Math.max(cel.tempo,w.tempo))
      opis.push(znak(roznica)+' s/km względem zakresu')
    }
    if(w.tetno!=null&&p?.tetno!=null&&p.raz+1===w.raz)
      opis.push('Δ tętna '+znak(w.tetno-p.tetno)+' ud./min')
    if(opis.length)opisy.set(w,opis.join(' · '))
  }
  return opisy
}
export function edytujFit(panel,b,r,{el,lista,przycisk,api},odswiez){
  const d=el(panel,'details')
  d.className='fit-lapy'
  const nazwa=r.plik?.format==='gpx'?'GPX':'FIT'
  el(d,'summary',r.plik?'Popraw przypisania '+nazwa:'Importuj okrążenia FIT lub segmenty GPX')
  el(d,'p','Do 25 MB i 40 okrążeń FIT lub segmentów GPX 1.1 z czasem punktów. Analiza pliku odbywa się w przeglądarce. Zapisujesz międzyczasy bez trasy GPS.'+(document.documentElement.hasAttribute('data-beta')?'':' Korzystaj wyłącznie z danych testowych.'))
  el(d,'p','Po zapisie okrążenia widzisz tylko Ty. Możesz udostępnić je przy ocenie biegu.')
  const pole=el(el(d,'label','Plik treningu '),'input')
  pole.type='file'
  pole.accept=r.plik?'.'+r.plik.format:'.fit,.gpx'
  pole.style.maxWidth='100%'
  const komunikat=el(d,'p')
  komunikat.setAttribute('role','status')
  const podglad=el(d,'div')
  let wersja=0
  function przygotuj({lapy,hash,mapa,format,slad}){
    const gpx=format==='gpx'
    const etapy=kroki(b.odcinki)
    const {mapa:propozycje,warianty}=gpx?{mapa:lapy.map(()=>0),warianty:lapy.map(()=>[0])}:analizujLapy(lapy,etapy)
    if(hash===r.plik?.hash)mapa=r.plik.mapa
    const wycofane=mapa&&!mapa.some(Boolean)
    if(wycofane)mapa=undefined
    const start=new Date(Date.UTC(1989,11,31)+lapy[0][0]*1000)
    const data=start.toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
    el(podglad,'h4',gpx?'GPX · '+dzienSlownie(data)+' · segmenty śladu · '+lapy.length:'FIT · '+dzienSlownie(data)+' · '+lapy.length+' okrążeń')
    if(czyProbka(hash))el(podglad,'strong','Próba syntetyczna FIT')
    if(r.ocena?.dlaTrenera)el(podglad,'p','Zmiana pomiarów wycofa udostępnienie oceny i okrążeń. Sprawdź je przed ponownym udostępnieniem.')
    if(data!==b.data)el(podglad,'p','Uwaga, termin planu to '+b.data+'. Sprawdź datę przed zatwierdzeniem.','uwaga')
    el(podglad,'p',gpx?'Dystans szacowany. Segment śladu nie musi być interwałem. Wybierz ręcznie etap dystansowy. Czas między punktami obejmuje postoje.':'Propozycje wynikają z kolejności, rodzaju i różnicy do 15% czasu lub dystansu. Sprawdź zwłaszcza identyczne powtórzenia. Zmień wybór, jeśli zegarek podzielił bieg inaczej.')
    const opcje=[[0,'Bez dopasowania'],...etapy.map((x,i)=>[i+1,x.etap+'. '+x.nazwa+' · '+(x.metry?x.metry+' m':x.sekundy+' s')]).filter(([n])=>!gpx||etapy[n-1].metry)]
    const niepewne=warianty.filter(x=>x.length>1).length
    if(niepewne)el(podglad,'p','Sprawdź numer powtórzenia. Liczba okrążeń z kilkoma możliwościami · '+niepewne+'.','uwaga')
    let potwierdz
    if(r.plik&&hash!==r.plik.hash){
      const label=el(podglad,'label','To korekta tego samego biegu. Zachowaj wcześniejsze pomiary w historii.')
      potwierdz=el(label,'input')
      potwierdz.type='checkbox'
      if(r.plik.mapa.length===lapy.length&&r.plik.mapa.some(Boolean)){
        el(podglad,'p','Nowy plik ma tyle samo okrążeń. Sprawdź ich kolejność przed zastosowaniem zapisanych numerów.')
        przycisk(podglad,'Użyj poprzednich przypisań',()=>{
          try{przypisz(lapy,b.odcinki,r.plik.mapa)}
          catch{return 'Nie można przenieść przypisań. Sprawdź pomiary w nowym pliku.'}
          pola.forEach((pole,i)=>{pole.value=r.plik.mapa[i];pole.onchange()})
          return 'Przeniesiono przypisania do podglądu. Sprawdź je i zatwierdź.'
        })
      }
    }
    const pola=lapy.map((w,i)=>{
      const m=miary(w)
      const linia=el(podglad,'div','','wiersz')
      const opis=[(i+1)+'. '+(gpx?'segment GPX':m.typ),wartosc(m.metry,'m'),wartosc(m.sekundy,'s na stoperze'),wartosc(m.czasLapu,'s łącznie')].filter(Boolean).join(' · ')
      const wybor=lista(linia,opis,opcje,mapa?.[i]??propozycje[i])
      const opisWyboru=el(linia,'span')
      const opisz=()=>{
        const indeks=+wybor.value
        const delta=indeks?zgodnosc(w,etapy[indeks-1]):null
        const mozliwe=warianty[i]
        const wyjasnienie=!mozliwe.includes(indeks)?'Wybór ręczny':
          mozliwe.length>1?'Niejednoznaczne · możliwości '+mozliwe.length:
          indeks?'Jedno dopasowanie w kolejności':'Brak dopasowania'
        const miara=indeks&&etapy[indeks-1].metry?'dystansu':'czasu'
        opisWyboru.textContent=(mapa?.[i]===indeks?'Zapisano · ':'')+wyjasnienie+
          (!indeks?' · poza planem':delta===null?' · brak pomiaru':' · różnica '+miara+' '+znak(delta*100)+'%')
      }
      wybor.onchange=opisz
      opisz()
      return wybor
    })
    const blad=el(podglad,'p')
    blad.setAttribute('role','alert')
    przycisk(podglad,'Zatwierdź przypisania',async()=>{
      if(potwierdz&&!potwierdz.checked){
        blad.textContent='Potwierdź korektę lub otwórz właściwy bieg dla nowego pliku.'
        return
      }
      const mapa=pola.map(x=>+x.value)
      try{
        if(!przypisz(lapy,b.odcinki,mapa).some(x=>x.etap>0))throw Error('Przypisz przynajmniej jeden odcinek.')
      }catch(e){blad.textContent=e.message;return}
      let wynik
      try{
        wynik=await api('importFit',{plan:b.wersja,nr:r.nr,hash,lapy,mapa,...(gpx?{format}:slad?{slad:true}:{}),...(r.plik?{id:r.plik.id}:{})})
      }catch(e){
        if(e.message==='409'){
          blad.textContent='Konflikt wersji lub importu. Otwórz bieg ponownie. Jeden plik można przypisać tylko do jednej wersji.'
          return
        }
        throw e
      }
      await odswiez()
      return wynik.powtorzenie?'Ten import jest już zapisany.':gpx?'Zapisano segmenty GPX.':'Zapisano okrążenia FIT.'
    },'glowny')
  }
  if(r.plik){
    przygotuj(r.plik)
    const {id,lapy,hash,mapa}=r.plik
    if(mapa.some(Boolean)){
      const cofnij=el(panel,'details')
      el(cofnij,'summary','Wycofaj przypisanie '+nazwa)
      el(cofnij,'p','Zachowasz historię i prywatną ocenę. Zatwierdzony wpis FIT zostanie wycofany z dziennika. Trener utraci dostęp do okrążeń i oceny. Ponowne przypisanie wymaga nowej zgody na udostępnienie.')
      przycisk(cofnij,'Potwierdź wycofanie przypisania',async()=>{
        await api('importFit',{id,lapy,hash,mapa:mapa.map(()=>0),nr:r.nr,plan:b.wersja,wycofaj:true,...(nazwa==='GPX'?{format:'gpx'}:{})})
        await odswiez()
        return 'Wycofano przypisanie.'
      })
    }else{
      d.querySelector('summary').textContent='Przypisz ponownie '+(nazwa==='GPX'?'segmenty GPX':'okrążenia FIT')
      el(panel,'p','Przypisanie wycofane. Okrążenia pozostają prywatne.','uwaga')
    }
  }
  pole.onchange=async()=>{
    const nr=++wersja
    podglad.replaceChildren()
    const f=pole.files[0]
    komunikat.textContent=''
    if(!f)return
    const gpx=/\.gpx$/i.test(f.name)
    if((!gpx&&!/\.fit$/i.test(f.name))||(r.plik&&gpx!==(nazwa==='GPX'))){
      komunikat.textContent=r.plik?'Korekta wymaga pliku '+nazwa+'.':'Wybierz FIT lub GPX.'
      return
    }
    if(f.size>limitPliku){komunikat.textContent='Limit pliku to 25 MB.';return}
    try{
      const bajty=new Uint8Array(await f.arrayBuffer())
      const slad={},zPliku=gpx?czytajGpx(bajty):czytajFit(bajty,slad)
      // Bez zgody tętno nie opuszcza przeglądarki.
      const lapy=r.zdrowie?.tetno===false?bezTetna(zPliku):zPliku
      const suma=await crypto.subtle.digest('SHA-256',bajty)
      if(nr!==wersja||!d.isConnected)return
      const hash=Array.from(new Uint8Array(suma),x=>x.toString(16).padStart(2,'0')).join('')
      for(const z of zdaniaJakosci(slad.jakosc))el(podglad,'p',z,'uwaga')
      if(lapy.some((w,i)=>w!==zPliku[i]))prosbaOZgode(podglad,el,'tetno')
      przygotuj({lapy,hash,format:gpx?'gpx':'fit',slad:!!slad.jakosc?.slad})
    }catch(e){
      if(nr===wersja)komunikat.textContent=e.kod===400?e.message:'Nie udało się odczytać pliku.'
    }
  }
}

const NAZWY={gpx:'plik GPX',fit:'plik FIT',telefon:'telefon',reczny:'wpis ręczny',intervals:'zegarek',biegamy:'BiegaMy.run'}
export const opisPodobnych=lista=>lista.map(w=>dzienSlownie(w.dzien)+' · '+(w.metry/1000).toLocaleString('pl-PL',{maximumFractionDigits:3})+' km · '+(NAZWY[w.dostawca]??w.dostawca)+roznicaZegara(w)).join(', ')
// Serwer znalazł podobny trening. Kto biega dwa razy dziennie, zapisuje oba. Kto widzi swój wpis, nie dodaje go drugi raz.
export function zapytajOPodobne(miejsce,kolizje,{el,przycisk},zapisz,wez=null,pokaz=null){
  miejsce.replaceChildren()
  el(miejsce,'p','Masz już podobny trening: '+opisPodobnych(kolizje)+'. Jeśli to ten sam, nic nie rób, jest już w dzienniku.')
  if(wez&&kolizje.length===1&&kolizje[0].dostawca!=='fit')przycisk(miejsce,'To ten sam trening, ale weź pomiar z pliku',wez)
  przycisk(miejsce,'To osobny trening, zapisz go',zapisz)
  if(pokaz&&kolizje.length===1)przycisk(miejsce,'To ten sam trening, pokaż go',pokaz)
}
// Jedno wejście dla pliku: wybór, podsumowanie, zapis, trasa, wykresy i odcinki. Otwiera się na życzenie, więc moduł analizy nie obciąża dziennika.
// zapis=false: osoba może obejrzeć plik, ale ta organizacja nie przyjmuje zapisu z pliku.
export function samodzielnyGpx(root,{api,el,przycisk,lista,zapis=true,poZapisie=()=>{},karta=null}){
  const d=el(root,'details','','samodzielny-gpx')
  d.dataset.blok='analiza-pliku'
  el(d,'summary','Wczytaj plik treningu')
  d.ontoggle=()=>{
    if(!d.open||d.children.length>1)return
    const r=el(d,'div')
    przycisk.wykonaj(async()=>{
      const {widokPrzebiegu}=await import('./widok-przebiegu.mjs')
      if(zapis!==true)el(r,'p','Zapis z pliku do dziennika nie jest tutaj włączony. Podgląd działa.','sub')
      await widokPrzebiegu(null,{root:r,el,przycisk,lista,api},{trybZawodow:true,zapis:zapis===true?(z,w,nr,zamknij)=>panelZapisu(z,w,nr,{api,el,przycisk,poZapisie,karta,zamknij}):null})
    })
  }
  return d
}
// Świadomy zapis biegu, który osoba właśnie ogląda. Do serwera idą okrążenia albo segmenty bez trasy, tętna i mocy.
export async function panelZapisu(panel,wejscie,nr,{api,el,przycisk,poZapisie=()=>{},karta=null,zamknij=null}){
  panel.setAttribute('aria-live','polite')
  const {format}=wejscie,znak=format.toUpperCase(),nazwaPliku=format==='telefon'?'telefonu':'pliku '+znak
  let lapy,w,wersja,roznica=null,drugi=null,obok={}
  try{
    if(format==='telefon')w=wejscie.telefon
    else ({lapy,w,roznica,obok}=wejscie.doDziennika(nr))
  }catch(e){return void el(panel,'p',e.message+' Trening możesz tu obejrzeć, ale z tego pliku nie da się go zapisać.','uwaga')}
  try{
    if(format==='telefon'&&!(await api('telefonBiegu',{typ:'stan'})).wlaczone)return void el(panel,'p','W tej instalacji BiegaMy zapis treningów z telefonu nie jest włączony. Trening możesz tu obejrzeć, ale w dzienniku się nie pojawi.','uwaga')
    wersja=(await api('porownaj')).wersja
  }
  catch{return void el(panel,'p','Brak dostępu do dziennika. Wczytaj plik ponownie po połączeniu.','uwaga')}
  if(!panel.isConnected)return
  const sledzi=()=>panel.isConnected
  el(panel,'p','Do dziennika trafi: '+new Date(w.utc).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',dateStyle:'medium',timeStyle:'short'})+' · '+(['gpx','tcx'].includes(format)?'około ':'')+km(w.metry)+' · '+czas(Math.round(w.czas))+' łącznie z postojami. '+(w.ruch?'W ruchu '+czas(w.ruch)+'.':'Czas ruchu nieznany.'))
  if(w.lukaMs)el(panel,'p','Czas obejmuje '+fmt(w.lukaMs/1000)+' s bez zapisu między segmentami.','sub')
  for(const z of zdaniaJakosci(obok.jakosc))el(panel,'p',z,'uwaga')
  if(format==='telefon'&&w.jakosc&&w.jakosc!=='pełna')el(panel,'p','Telefon ocenił ten pomiar jako '+({ograniczona:'ograniczony',['słaba']:'słaby',brak:'bez dystansu'}[w.jakosc]??w.jakosc)+'.','uwaga')
  const wynik=el(panel,'div')
  const gotowe=async(tekst,wpis)=>{
    panel.replaceChildren()
    el(panel,'strong',tekst)
    panel.dispatchEvent(new Event('potwierdzenie-wpisu',{bubbles:true}))
    await poZapisie(wpis)
    // Od razu pełna karta: odczucia, rozmowa, poprawki. Trasa i wykresy z tego samego pliku są tuż pod nią.
    if(karta&&wpis&&sledzi())await karta(panel,wpis,wejscie)
  }
  const zapisz=async(osobny,inneLapy=null,zamiast=false)=>{
    if(!sledzi())return
    if(inneLapy){lapy=inneLapy;w=podsumujFit(lapy)}
    wynik.replaceChildren()
    try{
      if(format==='telefon'){
        const r=await api('telefonBiegu',{typ:'plik',tekst:wejscie.tekst})
        const STAN={'zla-data':'Zegar telefonu był przestawiony do przodu, więc nie zapisuję biegu z przyszłości.','inna-tresc':'Ten trening jest już w dzienniku z innymi liczbami. Nic nie zmieniono.',wycofany:'Ten trening został wcześniej wycofany. Nie przywracam go z pliku.'}
        if(STAN[r.stan])return void el(wynik,'p',STAN[r.stan],'uwaga')
        if(r.stan==='czeka'){
          el(wynik,'p','Podobny trening jest już w dzienniku, więc ten czeka na Twoją decyzję.','uwaga')
          return void Object.assign(el(wynik,'a','Porównaj i wybierz','centrum-link'),{href:'/genesis#telefon'})
        }
        // „Zapisany” mówimy tylko wtedy, gdy serwer to potwierdził.
        if(r.stan!=='zapisany'&&!r.powtorzenie)throw Error('502')
        return await gotowe(r.powtorzenie?'Ten trening jest już w dzienniku.':'Trening zapisany w dzienniku · '+km(w.metry),{dostawca:'telefon',id:w.sesja})
      }
      const r=await api('zapiszGpx',{lapy,wersja,...(format==='gpx'?{}:{zrodlo:format}),potwierdzam:true,...(osobny?{osobny}:{}),...(zamiast?{zamiast:true}:{}),...(drugi?{wPlikuCm:drugi}:{}),...(obok.jakosc?.slad?{slad:true}:{})})
      // Nowy pomiar trafia do wpisu, który już był, więc kartę otwieramy dla niego.
      await gotowe(r.powtorzenie?'Ten bieg jest już w dzienniku.':r.zamiast?'Wpis w dzienniku ma teraz pomiar z pliku · '+km(w.metry)+'. Poprzednie liczby są w jego historii.':'Bieg '+znak+' zapisany w dzienniku · '+km(w.metry)+'.',zamiast?{dostawca:zamiast.dostawca,id:zamiast.wpis}:{dostawca:'gpx',id:r.id})
    }catch(e){
      if(e.kolizje)return zapytajOPodobne(wynik,e.kolizje,{el,przycisk},()=>zapisz(true),()=>zapisz(false,null,e.kolizje[0]),()=>gotowe('To ten sam trening. Nic nie zmieniono.',{dostawca:e.kolizje[0].dostawca,id:e.kolizje[0].wpis}))
      el(wynik,'p',e.message==='409'?'Zmiana dziennika, wycofany wpis lub nakładający się bieg. Sprawdź historię.':
        e.message==='403'?'Brak uprawnienia do zapisu z pliku w tej organizacji.':e.message==='400'?'Sprawdź datę i dane śladu.':'Nie potwierdzono zapisu. Możesz ponowić próbę.','uwaga')
    }
  }
  if(roznica){
    // Nie zgadujemy, który dystans jest prawdziwy. Człowiek widzi oba i wybiera, a w dzienniku zostaje ślad po różnicy.
    const {okrazenia,calosci}=roznica,oryginal=lapy
    // Zegarek bywa włączony wcześniej, niż zaczyna się pierwsze zapisane okrążenie. Gdy starty są różne, oba stoją przy wyborze (FIT-03).
    const poczatek=x=>x.start??lapy[0][0],rozne=new Set([okrazenia,...calosci].map(poczatek)).size>1,godzina=s=>new Date(Date.UTC(1989,11,31)+s*1000).toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Warsaw'})
    const opis=x=>km(x.cm/100)+' w '+czas(Math.round(x.ms/1000))+(rozne?', start '+godzina(poczatek(x)):'')
    el(panel,'p','Liczby w tym pliku się nie zgadzają. Okrążenia dają '+opis(okrazenia)+', a podsumowanie zegarka '+calosci.map(opis).join(' albo ')+'. Co ma trafić do dziennika?')
    for(const c of calosci)przycisk(panel,'Cały bieg, '+opis(c),()=>{drugi=okrazenia.cm===c.cm?null:okrazenia.cm;return zapisz(false,calyZapis(c,obok))})
    przycisk(panel,'Suma okrążeń, '+opis(okrazenia),()=>{const inna=calosci.find(c=>c.cm!==okrazenia.cm);drugi=inna?.cm??null;return zapisz(false,oryginal)})
  }else przycisk(panel,'Zapisz trening',()=>zapisz(false),'glowny')
  if(zamknij)przycisk(panel,'Nie zapisuj, zamknij podgląd',zamknij)
  el(panel,'p','Zapisujemy czas i dystans z '+nazwaPliku+', bez przypisania do planu. Dopóki nie zapiszesz, w dzienniku nic się nie zmienia.','sub')
  panel.append(wynik)
}
