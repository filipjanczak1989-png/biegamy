import {createRequire} from 'node:module'
const wymagany=createRequire(import.meta.url)
import {kalendarzBiegow} from './terminy.mjs'
import {podgladImportu,realizacjaBiegow} from './plan-importu.mjs'
import {odbior} from './odbior.mjs'
import {nazwaKonta} from './bilety.mjs'
import {klub} from './klub.mjs'
import {skladnik} from './skladniki.mjs'
import {dopuszczenia} from './moduly.mjs'
import {kalendarzOsoby} from './kalendarz-osoby.mjs'
import http from 'node:http'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {platforma} from './platforma.mjs'
import {dane as domyslne} from './dane.mjs'
import {kodOdpowiedzi} from './diagnostyka.mjs'
import {publiczne} from './publiczne.mjs'
import {ADRES,strona as ograniczenia} from './ograniczenia.mjs'
import {EKRANY,DUZE} from './studio/index.mjs'
import {SPORTOWE,wyciszSkrzynke} from './convergence/dawne.mjs'
import {CIEZKIE,kolejkaRaportow} from './kolejka-raportow.mjs'
import {LIMIT_TRESCI as LIMIT_BIEGU} from './convergence/bieg-z-telefonu.mjs'
import {paczkaPostaci} from './paczka-postaci.mjs'
// ciaglosc.mjs to ekrany grupy i akcji One w układzie Heritage. Potrzebuje ich także samo One, bez bazy Heritage.
const podstawowe=new Map([['/heritage/ciaglosc.mjs','heritage/ciaglosc.mjs'],['/lapy.mjs','lapy.mjs'],['/widok-fit.mjs','widok-fit.mjs'],['/wybor-pomiaru.mjs','wybor-pomiaru.mjs'],['/widok-kalendarza.mjs','widok-kalendarza.mjs'],['/widok-miesiaca.mjs','widok-miesiaca.mjs'],['/widok-treningow.mjs','widok-treningow.mjs'],['/wpis-biegu.mjs','wpis-biegu.mjs'],['/widok-czeslawa.mjs','widok-czeslawa.mjs'],['/odpowiedz.mjs','odpowiedz.mjs'],['/widok-postaci.mjs','widok-postaci.mjs'],['/widok-paczki.mjs','widok-paczki.mjs'],['/widok-obecnosci.mjs','widok-obecnosci.mjs'],['/czeslaw/stany.mjs','czeslaw/stany.mjs'],['/media/czeslaw.webp','media/czeslaw.webp'],['/media/studio.webp','media/studio.webp'],['/media/swietlik.webp','media/swietlik.webp'],['/widok-planu.mjs','widok-planu.mjs'],['/widok-trenera.mjs','widok-trenera.mjs'],['/widok-bol.mjs','widok-bol.mjs'],['/widok-pomocy.mjs','widok-pomocy.mjs'],['/ochrona/zgloszenia.mjs','ochrona/zgloszenia.mjs'],['/miejsce-trenera.mjs','miejsce-trenera.mjs'],['/szkic-pol.mjs','szkic-pol.mjs'],['/ochrona-urzadzenia.mjs','ochrona-urzadzenia.mjs'],['/widok-sportowy.mjs','widok-sportowy.mjs'],['/widok-analizy.mjs','widok-analizy.mjs'],['/widok-samodzielny.mjs','widok-samodzielny.mjs'],['/widok-startow.mjs','widok-startow.mjs'],['/widok-rozmow.mjs','widok-rozmow.mjs'],['/widok-jadlospisu.mjs','widok-jadlospisu.mjs'],['/laboratorium.mjs','laboratorium.mjs'],['/rodzaje.mjs','rodzaje.mjs'],['/polski.mjs','polski.mjs'],['/wymowa.mjs','wymowa.mjs'],['/polskie-pola.mjs','polskie-pola.mjs'],['/pytanie.mjs','pytanie.mjs'],['/pokaz.mjs','pokaz.mjs'],['/widok-pomiaru.mjs','widok-pomiaru.mjs'],['/odcinki.mjs','odcinki.mjs'],['/okres.mjs','okres.mjs'],['/glos.mjs','glos.mjs'],['/odcinek.mjs','odcinek.mjs'],['/podcast.mjs','podcast.mjs'],['/posilki.mjs','posilki.mjs'],['/mikro.mjs','mikro.mjs'],['/biblioteka-jedzenia.mjs','biblioteka-jedzenia.mjs'],['/widok-zywienia.mjs','widok-zywienia.mjs'],['/js/tekst.mjs','../js/tekst.mjs'],['/js/przepisy-szukaj.mjs','../js/przepisy-szukaj.mjs'],['/odczucia.mjs','odczucia.mjs'],['/lista-tygodnia.mjs','lista-tygodnia.mjs'],['/jadlo.mjs','jadlo.mjs'],['/cele.mjs','cele.mjs'],['/widok.mjs','widok.mjs'],['/','index.html'],['/styl.css','styl.css'],['/signature.css','signature.css'],['/signature.mjs','signature.mjs'],['/widok-startu.mjs','widok-startu.mjs'],['/wybor-startu.mjs','wybor-startu.mjs'],['/widok-osoby.mjs','widok-osoby.mjs'],['/fonty/bebas-neue.ttf','../assets/fonty/BebasNeue-Regular.ttf'],['/panel.mjs','panel.mjs'],['/znak.png','../logo_transparent.png']])
podstawowe.set('/wartosci-treningu.mjs','wartosci-treningu.mjs')
podstawowe.set('/rozszerzony-trening.mjs','rozszerzony-trening.mjs')
podstawowe.set('/pierwsze.mjs','pierwsze.mjs')
for(const n of ['trening','trening-tekst','widok-treningu','nauka-biegu','widok-nauki','wyscig','silownia','sprzet','widok-okresu','widok-teczki','widok-wyscigu','widok-silowni','eksport','przebieg','jeden-plik','slad-lokalny','interwaly','widok-przebiegu','rekordy','sezon','widok-siatki','widok-sezonu','widok-rekordow','widok-trendow','widok-kalendarza-zespolu','wymiana'])podstawowe.set('/'+n+'.mjs',n+'.mjs')
for(const f of ['analiza.mjs','geometria.mjs','mapa.css','mapa.mjs','prywatnosc.mjs','przestrzen.mjs','widok.mjs','zegar-replay.mjs','zrodla.mjs'])podstawowe.set('/mapy/'+f,'mapy/'+f)
// Analiza jednego biegu (Sports Brain). Liczy w przeglądarce, a serwer podaje tylko kod.
for(const n of ['panel-biegu','calosc-biegu','analiza-biegu','charakter-biegu','fakty-biegu','historia-biegu','kontekst-biegu','odpowiedzi-biegu','plan-biegu','plan-powtorzen','powtorzenia-biegu','pytania-biegu','srodowisko','jednostki','ocena'])podstawowe.set('/sport-science/'+n+'.mjs','sport-science/'+n+'.mjs')
// Widoki importowane przez wspólny panel są statyczne. Dane, styl i aktywacja
// ulic pozostają za kontrolą zywaUlica i uprawnień bieżącej sesji.
for(const f of ['identity.mjs','album.mjs','bulwar.mjs','soul.mjs','soul-city.mjs','kronika.mjs','medal.mjs','diorama.mjs','atlas.mjs','pracownia.mjs','gablota.mjs','one.css'])podstawowe.set('/miasto/'+f,'miasto/'+f)
function dodajHeritage(pliki){
for(const f of ['aparat.mjs','galeria.mjs','wspolny.mjs','ulica-scena.mjs'])pliki.set('/heritage/'+f,'heritage/'+f)
for(const f of ['budowniczy','domek-1','domek-3','domek-5','drzewo','koparka','latarnia','osiedle','park','pierwszy-plan','plac-budowy','plac-zabaw','slupek','tablica-meta','tablica-start','walec','wzgorza','droga'])pliki.set('/assets/ulica/'+f+'.webp','../assets/ulica/'+f+'.webp')
for(const f of ['swiat-miasto','swiat-kosmos','swiat-dinozaury','swiat-pilka','swiat-zwierzeta','tlo-mapy','brama-start-meta','szkola','domek-urodzinowy','ulica-zbudowana']){
  pliki.set('/assets/miasto/'+f+'.webp','../assets/miasto/'+f+'.webp')
}
}
// Wyłącznie lokalny wybór fikcyjnych kont. Proces nie ma połączenia z Supabase.
// Convergence: opcjonalna wspólna tożsamość. Bez niej serwer działa jak dotąd na danych demonstracyjnych.
export function serwer(archiwum,bazaSerii,dane=domyslne,bilety,uslugi=klub(),kalendarz=null,bazaHeritage=null,tozsamosc=null,organizator=null,{wylaczone=[],wieslaw=false,dziala,ulica=null,diagnostyka=null,director=false,paraOne,sekretSzkicow=process.env.BM_ALPHA_DRAFT_SECRET}={}){
  // organizator: strony wydarzeń Miasta Dobra (heritage/organizator.mjs). Dziś żaden gospodarz go nie podaje, powód jest w moduly.mjs.
  // Moduły niezależne: co z nich wychodzi z tego serwera, a co jest niedopuszczone (moduly.mjs).
  // dziala: wyłącznie dla bramki ról, która mierzy polecenia, a nie obecność przypiętych plików. Gospodarz tego nie podaje.
  const moduly=dopuszczenia(wylaczone,{dziala,wieslaw,polityka:tozsamosc?.polityka??null})
  // Studio OS mówi platformie, co obejmuje karnet, a tożsamości, jakie lokalizacje i stanowiska ma obiekt. Dziennik wizyt wskazuje jedno i drugie,
  // więc ten port działa także wtedy, gdy ekrany Studio OS są wyłączone.
  if(uslugi.studioOs)tozsamosc?.podlaczObiekt?.(uslugi.studioOs.struktura)
  // Inteligentna siłownia: nowe rodzaje danych czekają na danych zmyślonych, aż opisze je polityka prywatności (moduly.mjs, zapowiedz).
  uslugi.studioOs?.pomocnik(moduly.dziala('czeslaw-rozmowa'))
  uslugi.studioOs?.otworzSilownie(!!tozsamosc&&!moduly.polecenie('studioOs:silownia'))
  if(uslugi.terminy?.okresy)tozsamosc?.podlaczRelacje?.(uslugi.terminy.okresy)
  const surowa=platforma(tozsamosc?tozsamosc.dane(bazaSerii?.migawka?.wizyty):dane,Date.now,archiwum,bazaSerii,uslugi.korekty,uslugi.wyniki,uslugi.importy?.odczyt,tozsamosc?.zakresyTrenera,uslugi.terminy?.siatka,tozsamosc&&uslugi.studioOs?.pokrycie||undefined,tozsamosc&&uslugi.studioOs?.oddajStanowiska||undefined,uslugi.zasady)
  // Dane usuniętych osób znikają dopiero, gdy ulica potrafi zachować ich wkład, także przy starcie po przerwanym usuwaniu.
  if(ulica&&tozsamosc)tozsamosc.wstrzymajCzyszczenie()
  const p=tozsamosc?tozsamosc.oslona(surowa):surowa
  // Samo One działa bez checkoutu Heritage. Gdy host podaje bazę, brak adaptera zatrzymuje start.
  const pliki=new Map(podstawowe)
  if(bazaHeritage)dodajHeritage(pliki)
  // Ochrona niezapisanego biegu należy do produktu. Powstała w kanale laboratoryjnym, więc na prawdziwym serwerze jej nie było.
  if(tozsamosc?.beta)pliki.set('/szkic.mjs','alpha/mobile/szkic.mjs')
  if(tozsamosc&&uslugi.studioOs)for(const [adres,f] of EKRANY)pliki.set(adres,f)
  if(uslugi.telefon)pliki.set('/powiadomienia-sw.js','powiadomienia-sw.js')
  if(organizator&&!bazaHeritage)throw Error('Wymagany moduł Heritage')
  const {dziennikOne}=bazaHeritage?wymagany('./heritage/one.mjs'):{}
  const {punkty}=bazaHeritage?wymagany('./heritage/pojedynek.mjs'):{}
  const {most}=bazaHeritage?wymagany('./heritage/most.mjs'):{}
  const {portOne}=bazaHeritage&&tozsamosc?wymagany('./port-heritage.mjs'):{}
  // Rodzaj biegu dla odznak: ten sam, który zawodnik widzi w dzienniku.
  const rodzaje=tozsamosc&&uslugi.plan?s=>uslugi.plan.rodzajeBiegow(p,s):undefined
  const kontrola=bazaHeritage&&dziennikOne(bazaHeritage,p,Date.now,rodzaje)
  const probaUlic=!!(organizator?.udzial&&tozsamosc?.demo&&tozsamosc.laboratorium)
  // Ulica Miasta Dobra liczona z dzienników One: wyłącznie laboratorium, gdy gospodarz poda jej opis (moduly.mjs, miasto-ulica).
  // Losowy identyfikator uruchomienia, niezależny od użytkownika i sesji.
  const profilDnia=director&&tozsamosc?.laboratorium&&bazaHeritage?globalThis.crypto.randomUUID():null
  if(profilDnia)pliki.set('/mowa.mjs','mowa.mjs')
  const zywaUlica=ulica&&bazaHeritage&&tozsamosc?.laboratorium&&!moduly.polecenie('udzialUlica')?(Array.isArray(ulica.opis.siec)
    ?wymagany('./miasto/siec.mjs').dzielnice(bazaHeritage,{p,rodzaje,zglos:e=>diagnostyka?.zglos(e,{typ:'udzialUlica'}),...ulica})
    :wymagany('./heritage/ulica-one.mjs').ulicaOne(bazaHeritage,{p,rodzaje,ulica:ulica.opis,znak:ulica.znak,zglos:e=>diagnostyka?.zglos(e,{typ:'udzialUlica'})})):null
  if(zywaUlica?.identity)pliki.set('/miasto/identity.css','miasto/identity.css')
  if(zywaUlica?.soul)pliki.set('/miasto/soul.css','miasto/soul.css')
  if(zywaUlica?.siec)pliki.set('/miasto/sieci.css','miasto/sieci.css')
  if(ulica&&tozsamosc)tozsamosc.podlaczOdejscie(konto=>zywaUlica?.przedUsunieciem(konto))
  // Wyprawy, drużyny i Arena World: wyłącznie laboratorium (moduly.mjs). Poza nim nie powstają nawet tabele.
  const atlas=bazaHeritage&&(!tozsamosc||tozsamosc.laboratorium)&&!moduly.polecenie('atlas')
  function archiwumWorld(s){
    const t=Date.now()
    const {sezon}=wymagany('./heritage/sezony.mjs')
    const {aktywnosci}=wymagany('./heritage/reguly.mjs')
    return wymagany('./szlaki.mjs').szlakiOne(bazaHeritage,()=>{
      const m=kontrola.odczyt(s)
      const poziom=sezon(aktywnosci(m.zmiany,t),t,'').poziom
      m.sprawdzAktualnosc()
      return poziom
    })
  }
  const wyprawy=atlas?wymagany('./szlaki.mjs').szlakiOne(bazaHeritage):null
  const arenaWorld=atlas?wymagany('./arena.mjs').arena(id=>p.kontekst(id)):null
  // Rzeczywisty port zatwierdzania FIT z One. Ze wspólną tożsamością pyta też o dopuszczenie w Genesis.
  const portOneFit=uslugi.importy?.port(p),portFit=portOneFit&&tozsamosc?tozsamosc.importFit(p,portOneFit):portOneFit
  // Convergence: jeden stan przeczytania zdarzeń w tabeli One, wspólny dla Heritage i Genesis.
  const portSkrzynki=bazaHeritage&&tozsamosc?portOne(bazaHeritage):null
  // Historia z BiegaMy.run: port zawodów i akcji dla Heritage oraz ekran osoby. Bez przejścia jest pusta i niczego nie zmienia.
  const historia=tozsamosc&&bazaHeritage?uslugi.dawne?.({p,poZapisie:k=>heritage.uniewaznij(k),poImporcie:async k=>{
    const s=p.otworz(k.konto,k.org,'zawodnik')
    try{await wyciszSkrzynke(heritage,{id:s,rewizja:p.kontekst(s).rewizja},{tylko:SPORTOWE})}finally{p.zamknij(s)}
  }})??null:null
  // Akcje przeniesione z BiegaMy.run i żywa ulica to jeden odczyt. Z przeniesionych zostaje historia, licznik ma tylko ulica.
  const akcje=historia||zywaUlica?async k=>{
    const dawne=await historia?.akcje(k)??null,teraz=zywaUlica?.akcje(k)??null
    return dawne&&teraz?{...dawne,bezUlicy:undefined,...teraz}:teraz??dawne
  }:null
  const heritage=bazaHeritage&&most(bazaHeritage,p,Date.now,async s=>(await uslugi.medale(p,s,{})).zmiany,{organizator,...(portFit?{import:portFit}:{}),...(historia?{starty:historia.starty}:{}),...(akcje?{akcje}:{}),...(rodzaje?{rodzaje}:{}),pojedynek:(s,d,t)=>p.wynikiPojedynku(s,d,t,punkty,kontrola.sprawdzWynik),...(portSkrzynki?{one:portSkrzynki}:{}),fakty:s=>uslugi.faktyOdznak?.(p,s),rowery:s=>uslugi.jazdy?.(p,s)})
  if(heritage)tozsamosc?.podlaczNazwe?.(heritage.nazwaKonta)
  if(bazaHeritage&&tozsamosc)uslugi.rozmowyOsob.polacz(wymagany('./heritage/znajomi.mjs').znajomi(bazaHeritage))
  // Próba kontraktu w Convergence, do przyjęcia przez właściciela One. Adapter zegarka działa za tą samą osłoną co reszta.
  const zegarek=tozsamosc?uslugi.zegarek?.({p,poZapisie:k=>heritage?.uniewaznij(k)})??null:null
  // Biegi z aplikacji pomiaru na telefonie. Bez adaptera tej drogi nie ma.
  const biegi=tozsamosc?uslugi.biegZTelefonu?.({p,poZapisie:k=>heritage?.uniewaznij(k)})??null:null
  // Wiesław: tylko w laboratoryjnym One. Czyta i proponuje wyłącznie poleceniami tego serwera, sesją pytającego (czeslaw-most.mjs).
  // Jest opcjonalny: bez „wieslaw: true” jego pliki w ogóle się nie ładują, a gdy nie wstanie, One działa dalej bez niego.
  let czeslaw=null
  if(tozsamosc?.laboratorium&&moduly.dziala('czeslaw-rozmowa'))try{czeslaw=wymagany('./czeslaw-most.mjs').mostCzeslawa(uslugi,{paraOne,rekomendacje:moduly.dziala('wieslaw-rekomendacje')})}
  catch(e){diagnostyka?.zglos(e,{praca:'start Wiesława'})}
  // Przeterminowane rozmowy, propozycje i sprawy zdrowotne znikają także wtedy, gdy nikt z serwera nie korzysta, a Wiesław jest wyłączony albo padł.
  const sprzataj=()=>{
    try{if(czeslaw)return czeslaw.sprzataj()}catch(e){diagnostyka?.zglos(e,{praca:'pamięć Wiesława'})}
    try{return uslugi.sprzatajPamiec?.()}catch(e){diagnostyka?.zglos(e,{praca:'pamięć Wiesława'})}
  }
  const sprzatanieCzeslawa=tozsamosc?setInterval(sprzataj,3600000):null
  sprzatanieCzeslawa?.unref()
  async function zdarzeniaSkrzynki(sesja,uchwyt,nr){
    const k=p.kontekst(sesja)
    let lista=[],wstrzymane=false
    if(heritage&&k.rola==='zawodnik'){
      try{lista=(await heritage(uchwyt,{typ:'skrzynka'})).map(({nowa,...z})=>z)}
      catch(e){
        if(e.kod!==409)throw e
        wstrzymane=true
      }
    }
    lista=lista.concat(tozsamosc.powiadomienia(k.konto,k.org))
    const aktualna=()=>{if(p.kontekst(sesja).rewizja!==uchwyt.rewizja)throw Object.assign(Error(),{kod:409})}
    return {zdarzenia:portSkrzynki.skrzynka({org:k.org,konto:k.konto},lista,nr,aktualna),wstrzymane}
  }
  const strony=new Map(tozsamosc?[['/genesis','convergence/centrum.html'],['/genesis.mjs','convergence/centrum.mjs'],['/genesis.css','convergence/centrum.css'],['/logowanie.mjs','convergence/logowanie.mjs'],['/mfa.mjs','../js/mfa.mjs'],['/odnawianie.mjs','convergence/odnawianie.mjs'],['/historia.mjs','convergence/widok-historii.mjs'],['/zegarek','convergence/powrot.html'],['/powrot.mjs','convergence/powrot.mjs'],['/komputer.mjs','prywatne/ekran.mjs'],...(tozsamosc.beta==='Prywatny serwer'?[['/na-serwerze.mjs','prywatne/na-serwerze.mjs'],['/wieslaw-sport.mjs','prywatne/wieslaw-sport.mjs'],['/wieslaw-sport.css','prywatne/wieslaw-sport.css'],...['tempo','okresy','jezyk','lokalne','rozpoznanie'].map(n=>['/czeslaw/'+n+'.mjs','czeslaw/'+n+'.mjs'])]:[])]:[])
  // Wygląd Wiesława: sprawdzona paczka z czeslaw/alive/ albo dotychczasowy rysunek. BM_POSTAC to podgląd wyglądu, o którym jeszcze nikt nie zdecydował,
  // i działa wyłącznie w laboratorium. Portret z paczki zastępuje też stały obrazek, żeby na żadnym ekranie nie została druga twarz.
  const wyglad=process.env.BM_POSTAC&&(!tozsamosc||tozsamosc.laboratorium)?paczkaPostaci(process.env.BM_POSTAC,{proba:true}):paczkaPostaci()
  const PORTRETY=['/media/czeslaw.webp','/world/wieslaw.webp']
  // Strony publiczne czyta się bez konta i bez skryptów. Gospodarz podaje adres serwisu i to, czy wolno go indeksować.
  const publicznie=tozsamosc?.publiczne??publiczne({podglad:!tozsamosc||tozsamosc.laboratorium,zasady:tozsamosc?.dokumenty??null})
  // Numer wydania liczy się z tego, co serwer wysyła przeglądarce. Po nim strona otwarta przed aktualizacją pozna, że jest starsza.
  const tresc=f=>{try{return readFileSync(new URL(f,import.meta.url))}catch{return ''}}
  const kanal=profilDnia&&process.env.BM_ONE_ALPHA
  const skan=kanal&&process.env.BM_OCR_LAB!=='0'&&wymagany('./skan/serwer.mjs')
  tozsamosc?.aplikacja?.przygotuj({alpha:!!kanal,tresci:()=>[moduly.zamkniete.join('|'),wyglad.wydanie??'',...[...new Set(['odznaki.mjs',...pliki.values(),...strony.values()])].sort().map(tresc),...publicznie.arkusze(),...(skan?skan.tresci():[])],powiadomienia:uslugi.telefon?tresc('powiadomienia-sw.js').toString():''})
  const telefon=kanal&&wymagany('./alpha/mobile/serwer.mjs').mobilne(kanal,{pliki:new Map([...pliki,...strony]),skladnik,moduly,tresc,publicznie,app:tozsamosc.aplikacja,katalog:wymagany('./odznaki.mjs').katalog})
  // Głos z tego komputera ładuje się dopiero, gdy ktoś o niego zapyta. One działa bez niego.
  let glosnik=null
  const piper=(q,odczyt)=>(glosnik??=wymagany('./piper.mjs').adapter(process.env.BM_PIPER))(q,odczyt)
  // Jedna kontrola uprawnień na sesję. Numer karty służy wyłącznie do zastąpienia jej własnego żądania.
  const czuwanie=new Map(),raporty=kolejkaRaportow()
  function obserwuj(id,wersja,res,karta=''){
    const k=p.kontekst(id)
    if(typeof karta!=='string'||(karta!==''&&!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(karta)))return res.writeHead(400).end()
    if(k.rewizja!==wersja)return res.end('true')
    const karty=czuwanie.get(id)??new Map()
    karty.get(karta)?.zakoncz(false)
    if(karty.size>=4)return res.writeHead(429).end()
    function zakoncz(zmiana){
      if(karty.get(karta)?.zakoncz!==zakoncz)return
      karty.delete(karta)
      if(!karty.size)czuwanie.delete(id)
      clearTimeout(timer)
      if(!res.destroyed)res.end(JSON.stringify(zmiana))
    }
    const timer=setTimeout(()=>{
      sprawdz(id,karty)
      zakoncz(false)
    },Math.max(1,Math.min(25000,k.wygasa-Date.now())))
    karty.set(karta,{wersja,zakoncz})
    czuwanie.set(id,karty)
    res.once('close',()=>zakoncz(false))
    res.flushHeaders()
  }
  function sprawdz(id,karty){
    let rewizja
    try{rewizja=p.kontekst(id).rewizja}
    catch{for(const k of karty.values())k.zakoncz(true);return}
    for(const k of karty.values())if(k.wersja!==rewizja)k.zakoncz(true)
  }
  async function obsluz(req,res){
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',heritage?"default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'":"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
    const host='127.0.0.1:'+req.socket.localPort
    if(req.headers.host!==host) return res.writeHead(403).end()
    if(skan&&req.url.startsWith('/ocr-lab/'))return skan.zasob(req,res)
    if(telefon&&telefon.obsluz(req,res))return
    if(organizator&&req.method==='GET'&&/^\/wydarzenia\/[a-z0-9_-]{1,48}$/.test(req.url)){
      try{
        const html=organizator.strona(req.url.split('/')[2])
        if(html)return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Referrer-Policy':'no-referrer'}).end(html)
      }catch(e){diagnostyka?.zglos(e,{praca:'strona publiczna'})}
      return res.writeHead(404).end()
    }
    if(req.method==='GET'&&req.url==='/katalog.js'){
      res.setHeader('Content-Type','text/javascript;charset=utf-8')
      try{
        const {katalog}=await import('./odznaki.mjs')
        res.end(katalog+'\nexport {BADGES as odznaki}\n')
      }catch(e){
        diagnostyka?.zglos(e,{praca:'plik strony',kod:503})
        res.writeHead(503).end()
      }
      return
    }
    if(req.method==='GET'&&/^\/assets\/(?:ui\/odznaki|odznaki(?:\/male)?)\/[a-zA-Z0-9_-]+\.webp$/.test(req.url)){
      try{
        const obraz=readFileSync(new URL('..'+req.url,import.meta.url))
        res.writeHead(200,{'Content-Type':'image/webp'}).end(obraz)
      }catch{res.writeHead(404).end()}
      return
    }
    try{if(odbior(req,res))return}
    catch(e){
      diagnostyka?.zglos(e,{praca:'plik strony',kod:503})
      return res.writeHead(503).end()
    }
    if(moduly.adres(req.url.split('?')[0]))return res.writeHead(503).end('Moduł niedopuszczony.')
    if(['GET','HEAD'].includes(req.method)&&req.url.startsWith('/czeslaw/alive/')){
      const [nazwa,pytanie='']=req.url.slice(15).split('?'),x=wyglad.plik(nazwa)
      if(!x)return res.writeHead(404).end()
      if(pytanie==='v='+wyglad.wydanie)res.setHeader('Cache-Control','public, max-age=31536000, immutable')
      return res.writeHead(200,{'Content-Type':x.typ}).end(x.dane)
    }
    if(wyglad.jest&&['GET','HEAD'].includes(req.method)&&PORTRETY.includes(req.url)){
      if(req.url.startsWith('/world/')&&req.headers.origin==='null')res.setHeader('Access-Control-Allow-Origin','null')
      return res.writeHead(200,{'Content-Type':'image/webp'}).end(wyglad.spoczynek())
    }
    if(skladnik(req,res,{pomocnik:moduly.dziala('czeslaw-rozmowa')}))return
    // Instalacja na telefonie: manifest i ikony.
    const zPwa=req.method==='GET'&&tozsamosc?.aplikacja?.plik(req.url)
    if(zPwa)return res.writeHead(200,{'Content-Type':zPwa.typ}).end(zPwa.tresc)
    if(req.method==='GET'&&tozsamosc&&req.url===ADRES)return res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'}).end(ograniczenia())
    // Powrót z intervals.icu niesie kod w adresie. Strona sama go z niego usuwa.
    const strona=req.url.startsWith('/zegarek?')?'/zegarek':req.url
    if(req.method==='GET'&&strony.has(strona)){
      const f=strony.get(strona)
      const typ={html:'text/html;charset=utf-8',mjs:'text/javascript;charset=utf-8',css:'text/css;charset=utf-8'}[f.split('.').at(-1)]
      const wydawcy=tozsamosc.wydawcy()
      // Kod QR drugiego składnika jest obrazem wpisanym w adres. Bez tego zezwolenia w jego miejscu stało puste pole.
      // Kod do aplikacji w telefonie to obraz w danych strony. Reguła o obrazach ma być w nagłówku raz, bo drugą przeglądarka pomija.
      const zasady=res.getHeader('Content-Security-Policy')
      if(wydawcy.length)res.setHeader('Content-Security-Policy',zasady+(/img-src/.test(zasady)?'':"; img-src 'self' data:")+"; connect-src 'self' "+wydawcy.join(' '))
      try{
        const tresc=readFileSync(new URL(f,import.meta.url))
        if(telefon&&strona==='/genesis'){
          const html=telefon.strona(tozsamosc.aplikacja.strona(tresc))
          return res.writeHead(200,{'Content-Type':typ}).end(skan?skan.znacznik(html):html)
        }
        return res.writeHead(200,{'Content-Type':typ}).end(f.endsWith('.html')&&tozsamosc.aplikacja?tozsamosc.aplikacja.strona(tresc):tresc)
      }
      catch(e){
        diagnostyka?.zglos(e,{praca:'plik strony',kod:503})
        return res.writeHead(503).end()
      }
    }
    // Dawny adres strony trenera prowadzi do obecnego.
    if(req.method==='GET'&&req.url==='/czeslaw')return res.writeHead(301,{Location:'/wieslaw'}).end()
    const publiczna=req.method==='GET'&&publicznie.plik(req.url)
    if(publiczna)return res.writeHead(200,{'Content-Type':publiczna.typ,...(publiczna.trwale?{'Cache-Control':'public, max-age=86400'}:{})}).end(publiczna.tresc)
    if(req.method==='GET'&&pliki.has(req.url)){
      const f=pliki.get(req.url)
      const typ={html:'text/html',mjs:'text/javascript',css:'text/css',png:'image/png',webp:'image/webp',ttf:'font/ttf'}[f.split('.').at(-1)]
      try{
        const plik=readFileSync(new URL(f,import.meta.url))
        let wynik=heritage&&f==='index.html'?plik.toString().replace('<html lang="pl">','<html lang="pl" data-heritage>'):plik
        if(tozsamosc&&uslugi.plan&&f==='index.html')wynik=wynik.toString().replace('<html lang="pl"','<html lang="pl" data-teczka')
        if(profilDnia&&f==='index.html')wynik=wynik.replace('<html lang="pl"','<html lang="pl" data-director="'+profilDnia+'"')
        if(zywaUlica?.identity&&f==='index.html')wynik=wynik.replace('<html lang="pl"','<html lang="pl" data-identity').replace('<header>', '<link rel="stylesheet" href="/miasto/identity.css"><header>')
        if(zywaUlica?.soul&&f==='index.html')wynik=wynik.replace('<html lang="pl"','<html lang="pl" data-soul="'+new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(Date.now())+'"').replace('<header>', '<link rel="stylesheet" href="/miasto/soul.css"><header>')
        if(zywaUlica?.siec&&f==='index.html')wynik=wynik.replace('<html lang="pl"','<html lang="pl" data-ulice').replace('<header>', '<link rel="stylesheet" href="/miasto/sieci.css"><header>')
        if(moduly.zamkniete.length&&f==='index.html')wynik=wynik.toString().replace('<html lang="pl"','<html lang="pl" data-zamkniete="'+moduly.zamkniete.join('|')+'"')
        if(czeslaw&&!moduly.zamkniete.includes('Wiesław')&&f==='index.html')wynik=wynik.toString().replace('<html lang="pl"','<html lang="pl" data-czeslaw'+(process.env.BM_WIESLAW_WARSZTAT==='1'?' data-warsztat':''))
        if(tozsamosc&&!moduly.zamkniete.includes('Studio OS')&&f==='index.html')wynik=wynik.toString().replace('<html lang="pl"','<html lang="pl" data-studio-os')
        if(wyglad.jest&&(f==='index.html'||f.endsWith('/stanowisko.html')))wynik=wynik.toString().replace('<html lang="pl"','<html lang="pl" data-postac="'+wyglad.wydanie+'"'+(wyglad.opis.full?' data-postac-pelna':''))
        if(biegi&&f==='index.html')wynik=wynik.toString().replace('<html lang="pl"','<html lang="pl" data-bieg-telefon')
        if(atlas&&f==='index.html')wynik=wynik.toString().replace('<html lang="pl"','<html lang="pl" data-atlas')
        if(tozsamosc?.beta&&f==='index.html')wynik=(tozsamosc.aplikacja?.strona(wynik)??wynik).toString().replace('<html lang="pl"','<html lang="pl" data-beta'+(tozsamosc.dom?' data-dom':''))
          .replace(' • Panel testowy</title>','</title>').replace('<span>Dane testowe</span>','<span>'+tozsamosc.beta+'</span>')
        // Przy logowaniu kontem BiegaMy.run (i na połączonym telefonie) otwarta strona One przedłuża sesję osoby, a po przeładowaniu wraca do niej sama.
        // Zgody, zegarek, zaproszenia i usunięcie konta są na stronie konta, więc z każdego ekranu One prowadzi tam link.
        const wydawcy=f==='index.html'&&tozsamosc?.wydawcy()||[]
        if(f==='index.html'&&tozsamosc?.stronaKonta()){
          wynik=wynik.toString().replace('<script type="module" src="/panel.mjs">','<script type="module" src="/odnawianie.mjs"></script>\n$&')
            .replace('</nav></header>','</nav><a href="/genesis#konto">Moje konto</a></header>')
          if(wydawcy.length)res.setHeader('Content-Security-Policy',res.getHeader('Content-Security-Policy')+"; connect-src 'self' "+wydawcy.join(' '))
        }
        if(telefon&&f==='index.html')wynik=telefon.strona(wynik)
        if(skan&&f==='index.html')wynik=skan.znacznik(wynik)
        return res.writeHead(200,{'Content-Type':typ}).end(wynik)
      }
      catch(e){
        diagnostyka?.zglos(e,{praca:'plik strony'})
        return res.destroy()
      }
    }
    // Powiadomienie od intervals.icu przychodzi z serwera, bez strony i bez sesji. Uwierzytelnia je sekret w treści.
    if(zegarek&&req.method==='POST'&&req.url==='/v1/zegarek'){
      res.setHeader('Content-Type','application/json')
      try{
        let tresc=''
        req.setEncoding('utf8')
        try{for await(const fragment of req){
          tresc+=fragment
          if(tresc.length>1000000)return res.writeHead(413).end('{}')
        }}catch{return res.destroy()}
        let q
        try{q=JSON.parse(tresc)}catch{return res.writeHead(400).end('{}')}
        return res.end(JSON.stringify(zegarek.powiadomienie(q)))
      }catch(e){
        const kod=kodOdpowiedzi(e)
        diagnostyka?.zglos(e,{praca:'powiadomienie zegarka',kod})
        return res.writeHead(kod).end('{}')
      }
    }
    // Telefon z aplikacją pomiaru nie ma strony ani sesji. Uwierzytelnia go własny klucz z łączenia kodem.
    if(biegi&&req.method==='POST'&&req.url==='/v1/bieg-z-telefonu'){
      res.setHeader('Content-Type','application/json')
      if(req.headers.origin!==undefined||req.headers['content-type']!=='application/json')return res.writeHead(403).end('{}')
      try{
        let tresc=''
        req.setEncoding('utf8')
        try{for await(const fragment of req){
          tresc+=fragment
          if(tresc.length>LIMIT_BIEGU)return res.writeHead(413).end('{}')
        }}catch{return res.destroy()}
        let q
        try{q=JSON.parse(tresc)}catch{return res.writeHead(400).end('{}')}
        return res.end(JSON.stringify(biegi.zTelefonu(req.headers.authorization,q)))
      }catch(e){
        const kod=e.kod===426?426:kodOdpowiedzi(e)
        diagnostyka?.zglos(e,{praca:'bieg z telefonu',kod})
        return res.writeHead(kod).end(JSON.stringify(kod<500&&Number.isInteger(e.kod)?{v:1,opis:e.message}:{v:1}))
      }
    }
    if(req.method!=='POST'||(req.url!=='/v1'&&(!heritage||req.url!=='/v1/foto'))||req.headers.origin!=='http://'+host||
       req.headers['content-type']!=='application/json') return res.writeHead(403).end()
    res.setHeader('Content-Type','application/json')
    // Do dziennika błędów idą tylko nazwa polecenia i rodzaj błędu (diagnostyka.mjs), nigdy treść żądania.
    let polecenie={},zwolnij=raporty.zwykle()
    try{
      let tekst='',zadanie
      req.setEncoding('utf8')
      // Żądanie urwane po stronie telefonu to nie jest błąd serwera.
      try{for await(const fragment of req){
        tekst+=fragment
        if(tekst.length>(req.url==='/v1/foto'?1400000:4096)) return res.writeHead(413).end()
      }}catch{return res.destroy()}
      try{zadanie=JSON.parse(tekst)}catch{}
      if(!zadanie||typeof zadanie!=='object'||zadanie.q===null||!['object','undefined'].includes(typeof zadanie.q))return res.writeHead(400).end('{}')
      const {typ,q={},sesja,rewizja,karta}=zadanie
      polecenie={typ:q.q?'genesis':typ,podtyp:q.q?.typ??q.typ}
      // Zanim cokolwiek zostanie odczytane albo wydane w kopii danych: przeterminowana pamięć Wiesława jest kasowana.
      if(tozsamosc)sprzataj()
      if(req.url==='/v1/foto'&&(typ!=='heritage'||q?.typ!=='dodajFoto')&&typ!=='wyslijZdjecie'&&!(typ==='studioOs'&&DUZE.includes(q?.typ)))return res.writeHead(400).end('{}')
      if(typ==='obserwuj')return obserwuj(sesja,rewizja,res,karta)
      if(moduly.polecenie(typ)||!czeslaw&&String(typ).startsWith('czeslaw'))return res.writeHead(503).end('{}')
      // Raport grupy czeka na swoją kolej. Najpierw sama sesja, żeby nikt bez dostępu nie zajął miejsca, a po odczekaniu wszystkie bramki od nowa,
      // bo zgoda i rola mogły się w tym czasie zmienić.
      if(CIEZKIE.has(typ)){
        p.kontekst(sesja)
        zwolnij()
        zwolnij=await raporty.wejdz(()=>res.destroyed)??(()=>{})
        if(res.destroyed)return
      }
      // Wysłany przed cofnięciem dostęp nie odżywa po kolejnej zgodzie.
      if(czeslaw?.typy.includes(typ)||uslugi.trener&&Object.hasOwn(uslugi.trener,typ)||['tydzienPlanu','wlasnyTrening','decyzjaWlasna','przesunTrening','wykonanieTreningu','raportTreningow','zapiszAktywnosc','przyjmijZZegarka','wycofajAktywnosc','rodzajBiegu','treningi','ocenaTreningu','odpowiedzTreningu','odczytTreningu','zapiszReczny','zapiszGpx','czekaj','nieCzekaj','rejestrFit','importFit','sygnaly','otworzUwage','uwagaBiegu','ocenaBiegu','pomiar','pomiary','odcinek','treningWizyty','grupaBiegow','kopiujBiegi','cofnijKopie','historiaBiegow','odczytBiegow','decyzjaBiegu','zlecBieg','zapiszMnie','wypiszMnie','ocenaSerii','sezon','raportSerii','raportBiegu','koryguj','heritage','podgladFit','rozstrzygnijFit','decyzjePlanu','historiaSerii','komentuj','wiadomosc','przeczytano','skrzynka','powiadomienia','studioOs','mojKalendarz'].includes(typ)||(typ==='zgoda'&&q.tak===true)){
        if(p.kontekst(sesja).rewizja!==rewizja)return res.writeHead(409).end('{}')
      }
      let wynik
      if(typ==='wyslijZdjecie'&&req.url!=='/v1/foto')return res.writeHead(400).end('{}')
      const uchwyt={id:sesja,rewizja}
      tozsamosc?.wygaszanie?.bramka(typ)
      tozsamosc?.brama(p,sesja,typ,q)
      if(typ==='genesis'&&tozsamosc)wynik=tozsamosc.polecenie(p,sesja,q)
      else if(czeslaw?.typy.includes(typ))wynik=await czeslaw.polecenie(typ,{id:sesja,rewizja,adres:'http://'+host},q)
      else if(tozsamosc&&uslugi.studioOs&&(typ==='studioOs'||typ==='urzadzenie')){
        // Urządzenie w obiekcie nie ma sesji osoby. Uwierzytelnia je własny żeton z parowania.
        try{wynik=typ==='studioOs'?uslugi.studioOs.polecenie(p,sesja,q):uslugi.studioOs.urzadzenie(p,q)}
        catch(e){
          if(!(e.kod<500))throw e
          return res.writeHead(e.kod).end(JSON.stringify({opis:e.message}))
        }
      }
      else if(typ==='udzialUlica'&&(zywaUlica||probaUlic))wynik=(zywaUlica??organizator).udzial(uchwyt,q)
      else if(typ==='arena'&&arenaWorld)wynik=arenaWorld(uchwyt,q)
      else if(typ==='atlas'&&atlas){
        const k=p.kontekst(sesja)
        if(k.rola!=='zawodnik')return res.writeHead(403).end('{}')
        if(k.rewizja!==rewizja)return res.writeHead(409).end('{}')
        wynik=(q.op==='klub'?archiwumWorld(uchwyt):wyprawy)(k,q)
      }
      else if(typ==='zdarzenia'&&portSkrzynki){
        // Skrzynka zdarzeń dostawców należy do One i nie zależy od rozmowy z trenerem.
        const klucze=Object.keys(q)
        if(klucze.length>1||klucze.some(k=>k!=='nr')||(q.nr!==undefined&&typeof q.nr!=='string'))return res.writeHead(400).end('{}')
        wynik=await zdarzeniaSkrzynki(sesja,uchwyt,q.nr)
      }
      else if(typ==='zegarek'&&tozsamosc){
        p.kontekst(sesja)
        wynik=zegarek?await zegarek.polecenie(sesja,rewizja,q):{wlaczone:false}
      }
      else if(typ==='telefonBiegu'&&tozsamosc){
        p.kontekst(sesja)
        wynik=biegi?biegi.polecenie(sesja,rewizja,q):{wlaczone:false}
      }
      else if(typ==='dawne'&&tozsamosc){
        p.kontekst(sesja)
        wynik=historia?await historia.polecenie(sesja,rewizja,q):{jest:false}
      }
      else if(typ==='wygaszanie'&&tozsamosc?.wygaszanie){
        p.kontekst(sesja)
        wynik=tozsamosc.wygaszanie.raport()
      }
      else if(typ==='heritage'&&heritage){
        wynik=await heritage(uchwyt,q)
        if(p.kontekst(sesja).rewizja!==rewizja)return res.writeHead(409).end('{}')
      }
      else if(typ==='glos'){
        const odczyt=()=>{
          if(p.kontekst(sesja).rewizja!==rewizja)throw Object.assign(Error(),{kod:409})
          return uslugi.wykonaj(p,sesja,'odcinek',{})
        }
        const sprawdz=()=>{
          const k=p.kontekst(sesja)
          if(k.rewizja!==rewizja||!['wlasciciel','zawodnik'].includes(k.rola))throw Object.assign(Error(),{kod:403})
        }
        sprawdz()
        wynik=await piper(q,odczyt)
        sprawdz()
      }
      // Poza laboratorium wchodzi się wyłącznie kontem, przez stronę /genesis.
      else if(typ==='czyKod')wynik=tozsamosc?.wejscieKontem||!!bilety
      // Convergence: wejście przez dostawcę uwierzytelnienia, bez sesji One.
      else if(typ==='wejscie'&&tozsamosc){
        await tozsamosc.przedWejsciem(q)
        wynik=tozsamosc.wejscie(p,q)
      }
      // Kod operatora jest wyłącznie laboratoryjny. Tryb docelowy go nie przyjmuje.
      else if(typ==='demo'&&tozsamosc?.wejscieKontem)return res.writeHead(403).end('{}')
      // Lista kont jest wewnętrzna. Podgląd wywołuje wyłącznie klub.koryguj.
      else if(typ==='konta'||typ==='podgladKorekty')return res.writeHead(403).end('{}')
      else if(typ==='demo'){
        const konto=nazwaKonta(q?.konto)
        if(bilety&&!bilety.sprawdz(konto,q?.kod))return res.writeHead(401).end('{}')
        const k=p.dostepne().find(x=>x.id===konto)
        if(!k) return res.writeHead(403).end()
        const {org,rola}=k
        if(sesja) p.zamknij(sesja)
        wynik=p.otworz(k.id,org,rola)
      }else if(typ==='zmien') wynik=p.przelacz(sesja,q.org,q.rola)
      else if(typ==='wyjdz') {p.zamknij(sesja);wynik=true}
      else if(typ==='kluczSzkicu'){
        if(!tozsamosc)throw Object.assign(Error('Brak dostępu'),{kod:403})
        res.setHeader('Cache-Control','private, no-store')
        const k=p.kontekst(sesja)
        wynik=wymagany('./alpha/mobile/klucz.mjs').kluczSzkicu(k,rewizja,sekretSzkicow)
      }
      else if(typ==='kontekst'){wynik=p.kontekst(sesja);if(tozsamosc?.dom)wynik={...wynik,nazwa:tozsamosc.nazwaKonta(wynik.konto)}}
      else if(typ==='wyzwania'){
        p.wykonaj(sesja,'wlasne')
        if(!q||Object.keys(q).length)return res.writeHead(400).end('{}')
        const {wyzwania}=await import('./odznaki.mjs')
        p.wykonaj(sesja,'wlasne')
        wynik={wyzwania,celKm:12500,wynik:null}
      }
      else if(typ==='historiaBiegow'&&q.kalendarz===true){
        if(p.kontekst(sesja).rola!=='trener'||Object.keys(q).sort().join()!=='cel,kalendarz')return res.writeHead(403).end('{}')
        const podopieczny=p.wykonaj(sesja,'decyzjePlanu',{cel:q.cel}).nazwa
        wynik={podopieczny,biegi:uslugi.terminy.czytaj(p,sesja,q.cel)}
      }
      else if(typ==='historiaBiegow')wynik=uslugi.terminy.historiaBiegow(p,sesja,q)
      else if(typ==='odczytBiegow')wynik=uslugi.terminy.odczytano(p,sesja,q)
      else if(typ==='decyzjaBiegu')wynik=uslugi.terminy.decyzjaBiegu(p,sesja,q)
      else if(typ==='grupaBiegow')wynik=uslugi.terminy.grupa(p,sesja,q)
      else if(typ==='kopiujBiegi')wynik=uslugi.terminy.kopiuj(p,sesja,q)
      else if(typ==='cofnijKopie')wynik=uslugi.terminy.cofnij(p,sesja,q)
      else if(typ==='zapiszReczny'){
        if(!tozsamosc)return res.writeHead(403).end('{}')
        if(skan&&q?.zrodlo==='ocr'){
          const {zrodlo,...dane}=q
          wynik=uslugi.importy.reczny(p,sesja,dane,zrodlo)
        }else wynik=uslugi.importy.reczny(p,sesja,q)
      }
      else if(['treningi','ocenaTreningu','odpowiedzTreningu','odczytTreningu'].includes(typ)){
        if(!tozsamosc)return res.writeHead(403).end('{}')
        wynik=uslugi.rozmowy[typ](p,sesja,q)
        if(typ==='treningi'&&zegarek&&!Object.keys(q??{}).length){const n=zegarek.czeka(sesja);if(n)wynik={...wynik,zegarekCzeka:n}}
      }
      else if(['zapiszAktywnosc','przyjmijZZegarka','wycofajAktywnosc','rodzajBiegu'].includes(typ)){
        if(!tozsamosc)return res.writeHead(403).end('{}')
        wynik=uslugi.aktywnosci[typ](p,sesja,q)
      }
      else if(uslugi.trener&&Object.hasOwn(uslugi.trener,typ)){
        if(!tozsamosc)return res.writeHead(403).end('{}')
        wynik=await uslugi.trener[typ](p,sesja,q)
      }
      // Jeden kalendarz osoby, zawodnika i trenera: plan, starty, zajęcia, konsultacje, zawody i wydarzenia z miejsc, które je prowadzą.
      else if(typ==='mojKalendarz'){
        if(!tozsamosc)return res.writeHead(403).end('{}')
        const studio=uslugi.studioOs&&!moduly.polecenie('studioOs')?uslugi.studioOs.polecenie:null,akcja=zywaUlica&&ulica.opis
        wynik=kalendarzOsoby(p,sesja,q,{inne:(fn,role)=>p.wInnychOrganizacjach(sesja,fn,role),plan:uslugi.plan.tydzienPlanu,starty:uslugi.trener.mojeStarty,zawody:uslugi.trener.kalendarzZawodow,konsultacje:uslugi.konsultacje,studio,
          stanowiska:studio?(p,s)=>studio(p,s,{typ:'mojeStudio'}).rezerwacje:null,
          wydarzenia:(p,s)=>akcja&&p.kontekst(s).org===akcja.org?[{id:'miasto-'+akcja.id,nazwa:akcja.nazwa,od:akcja.okno.start,do:akcja.okno.koniec,gdzie:'Miasto Dobra'}]:[]})
      }
      else if(['tydzienPlanu','wlasnyTrening','decyzjaWlasna','przesunTrening','wykonanieTreningu','raportTreningow'].includes(typ)){
        if(!tozsamosc)return res.writeHead(403).end('{}')
        wynik=uslugi.plan[typ](p,sesja,q)
      }
      // Samo pytanie, czy zapis z pliku do dziennika jest tej osobie dostępny. Rozstrzyga ta sama bramka, która potem przyjmuje albo odrzuca zapis.
      else if(typ==='prawoImportu'){
        if(Object.keys(q??{}).length)return res.writeHead(400).end('{}')
        let zapis=!!tozsamosc&&typeof portFit?.prawo==='function'
        if(zapis)try{portFit.prawo(sesja)}catch(e){
          if(e.kod!==403)throw e
          zapis=false
        }
        wynik={zapis}
      }
      else if(typ==='zapiszGpx'){
        if(!tozsamosc||typeof portFit?.prawo!=='function')return res.writeHead(403).end('{}')
        portFit.prawo(sesja)
        if(['tcx','fit'].includes(q?.zrodlo)){
          const {zrodlo,...dane}=q
          wynik=uslugi.importy.gpx(p,sesja,dane,zrodlo)
        }else wynik=uslugi.importy.gpx(p,sesja,q)
      }
      else if(typ==='podgladFit')wynik=uslugi.importy.podglad(p,sesja,q)
      else if(typ==='rozstrzygnijFit'){
        // Rozstrzygnięcie kolizji też zapisuje dziennik. Synchroniczne, więc prawo nie zmieni się w trakcie.
        portFit.prawo?.(sesja)
        wynik=uslugi.importy.rozstrzygnij(p,sesja,q)
      }
      else if(typ==='heritage'&&q.typ==='zatwierdzImport'){
        const {typ:akcja,...ref}=q
        const {stan,dziennik}=portFit.zatwierdz(sesja,ref,()=>{
          if(p.kontekst(sesja).rewizja!==rewizja)throw Object.assign(Error(),{kod:409})
        })
        wynik={stan,dziennik}
      }
      else if(typ==='rejestrFit'||typ==='importFit'||typ==='sygnaly'||typ==='otworzUwage'||typ==='pomiar'||typ==='pomiary'||typ==='ocenaBiegu'||typ==='uwagaBiegu')wynik=uslugi.terminy[typ](p,sesja,q)
      else if(typ==='zlecBieg')wynik=uslugi.terminy.zapisz(p,sesja,q)
      else if(typ==='historiaSerii'){
        wynik=await uslugi.sesje(p,sesja,typ,q)
        if(p.kontekst(sesja).rewizja!==rewizja)return res.writeHead(409).end('{}')
        if(!Object.hasOwn(q,'przed')){
          const stan=uslugi.terminy.czytaj(p,sesja,q.cel)
          wynik.biegi=stan
          if(stan&&!q.cel)wynik.odczytBiegow=uslugi.terminy.powiadomienie(p,sesja)
          if(q.cel)wynik.podopieczny=p.wykonaj(sesja,'decyzjePlanu',{cel:q.cel}).nazwa
          wynik.importy=await podgladImportu(p,sesja,kalendarz??kalendarzBiegow(stan),q.cel)
          if(!kalendarz&&!q.cel&&stan&&tozsamosc){
            const wybory=uslugi.importy.wybory(p,sesja,stan)
            if(wybory.length)wynik.wybory=wybory
          }
          if(!kalendarz){
            const wiersze=realizacjaBiegow(stan,wynik.importy)
            wynik.realizacja=wiersze&&tozsamosc?uslugi.plan.realizacja(p,sesja,q.cel,wiersze):wiersze
          }
          if(uslugi.terminy.ostatniaWersja(p,sesja,q.cel)!==stan?.wersja)return res.writeHead(409).end('{}')
          // Próba kontraktu w Convergence, do przyjęcia przez właściciela One: plan otrzymany od poprzednich trenerów widzi tylko zawodnik.
          // Bieg z zatwierdzonym FIT jest historią wykonania, więc stoi osobno.
          if(!q.cel){
            const dawne=uslugi.terminy.dawne(p,sesja),bezFit=dawne.filter(w=>w.wykonano===undefined)
            const pusty={plan:[],odwolane:[],historia:[],starsze:null,nowsze:null,biegi:[]}
            if(bezFit.length)wynik.biegi={...(stan??pusty),plan:[...(stan??pusty).plan,...bezFit].sort((a,b)=>a.data<b.data?-1:Number(a.data>b.data))}
            wynik.dawneWykonane=dawne.filter(w=>w.wykonano!==undefined)
          }
        }
        if(p.kontekst(sesja).rewizja!==rewizja)return res.writeHead(409).end('{}')
      }
      else if(['ocenaSerii','sezon','komentuj','zapisSerii','ocenSerie'].includes(typ))wynik=await uslugi.sesje(p,sesja,typ,q)
      else if(typ==='koryguj'){
        if(q.operacja==='przypisz'&&(kalendarz||!tozsamosc))return res.writeHead(403).end('{}')
        wynik=await uslugi.koryguj(p,sesja,q)
      }
      else if(typ==='medale')wynik=await uslugi.medale(p,sesja,q)
      else if(typ==='symuluj'){
        const para=p.wykonaj(sesja,'paruj',q)
        wynik=p.polacz(para.kod)
      }else if(['odcinek','treningWizyty','dzien','generator','etykietaPorcji','kuchnia','tydzienPosilkow','posilkiDnia','posilek','porcja','probaAkcji','zamknijProbe','skrzynka','wiadomosc','powiadomienia','przeczytano','publikacja','wycofaj','tablica','wpisyGrupy','reakcja','wsparcie'].includes(typ)){
        try{wynik=uslugi.wykonaj(p,sesja,typ,q)}
        catch(e){
          // Zawodnik bez trenera albo bez zgody nie ma rozmowy, ale nadal ma własne zdarzenia.
          if(!(portSkrzynki&&typ==='skrzynka'&&e.kod===403&&p.kontekst(sesja).rola==='zawodnik'&&!Object.keys(q).length))throw e
          wynik={zdania:[],wiadomosci:[],rozmowa:false}
        }
        if(portSkrzynki&&['skrzynka','powiadomienia'].includes(typ)&&p.kontekst(sesja).rola==='zawodnik'){
          const z=await zdarzeniaSkrzynki(sesja,uchwyt)
          if(typ==='skrzynka')wynik.zdarzenia=z.zdarzenia
          else{
            const znajomi=uslugi.rozmowyOsob.noweOdZnajomych(p,sesja)
            wynik=uslugi.ustawienia.przefiltruj(p.kontekst(sesja),{...wynik,znajomi},z.zdarzenia)
          }
          if(z.wstrzymane)wynik.wstrzymane=true
          if(p.kontekst(sesja).rewizja!==rewizja)return res.writeHead(409).end('{}')
        }else if(heritage&&['skrzynka','powiadomienia'].includes(typ)&&p.kontekst(sesja).rola==='zawodnik'){
          try{
            const lista=await heritage(uchwyt,{typ:'skrzynka'})
            if(typ==='skrzynka')wynik.zdarzenia=lista
            else wynik.spolecznosc=lista.filter(w=>w.nowa).length
          }catch(e){
            if(e.kod!==409)throw e
            wynik.wstrzymane=true
          }
          if(p.kontekst(sesja).rewizja!==rewizja)return res.writeHead(409).end('{}')
        }
        if(typ==='odcinek')p.odcinekWKarcie(sesja,q.akcja==='profil'||(q.akcja==='zgoda'&&!q.tak))
      }else wynik=p.wykonaj(sesja,typ,q)
      // Każda zmiana dziennika One unieważnia zapisane sygnały sportowe. Dotyczy też decyzji FIT, celu tygodnia
      // i wycofania przypisania, które cofa wpis w tej samej transakcji.
      if(heritage&&(['zapiszPlan','kopiujTydzien','cofnijPlan','zapiszGpx','celTygodnia','importuj','rozstrzygnij','rodzajBiegu','wykonanieTreningu','przesunTrening','wlasnyTrening','decyzjaWlasna','koryguj','rozstrzygnijFit','importFit','zapiszReczny'].includes(typ)||typ==='heritage'&&q.typ==='zatwierdzImport'))heritage.uniewaznij(p.kontekst(sesja))
      // Ekrany, które pytają o tętno, samopoczucie albo posiłki, dostają razem z danymi odpowiedź, czy osoba się na to zgodziła.
      res.end(JSON.stringify(tozsamosc?.dolacz?.(p,sesja,typ,wynik)??wynik))
    }catch(e){
      const kod=kodOdpowiedzi(e),numer=diagnostyka?.zglos(e,{...polecenie,kod})
      if(!res.headersSent)res.writeHead(kod)
      res.end(JSON.stringify(e.kolizje?{kolizje:e.kolizje}:numer?{numer}:{}))
    }
    finally{zwolnij();for(const [id,karty] of czuwanie)sprawdz(id,karty)}
  }
  // Błąd poza obsługą polecenia kończy jedno żądanie, a nie cały serwer.
  const lokalny=http.createServer((req,res)=>void obsluz(req,res).catch(e=>{
    diagnostyka?.zglos(e,{praca:'plik strony'})
    if(res.headersSent)return res.destroy()
    res.writeHead(500).end()
  }))
  // Przy wielu równoległych operacjach SQLite pętla może obsłużyć timer
  // przed oczekującym odczytem. Daj margines tylko bezczynnym gniazdom
  // wspólnego hosta. Bez zmiany reklamowanego czasu i ważności sesji.
  if(tozsamosc&&bazaHeritage)lokalny.keepAliveTimeoutBuffer=15000
  lokalny.once('close',()=>clearInterval(sprzatanieCzeslawa))
  lokalny.once('close',uslugi.zamknij)
  // Dla narzędzia przejścia: ta sama kompozycja co w działającym serwerze, bez otwierania portu. HTTP tego nie widzi.
  lokalny.wnetrze=Object.freeze({p,heritage,historia,ulica:zywaUlica})
  return lokalny
}
if(process.argv[1]===fileURLToPath(import.meta.url)) serwer().listen(8191,'127.0.0.1',()=>console.log('http://127.0.0.1:8191'))
