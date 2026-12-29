import {BIEGI,WYKONUJE} from './rodzaje.mjs'

// Bieg dopisany ręcznie. Ten sam formularz stoi na „Dziś”, przy planie dnia, i w „Dzienniku treningów”.
// wersja: numer dziennika albo funkcja, która go pobierze w chwili zapisu.
const km=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km'
const czas=s=>s>=3600?Math.floor(s/3600)+':'+String(Math.floor(s%3600/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'):Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
const tempo=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')+' min/km'
export function wpisReczny(d,wersja,{el,przycisk,lista,api,odswiez,idz,poZapisie}){
  const pole=el(d,'details','','reczny')
  pole.dataset.wpis='bieg'
  el(pole,'summary','Dodaj bieg ręcznie')
  el(pole,'p','Wpis trafi do dziennika jako ręczny. Start według czasu w Polsce. Nie dodawaj ponownie biegu z zegarka lub pliku.')
  const r=el(pole,'div','','wiersz')
  function input(opis,typ,min,max,krok=1){
    const x=el(el(r,'label',opis),'input')
    x.type=typ
    x.required=true
    x.min=min
    x.max=max
    x.step=krok
    return x
  }
  const dzis=document.documentElement.dataset.soul||new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
  const data=input('Data biegu','date','2000-01-01',dzis)
  data.value=dzis
  const godzina=input('Start biegu','time','00:00','23:59',60)
  const dystans=input('Dystans biegu (km)','number',0.001,10000,0.001)
  dystans.dataset.pole='dystans'
  const min=input('Czas (minuty)','number',0,2880)
  const sek=input('Dodatkowe sekundy','number',0,59)
  sek.value=0
  // Bieg z planu bierze rodzaj z planu. Pozostałym daje go zawodnik, a bez rodzaju nie da się policzyć formy.
  const rodzaj=el(el(r,'label','Jaki to był bieg'),'select')
  rodzaj.dataset.pole='rodzaj'
  for(const [wartosc,nazwa] of [['','Z planu albo dopiszę później'],...BIEGI.map(x=>[x,x])])el(rodzaj,'option',nazwa).value=wartosc
  const alpha=!!globalThis.document?.querySelector?.('meta[name=one-alpha]')
  const wynik=detail=>{if(alpha)dispatchEvent(new CustomEvent('one-alpha-wynik',{detail}))}
  let zamknijSzkic
  const nagrody=el(el(pole,'label','Po zapisie sprawdź odznaki i mój wkład w Miasto Dobra '),'input')
  nagrody.type='checkbox'
  if(globalThis.document?.documentElement?.hasAttribute?.('data-beta')){
    import('/szkic.mjs').then(({szkic})=>{
      zamknijSzkic=szkic(pole,[data,godzina,dystans,min,sek,rodzaj,nagrody],api)
    }).catch(()=>el(pole,'p','Nie mogę teraz zachować kopii wpisu. Nie zamykaj formularza przed zapisem.'))
  }
  if(document.documentElement.dataset.soul){
    nagrody.checked=true
    const a=el(pole,'button','Wybierz ulicę przed biegiem');a.type='button'
    a.onclick=()=>api.soul?.idz('Miasto Dobra')
  }
  let zeSkanu=false
  if(globalThis.document?.querySelector?.('meta[name=one-ocr-lab]')){
    const skan=el(pole,'div','','one-skan')
    pole.insertBefore(skan,r)
    import('/ocr-lab/panel.mjs').then(({panel})=>panel(skan,({dzien,start,km,czas})=>{
      if([dystans,min].some(x=>x.value)&&!confirm('Zastąpić wprowadzony bieg danymi z podglądu?'))return false
      data.value=dzien
      godzina.value=start
      dystans.value=km
      min.value=Math.floor(czas/60)
      sek.value=czas%60
      rodzaj.value=''
      zeSkanu=true
      godzina.dispatchEvent(new Event('input',{bubbles:true}))
      return true
    })).catch(()=>{skan.textContent='Skaner niedostępny. Możesz wpisać bieg ręcznie.'})
  }
  const decyzja=el(pole,'div')
  decyzja.setAttribute('aria-live','polite')
  r.oninput=()=>decyzja.replaceChildren()
  przycisk(r,'Sprawdź bieg',()=>{
    decyzja.replaceChildren()
    if(![data,godzina,dystans,min,sek].every(x=>x.reportValidity()))return 'Uzupełnij dane biegu.'
    const czasBiegu=min.valueAsNumber*60+sek.valueAsNumber,metry=Math.round(dystans.valueAsNumber*1000)
    const start=data.value+' '+godzina.value
    const lokalnie=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})
    const chwile=['+02:00','+01:00'].map(z=>Date.parse(data.value+'T'+godzina.value+z)).filter(t=>lokalnie.format(t)===start)
    if(!chwile.length)return 'Ta godzina nie istnieje w Polsce w dniu zmiany czasu.'
    if(!czasBiegu||czasBiegu>172800)return 'Podaj czas od jednej sekundy do 48 godzin.'
    el(decyzja,'p',new Date(data.value+'T12:00Z').toLocaleDateString('pl-PL',{weekday:'short',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})+', '+godzina.value+' · '+km(metry)+' · '+czas(czasBiegu)+' · '+tempo(Math.round(czasBiegu*1000/metry)))
    if(chwile.length===2)el(decyzja,'p','Godzina występuje dwa razy. Wybierz właściwy czas startu.')
    for(const utc of chwile){
      const etykieta=chwile.length===1?'Zapisz bieg ręczny':'Zapisz · czas '+(utc===chwile[0]?'letni':'zimowy')
      let sprawdz=false
      let trwa=false
      const zapisz=async osobny=>{
        if(trwa)return
        trwa=true
        try{return await wykonaj(osobny)}finally{trwa=false}
      }
      const zgodny=w=>w?.dostawca==='reczny'&&w.utc===utc&&w.metry===metry&&w.czas===czasBiegu
      const wykonaj=async osobny=>{
        if(sprawdz){
          let od=0,istnieje
          do{
            const strona=await api('treningi',{od})
            istnieje=strona.wpisy.find(zgodny)
            od=strona.dalej
          }while(!istnieje&&od!==undefined)
          if(istnieje){
            if(rodzaj.value&&istnieje.rodzaj!==rodzaj.value){
              wynik('409')
              return 'Konflikt zmian. Bieg ma inny rodzaj. Sprawdź dziennik. Kopia pozostaje bez zmian.'
            }
            wynik('potwierdzono')
            await zamknijSzkic?.()
            await odswiez()
            return 'W dzienniku jest już taki bieg. Nie wysłano kopii. Sprawdź rodzaj biegu w historii.'
          }
          sprawdz=false
          return 'W ostatnich wpisach brak takiego biegu. Sprawdź datę i zatwierdź ponownie, jeśli chcesz go dodać.'
        }
        if(utc+czasBiegu*1000>(Number(document.documentElement.dataset.director)||Date.now()))return 'Nie można zapisać biegu, który jeszcze się nie zakończył.'
        try{
          const ui=nagrody.checked?await import('./miasto/gablota.mjs').catch(()=>null):null
          const przed=ui&&await ui.ocena(api).catch(()=>null)
          if(nagrody.checked&&!pole.isConnected)return
          sprawdz=true
          const w=await api('zapiszReczny',{utc,metry,...(zeSkanu?{zrodlo:'ocr'}:{}),...(rodzaj.value?{rodzaj:rodzaj.value}:{}),czas:czasBiegu,wersja:typeof wersja==='function'?await wersja():wersja,potwierdzam:true,...(osobny?{osobny}:{})})
          if(alpha&&w.powtorzenie){
            const {wpisy}=await api('treningi',{dostawca:'reczny',id:w.id})
            if(!zgodny(wpisy[0])||rodzaj.value&&wpisy[0].rodzaj!==rodzaj.value){
              wynik('409')
              return 'Konflikt zmian. Sprawdź istniejący bieg i jego rodzaj. Kopia pozostaje bez zmian.'
            }
          }
          wynik('potwierdzono')
          await zamknijSzkic?.()
          const raport=przed&&!w.powtorzenie&&await ui.podsumuj(api,przed,{utc,metry,powtorzenie:w.powtorzenie},start+' · '+km(metry)+' · '+czas(czasBiegu)).catch(()=>null)
          if(nagrody.checked&&!pole.isConnected)return
          await odswiez()
          const miejsce=poZapisie?poZapisie():d
          if(idz&&miejsce?.isConnected){
            const podsumowanie=el(miejsce,'section','','zapis')
            miejsce.prepend(podsumowanie)
            if(miejsce.closest('main')?.pf){
              podsumowanie.classList.add('pf-wynik')
              miejsce.closest('main').pf.fokus=podsumowanie
            }
            el(podsumowanie,'h2',w.powtorzenie?'Bieg już w dzienniku':'Bieg zapisany')
            if(miejsce.closest('main')?.pf)el(podsumowanie,'small','Bieg jest w dzienniku. Możesz zamknąć kartę. Dodatkową ocenę zapisz osobno.')
            el(podsumowanie,'p',new Date(data.value+'T12:00Z').toLocaleDateString('pl-PL')+' · '+km(metry)+' · '+czas(czasBiegu)+' · '+tempo(Math.round(czasBiegu*1000/metry)))
            const pf=miejsce.closest('main')?.pf
            przycisk(podsumowanie,'Analiza treningu',()=>{
              if(!pf||!w.id)return idz('Forma i analiza')
              pf.doWpisu={id:'reczny/'+w.id,reczny:w.id,analiza:true}
              return idz('Dziennik treningów')
            })
            if(pf&&w.id&&raport?.nowe?.length&&!w.powtorzenie){
              pf.ostatnieMedale={ids:new Set(raport.nowe.map(x=>x.b.id)),wpis:'reczny/'+w.id}
              przycisk(podsumowanie,'Zobacz medale',()=>idz('Odznaki'))
            }
            przycisk(podsumowanie,'Zobacz plan i wykonanie',()=>idz('Plan i wykonanie'))
            if(document.documentElement.hasAttribute('data-czeslaw'))przycisk(podsumowanie,'Omów bieg z Wiesławem',()=>idz('Wiesław',null,{pytanie:'Podsumuj bieg z '+data.value+' ('+metry+' m, '+czasBiegu+' s).'}))
            przycisk(podsumowanie,'Sprawdź wkład w Miasto Dobra',()=>idz('Miasto Dobra'))
            przycisk(podsumowanie,'Przejdź do społeczności',()=>idz('Społeczność'))
            podsumowanie.scrollIntoView({block:'center'})
          }
          const dom=document.querySelector('main.pf .pf-view')
          // Ocena należy do wpisu w dzienniku także bez raportu odznak.
          if(dom&&lista&&idz&&!w.powtorzenie&&w.id){
            const {ocenaPoBiegu}=await import('./miasto/kronika.mjs')
            const pole=await ocenaPoBiegu(dom,{api,idz,lista,przycisk},{utc,metry},{id:w.id,dostawca:'reczny'})
            pole.classList.add('pf-ocena')
            dom.querySelector('.pf-grid')?.after(pole)
          }
          if(dom&&raport){
            const d=el(dom,'details','','pf-more')
            el(d,'summary','Twoje medale i Miasto Dobra')
            if(api.soul)await (await import('./miasto/kronika.mjs')).powrot(el(d,'section','','so-karta'),api.soul,raport.biegId).catch(()=>{})
            const ocena=d.querySelector(".odczucia")?.parentElement
            if(ocena&&dom.querySelector(".pf-ocena"))ocena.remove()
            else if(ocena){ocena.classList.add("pf-ocena");dom.querySelector(".pf-grid")?.after(ocena)}
            await ui.wynik(d,raport).catch(()=>{})
            scrollTo(0,0)
            return 'Bieg zapisany. Sprawdź wynik i medale.'
          }
          if(raport&&api.soul){
            const s=document.createElement('section')
            s.className='so-karta'
            document.querySelector('main').prepend(s)
            await (await import('./miasto/kronika.mjs')).powrot(s,api.soul,raport.biegId).catch(()=>s.remove())
            s.scrollIntoView()
          }
          if(raport)await ui.wynik(document.querySelector('main'),raport).catch(()=>{})
          if(nagrody.checked&&!raport&&!w.powtorzenie)return 'Bieg zapisany. Sprawdź odznaki i wkład w swoich zakładkach.'
          return w.powtorzenie?'Ten bieg jest już w dzienniku.':'Zapisano ręczny wpis biegu.'
        }catch(e){
          if(sprawdz&&['TypeError','TimeoutError'].includes(e.name))wynik('nieznany')
          if(['400','409','429'].includes(e.message))sprawdz=false
          if(e.message!=='409')throw e
          if(e.kolizje)return (await import('/widok-fit.mjs')).zapytajOPodobne(decyzja,e.kolizje,{el,przycisk},()=>zapisz(true))
          decyzja.replaceChildren()
          el(decyzja,'p','Dziennik się zmienił. Ten zapis nie został przyjęty. Przed odświeżeniem zachowaj dane biegu.')
          if(alpha&&typeof wersja==='function')przycisk(decyzja,'Porównaj przed ponowieniem',async()=>{
            sprawdz=true
            return zapisz(false)
          })
          else przycisk(decyzja,'Odśwież dziennik',odswiez)
        }
      }
      przycisk(decyzja,etykieta,()=>zapisz(false),'glowny')
    }
  })
  return pole
}
// Otwiera formularz wypełniony tym, co wiadomo z planu. Dzień jest dzisiejszy, więc przy biegu zostaje godzina i czas,
// a przy innym treningu rodzaj i minuty już są, wystarczy je potwierdzić albo poprawić.
export function zPlanu(pole,{metry,minuty,typ}){
  if(!pole)return false
  pole.open=true
  const rodzaj=pole.dataset.wpis==='inny'?pole.querySelector('select'):null,nazwa=WYKONUJE[typ]?.[0]??typ
  if(rodzaj&&[...rodzaj.options].some(o=>o.value===nazwa)){
    rodzaj.value=nazwa
    rodzaj.onchange()
  }
  const wpisz=(jakie,ile)=>{
    const x=pole.querySelector('[data-pole='+jakie+']')
    if(x&&ile)x.value=ile
    return x
  }
  wpisz('dystans',metry/1000)
  const czas=wpisz('minuty',minuty)
  pole.scrollIntoView({block:'center'})
  // Na czas akcji przycisku ekran jest nieczynny, więc kursor wskakuje w pole dopiero po niej.
  setTimeout(()=>(pole.querySelector('input[type=time]')??czas).focus({preventScroll:true}))
  return true
}
