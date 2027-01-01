import {naEkran} from './polski.mjs'
import {obraz as medalOne} from './miasto/medal.mjs'
import {mobilnosc,dobro} from './heritage/ciaglosc.mjs'
import {edytujFit,samodzielnyGpx} from './widok-fit.mjs'
import {roznicaZegara} from './wybor-pomiaru.mjs'
import {rozwinPomiar} from './widok-pomiaru.mjs'
import {wzorceBiegow,rozpisz,edytorOdcinkow,czasPlanu,celBiegu} from './odcinki.mjs'
import {panelOkresu,miesiacPlanu} from './okres.mjs'
import {formularzOceny,odczucia} from './odczucia.mjs'
import {POZABIEGOWE as inne} from './rodzaje.mjs'
import {listaTygodnia} from '/lista-tygodnia.mjs'
import {celTygodnia} from '/cele.mjs'
import {jadlo} from './jadlo.mjs'
import {laboratorium,zamkniety,ZAMKNIETY} from './laboratorium.mjs'
import {km,czas,dzienPl,dzienZRokiem,dzis} from './widok-planu.mjs'
import {odznaki} from '/katalog.js'
const dni=['Pon','Wt','Śr','Czw','Pt','Sob','Ndz']
const klucz=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')

// Lista rośnie z każdym tygodniem. W Becie widać poprzedni tydzień, bieżący i plan naprzód, a starsze pozycje czekają zwinięte, od najnowszej.
function dawniej(miejsce,lista,nazwa){
  const [r,m,d]=dzis().split('-').map(Number),dzien=new Date(Date.UTC(r,m-1,d))
  dzien.setUTCDate(d-(dzien.getUTCDay()+6)%7-7)
  const od=dzien.toISOString().slice(0,10),ile=document.documentElement.hasAttribute('data-beta')?lista.filter(w=>w.data<od).length:0
  const zwiniete=ile>5?document.createElement('details'):null
  zwiniete?.append(Object.assign(document.createElement('summary'),{textContent:nazwa+' · '+ile}))
  const gdzie=w=>zwiniete&&w.data<od?zwiniete:miejsce
  gdzie.koniec=()=>{if(zwiniete){zwiniete.append(...[...zwiniete.children].slice(1).reverse());miejsce.append(zwiniete)}}
  return gdzie
}
const odkryj=e=>{const d=e?.parentElement?.closest('details');if(d)d.open=true}
export async function widok(typ,cel,{root,el,przycisk,lista,api,pokaz,wykonaj,uruchom,sygnal,od,generator,skad,doWorld,studio,pytanie=null,powrot=null,wpis=null},przed=null){
  const otworz=nr=>widok(typ,cel,{root,el,przycisk,lista,api,pokaz,wykonaj,uruchom,sygnal,od,generator,skad,doWorld,studio},nr)
  // Ekran otwarty z innego ekranu pamięta drogę, więc „Wróć” prowadzi tam, skąd osoba przyszła, a nie zawsze na start.
  const podstawa={root,el,przycisk,lista,api,pokaz,wykonaj,uruchom,sygnal,generator,doWorld,studio}
  const pozycja={od,filtr:powrot?.filtr,zespol:powrot?.zespol}
  const otworzZ=(t,kto,opcje)=>root.pf&&(!root.isConnected||root.zycie?.aborted)?undefined:root.pf
    ?root.pf.montuj(t,ekran=>widok(t,kto,{...podstawa,...opcje,root:ekran},opcje?.filtrTablicy??null))
    :widok(t,kto,{...podstawa,...opcje})
  const idz=(t,kto=null,dodatek={})=>{
    const zrodlo={typ,cel,skad,...pozycja,tablica:dodatek.tablica}
    const opcje={skad:zrodlo,od:dodatek.od,wpis:dodatek.wpis}
    // Odtworzenie nie może ponownie zadać pytania ani przygotować propozycji. Ten ekran i następny wracają przez tę samą sekcję co z menu, z żywym połączeniem.
    if(root.pf){
      const s=root.pf.sekcja
      return root.pf.przejdz(t,()=>s(t,kto,opcje.od??null,true,null,dodatek.filtrTablicy??null,opcje),()=>s(typ,cel,pozycja.od??null,true,null,dodatek.tablica??null,{skad,powrot:zrodlo}),()=>otworzZ(t,kto,{...opcje,...dodatek}))
    }
    root.zapamietajWidok?.(()=>otworzZ(t,kto,opcje))
    return otworzZ(t,kto,{...opcje,...dodatek})
  }
  let odswiezSekcje
  const dalej=()=>odswiezSekcje?odswiezSekcje():otworz(przed)
  root.replaceChildren()
  const pasek=el(root,'div','','wiersz')
  if(!root.pf)przycisk(pasek,typ==='Wiesław'?'Wróć':cel||['Poranny przegląd','Zespół','Zgłoszenia bólu','Porównanie zawodników','Warsztat planów','Rozmowy','Zawody'].includes(typ)||typ==='Kalendarz'&&root.dataset.rola!=='zawodnik'?'Wróć do planowania':root.pf?'Dzisiaj':'Wróć do tygodnia',pokaz)
  if(root.pf){
    // Pięć głównych miejsc jest w dolnym menu. Każdy inny ekran ma swoje „Wróć”.
    if(!['Plan i wykonanie','Społeczność'].includes(typ))przycisk(pasek,skad?'Wróć · '+skad.typ:'Wróć',()=>root.pf.wroc())
  }else if(skad)przycisk(pasek,'Wróć · '+skad.typ,()=>otworzZ(skad.typ,skad.cel,{od:skad.od,skad:skad.skad,powrot:skad}))
  if(!root.pf&&typ!=='Odznaki')przycisk(pasek,'Odśwież widok',dalej)
  // Wiesław jest dostępny z miejsca, w którym człowiek pracuje: plan tygodnia, dziennik treningów, profil sportowy i panel trenera.
  // Tylko we własnej sprawie: rozmowa trenera o jednym zawodniku ma osobne zasady pamięci.
  const MIEJSCA_CZESLAWA={'Plan i wykonanie':'kalendarz','Dziennik treningów':'trening','Profil sportowy':'profil','Poranny przegląd':'panel','Zespół':'panel','Forma i analiza':'trening','Kalendarz':'kalendarz','Starty':'profil','Dziennik żywieniowy':'ogolne','Rozmowy':'panel','Zawody':'panel'}
  if(MIEJSCA_CZESLAWA[typ]&&!cel&&document.documentElement.hasAttribute('data-czeslaw'))przycisk(pasek,'Zapytaj Wiesława',()=>idz('Wiesław'),'s4-kontakt')
  // Trener w widoku swojego zawodnika: rozmowa o tej jednej osobie. Serwer sprawdzi relację i zgody przy każdym pytaniu.
  if(cel&&['Plan i wykonanie','Dziennik treningów','Profil sportowy','Forma i analiza'].includes(typ)&&document.documentElement.hasAttribute('data-czeslaw'))przycisk(pasek,'Zapytaj Wiesława o zawodnika',()=>idz('Wiesław',cel))
  root.dataset.ekran=typ
  // Skąd wznowić pracę po odświeżeniu strony (miejsce-trenera.mjs). Zawodnik ma własny sposób w pierwsze.mjs.
  root.miejsce=()=>({typ,cel,od:pozycja.od??od??null,zespol:pozycja.zespol,skad})
  el(root,'h1',typ)
  if(root.pf)(await import('./pierwsze.mjs')).zakladki(root,typ)
  if(!cel&&!(root.pf&&typ==='Wiesław')&&document.documentElement.hasAttribute('data-czeslaw'))void import('./widok-obecnosci.mjs').then(m=>m.obecnosc(typ,{root,el,przycisk,api},idz)).catch(()=>{})
  const rozszerzony=document.documentElement.hasAttribute('data-heritage'),beta=document.documentElement.hasAttribute('data-beta')
  if(rozszerzony&&!cel){
    const o=await import('./widok-osoby.mjs')
    if(o.LUDZIE.includes(typ)&&!root.pf)o.przejscia(root,typ,{wykonaj},t=>widok(t,null,{root,el,przycisk,lista,api,pokaz,wykonaj,uruchom,sygnal,generator,doWorld,studio,skad}))
  }
  if(beta&&['Starty','Starty zawodnika'].includes(typ)){
    await (await import('./widok-startow.mjs')).widokStartow(cel,{root,el,przycisk,lista,api},generator)
    if(cel)return
  }
  if(typ==='Kalendarz')return (await import('./widok-kalendarza.mjs')).widokKalendarza({root,el,przycisk,lista,api,pozycja},idz,{studio,zawodnik:root.dataset.rola==='zawodnik'})
  if(beta&&typ==='Zawody')return (await import('./widok-startow.mjs')).widokZawodow({root,el,przycisk,lista,api})
  if(rozszerzony&&!cel&&['Moderacja','Profil','Cele','Wyzwania','Pojedynki','Starty','Miasto Dobra','Społeczność','Odznaki'].includes(typ)){
    if(!root.pf&&root.dataset.rola==='zawodnik'&&['Społeczność','Miasto Dobra'].includes(typ)){
      if(skad?.typ!=='Dziennik treningów')przycisk(pasek,'Mój dziennik treningów',()=>idz('Dziennik treningów'))
      if(typ==='Społeczność'&&skad?.typ!=='Profil')przycisk(pasek,'Mój profil',()=>idz('Profil'))
    }
    const {wspolny}=await import('./heritage/wspolny.mjs')
    await wspolny(typ,{tablica:powrot?.tablica,wpis,root,el,przycisk,lista,api,dalej,otworz,przed,dni,odznaki,wykonaj,idz})
    if(typ==='Moderacja'&&beta)await (await import('./widok-rozmow.mjs')).zgloszoneWiadomosci({root,el,przycisk,api},dalej)
    return
  }
  if(['Rozmowy','Powiadomienia'].includes(typ)){
    const m=await import('./widok-rozmow.mjs'),n={root,el,przycisk,lista,api}
    return typ==='Rozmowy'?m.widokRozmowTrenera(n,idz):m.widokPowiadomien({...n,reakcje:rozszerzony&&root.dataset.rola==='zawodnik'},(t,wpis)=>idz(t,null,{wpis}),dalej)
  }
  if(typ==='Wiesław')return (await import('./widok-czeslawa.mjs')).widokCzeslawa(cel?'zawodnik':skad&&!skad.cel?MIEJSCA_CZESLAWA[skad.typ]??null:null,{root,el,przycisk,api,doWorld,pytanie,idz:!cel&&root.dataset.rola==='zawodnik'?idz:null,doDnia:async od=>{
    await idz('Plan i wykonanie',null,{od})
    const dzien=(root.pf?document.querySelector('main'):root).querySelector('[data-dzien="'+od+'"]')
    // Ekran jest jeszcze zablokowany na czas przejścia, a zablokowany element nie przyjmie kursora.
    if(dzien){dzien.tabIndex=-1;requestAnimationFrame(()=>{dzien.focus({preventScroll:true});dzien.scrollIntoView({block:'center'})})}
  }},cel)
  if(typ==='Dziennik treningów')return (await import('./widok-treningow.mjs')).widokTreningow(cel,{root,el,przycisk,lista,api,idz,pozycja,powrot})
  if(['Poranny przegląd','Zespół','Warsztat planów','Notatki i bloki'].includes(typ)){
    const m=await import('./widok-trenera.mjs'),n={root,el,przycisk,lista,api,poWczytaniu:f=>{odswiezSekcje=f}}
    if(typ==='Poranny przegląd')return m.widokPrzegladu(n,idz,{wiadomosci:beta})
    return typ==='Zespół'?m.widokZespolu(n,idz,pozycja):typ==='Warsztat planów'?m.widokWarsztatu(n):m.widokNotatek(cel,n)
  }
  if(['Profil sportowy','Porównywarka','Porównanie zawodników'].includes(typ)){
    const m=await import('./widok-sportowy.mjs'),n={root,el,przycisk,lista,api}
    return typ==='Profil sportowy'?m.widokProfiluSportowego(cel,n,idz):typ==='Porównywarka'?m.widokPorownywarki(n):m.widokPorownaniaOsob(n)
  }
  if(['Ból i dyskomfort','Zgłoszenia bólu'].includes(typ)){
    const m=await import('./widok-bol.mjs'),n={root,el,przycisk,lista,api}
    return typ==='Zgłoszenia bólu'?m.widokZgloszen(n,idz):m.widokBolu(cel,n)
  }
  if(typ==='Pomoc i bezpieczeństwo')return (await import('./widok-pomocy.mjs')).widokPomocy({root,el,przycisk,api},idz)
  if(['Dziennik żywieniowy','Dieta zawodnika'].includes(typ)){
    const m=await import('./widok-zywienia.mjs'),n={root,el,przycisk,lista,api}
    return cel?m.widokDiety(cel,n):m.widokZywienia(n)
  }
  if(typ==='Forma i analiza')return (await import('./widok-analizy.mjs')).widokAnalizy(cel,{root,el,przycisk,lista,api},idz)
  if(typ==='Plan i wykonanie'&&cel&&beta&&root.dataset.rola==='trener')przycisk(pasek,'Zaplanuj dzień zawodnika',()=>idz('Plan treningowy',cel))
  if(typ==='Plan i wykonanie')return (await import('./widok-planu.mjs')).widokPlanu(cel,{root,el,przycisk,lista,api,pozycja},()=>idz('Dziennik treningów',cel),od,t=>idz(t))
  if(['Sprzęt','Sprzęt zawodnika'].includes(typ))return (await import('./widok-teczki.mjs')).widokSprzetu(cel,{root,el,przycisk,lista,api})
  if(['Siła','Siła zawodnika'].includes(typ))return (await import('./widok-silowni.mjs')).widokSilowni(cel,{root,el,przycisk,lista,api})
  if(typ==='Moje wizyty'){
    const {wpisy,wejscia,terminy}=await api('mojeWizyty',{grafik:true}),prowadzi=!zamkniety('Wiesław prowadzi ćwiczenia')
    // Karnet studia i dawne wejścia z recepcji to dwie różne rzeczy. Zero wejść przy czynnym karnecie wyglądało jak brak wstępu.
    const karnet=terminy.some(t=>t.karnet)
    if(wejscia||!karnet)el(root,'p','Pozostałe wejścia na karnecie · '+wejscia,'uwaga')
    if(karnet)el(root,'p',(wejscia?'Masz też':'Zapisujesz się na')+' karnet studia. Szczegóły są w „Moje studio”.')
    // Termin z wczoraj to już historia: nie ma czego potwierdzać w recepcji ani odwoływać. Wyjątkiem jest sesja, która wciąż trwa.
    const dawne=wpisy.filter(w=>w.data&&w.data<dzis()&&!(w.start!==null&&w.koniec===null))
    if(wpisy.length===dawne.length&&!terminy.some(t=>t.pozycja))el(root,'p',dawne.length?'Nie masz teraz rezerwacji.':'Brak rezerwacji.')
    async function zmien(t,akcja=t.zapisany?'wypiszMnie':'zapiszMnie'){
      try{
        await api(akcja,{zajecia:t.zajecia,cykl:t.cykl})
      }catch(e){
        if(e.message!=='409')throw e
        await dalej()
        return 'Stan miejsc lub karnetu się zmienił. Sprawdź aktualny grafik.'
      }
      await dalej()
      if(akcja==='czekaj')return 'Dodano do listy oczekujących.'
      if(akcja==='nieCzekaj')return 'Opuszczono listę oczekujących.'
      return t.zapisany?'Zwolniono miejsce.':'Zarezerwowano miejsce.'
    }
    const kolejnosc=(a,b)=>(a.data??'').localeCompare(b.data??'')||a.godzina.localeCompare(b.godzina)
    terminy.sort(kolejnosc)
    // Najpierw to, co już moje: najbliższa rezerwacja i miejsce w kolejce. Grafik do wyboru stoi pod nimi, a historia jest zwinięta na końcu.
    wpisy.sort(kolejnosc)
    dawne.sort((a,b)=>kolejnosc(b,a))
    const moje=el(root,'div'),grafik=el(root,'div')
    if(wpisy.length>dawne.length||terminy.some(t=>t.pozycja))el(moje,'h2','Twoje rezerwacje i wizyty')
    if(terminy.some(t=>!t.zapisany&&!t.pozycja))el(grafik,'h2','Grafik i lista oczekujących')
    const termin=t=>(t.data?(beta?dzienPl(t.data):t.data)+' · ':'')+t.godzina
    const wolne=terminy.filter(t=>!t.zapisany),za=new Date(dzis()+'T12:00Z')
    za.setUTCDate(za.getUTCDate()+14)
    // Grafik sięga wielu tygodni naprzód. W Becie widać dwa najbliższe, a dalsze terminy czekają zwinięte.
    const pozniej=t=>beta&&t.data>za.toISOString().slice(0,10),ilePozniej=wolne.filter(pozniej).length
    let dalsze=null
    for(const t of wolne){
      if(ilePozniej>10&&pozniej(t)&&!dalsze){
        dalsze=el(grafik,'details')
        el(dalsze,'summary','Dalsze terminy · '+ilePozniej)
      }
      const blok=el(t.pozycja?moje:dalsze&&pozniej(t)?dalsze:grafik,'section','','zapis')
      el(blok,'h2',termin(t)+' · '+t.nazwa)
      if(t.pozycja){
        el(blok,'strong','Lista oczekujących · pozycja '+t.pozycja)
        el(blok,'p','Czekasz na miejsce. Gdy się zwolni, sprawdzimy karnet i dostęp. Odśwież widok przed przyjściem.')
        przycisk(blok,'Opuść listę · '+termin(t),()=>zmien(t,'nieCzekaj'))
      }else if(!t.wolne){
        el(blok,'p','Brak wolnych miejsc.')
        if(wejscia||t.karnet){
          el(blok,'p','Gdy przyjdzie Twoja kolej, automatycznie zarezerwujemy miejsce. Wejście odliczymy dopiero w recepcji.')
          przycisk(blok,'Dołącz do kolejki · '+termin(t),()=>zmien(t,'czekaj'))
        }else el(blok,'p','Brak wejść na karnecie.')
      }
      else if(!wejscia&&!t.karnet)el(blok,'p','Brak wejść na karnecie.')
      else{
        el(blok,'p','Wolne miejsca · '+t.wolne)
        przycisk(blok,'Zarezerwuj · '+termin(t),()=>zmien(t),'glowny').dataset.termin=(t.data??'')+' '+t.godzina
      }
    }
    if(dawne.length){
      const d=el(root,'details')
      el(d,'summary','Wcześniejsze wizyty · '+dawne.length)
      const spis=el(d,'ul','','dawne')
      for(const w of dawne){
        const li=el(spis,'li'),minuty=w.start!==null&&w.koniec!==null?Math.floor((w.koniec-w.start)/60000):0
        el(li,'b',termin(w)+' · '+w.nazwa)
        el(li,'span',w.obecny?'Obecność potwierdzona'+(minuty?' · '+minuty+' min':''):'Bez potwierdzonej obecności')
      }
    }
    for(const w of wpisy.filter(x=>!dawne.includes(x))){
      const sekcja=el(moje,'section','','zapis')
      el(sekcja,'h2',termin(w)+' · '+w.nazwa)
      if(!w.obecny){
        el(sekcja,'p','Zarezerwowano miejsce. Wejście potwierdzisz w recepcji.')
        const t=terminy.find(t=>t.zajecia===w.zajecia)
        if(t){
          const d=el(sekcja,'details')
          el(d,'summary','Odwołaj rezerwację')
          przycisk(d,'Zwolnij miejsce · '+termin(t),()=>zmien(t))
        }
        continue
      }
      el(sekcja,'p','Obecność potwierdzona · '+(w.karnet?'karnet studia':'wykorzystano 1 wejście'))
      if(w.stanowisko){
        el(sekcja,'b','Stanowisko · '+w.stanowisko)
        if(w.koniec===null)el(sekcja,'p',(prowadzi?'Ćwicz z Wiesławem':'Ćwicz')+' poza maszyną, w wolnej przestrzeni.')
      }
      if(w.start===null)el(sekcja,'strong','Sesja jeszcze się nie rozpoczęła.')
      else{
        const data=new Date(w.start).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',dateStyle:'long',timeStyle:'short'})
        el(sekcja,'p','Start · '+data.replace(' o ', ' · '))
        const q={zajecia:w.zajecia,start:w.start}
        const trening=await api('treningWizyty',q)
        const razem=trening.cel*trening.etapy.length
        if(razem)el(sekcja,'p','Potwierdzenia ręczne · '+trening.ile+' z '+razem)
        if(w.koniec===null&&trening.ile<razem){
          el(sekcja,'p',trening.ile?'Wracamy do ostatniego potwierdzenia.':(prowadzi?'Cześć! Tu Wiesław. ':'')+'Najpierw zrób sobie miejsce. Bez pośpiechu.','uwaga')
          if(zamkniety('Ćwiczenia mobilności'))el(sekcja,'p',ZAMKNIETY,'uwaga')
          else przycisk(sekcja,trening.ile?'Wznów trening wizyty':prowadzi?'Ćwicz z Wiesławem':'Zacznij ćwiczenia',async()=>{
            const {ruchy}=await import('/silnik/czeslaw-next/body/biblioteka.mjs')
            const {nazwa}=await import('/silnik/czeslaw-next/body/sesja.mjs')
            const {lektor}=prowadzi?await import('./glos.mjs'):{}
            const poczatek=await api('treningWizyty',q)
            if(sygnal?.aborted)return
            const kontrola=new AbortController()
            sygnal?.addEventListener('abort',()=>kontrola.abort(),{once:true})
            root.replaceChildren()
            const ruch=el(root,'div')
            // Bez Wiesława zostają same ćwiczenia: opis, licznik i potwierdzenia. Postaci i głosu nie ma.
            let powiedz=()=>{},cisza=()=>{}
            if(prowadzi){
            const przewodnik=el(root,'section','','przewodnik')
            const obraz=el(przewodnik,'iframe')
            obraz.title='Wiesław prowadzi trening'
            obraz.src='/podcast.html#lustro'
            let aktywny
            function pokaz(w){
              if(w?.usta===undefined)aktywny=w
              obraz.contentWindow?.postMessage({typ:'napis',...w},location.origin)
            }
            obraz.onload=()=>pokaz(aktywny)
            const opcje=el(przewodnik,'div','','wiersz')
            const lektorWizyty=lektor({api,el,lista,rodzic:opcje,sygnal:kontrola.signal,pokaz,
              zatrzymano(){
                mowi=false
                wlacz.textContent='Włącz prowadzenie'
              }
            })
            let mowi=false
            powiedz=(tekst,gest='mowi')=>{
              if(mowi)lektorWizyty.mow({tekst,gest,klasa:'trener',publiczny:true})
            }
            const wlacz=el(opcje,'button','Włącz prowadzenie')
            wlacz.onclick=()=>{
              mowi=!mowi
              wlacz.textContent=mowi?'Wyłącz prowadzenie':'Włącz prowadzenie'
              if(mowi)powiedz('Zacznijmy spokojnie. Zrób miejsce na ruch i rozgrzej się.','witaj')
              else lektorWizyty.stop()
            }
            cisza=()=>lektorWizyty.stop()
            }
            function wroc(){
              kontrola.abort()
              return dalej()
            }
            function pokazRuch(stan){
              if(kontrola.signal.aborted)return
              ruch.replaceChildren()
              const panel=el(ruch,'section','','prowadzenie')
              el(panel,'small',(prowadzi?'Wiesław · ':'')+w.nazwa+' · bez kamery')
              if(stan.koniec!==null||stan.ile===razem){
                el(panel,'h1',stan.ile===razem?'Obie serie za nami!':'Recepcja zamknęła wizytę.')
                el(panel,'p','Zapisano '+stan.ile+' z '+razem+' potwierdzeń w historii wizyty.')
                if(stan.ile===razem)powiedz('Obie serie za nami! Dobra robota.','brawo')
                else cisza()
                przycisk(panel,'Wróć do wizyt',wroc)
                return
              }
              if(stan.ile===1)powiedz('Ruszamy. Własne tempo, bez pośpiechu.')
              if(stan.ile===stan.cel)powiedz('Pierwsza seria za nami. Odpocznij przed kolejną.','slucha')
              if(stan.ile===stan.cel+1)powiedz('Druga seria. Liczymy tylko potwierdzone ruchy.')
              const id=stan.etapy[Math.floor(stan.ile/stan.cel)]
              const m=ruchy[id]
              el(panel,'h1',nazwa(id))
              el(panel,'small','Seria '+(1+Math.floor(stan.ile/stan.cel))+' z '+stan.etapy.length+
                (stan.ile<stan.cel?' · Następnie '+nazwa(stan.etapy[1]):' · Ostatnia seria'))
              el(panel,'p',m.opis)
              el(panel,'strong',(stan.ile%stan.cel)+' / '+stan.cel,'licznik').setAttribute('aria-live','polite')
              el(panel,'p',m.rada+' '+m.ograniczenie)
              if(stan.ile===stan.cel)el(panel,'p','Pierwsza seria za nami. Odpocznij przed kolejną.','uwaga')
              const menu=el(panel,'div','','wiersz')
              const potwierdz=przycisk(menu,'Potwierdź ruch',async()=>{
                const wynik=await api('treningWizyty',{...q,krok:stan.ile+1})
                pokazRuch(wynik)
              },'glowny')
              przycisk(menu,'Przerwij i zachowaj postęp',wroc)
              // Panel jest nieaktywny do końca obsługi bieżącego zapisu.
              requestAnimationFrame(()=>{
                if(potwierdz.isConnected)potwierdz.focus({preventScroll:true})
              })
            }
            pokazRuch(poczatek)
          },'glowny')
        }
        if(w.koniec===null)el(sekcja,'strong','Sesja trwa.')
        else{
          const sekundy=Math.floor((w.koniec-w.start)/1000)
          const minuty=Math.floor(sekundy/60)
          const czas=sekundy===0?'poniżej sekundy':(minuty?minuty+' min ':'')+sekundy%60+' s'
          el(sekcja,'strong','Sesja zakończona · '+czas)
        }
      }
    }
    if(wpisy.some(w=>w.start!==null))el(root,'small','Godziny według czasu polskiego.')
    return
  }
  if(typ==='Raport sezonu'){
    const podsumowanie=el(root,'section')
    const rysuj=async rok=>{
      const s=await api('sezon',{cel,rok})
      podsumowanie.replaceChildren()
      const naglowek=el(podsumowanie,'div','','wiersz')
      el(naglowek,'h2',s.nazwa+' · '+s.rok)
      if(s.lata.length>1){
        const wybor=lista(naglowek,'Rok zapisu',s.lata.map(x=>[x,x]),s.rok)
        wybor.onchange=()=>wykonaj(()=>rysuj(+wybor.value))
      }
      const ile=s.miesiace.reduce((n,m)=>n+m.zapisy,0)
      const komentarze=s.miesiace.reduce((n,m)=>n+m.uwagi,0)
      el(podsumowanie,'p','Zapisane sesje mobilności · '+ile+'  /  Z komentarzem · '+komentarze,'uwaga')
      el(podsumowanie,'p','Według daty zapisu w Polsce. Raport obejmuje tylko sesje przypisane do Ciebie.')
      if(!s.miesiace.length)el(podsumowanie,'p','Brak zapisów i decyzji w tym roku.')
      for(const m of s.miesiace){
        const blok=el(podsumowanie,'section')
        const miesiac=new Date(m.miesiac+'-01T12:00Z').toLocaleDateString('pl-PL',{month:'long',year:'numeric',timeZone:'Europe/Warsaw'})
        el(blok,'h2',miesiac)
        el(blok,'p','Sesje · '+m.zapisy+'  /  Uwagi · '+m.uwagi+'  /  Decyzje · '+m.decyzje.length)
        for(const h of m.decyzje){
          const zmiany=el(blok,'details')
          el(zmiany,'summary',h.dzien+' · '+(h.typ==='zatwierdz'?'Zatwierdzono':'Odrzucono')+' · szkic '+h.wersja)
          h.przed.forEach((v,i)=>{
            if(v!==h.propozycja[i])el(zmiany,'p',dni[i]+' · '+v+' → '+h.propozycja[i])
          })
          if(h.typ==='zatwierdz'&&!s.szkic&&h.przed.some((x,i)=>x!==s.plan[i])){
            przycisk(zmiany,'Odtwórz wcześniejszy tydzień w szkicu',async()=>{
              await api('szkic',{cel,z:cel,wersja:s.wersja,wersjaZ:s.wersja,przywroc:h.wersja})
              await pokaz()
              return 'Odtworzono szkic. Porównaj dni przed zatwierdzeniem.'
            })
          }
        }
      }
    }
    await rysuj(null)
    return
  }
  if(typ==='Historia'||typ==='Plan treningowy'){
    const tylkoPlan=typ==='Plan treningowy'
    const zakres=cel?{cel}:{}
    if(przed!==null)zakres.przed=przed
    const h=tylkoPlan?await api('historiaBiegow',{cel,kalendarz:true}):await api('historiaSerii',zakres)
    const pomiaryWersji=new Map()
    // Tuż przed przyciskiem „Zatwierdź” pytamy o ból od nowa: zawodnik mógł go pokazać, gdy formularz był już otwarty (XXXIII-02). Najpierw plan osoby,
    // bo do niego trener ma zgodę: mówi tylko, ile zgłoszeń mu pokazano. O treść pytamy dopiero wtedy, więc bez zgody na „ból” nie ma ani wzmianki, ani odmowy w dzienniku. Zatwierdzenia to nie blokuje, bo decyzja należy do trenera.
    const bolPrzedDecyzja=async miejsce=>{
      const uwaga=el(miejsce,'p','','uwaga')
      uwaga.hidden=true
      try{
        if(!(await api('tydzienPlanu',{cel})).bolTrwa)return uwaga.remove()
        const trwa=(await api('bol',{cel})).zgloszenia.filter(b=>b.stan==='trwa')
        if(!trwa.length)return uwaga.remove()
        uwaga.textContent='Trwa zgłoszony ból · '+trwa.map(b=>b.miejsce+', '+b.nasilenie.toLowerCase()+', od '+b.dzien).join(' · ')+'. Sprawdź, czy ten trening nadal pasuje.'
        uwaga.hidden=false
      }catch(e){
        if(['403','428'].includes(e.message))return uwaga.remove()
        uwaga.textContent='Nie udało się sprawdzić, czy zawodnik zgłosił ból.'
        uwaga.hidden=false
      }
    }
    const historiaFit=!cel&&Object.hasOwn(h,'biegi')&&el(root,'section','','zapis')
    const wynikiFit=historiaFit&&el(historiaFit,'div')
    const zmianaFit=()=>{if(wynikiFit)wynikiFit.replaceChildren()}
    let odswiezFit=()=>{}
    // Przycisk pokazuje się tylko temu, komu serwer zapis przyjmie. Do odpowiedzi serwera uznajemy, że nie przyjmie.
    const zapisPliku=!!historiaFit&&rozszerzony&&(await api('prawoImportu')).zapis
    if(zapisPliku)samodzielnyGpx(historiaFit,{api,el,przycisk,lista,poZapisie:()=>odswiezFit()})
    if(historiaFit){
      const strona=async(przed=null)=>{
        wynikiFit.replaceChildren()
        // Bieg bez planu żyje w dzienniku, a nie w rejestrze przypisań do planu. Lista pokazuje oba, każdy raz.
        const [wynik,bezPlanu]=await Promise.all([api('rejestrFit',przed?{przed}:{}),
          przed||!rozszerzony?[]:api('porownaj').then(m=>m.historia.filter(w=>w.dostawca==='gpx').sort((a,b)=>b.dzien.localeCompare(a.dzien)))])
        if(!wynikiFit.isConnected)return
        el(wynikiFit,'h3','Biegi z plików FIT i GPX')
        for(const w of bezPlanu.slice(0,20)){
          const r=el(wynikiFit,'div','','linia'),x=w.wersje.at(-1)
          el(r,'b',w.dzien+' · Bieg bez planu · GPX · szacunek')
          el(r,'span',(x.metry/1000).toLocaleString('pl-PL',{maximumFractionDigits:3})+' km · '+czas(x.czas)+' z postojami')
          el(r,'span',x.aktywny?'W dzienniku. Liczy się raz i nie zalicza zadanego treningu.':'Wycofany z dziennika.')
        }
        if(bezPlanu.length)el(wynikiFit,'p',(bezPlanu.length>20?'Wcześniejszych biegów bez planu · '+(bezPlanu.length-20)+'. ':'')+'Bieg bez planu poprawisz albo wycofasz w Moim tygodniu, w dzienniku biegów.')
        if(wynik.wpisy.length)el(wynikiFit,'p','Daty według czasu w Warszawie. Suma okrążeń obejmuje trucht i przerwy. Czas stopera nie określa czasu ruchu. '+(beta?'Do dziennika trafia dopiero bieg, który zatwierdzisz.':'Dane próbne poza statystykami sportowymi.'))
        else if(!bezPlanu.length)el(wynikiFit,'p','Nie masz jeszcze wpisów FIT ani GPX. Otwórz odcinki biegu w kalendarzu i wybierz plik'+(zapisPliku?' albo dodaj bieg GPX bez planu':'')+'.')
        for(const x of wynik.wpisy){
          const r=el(wynikiFit,'div','','linia')
          el(r,'b',x.data+' · '+x.typ+' · '+(x.dostawca==='gpx'?'GPX · szacunek':x.proba?'Próba syntetyczna':'Niezweryfikowany FIT'))
          el(r,'span',(x.metry==null?'Brak dystansu':km(x.metry))+' · '+(x.stoper==null?'Brak czasu stopera':czas(Math.round(x.stoper))+' na stoperze'))
          if(x.dostawca==='gpx'){
            el(r,'span','Segmenty GPX · '+x.segmenty+' · czas między punktami z postojami · '+czas(Math.round(x.czasSegmentow)))
            if(x.przerwyZapisu)el(r,'span','Poza segmentami · '+x.przerwyZapisu.toLocaleString('pl-PL')+' s bez zapisu')
            el(r,'span','Przypisanie segmentów nie zapisuje biegu.'+(zapisPliku?' Aby go zapisać osobno, wybierz „Wczytaj plik treningu”.':''))
          }
          el(r,'span','Wersja wpisu '+x.wersja+' · '+(x.aktywna?'Przypisano ręcznie':'Wycofano przypisanie'))
          el(r,'span','Plan nr '+x.bieg+' · wersja '+x.plan+' · '+x.termin+(x.aktualna?'':' · archiwalna'))
          if(x.termin!==x.data)el(r,'span','Data biegu różni się od terminu planu.','uwaga')
          const otworz=x.dostep&&x.aktualna&&pomiaryWersji.get(x.plan)
          if(x.przyjeta){
            el(r,'span','W dzienniku · wersja '+x.przyjeta+(x.wersja!==x.przyjeta?' · korekta wymaga zatwierdzenia':''))
            const panel=el(r,'div')
            przycisk(r,'Popraw lub wycofaj własny FIT',async()=>{
              const m=await api('pomiary',{id:x.id,plan:x.plan})
              if(!panel.isConnected)return
              panel.replaceChildren()
              edytujFit(panel,{wersja:x.plan,data:x.termin,odcinki:m.odcinki},m,{el,lista,przycisk,api},()=>strona(przed))
            })
          }
          if(rozszerzony&&!zapisPliku&&x.dostawca==='fit'&&x.aktywna&&!x.przyjeta)el(r,'span','Plik służy tu do porównania z planem. Zapis biegów z plików do dziennika nie jest włączony w tej organizacji. Dodaj bieg ręcznie albo z zegarka.')
          else if(x.dostawca==='fit'&&x.aktywna&&(x.dostep&&x.aktualna||x.przyjeta&&x.przyjeta!==x.wersja)){
            const pole=el(r,'div')
            const ref={id:x.id,plan:x.plan,wersja:x.wersja}
            const sprawdz=async()=>{
              const info=await api('podgladFit',ref)
              if(!pole.isConnected)return
              pole.replaceChildren()
              const wynik=stan=>stan==='duplikat'?'Duplikat · bez drugiego wpisu':'Zatwierdzono w dzienniku One'
              if(['zatwierdzona','duplikat'].includes(info.stan)){
                el(pole,'strong',wynik(info.stan))
                return
              }
              const token=klucz()
              el(pole,'p',(beta?'Zapis':'Zapis lokalny')+' · wersja '+x.wersja+' · '+km(x.metry)+'. Zapiszesz cały bieg z przerwami, bez trasy GPS. Dostęp trenera zależy od zgody i historii współpracy. Bez publikacji.')
              const zapisz=async(wybor,w=info.kolizje[0])=>{
                const q={...ref,klucz:token}
                let decyzja
                try{decyzja=wybor?await api('rozstrzygnijFit',{...q,wybor,dziennik:info.dziennik,
                  dostawca:w.dostawca,wpis:w.wpis}):
                  await api('heritage',{typ:'zatwierdzImport',...q})
                }catch(e){
                  if(e.message!=='403')throw e
                  return 'Brak uprawnienia do zatwierdzenia. Sprawdź dopuszczenie organizacji u operatora.'
                }
                if(!pole.isConnected)return
                pole.replaceChildren()
                el(pole,'strong',wynik(decyzja.stan))
                przycisk(pole,'Odśwież realizację planu',dalej)
              }
              if(info.kolizje.length){
                for(const w of info.kolizje){
                  el(pole,'p','Podobny wpis: '+w.dostawca+' · '+w.dzien+' · '+km(w.metry)+' · '+w.wpis+roznicaZegara(w))
                  if(info.stan!=='korekta')przycisk(pole,'To ten sam bieg · zachowaj poprzedni wpis',()=>zapisz('duplikat',w))
                  if(info.podpowiedz)przycisk(pole,'To ten sam bieg · weź '+km(x.metry)+' z pliku'+(info.podpowiedz.co==='nowy'?' (podpowiadamy)':''),()=>zapisz('nowy',w))
                }
                przycisk(pole,'Potwierdzam osobny bieg FIT',()=>zapisz('osobny'))
              }else przycisk(pole,info.stan==='korekta'?'Zatwierdź korektę FIT':'Potwierdzam dodanie FIT do dziennika',()=>zapisz(),'glowny')
              przycisk(pole,'Anuluj dodawanie',poczatek)
            }
            function poczatek(){
              pole.replaceChildren()
              przycisk(pole,'Sprawdź zapis FIT w dzienniku',async()=>{
                try{await sprawdz()}catch(e){
                  if(e.message!=='409')throw e
                  return 'Sprawdź aktualność wersji, rozstrzygnięcie importu, koniec sesji oraz pełne metry i sekundy.'
                }
              })
            }
            poczatek()
          }
          if(otworz)przycisk(r,'Otwórz wpis '+x.dostawca.toUpperCase()+' nr '+x.bieg,otworz)
        }
        if(wynik.przed)przycisk(wynikiFit,'Następne wpisy FIT i GPX',()=>strona(wynik.przed))
        przycisk(wynikiFit,'Zamknij wpisy FIT i GPX',zmianaFit)
        wynikiFit.style.scrollMarginTop='6rem'
        wynikiFit.scrollIntoView({block:'start'})
      }
      const otworz=przycisk(historiaFit,'Moje wpisy FIT i GPX',()=>strona())
      odswiezFit=()=>{if(wynikiFit.childNodes.length)return strona()}
      historiaFit.prepend(otworz)
    }
    if(h.biegi){
      const {plan,historia,biegi,wersja}=h.biegi
      const blok=el(root,'section','','zapis')
      const belka=el(blok,'div','','wiersz')
      el(belka,'h2',tylkoPlan?h.podopieczny:cel?'Kalendarz biegów · '+h.podopieczny:'Kalendarz biegów')
      const opis=w=>[beta?dzienZRokiem(w.data):w.data,w.typ,w.minuty?w.minuty+' min':celBiegu(w.metry,czasPlanu(w)),w.odcinki?rozpisz(w.odcinki).opis:'',w.opis].filter(Boolean).join(' · ')
      let wybranyDzien=''
      if(cel)przycisk(belka,'Zaplanuj bieg',()=>edytuj(),'glowny')
      if(!plan.length)el(blok,'p',tylkoPlan?'Wybierz tydzień od poniedziałku do niedzieli lub dodaj jeden trening.':'Nie ma jeszcze zaplanowanych biegów.')
      const edytor=el(blok,'div')
      function notatka(r,w){
        const x=el(el(r,'label','Opis trenera'),'textarea')
        x.maxLength=600
        x.rows=2
        x.value=w?.opis??''
        return x
      }
      function jednostka(r,w){
        const rodzaje=[...biegi,...inne]
        const typ=lista(r,'Rodzaj treningu',[['','Wybierz'],...rodzaje.map(t=>[t,t])],w?.typ??'')
        const miara=el(r,'label')
        const podpis=el(miara,'span')
        const ilosc=el(miara,'input')
        ilosc.type='number'
        const opis=notatka(r,w)
        function ustaw(){
          const czas=inne.includes(typ.value)
          miara.hidden=ilosc.disabled=!typ.value||typ.value==='Dzień wolny'
          podpis.textContent=czas?'Czas w minutach':'Dystans w km'
          ilosc.min=ilosc.step=czas?'1':'0.001'
          ilosc.max=czas?'1440':'10000'
          ilosc.required=true
          ilosc.value=''
        }
        typ.onchange=ustaw
        ustaw()
        if(w)ilosc.value=w.minuty??(w.metry?w.metry/1000:'')
        return ()=>{
          if(!typ.value||!ilosc.reportValidity())return null
          return {typ:typ.value,opis:opis.value.trim(),...(inne.includes(typ.value)?
            {metry:null,minuty:ilosc.disabled?null:ilosc.valueAsNumber}:{metry:Math.round(ilosc.valueAsNumber*1000)})}
        }
      }
      function planuj(w,kopia=false){
        edytor.replaceChildren()
        const tydzien=!w
        if(tydzien)el(edytor,'p','Wypełnij 7 dni pustego tygodnia. Dla odpoczynku wybierz dzień wolny. Zapiszesz wszystkie dni razem.')
        const data=el(el(edytor,'label',tydzien?'Poniedziałek tygodnia':'Dzień treningu'),'input')
        data.type='date'
        data.required=true
        data.min='2000-01-01'
        data.max='2099-12-31'
        data.value=w?.data||wybranyDzien||new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
        if(kopia)data.stepUp(7)
        if(tydzien)data.valueAsNumber-=((data.valueAsDate.getUTCDay()+6)%7)*86400000
        const pola=Array.from({length:tydzien?7:1},(_,i)=>{
          const r=el(edytor,'fieldset','','dzien-planu')
          const legenda=el(r,'legend')
          const pobierz=jednostka(el(r,'div','','wiersz'),w)
          return {legenda,pobierz}
        })
        const decyzja=el(edytor,'div')
        decyzja.setAttribute('aria-live','polite')
        function daty(){
          decyzja.replaceChildren()
          pola.forEach((p,i)=>{
            p.data=data.value?new Date(data.valueAsNumber+i*86400000).toISOString().slice(0,10):''
            p.legenda.textContent=(tydzien?dni[i]+' · ':'')+p.data
          })
        }
        data.oninput=daty
        daty()
        for(const x of edytor.querySelectorAll('fieldset'))x.oninput=()=>decyzja.replaceChildren()
        przycisk(edytor,tydzien?'Sprawdź tydzień':'Sprawdź trening',()=>{
          decyzja.replaceChildren()
          if(!data.reportValidity()||pola.at(-1).data>data.max)return 'Wybierz termin w latach 2000–2099.'
          if(tydzien&&data.valueAsDate.getUTCDay()!==1)return 'Wybierz poniedziałek.'
          const wpisy=[]
          for(const p of pola){
            const polaDnia=p.pobierz()
            if(!polaDnia)return 'Uzupełnij dzień '+p.data
            if(tydzien&&plan.some(x=>x.data===p.data))return 'Dzień '+p.data+' jest już zaplanowany. Wybierz pusty tydzień lub edytuj istniejący plan.'
            wpisy.push({...polaDnia,data:p.data})
          }
          el(decyzja,'h3',h.podopieczny)
          for(const x of wpisy)el(decyzja,'p',opis(x))
          void bolPrzedDecyzja(decyzja)
          przycisk(decyzja,tydzien?'Zatwierdź tydzień':'Zatwierdź trening',async()=>{
            try{
              await api('zlecBieg',{cel,wersja,...(tydzien?{tydzien:wpisy}:{id:kopia?null:w.id??null,...wpisy[0]})})
            }catch(e){
              if(e.message!=='409')throw e
              decyzja.replaceChildren()
              el(decyzja,'p','Nie zapisano zmian. Plan uległ zmianie lub termin koliduje z innym wpisem.')
              przycisk(decyzja,'Wczytaj aktualny plan',dalej)
              return
            }
            await dalej()
            return tydzien?'Zapisano siedem dni planu.':'Zapisano trening.'
          },'glowny')
        })
        data.focus()
      }
      if(cel){
        przycisk(belka,'Zaplanuj pojedynczy dzień',()=>planuj({}))
        przycisk(belka,'Zaplanuj cały tydzień',()=>planuj())
      }
      function zaznaczenie(rodzic,nazwa,klasa){
        const etykieta=el(rodzic,'label','','wiersz')
        etykieta.style.marginTop='0'
        etykieta.style.alignItems='center'
        const pole=el(etykieta,'input','',klasa)
        pole.type='checkbox'
        pole.style.width='20px'
        pole.style.minHeight='20px'
        pole.style.accentColor='var(--marka)'
        el(etykieta,'span',nazwa)
        return pole
      }
      async function przygotujKopie(){
        edytor.replaceChildren()
        el(edytor,'h3','Kopiuj wybrane biegi')
        el(edytor,'p','Wybierz do 31 biegów i do 12 osób. Dystans i rodzaj biegu zostaną zachowane.')
        const wybor=el(edytor,'div','','wiersz')
        const wpisy=plan.map(w=>[w,zaznaczenie(wybor,opis(w),'wybor-biegu')])
        const dni=el(el(edytor,'label','Przesunięcie w dniach'),'input')
        dni.type='number'
        dni.required=true
        dni.min=-366
        dni.max=366
        dni.value=7
        el(edytor,'h3','Odbiorcy')
        const osoby=el(edytor,'div','','wiersz')
        const zaznaczeni=new Map()
        const liczba=el(edytor,'p','Wybrano osób · 0')
        liczba.setAttribute('aria-live','polite')
        const akcje=el(edytor,'div','','wiersz')
        const decyzja=el(edytor,'div')
        decyzja.setAttribute('aria-live','polite')
        edytor.oninput=()=>decyzja.replaceChildren()
        async function strona(n){
          const g=await api('grupaBiegow',{strona:n})
          osoby.replaceChildren()
          for(const a of g.osoby){
            const pole=zaznaczenie(osoby,a.nazwa,'wybor-osoby')
            pole.checked=zaznaczeni.has(a.id)
            pole.onchange=()=>{
              if(pole.checked)zaznaczeni.set(a.id,a)
              else zaznaczeni.delete(a.id)
              liczba.textContent='Wybrano osób · '+zaznaczeni.size
            }
          }
          if(n)przycisk(osoby,'Poprzednie osoby',()=>strona(n-1))
          if(n+1<g.stron)przycisk(osoby,'Kolejne osoby',()=>strona(n+1))
        }
        await strona(0)
        przycisk(akcje,'Sprawdź kopię',()=>{
          decyzja.replaceChildren()
          const wybrane=wpisy.filter(([,pole])=>pole.checked).map(([w])=>w)
          if(!wybrane.length||wybrane.length>31)return 'Wybierz od 1 do 31 biegów.'
          if(!zaznaczeni.size||zaznaczeni.size>12)return 'Wybierz od 1 do 12 osób.'
          if(!dni.reportValidity())return 'Podaj liczbę całkowitą od -366 do 366.'
          if(!dni.valueAsNumber&&zaznaczeni.has(cel))return 'Wybierz inny termin dla właściciela planu.'
          const odbiorcy=[...zaznaczeni.values()]
          const q={cel,wersja,id:wybrane.map(w=>w.id),dni:dni.valueAsNumber,
            doKogo:odbiorcy.map(a=>({cel:a.id,wersja:a.wersja}))}
          const daty=wybrane.map(w=>new Date(Date.parse(w.data)+q.dni*86400000).toISOString().slice(0,10))
          if(daty.some(d=>!d.startsWith('20')))return 'Wybierz daty z lat 2000 do 2099.'
          el(decyzja,'h3','Liczba wpisów do zatwierdzenia · '+wybrane.length*odbiorcy.length)
          el(decyzja,'p',odbiorcy.map(a=>a.nazwa).join(', '))
          wybrane.forEach((w,i)=>el(decyzja,'p',opis({...w,data:daty[i]})))
          przycisk(decyzja,'Zatwierdź kopię',async()=>{
            try{
              await api('kopiujBiegi',q)
            }catch(e){
              if(e.message!=='409')throw e
              decyzja.replaceChildren()
              el(decyzja,'p','Plan się zmienił lub zawiera już taki bieg. Nie zapisano kopii. Sprawdź aktualne daty.')
              przycisk(decyzja,'Wczytaj aktualny plan',dalej)
              return
            }
            await dalej()
            return 'Zapisano kopię dla wybranych osób.'
          },'glowny')
        })
        przycisk(akcje,'Anuluj kopiowanie',()=>edytor.replaceChildren())
        edytor.scrollIntoView({block:'start'})
      }
      if(cel&&plan.length)przycisk(belka,'Kopiuj kilka biegów',przygotujKopie)
      if(cel&&h.biegi.kopia){
        const k=h.biegi.kopia
        przycisk(belka,'Cofnij ostatnią kopię',()=>{
          edytor.replaceChildren()
          el(edytor,'h3','Odwołać skopiowane biegi?')
          el(edytor,'p','Liczba osób · '+k.osoby+' · Biegów na osobę · '+k.biegi)
          el(edytor,'p','Plany do zmiany · '+k.odbiorcy.join(', '))
          for(const w of k.wpisy)el(edytor,'p',opis(w))
          el(edytor,'p','Oryginalny plan pozostanie bez zmian.')
          przycisk(edytor,'Potwierdź cofnięcie',async()=>{
            await api('cofnijKopie',{cel,nr:k.nr})
            await dalej()
            return 'Cofnięto kopię w planach wszystkich odbiorców.'
          })
          przycisk(edytor,'Zostaw kopię',()=>edytor.replaceChildren())
        })
      }
      if(cel&&plan.length)przycisk(belka,'Biblioteka biegów',()=>{
        edytor.replaceChildren()
        el(edytor,'h3','Jednostki z planu · '+h.podopieczny)
        el(edytor,'p','Wybierz układ biegu. Nowy termin i cele sprawdzisz przed zatwierdzeniem. Wyniki pozostają przy poprzednim biegu.')
        const pasek=el(edytor,'div','','wiersz')
        const filtr=el(el(pasek,'label','Szukaj w jednostkach'),'input','', 'szukaj-jednostki')
        filtr.type='search'
        filtr.placeholder='np. 1000 m lub 3:25'
        przycisk(pasek,'Zamknij bibliotekę',()=>edytor.replaceChildren())
        const wzorce=wzorceBiegow(plan)
        const status=el(edytor,'p')
        status.setAttribute('role','status')
        const listaWzorcow=el(edytor,'div')
        function pokazWzorce(od=0){
          listaWzorcow.replaceChildren()
          const fraza=filtr.value.trim().toLocaleLowerCase('pl')
          const trafione=wzorce.filter(x=>x.opis.toLocaleLowerCase('pl').includes(fraza))
          status.textContent=trafione.length?'Jednostki '+(od+1)+'–'+Math.min(od+8,trafione.length)+' z '+trafione.length:'Nie znaleziono jednostek. Zmień wyszukiwanie.'
          for(const x of trafione.slice(od,od+8)){
            const wiersz=el(listaWzorcow,'div','','wiersz')
            el(wiersz,'p',x.data+' · '+x.opis)
            przycisk(wiersz,'Użyj jednostki',()=>edytuj(x.jednostka)).setAttribute('aria-label','Użyj jednostki '+x.opis)
          }
          if(od)przycisk(listaWzorcow,'Poprzednie jednostki',()=>pokazWzorce(od-8))
          if(od+8<trafione.length)przycisk(listaWzorcow,'Kolejne jednostki',()=>pokazWzorce(od+8))
        }
        filtr.oninput=()=>pokazWzorce()
        pokazWzorce()
        requestAnimationFrame(()=>filtr.focus())
      })
      function edytuj(w,kopia=false){
        if(w&&inne.includes(w.typ))return planuj(w,kopia)
        edytor.replaceChildren()
        el(edytor,'h3',kopia?'Kopia biegu':w?.id?'Zmiana biegu':'Nowy bieg')
        const r=el(edytor,'div','','wiersz')
        const data=el(el(r,'label','Dzień biegu'),'input')
        data.type='date'
        data.min='2000-01-01'
        data.max='2099-12-31'
        data.required=true
        // Nowy bieg zaczyna od dziś. Jednostka z biblioteki czeka na świadomy wybór dnia.
        data.value=w?.data??(wybranyDzien||(w?'':dzis()))
        if(kopia)data.stepUp(7)
        const rodzaj=lista(r,'Rodzaj biegu',biegi.map(x=>[x,x]),w?.typ)
        const km=el(el(r,'label','Dystans w km'),'input')
        km.type='number'
        km.required=true
        km.min='0.001'
        km.max='10000'
        km.step='0.001'
        if(w?.metry)km.value=w.metry/1000
        const uwagi=notatka(r,w)
        const decyzja=el(edytor,'div')
        const etapy=edytorOdcinkow({root:edytor,km,w,el,lista,przycisk,zmiana:()=>decyzja.replaceChildren()})
        edytor.append(decyzja)
        decyzja.setAttribute('aria-live','polite')
        r.oninput=()=>decyzja.replaceChildren()
        przycisk(r,'Sprawdź plan',()=>{
          decyzja.replaceChildren()
          const sklad=etapy()
          if(!sklad)return 'Sprawdź odcinki i przerwy.'
          if(!data.reportValidity()||(!sklad.odcinki&&(!km.reportValidity()||!km.value)))return 'Sprawdź dzień i dystans.'
          const q={cel,id:kopia?null:w?.id??null,wersja,data:data.value,metry:Math.round(km.valueAsNumber*1000),typ:rodzaj.value,...sklad,...(uwagi.value.trim()?{opis:uwagi.value.trim()}:{})}
          if(w?.id&&!kopia&&opis(w)===opis(q))return 'Nie ma zmian do zapisania.'
          el(decyzja,'p',h.podopieczny+' · '+opis(q))
          void bolPrzedDecyzja(decyzja)
          przycisk(decyzja,'Zatwierdź bieg',async()=>{
            await api('zlecBieg',q)
            await dalej()
            return 'Zapisano bieg w kalendarzu zawodnika.'
          },'glowny')
        })
        przycisk(r,'Anuluj',()=>edytor.replaceChildren())
        if((w&&!w.id)||(!w&&wybranyDzien))requestAnimationFrame(()=>data.focus())
        edytor.scrollIntoView({block:'nearest'})
      }
      function potwierdz(w,cofnij){
        edytor.replaceChildren()
        el(edytor,'h3',inne.includes(w.typ)?(cofnij?'Przywrócić dzień?':'Odwołać dzień?'):cofnij?'Przywrócić bieg?':'Odwołać bieg?')
        el(edytor,'p',h.podopieczny+' · '+opis(w))
        el(edytor,'p','Historia zmian i zapisane aktywności pozostaną bez zmian.')
        const decyzja=cofnij?'przywrócono':'odwołano'
        przycisk(edytor,cofnij?'Potwierdź przywrócenie':'Potwierdź odwołanie',async()=>{
          await api('decyzjaBiegu',{cel,id:w.id,wersja,decyzja})
          await dalej()
          return cofnij?'Bieg wrócił do planu.':'Odwołano bieg.'
        },'glowny')
        przycisk(edytor,'Anuluj',()=>edytor.replaceChildren())
        edytor.querySelector('button').focus()
      }
      const miesiac=el(blok,'details')
      el(miesiac,'summary','Wybierz dzień w miesiącu')
      const wybor=el(miesiac,'div','','wiersz')
      const zakresDat=el(el(wybor,'label','Miesiąc planu'),'input')
      zakresDat.type='month'
      zakresDat.min='2000-01'
      zakresDat.max='2099-12'
      zakresDat.value=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}).slice(0,7)
      const siatka=el(miesiac,'div','','dni-biegow')
      const stanDnia=el(blok,'p')
      stanDnia.setAttribute('role','status')
      const wiersze=[]
      function filtruj(data=''){
        wybranyDzien=data
        let ile=0
        for(const [w,e] of wiersze){
          e.hidden=!!data&&w.data!==data
          if(!e.hidden)ile++
        }
        if(data)odkryj(wiersze.find(([w])=>w.data===data)?.[1])
        for(const e of siatka.querySelectorAll('button'))e.setAttribute('aria-pressed',String(e.dataset.dzien===data))
        stanDnia.textContent=data?(beta?dzienZRokiem(data):data)+' · '+(ile?'Zaplanowane biegi · '+ile:'Brak zaplanowanych biegów.'):''
      }
      function rysujMiesiac(){
        siatka.replaceChildren()
        filtruj()
        if(!/^20[0-9]{2}-(0[1-9]|1[012])$/.test(zakresDat.value)){
          stanDnia.textContent='Wybierz miesiąc z lat 2000–2099.'
          return
        }
        const m=miesiacPlanu(zakresDat.value,plan)
        for(const dzien of dni)el(siatka,'span',dzien)
        for(const [i,x] of m.dni.entries()){
          const pole=el(siatka,'button',String(i+1)+(x.ile?' •':''))
          pole.type='button'
          pole.dataset.dzien=x.data
          pole.setAttribute('aria-label',naEkran(x.data)+' · liczba biegów '+x.ile)
          pole.setAttribute('aria-pressed','false')
          if(!i)pole.style.gridColumnStart=String(m.odstep+1)
          pole.onclick=()=>filtruj(x.data)
        }
      }
      for(const [etykieta,kierunek] of [['Poprzedni miesiąc',-1],['Następny miesiąc',1]]){
        przycisk(wybor,etykieta,()=>{
          if(!zakresDat.value||!zakresDat.validity.valid)return 'Wybierz prawidłowy miesiąc.'
          const [rok,nr]=zakresDat.value.split('-').map(Number)
          const cel=new Date(Date.UTC(rok,nr-1+kierunek,1)).toISOString().slice(0,7)
          if(cel<zakresDat.min||cel>zakresDat.max)return 'Kalendarz obejmuje lata 2000–2099.'
          zakresDat.value=cel
          rysujMiesiac()
        })
      }
      zakresDat.oninput=rysujMiesiac
      miesiac.ontoggle=()=>{if(miesiac.open)rysujMiesiac();else filtruj()}
      przycisk(wybor,'Wszystkie dni',()=>filtruj())
      if(cel)przycisk(wybor,'Zaplanuj na wybrany dzień',()=>{
        if(!wybranyDzien)return 'Wybierz dzień w kalendarzu.'
        edytuj()
      })
      el(miesiac,'p','Kropka oznacza dzień z biegiem. Wybierz datę, aby zawęzić listę poniżej.')
      const planDawniej=dawniej(blok,plan,'Wcześniejsze dni planu')
      for(const w of plan){
        const wpis=el(planDawniej(w),'div','','linia')
        wpis.dataset.dzien=w.data
        wiersze.push([w,wpis])
        el(wpis,'b',opis(w))
        // Numer wersji dawnej jednostki należy do innej relacji, więc nie otwiera pomiarów bieżącego planu.
        if(w.dawny){el(wpis,'span','Z wcześniejszej współpracy');continue}
        const otworzPomiar=!tylkoPlan&&!inne.includes(w.typ)&&rozwinPomiar(wpis,w,cel,false,{el,lista,przycisk,api,zmianaFit})
        if(otworzPomiar)pomiaryWersji.set(w.wersja,async()=>{
          if(wpis.hidden)filtruj()
          odkryj(wpis)
          return otworzPomiar()
        })
        if(cel){
          przycisk(wpis,inne.includes(w.typ)?'Zmień dzień':'Zmień bieg',()=>edytuj(w))
          przycisk(wpis,inne.includes(w.typ)?'Odwołaj dzień':'Odwołaj bieg',()=>potwierdz(w,false))
          przycisk(wpis,'Kopiuj za tydzień',()=>edytuj(w,true))
        }
      }
      planDawniej.koniec()
      if(h.biegi.odwolane?.length){
        const lista=el(blok,'details')
        el(lista,'summary','Odwołane biegi · '+h.biegi.odwolane.length)
        if(cel&&h.biegi.odwolane.some(w=>w.sprzedPrzerwy)){
          el(blok,'p','Współpraca zaczęła się od nowa. Treningi, które były w planie wcześniej, nie wróciły same, bo w międzyczasie plan mógł się zmienić. Przejrzyj je w „Odwołane biegi” i przywróć te, które nadal obowiązują.','uwaga')
          lista.open=true
        }
        for(const w of h.biegi.odwolane){
          const wpis=el(lista,'div','','linia')
          el(wpis,'b',opis(w))
          if(cel)przycisk(wpis,'Przywróć bieg',()=>potwierdz(w,true))
        }
      }
      if(h.odczytBiegow?.nieprzeczytane){
        przycisk(blok,'Oznacz zmiany jako przeczytane',async()=>{
          await api('odczytBiegow',{wersja})
          await dalej()
          return 'Przeczytano zmiany do wersji '+wersja+'.'
        })
      }
      if(historia.length){
        const d=el(blok,'details')
        el(d,'summary','Historia planu · '+wersja)
        const strona=el(d,'div')
        strona.tabIndex=-1
        async function pokazZmiany(od){
          const wynik=od?await api('historiaBiegow',{...(cel?{cel}:{}),wersja,od}):h.biegi
          strona.replaceChildren()
          const nawigacja=el(strona,'div','','wiersz')
          if(wynik.nowsze)przycisk(nawigacja,'Nowsze zmiany',()=>pokazZmiany(wynik.nowsze))
          if(wynik.starsze)przycisk(nawigacja,'Starsze zmiany',()=>pokazZmiany(wynik.starsze))
          for(const w of wynik.historia){
            el(strona,'p','Wersja '+w.wersja+' · Bieg nr '+w.id+' · '+(w.decyzja==='zapis'?'':w.decyzja+' · ')+opis(w))
            if(!tylkoPlan&&!inne.includes(w.typ)&&!plan.some(x=>!x.dawny&&x.wersja===w.wersja))rozwinPomiar(strona,w,cel,true,{el,lista,przycisk,api})
          }
          if(od)requestAnimationFrame(()=>strona.focus())
        }
        await pokazZmiany()
      }
    }
    if(tylkoPlan)return
    if(h.dawneWykonane?.length){
      const lista=el(el(root,'section','','zapis'),'details')
      el(lista,'summary','Wykonane biegi z wcześniejszej współpracy · '+h.dawneWykonane.length)
      for(const w of h.dawneWykonane)el(el(lista,'div','','linia'),'b',(beta?dzienZRokiem(w.data):w.data)+' · '+w.typ+' · Plan '+celBiegu(w.metry,czasPlanu(w))+
        ' · Wykonano '+(w.wykonano/1000).toLocaleString('pl-PL',{maximumFractionDigits:3})+' km')
    }
    if(h.realizacja?.length){
      const sekcja=el(root,'section','','zapis')
      el(sekcja,'h2','Realizacja biegów')
      el(sekcja,'p','Porównanie z aktualną wersją planu. Brak powiązania nie oznacza opuszczenia treningu.')
      const km=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:3})+' km'
      panelOkresu(sekcja,h,{api,zakres,el,lista,przycisk,km})
      el(sekcja,'h3','Wszystkie biegi w planie')
      const realizacjaDawniej=dawniej(sekcja,h.realizacja,'Wcześniejsze biegi w planie')
      for(const b of h.realizacja){
        const w=b.wykonanie
        const r=el(realizacjaDawniej(b),'div','','linia')
        el(r,'b',(beta?dzienZRokiem(b.data):b.data)+' · '+b.typ+' · Plan '+celBiegu(b.plan,b.sekundy))
        el(r,'span','Bieg nr '+b.id+' · wersja '+b.wersja)
        const pomiar=pomiaryWersji.get(b.wersja)
        if(pomiar)przycisk(r,'Sprawdź odcinki nr '+b.id,pomiar)
        const dnia=x=>x.dzien?' · bieg z dnia '+(beta?dzienZRokiem(x.dzien):x.dzien):''
        if(!w){
          const c=b.naCzas
          if(c)el(r,'strong','Wykonano '+Math.round(c.sekundy/60)+' min'+(c.metry?' · '+km(c.metry):'')+(c.procent==null?'':' · '+c.procent.toLocaleString('pl-PL')+'% czasu')+dnia(c))
          else el(r,'span',b.niewykonany?'Oznaczony przez zawodnika jako niewykonany.':b.sekundy?'Plan zawiera czas. Sam dystans nie potwierdza wykonania.':'Brak powiązanego wyniku')
          continue
        }
        el(r,'strong','Wykonano '+km(w.metry)+' · '+w.procent.toLocaleString('pl-PL')+'%'+dnia(w))
        el(r,'span',w.roznica===0?'Zgodnie z dystansem':km(Math.abs(w.roznica))+(w.roznica>0?' ponad plan':' poniżej planu'))
        el(r,'span',w.dostawca==='reczny'?'Wpis ręczny':(beta?'Z dziennika · ':'Import próbny · ')+w.dostawca)
      }
      realizacjaDawniej.koniec()
    }
    if(h.importy&&h.importy.stan!=='brak wpisów'){
      const biegi=el(root,'section','','zapis')
      el(biegi,'h2',beta||h.wybory||h.importy.wyniki.some(w=>w.decyzja)?'Zapisane biegi a plan':'Import próbny a plan')
      if(h.importy.stan==='awaria')el(biegi,'p','Nie udało się odczytać kalendarza. Odśwież widok, żeby spróbować ponownie.')
      if(h.importy.stan==='konflikt')el(biegi,'p','Najpierw trzeba rozstrzygnąć, czy oba urządzenia zapisały ten sam bieg.')
      if(h.importy.stan==='brak źródła')el(biegi,'p','Brak kalendarza z dnia importu. Bieg nie zmienia realizacji planu.')
      const zapisaneDawniej=dawniej(biegi,h.importy.wyniki,'Wcześniejsze zapisane biegi')
      for(const w of h.importy.wyniki){
        const wpis=beta?el(zapisaneDawniej(w),'div','','zapisany-bieg'):biegi
        const km=(w.metry/1000).toLocaleString('pl-PL',{maximumFractionDigits:3})
        const wybor=h.wybory?.find(x=>x.id===w.id&&x.dostawca===w.dostawca)
        const utc=wybor?.utc??w.utc
        const godzina=Number.isSafeInteger(utc)?new Date(utc).toLocaleTimeString('pl-PL',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit'}):''
        const zrodlo=w.dostawca==='reczny'?'Wpis ręczny':w.dostawca
        el(wpis,'strong',(beta?dzienZRokiem(w.data):w.data)+(godzina?' · '+godzina:'')+' · '+km+' km · '+zrodlo)
        if(wybor){
          const opcje=wybor.plany.map(id=>{
            const b=h.biegi.plan.find(x=>x.id===id&&!x.dawny)
            return [id,'Nr '+id+' · '+b.typ+' · '+celBiegu(b.metry)+(b.opis?' · '+b.opis:'')]
          })
          const wyborPlanu=lista(wpis,godzina?'Plan dla biegu o '+godzina+' (czas polski)':'Plan dla biegu bez godziny startu',
            [['','Wybierz jednostkę'],...opcje,['brak','Bez przypisania']],w.decyzja==='wybrano'?w.domkniecie.slice(5):'')
          wyborPlanu.style.maxWidth='100%'
          przycisk(wpis,'Zapisz przypisanie',async()=>{
            if(!wyborPlanu.value)return 'Wybierz jednostkę lub „Bez przypisania”.'
            const plan=wyborPlanu.value==='brak'?null:Number(wyborPlanu.value)
            try{
              await api('koryguj',{operacja:'przypisz',id:w.id,dostawca:w.dostawca,plan,stan:wybor.stan,wersja:wybor.wersja})
            }catch(e){
              if(e.message!=='409')throw e
              await dalej()
              return 'Plan lub dziennik uległ zmianie. Sprawdź bieżące przypisania i wybierz ponownie.'
            }
            await dalej()
            return plan===null?'Bieg pozostał w dzienniku bez przypisania.':'Przypisano bieg do jednostki nr '+plan+'.'
          })
        }
        const wskazany=h.realizacja?.find(r=>[r.wykonanie,r.naCzas].some(x=>x?.id===w.id&&x.dostawca===w.dostawca))
        const opis=w.decyzja==='wybrano'?'Wybór zawodnika: bieg nr '+w.domkniecie.slice(5)+'.':
          beta&&wskazany&&'bieg-'+wskazany.id!==w.planned_training_id?'Wykonuje bieg nr '+wskazany.id+' z dnia '+dzienZRokiem(wskazany.data)+'.':
          beta&&w.planned_training_id&&!wskazany?'Ten bieg nie zalicza planu. Tak zdecydował zawodnik.':
          w.decyzja==='bez planu'?'Bez przypisania.':
          w.decyzja==='nieaktualne'?'Poprzednie przypisanie jest nieaktualne.':
          w.planned_training_id?'Dystans pozwala powiązać bieg z planem.':
          w.domkniecie?'Znaleziono trening, ale dystans nie potwierdza powiązania.':'Brak jednoznacznego dopasowania.'
        el(wpis,'p',opis)
      }
      zapisaneDawniej.koniec()
      if(h.importy.wyniki.length)el(biegi,'small',h.wybory?'Wybór zmienia raport wykonania. Plan trenera pozostaje bez zmian.':'Podgląd bez zmiany planu.')
    }
    const bilans=el(root,'section','','zapis')
    el(bilans,'h2','Mobilność')
    const data=new Date(h.tydzien+'T12:00Z').toLocaleDateString('pl-PL',{dateStyle:'long',timeZone:'Europe/Warsaw'})
    el(bilans,'p','Tydzień od '+data,'poczatek-tygodnia')
    if(!h.zaplanowane)el(bilans,'p','W tym tygodniu nie ma mobilności w planie.')
    else el(bilans,'p',(cel?'Ukończone serie':'Cel mobilności')+' · '+h.cel+' z '+h.zaplanowane+' w tym tygodniu')
    for(const {dzien,kroki,zapis} of h.wykonanie){
      const opis=kroki===16?(zapis?'W historii':cel?'Brak widocznego zapisu':'Do zapisania'):kroki?'W trakcie':'W planie'
      el(bilans,'p',dni[dzien]+' · '+kroki+'/16 · '+opis)
      if(!cel&&kroki===16&&!zapis){
        przycisk(bilans,'Zapisz w historii · '+dni[dzien],async()=>{
          await api('zapisSerii',{dzien,wersja:h.wersja,tydzien:h.tydzien})
          await dalej()
          return 'Zapisano ukończoną mobilność bez kilometrów.'
        })
      }
    }
    el(root,'h2',cel?'Zapisane serie podopiecznego · aktualny tydzień':'Zapisane serie')
    async function strona(nr){
      await otworz(nr)
      const tytul=root.querySelector('h1')
      tytul.tabIndex=-1
      requestAnimationFrame(()=>{
        if(tytul.isConnected)tytul.focus()
      })
      return nr===null?'Wyświetlono najnowsze serie.':'Wyświetlono starsze serie.'
    }
    if(przed!==null)przycisk(root,'Najnowsze serie',()=>strona(null))
    if(!h.wyniki.length)el(root,'p',cel?'Brak udostępnionych zapisów w bieżącym planie.':'Brak zapisów. Ukończoną serię można zapisać z tej strony.')
    for(const w of h.wyniki){
      const blok=el(root,'section','','uwaga')
      el(blok,'b','Mobilność · '+dni[w.dzien]+' · 16/16 ręcznie')
      el(blok,'p','Zapis · '+(beta?dzienZRokiem(w.data):w.data)+(w.aktualna?' · bieżący plan':' · archiwum'))
      if(!cel)formularzOceny(blok,{...w,zgoda:h.zdrowie?.odczucia,wglad:h.wgladTrenera},{el,lista,przycisk,api},dalej)
      else if(w.ocena){
        el(blok,'p','Samopoczucie · '+odczucia[w.ocena.feel])
        if(w.ocena.comment)el(blok,'p',w.ocena.comment).style.overflowWrap='anywhere'
      }
      if(w.komentarz)el(blok,'p','Trener · '+w.komentarz)
      else if(cel){
        const wybor=lista(blok,'Komentarz',h.uwagi.map((tekst,i)=>[i,tekst]))
        przycisk(blok,'Dodaj komentarz',async()=>{
          await api('komentuj',{cel,nr:w.nr,wybor:+wybor.value})
          await dalej()
          return 'Komentarz zapisany przy serii.'
        })
      }
    }
    if(h.nastepna)przycisk(root,'Starsze serie',()=>strona(h.nastepna))
    if(!cel&&h.wyniki.length)przycisk(root,'Oceń odznaki mobilności',async()=>{
      const r=await api('ocenSerie',{wersja:h.wersja,tydzien:h.tydzien})
      await widok('Odznaki',null,{root,el,przycisk,lista,api,pokaz,wykonaj,uruchom})
      return 'Nowe odznaki za mobilność · '+r.nowe.length
    })
    return
  }
  if(typ==='Odznaki'){
    const {historia,zmiany,nieustalone}=await api('medale')
    const zdobyte=new Map()
    for(const w of historia){
      const podstawy=new Map()
      for(const z of zmiany.filter(z=>z.id===w.id))podstawy.set(z.zrodlo+'/'+z.data,z.status)
      if(!podstawy.size||[...podstawy.values()].includes('przyznana'))zdobyte.set(w.id,w.dzien)
    }
    el(root,'p','Oryginalny katalog BiegaMy · '+odznaki.length+' pozycji. Historia dotyczy tylko lokalnej próby.')
    el(root,'p','Odznaki próbne · '+zdobyte.size,'uwaga')
    if(nieustalone)el(root,'p','Import czeka na decyzję. Historia pokazuje poprzednią ocenę.')
    const kategorie=[...new Set(odznaki.filter(o=>!rozszerzony||!o.hidden).map(o=>o.cat))]
    const filtr=lista(root,'Kategoria',[['','Wszystkie'],...(historia.length?[['proba','Zdobyte w próbie']]:[]),...kategorie.map(x=>[x,x])])
    const spis=el(root,'div','','galeria')
    function rysuj(){
      spis.replaceChildren()
      for(const o of odznaki.filter(x=>!rozszerzony||!x.hidden).filter(x=>filtr.value==='proba'?zdobyte.has(x.id):!filtr.value||x.cat===filtr.value)){
        const d=el(spis,'article')
        const grafika=medalOne({...o,poziom:window.bmOdznakaPoziom(o.id)?.poziom})
        const obraz=el(d,'img')
        obraz.loading='lazy'
        obraz.alt=''
        obraz.onerror=()=>{obraz.remove();el(d,'small',beta?'Grafika niedostępna':'Grafika niedostępna lokalnie')}
        obraz.src=rozszerzony?grafika:o.plik?"/"+o.plik:"/assets/odznaki/male/"+o.id+".webp"
        const opis=el(d,'div')
        el(opis,'b',o.name)
        el(opis,'p',o.desc)
        const nadanie=historia.find(w=>w.id===o.id)
        if(nadanie){
          const szczegoly=el(opis,'details')
          el(szczegoly,'summary',(zdobyte.has(o.id)?'Próba':'Unieważniona')+' · '+nadanie.dzien+' · historia')
          const wpisy=zmiany.filter(z=>z.id===o.id)
          if(!wpisy.length)el(szczegoly,'small','Starszy zapis bez metadanych.')
          for(const z of wpisy){
            el(szczegoly,'p',[z.data,z.zrodlo,z.status,'reguła '+z.regula.slice(0,8),z.powod].filter(Boolean).join(' · '))
          }
        }
        else if(o.bez_reguly||o.z_bazy)el(opis,'small',o.bez_reguly?'Brak aktywnej reguły':'Tylko zatwierdzone źródło')
        const poziom=window.bmOdznakaPoziom(o.id)
        if(poziom)el(opis,'small',poziom.nazwa+' · '+poziom.poziom+'/'+poziom.z)
      }
    }
    filtr.onchange=rysuj
    rysuj()
    return
  }
  if(typ==='Wiadomości'){
    const m=beta?await import('./widok-rozmow.mjs'):null
    if(przed?.z)return m.widokRozmowy(przed,{root,el,przycisk,lista,api,sygnal},otworz)
    const rozmowy=m&&!cel?await api('rozmowy',{}):null
    if(rozmowy)m.listaZawodnikow(root,rozmowy,{el,przycisk},otworz)
    const zakres=cel?{cel}:{}
    const stronaRozmowy=przed?{...zakres,przed}:zakres
    const w=await api('skrzynka',stronaRozmowy)
    // W Becie najpierw rozmowy, a zdarzenia pod nimi. Pełne centrum ma osobny ekran „Powiadomienia”.
    const zdarzenia=async()=>{
      if(w.wstrzymane)el(root,'p','Zdarzenia oczekują na decyzję o imporcie.')
      if(w.zdarzenia?.length){
        el(root,'h2','Sport i społeczność')
        if(beta){
          (await import('./widok-rozmow.mjs')).noweZdarzenia(root,w.zdarzenia,{el,przycisk,przeczytaj:nr=>api('heritage',{typ:'przeczytano',nr}),dalej,odznaki:()=>idz('Odznaki')})
          if(!w.zdarzenia.some(z=>z.nowa))el(root,'p','Wszystko przeczytane.')
          przycisk(root,'Wszystkie powiadomienia',()=>idz('Powiadomienia'))
          return
        }
        for(const z of w.zdarzenia){
          const r=el(root,'div','','wiersz')
          el(r,'p',z.typ+(z.nowa?' · nowe':' · przeczytane'))
          if(z.nowa)przycisk(r,'Przeczytano · '+z.typ,async()=>{
            await api('heritage',{typ:'przeczytano',nr:z.nr})
            await dalej()
          })
        }
      }
    }
    if(!beta)await zdarzenia()
    // Bez trenera i bez zgody nie ma odpowiedzi, o które można pytać. Serwer odmawiał, a ekran mówił o zmianie dostępu, której nie było.
    if(!cel&&w.rozmowa!==false){
      const box=el(root,'section','','uwaga')
      const licznik=el(box,'h2','Odpowiedzi trenera')
      licznik.setAttribute('aria-live','polite')
      const szczegol=el(box,'div')
      szczegol.setAttribute('role','status')
      const listaUwag=el(box,'div')
      let przed=null,ostatni='',kolejnosc=0,wybrany=null
      const aktywny=()=>box.isConnected&&!sygnal?.aborted
      async function odswiez(){
        const nr=++kolejnosc
        let wynik
        try{wynik=await api('sygnaly',przed?{przed}:{})}
        catch(e){
          if(!aktywny()||nr!==kolejnosc)return
          wybrany=null
          szczegol.replaceChildren()
          listaUwag.replaceChildren()
          ostatni=''
          licznik.textContent=['401','403','409'].includes(e.message)?
            'Dostęp do odpowiedzi się zmienił. Odśwież widok.':'Brak połączenia. Nie udało się potwierdzić stanu odpowiedzi.'
          return
        }
        if(!aktywny()||nr!==kolejnosc)return
        const {lista:sygnaly,ile}=wynik
        licznik.textContent='Nieprzeczytane · '+ile
        if(wybrany&&!sygnaly.some(x=>x.odpowiedz===wybrany)){
          szczegol.textContent='Odpowiedź nie jest już dostępna w tym widoku.'
          wybrany=null
        }
        const stan=JSON.stringify(wynik)
        if(ostatni===stan)return
        ostatni=stan
        // Pusta skrzynka odpowiedzi nie zajmuje ekranu. Wraca sama, gdy trener odpowie.
        box.hidden=beta&&!sygnaly.length&&!przed
        listaUwag.replaceChildren()
        if(!sygnaly.length)el(listaUwag,'p','Brak odpowiedzi do wyświetlenia.')
        for(const {odpowiedz,plan,czas,odczyt} of sygnaly){
          const r=el(listaUwag,'div','','wiersz')
          el(r,'small',new Date(czas).toLocaleString('pl-PL',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Warsaw'})+' · '+(odczyt?'Przeczytana':'Nowa'))
          przycisk(r,'Otwórz odpowiedź · wersja '+plan,async()=>{
            ++kolejnosc
            szczegol.replaceChildren()
            try{
              const w=await api('otworzUwage',{odpowiedz,plan})
              if(!aktywny())return
              wybrany=odpowiedz
              await odswiez()
              if(!aktywny()||wybrany!==odpowiedz)return
              el(szczegol,'h3',w.typ+' · '+w.data)
              el(szczegol,'small','Wersja planu '+plan+' · pomiar '+w.pomiar)
              el(szczegol,'p',w.tekst).style.overflowWrap='anywhere'
              rozwinPomiar(szczegol,w.bieg,null,true,{el,lista,przycisk,api,wSkrzynce:true})
              szczegol.tabIndex=-1
              szczegol.focus()
            }catch(e){
              if(['401','403'].includes(e.message))throw e
              wybrany=null
              szczegol.textContent=['409','404'].includes(e.message)?
                'Odpowiedź jest już niedostępna. Odśwież widok.':'Brak połączenia. Nie potwierdzono odczytu. Spróbuj ponownie.'
            }
          })
        }
        const strona=k=>async()=>{
          przed=k
          wybrany=null
          szczegol.replaceChildren()
          await odswiez()
        }
        if(wynik.przed)przycisk(listaUwag,'Starsze odpowiedzi',strona(wynik.przed))
        if(przed)przycisk(listaUwag,'Najnowsze odpowiedzi',strona(null))
      }
      await odswiez()
      // Wyłącznie widoczna skrzynka. Druga karta pobiera stan we własnej sesji.
      const sprawdz=async()=>{
        if(!aktywny())return
        if(!document.hidden)await odswiez()
        if(aktywny())setTimeout(sprawdz,5000)
      }
      if(aktywny())setTimeout(sprawdz,5000)
    }
    if(w.rozmowa===false){el(root,'p','Rozmowa z trenerem otworzy się, gdy będziesz mieć trenera i dasz mu zgodę na plan lub treningi.','sub');await zdarzenia();return}
    if(rozmowy?.samTrener&&!w.wiadomosci.length&&!przed){
      el(root,'h2','Trener')
      el(root,'p','W tym studiu trenerem jesteś Ty. Rozmowa z trenerem otworzy się, gdy poprowadzi Cię ktoś inny.','sub')
      await zdarzenia()
      return
    }
    if(m)el(root,'h2',cel?'Rozmowa':'Trener')
    el(root,'p',(beta?'Rozmowa · ':'Rozmowa testowa · ')+(cel?'z podopiecznym':'z trenerem')+'. Oznaczenie odczytu zobaczy rozmówca.')
    const r=el(root,'div','','wiersz')
    const pole=el(el(r,'label','Własna wiadomość (do 1000 znaków)'),'textarea')
    pole.maxLength=1000
    pole.rows=3
    const tekst=lista(r,'Wiadomość',w.zdania.map((x,i)=>[i,x]))
    let poprzednia,token
    const nadaj=m?.wyslijZeZdjeciem(r,zakres,pole,{el,api})
    const wyslij=przycisk(r,'Wyślij',async()=>{
      if(nadaj?.foto.wybrane()){
        const o=await nadaj.wyslij('wiadomosc')
        if(o.odmowa)return o.odmowa
        await otworz(null)
        return 'Wiadomość wysłana.'
      }
      if(pole.value&&!pole.value.trim())return 'Wpisz treść lub wyczyść pole, aby wysłać gotowe zdanie.'
      const dane=pole.value?{tekst:pole.value.trim()}:{wybor:+tekst.value}
      const podpis=JSON.stringify(dane)
      if(poprzednia!==podpis){poprzednia=podpis;token=klucz()}
      await api('wiadomosc',{...zakres,...dane,klucz:token})
      await otworz(null)
      return beta?'Wiadomość wysłana.':'Wiadomość zapisana lokalnie.'
    },'glowny')
    pole.oninput=()=>{
      tekst.disabled=!!pole.value
      wyslij.textContent=pole.value?'Wyślij tekst':'Wyślij'
    }
    if(!w.wiadomosci.length)el(root,'p','W tej rozmowie nie ma jeszcze wiadomości.')
    if(przed)przycisk(root,'Najnowsze wiadomości',()=>otworz(null))
    const zdjeciaRozmowy=m?.pokazZdjecie
    const nowych=w.wiadomosci.filter(m=>m.nowa).length
    for(const m of w.wiadomosci){
      const d=el(root,'section','','uwaga')
      el(d,'small',(beta?dzienPl(m.dzien):m.dzien)+' · '+(m.wlasna?(m.przeczytana?'Ty · oznaczona jako przeczytana':'Ty · bez potwierdzenia odczytu'):cel?'Zawodnik':'Trener'))
      el(d,'p',m.tekst,'wiadomosc-tekst')
      await zdjeciaRozmowy?.(d,m,cel,{el,przycisk,api},dalej)
      if(m.nowa)przycisk(d,nowych>1&&m.nr===w.wiadomosci.find(x=>x.nowa).nr?'Oznacz tę i wcześniejsze jako przeczytane':'Oznacz jako przeczytaną',async()=>{
        await api('przeczytano',{...stronaRozmowy,nr:m.nr})
        await dalej()
        return 'Wiadomość przeczytana.'
      })
    }
    if(w.przed)przycisk(root,'Starsze wiadomości'+(w.starszeNowe?' · nieprzeczytane: '+w.starszeNowe:''),()=>otworz(w.przed))
    if(beta)await zdarzenia()
    return
  }
  if(typ==='Społeczność')return mobilnosc({root,el,przycisk,api,dalej,dni})
  const d=await api('dzien')
  el(root,'small',d.nazwa+' · '+(beta?dzienPl(d.data):d.data))
  if(typ==='Mój dzień'){
    const {plan,indeks,serie,cel}=d.tydzien
    // Kilometry tygodnia z dziennika, te same co na ekranie „Dziś”.
    const metry=beta?(await api('wlasne',{tydzien:true})).metry:d.tydzien.metry
    const otworz=temat=>idz(temat,null)
    const widokDnia=el(root,'section','','przeglad')
    const kolumna=el(widokDnia,'div')
    const lewa=el(kolumna,'div','','sig-start')
    const prawa=el(widokDnia,'div')
    // Linie bieżni rysujemy raz, bez animacji i bez pobierania obrazu.
    const tor=document.createElementNS('http://www.w3.org/2000/svg','svg')
    tor.setAttribute('viewBox','0 0 360 200')
    tor.setAttribute('aria-hidden','true')
    tor.setAttribute('class','sig-tor')
    for(let i=0;i<9;i++){
      const linia=document.createElementNS(tor.namespaceURI,'path')
      linia.setAttribute('d','M'+(365-i*19)+' -12 Q'+(335-i*18)+' 100 '+(205-i*14)+' 122 T'+(-50-i*15)+' 260')
      linia.setAttribute('stroke',i===4?'#ff7335':'#e37e46')
      linia.setAttribute('stroke-width',i===4?'7':'1')
      tor.append(linia)
    }
    lewa.append(tor)
    const {biegowy}=d.tydzien
    const wolny=i=>biegowy[i].some(w=>w.typ==='Dzień wolny')
    const opisBiegu=w=>[w.typ,w.typ==='Dzień wolny'?null:w.minuty?w.minuty+' min':celBiegu(w.metry,czasPlanu(w)).replace(' km','\u00a0km'),w.opis].filter(Boolean).join(' · ')
    if(biegowy[indeks].length){
      const moje=biegowy[indeks].filter(w=>w.wlasny).length
      el(lewa,'p',!moje?'Dziś w kalendarzu trenera':moje===biegowy[indeks].length?'Dziś w Twoim planie':'Dziś w planie')
      for(const w of biegowy[indeks]){
        el(lewa,'h2',beta?opisBiegu({...w,opis:''}):opisBiegu(w))
        if(w.odcinki)el(lewa,'p',rozpisz(w.odcinki).opis)
        if(beta&&w.opis)el(lewa,'p',w.opis)
      }
      if(d.plan==='Mobilność'&&!wolny(indeks)&&!biegowy[indeks].some(w=>w.typ===d.plan))el(lewa,'p','Dodatkowo · Mobilność')
    }else{
      const wolne=d.plan==='Odpoczynek'
      el(lewa,'p',wolne?'Dziś odpoczywasz.':d.plan?'Cześć! Dziś w planie':'Cześć!')
      el(lewa,'h2',d.plan||'Dzień bez planu')
    }
    const akcje=el(lewa,'div','','wiersz akcje-dnia')
    const rozpiska=plan.map((typ,i)=>!biegowy[i].length||typ==='Mobilność'&&!wolny(i)?typ:biegowy[i].map(opisBiegu).join(' + '))
    listaTygodnia(kolumna,el,dni,rozpiska,indeks,serie)
    for(const [i,t] of plan.entries())if(t==='Mobilność'&&!wolny(i)&&biegowy[i].length){
      kolumna.querySelectorAll('.dni-planu li span')[i].textContent=[...biegowy[i].some(w=>w.typ===t)?[]:[t],...biegowy[i].map(opisBiegu)].join(' + ')
    }
    if(d.plan==='Mobilność'&&!wolny(indeks)){
      const przyc=serie[indeks]===16?'Zobacz podsumowanie':(serie[indeks]?'Wznów':'Ćwicz')+(zamkniety('Wiesław prowadzi ćwiczenia')?serie[indeks]?' ćwiczenia':' mobilność':' z Wiesławem')
      przycisk(akcje,przyc,()=>uruchom('Mobilność',d),'glowny')
    }
    przycisk(akcje,'Kalendarz',()=>beta?idz('Kalendarz'):uruchom('Kalendarz',d))
    if(!beta||d.zaplanowane)el(kolumna,'p','Mobilność w tygodniu · '+d.wykonane+' z '+d.zaplanowane+' ukończonych zajęć.')
    const wynik=celTygodnia({cel,metry})
    el(prawa,'h2','Cel tygodnia')
    if(wynik){
      const km=m=>(m/1000).toLocaleString('pl-PL')
      el(prawa,'b',km(wynik.suma)+' z '+km(cel)+' km · '+wynik.procent+'%')
      const obrecz=document.createElementNS(tor.namespaceURI,'svg')
      obrecz.setAttribute('viewBox','0 0 64 64')
      obrecz.setAttribute('aria-hidden','true')
      obrecz.setAttribute('class','sig-obrecze')
      for(const procent of [100,Math.min(100,100*wynik.suma/cel)]){
        const c=document.createElementNS(tor.namespaceURI,'circle')
        c.setAttribute('cx','32')
        c.setAttribute('cy','32')
        c.setAttribute('r','26')
        c.setAttribute('pathLength','100')
        c.setAttribute('stroke-dasharray',procent+' 100')
        obrecz.append(c)
      }
      prawa.prepend(obrecz)
      const postep=el(prawa,'progress')
      postep.setAttribute('aria-label','Realizacja celu tygodniowego')
      postep.max=cel
      postep.value=wynik.suma
    }else el(prawa,'p','Brak pełnych danych o dystansie.')
    el(prawa,'h2',d.lista.length?'Jedzenie · '+d.kcal+' kcal':'Jedzenie')
    el(prawa,'p',d.lista.length?'Posiłki w dzienniku · '+d.lista.length:'Brak posiłków w dzienniku.')
    przycisk(akcje,'Jedzenie',()=>otworz('Jedzenie'))
    if(!globalThis.document?.documentElement?.hasAttribute('data-dom')){
      el(prawa,'h2','Miasto Dobra')
      const ulica=el(prawa,'p','Prawdziwe kilometry z dziennika wydłużają wspólną ulicę.')
      void api('heritage',{typ:'akcje'}).then(m=>{if(m.udzial&&m.ulica?.metry)ulica.textContent=m.ulica.nazwa+' · '+Math.floor(m.ulica.procent)+'% drogi'}).catch(()=>{})
      przycisk(prawa,'Zobacz ulicę',()=>otworz('Miasto Dobra'))
    }
    const r=el(kolumna,'div','','wiersz')
    for(const temat of [...(rozszerzony?['Dziennik treningów']:[]),'Historia','Odznaki','Społeczność'])przycisk(r,temat,()=>otworz(temat))
    laboratorium(kolumna,{el,przycisk},['Wiesław Next'],t=>uruchom(t,d))
    if(d.tydzien.zgoda||beta){
      let info
      try{info=await api('powiadomienia')}
      catch(e){
        if(['401','403'].includes(e.message))throw e
        el(kolumna,'p','Brak połączenia ze skrzynką. Odśwież widok.')
      }
      if(info&&(info.dostepne||beta)){
        przycisk(r,'Wiadomości',()=>otworz('Wiadomości'))
        if(info.znajomi)przycisk(akcje,'Wiadomości od zawodników · '+info.znajomi,()=>otworz('Wiadomości'),'glowny')
        if(info.odpowiedzi)el(kolumna,'p','Nowe odpowiedzi trenera · '+info.odpowiedzi)
        if(info.podTreningami)przycisk(akcje,'Odpowiedź trenera pod treningiem · '+info.podTreningami,()=>otworz('Dziennik treningów'),'glowny')
        if(info.biegi)przycisk(akcje,'Zmiany w planie · '+info.biegi.nieprzeczytane,()=>otworz('Historia'),'glowny')
        if(info.nowe)przycisk(akcje,'Nieprzeczytane wiadomości · '+(info.nowe>99?'99+':info.nowe),()=>otworz('Wiadomości'))
      }
    }
    return
  }
  if(typ==='Miasto Dobra')return dobro({root,el,przycisk,api,dalej,odznaki},d)
  // Dwa ekrany o jedzeniu: tu podpowiedź na dziś i szybki wpis, tam cały dziennik. Człowiek ma wiedzieć, w którym jest i jak przejść.
  if(rozszerzony){
    el(root,'p','Podpowiedź na dziś i szybki wpis. Produkty, nawodnienie i jadłospis na cały tydzień są w dzienniku żywieniowym.','sub')
    przycisk(root,'Otwórz dziennik żywieniowy',()=>otworz('Dziennik żywieniowy'))
  }
  jadlo(d,{root,el,przycisk,lista,api,dalej})
}
