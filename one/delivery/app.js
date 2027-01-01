let odsluch=null
const uslyszane=new Set()
let sesjaOdbioru
function stanDyktowania(k,p){
  if(!k)return ''
  if(p?.ile>1)return 'Widać kilka mikrofonów. Sprawdź zgodność adapterów.'
  if(k.polityka===false)return 'Witryna blokuje mikrofon. Sprawdź konfigurację serwera.'
  if(k.zgoda==='denied')return 'Przy starcie Chrome odmawiał dostępu. Sprawdź zgodę dla tego adresu.'
  if(p?.ile===1&&!p.blokada)return 'Kontrolka rozmowy aktywna. Sprawdź wynik po wypowiedzi.'
  const przyczyny={
    downloadable:'Pakiet PL wymaga rejestracji lub pobrania. Sprawdź pakiet w ustawieniach głosu One.',
    downloading:'Chrome pobiera pakiet PL. Po pobraniu sprawdź pakiet ponownie w One.',
    unavailable:'Chrome nie udostępnia lokalnego rozpoznawania PL.',
    'no-api':'Brak lokalnego API rozpoznawania w tej przeglądarce.',
    error:'Nie udało się sprawdzić pakietu PL. Ponów kontrolę w One.',
    timeout:'Chrome nie odpowiedział na czas. Stan pakietu nieznany.'
  }
  return przyczyny[k.pakiet]??(p?.blokada?'Pakiet wykryty przy starcie, mikrofon w One zablokowany. Sprawdź pakiet ponownie.':'Otwórz Wiesława w One.')
}
const $=id=>document.getElementById(id)
const stan=document.querySelector('meta[name=sesja]').content
const nazwy=['One PWA','Archiwalne Live','Integracja One','Cloud Lab','Convergence']
const data=t=>new Date(t).toLocaleString('pl-PL',{dateStyle:'medium',timeStyle:'short',hour12:false})
let labRev=0,rev=0,wTrakcie=false
function wiersz(t,opis,kolor=''){
  const d=document.createElement('div'),c=document.createElement('code')
  d.className='wiersz'
  c.textContent=opis
  c.className=kolor
  d.append(t,c)
  return d
}
// Karta na górze: jeden przycisk i zwykłe zdania. Bez adresu, portu, ścieżki i nazwy modułu.
let wczesniej=null
function prosto(x,produkt,inne){
  const w=x.nominowana,zmiana=['zmiana','blokada'].includes(produkt.glowa)
  wczesniej=x.wczesniej
  $('p-nazwa').textContent=x.dziala?'BiegaMy One '+(x.wersjaDziala??'')+' działa':w?'BiegaMy One '+w:'Nie ma teraz wydania do uruchomienia'
  $('p-opis').textContent=x.dziala?'Okno z aplikacją jest otwarte. Zamknięcie okna też zatrzymuje aplikację, a zapisane dane zostają.':
    zmiana?'Jest nowsza informacja o wydaniach. Zamknij to okno i otwórz Centrum jeszcze raz.':inne?'Otwarta jest inna próba. Zakończ ją w „Zaawansowane”.':
    w?(x.zainstalowana?'Gotowe do uruchomienia.':'Pierwsze uruchomienie przygotuje wersję i przykładowe dane. To potrwa kilka minut.')+' Konto próbne zaloguje się samo.':''
  $('biegamy').hidden=!w||zmiana||inne
  $('biegamy').textContent=x.dziala?'Wróć do BiegaMy':x.zainstalowana?'URUCHOM BIEGAMY':'PRZYGOTUJ I URUCHOM'
  $('biegamy-kasia').hidden=!w||zmiana||inne||x.dziala
  $('biegamy-stop').hidden=!x.dziala
  const stoi=!x.dziala&&!inne
  $('biegamy-kopia').hidden=!stoi||!x.zainstalowana
  $('biegamy-przywroc').hidden=!stoi||!x.dane?.kopia
  $('biegamy-wczesniej').hidden=!stoi||!x.wczesniej
  $('biegamy-wczesniej').textContent='Otwórz wcześniejszą wersję'+(x.wczesniej?' '+x.wczesniej.wersja:'')
  const wiersze=[['Wersja zainstalowana',x.zainstalowana??'jeszcze żadna'],['Wersja nominowana do odbioru',w??'żadna'],['Wersja dopuszczona do użytku',x.dopuszczona??'żadna, trwa odbiór'],
    ['Aplikacja',x.dziala?'działa':'zatrzymana'],['Tryb','laboratorium, tylko zmyślone dane'],['Dane tej wersji',x.dane?.zmiana?'są, ostatnia zmiana '+data(x.dane.zmiana):'powstaną przy pierwszym uruchomieniu'],
    ['Ostatnia sprawdzona kopia',x.dane?.kopia?data(x.dane.kopia):'nie ma jeszcze kopii'],['Powrót do wcześniejszej',x.wczesniej?'możliwy, wersja '+x.wczesniej.wersja+' ma osobne dane':'nie ma wcześniejszej wersji']]
  $('p-stan').replaceChildren(...wiersze.map(([a,b])=>{const d=document.createElement('div');d.append(Object.assign(document.createElement('dt'),{textContent:a}),Object.assign(document.createElement('dd'),{textContent:b}));return d}))
}
// Zanim coś się zmieni, osoba czyta, co się stanie. Starsza wersja włącza Wiesława bez pytania, więc mówimy o tym przed kliknięciem.
const pytaniaProste={
  'biegamy-stop':()=>'Zatrzymać BiegaMy? Najpierw zapisz rozpoczętą pracę. Zapisane dane zostają.',
  'biegamy-przywroc':()=>'Wrócić do danych z ostatniej kopii? Wpisy dodane po niej nie będą widoczne. Obecne dane zostaną na dysku, obok kopii.',
  'biegamy-wczesniej':()=>'Otworzyć wersję '+wczesniej.wersja+'? '+(wczesniej.stan==='odrzucone'?'Nie przeszła odbioru i ma znane usterki. ':'')+(wczesniej.wieslaw?'W tej wersji Wiesław jest włączony od razu. ':'')+'Ma osobne dane, więc nie zobaczysz w niej nowych biegów.'
}
function widok(s){
  const hpl=s.hpl.live
  $('produkt').hidden=hpl||s.mirror||s.gc.live||s.czat||s.flagship||s.wspolne.dziala
  $('produkt-kasia').hidden=$('produkt').hidden||s.produkt.live
  $('produkt').textContent=s.produkt.live?'Wróć do BiegaMy':'URUCHOM BIEGAMY'
  const reg=s.produkt.rejestr
  const brak=s.produkt.wybor&&!reg
  const kand=reg?.lista.find(w=>w.sha===reg.kandydat)
  const wybrane=reg?.lista.find(w=>w.sha===s.produkt.sha)
  const pokaz=s.produkt.wybor&&!!kand&&!s.produkt.live&&!['zmiana','blokada'].includes(s.produkt.glowa)
  const pakiet=$('pakiet-one')
  pakiet.hidden=!pokaz||s.produkt.pakiet||s.produkt.glowa==='offline'
  pakiet.dataset.sha=kand?.sha??''
  pakiet.textContent='Przygotuj do oceny '+(kand?.wersja??'')
  $('alpha-ii').hidden=$('kandydat-ii').hidden=!pokaz||!s.produkt.pakiet
  $('alpha-ii').textContent='Kandydat do oceny'+(kand?' · '+kand.wersja:'')
  if(reg?.wyjatek&&!s.produkt.live)$('produkt').textContent='URUCHOM BIEGAMY · TYLKO PRÓBA'
  if((brak||['zmiana','blokada'].includes(s.produkt.glowa))&&!s.produkt.live)$('produkt').hidden=$('produkt-kasia').hidden=true
  const nazwa=brak?'Brak zweryfikowanego rejestru':wybrane?'One '+wybrane.wersja+' · '+wybrane.stan+' · '+(wybrane.wynik??'bez odbioru'):'Director II · archiwum'
  $('produkt-nazwa').textContent=!s.produkt.live&&reg?'Start · One '+reg.wersja+' · '+reg.stan:nazwa
  $('info-rejestr').textContent=reg?.lista.map(w=>(w.sha===reg.sha?'Bieżące':w.sha===reg.kandydat?'Kandydat':'Archiwum')+' · '+w.wersja+' · '+w.sha.slice(0,8)+' · '+w.stan+' · '+(w.wynik??'bez odbioru')).join(' / ')??''
  $('wersja-one').hidden=!s.produkt.wybor||s.produkt.live
  $('wersja-one').textContent=wybrane?'Archiwum · Director II':'Wróć do bieżącego One'
  $('dom-info').textContent=s.domInfo??'Sprawdź nazwę domową i certyfikat przed parowaniem.'
  const para=s.telefonTest
  const poza=brak||s.produkt.live||!s.produkt.alpha
  $('para-filip').hidden=$('para-kasia').hidden=poza
  $('para-wynik').textContent=poza?'Próba wymaga bieżącego wydania z rejestru i zamknięcia One.':!para?'':new Date(para.czas).toLocaleString('pl-PL')+' · '+(para.oba?'Filip i Kasia':para.id)+' · '+(para.ok?'Lokalnie sprawdzono HTTPS, dwie sesje, wersję, odłączenie i ponowne parowanie. Ważność sprawdzono zegarem testowym. Certyfikat do '+new Date(para.do).toLocaleDateString('pl-PL')+(para.blokada?' · Dostęp z telefonu zablokowany. Serwer nadal używa logowania laboratoryjnego.':' · To próba lokalna. Parowanie w sieci pozostaje zablokowane.'):para.blad)
  const head=s.produkt.glowa
  $('kanal-stan').textContent=(brak||head==='blokada'||head==='zmiana'?'Sprawdź rejestr integratora i po zakończeniu pracy uruchom Centrum ponownie. ':head==='offline'?'Brak połączenia. Używany jest lokalny rejestr. ':'')+(reg?.wyjatek??'')+(kand?' Kandydat tylko do oceny na danych syntetycznych.':'')
  const stanowisko=s.produkt.gotowosc
  $('doctor').textContent='Release Doctor · '+s.produkt.doctor
  const dev=stanowisko.rozwoj
  $('produkt-stan').textContent=(s.produkt.live?'Serwer działa':'Serwer wyłączony')+' · telefony zablokowane · '+(s.produkt.klient?.pl?'lokalny głos PL wykryty':'głos do sprawdzenia')+(s.produkt.ram<500?' · mało pamięci, zamknij nieużywane karty':'')
  $('gotowosc').textContent='RAM wolny '+s.produkt.ram+' MiB · dysk '+(stanowisko.dysk??'—')+' MiB · '+(dev?'Kopia gałęzi integratora '+dev.wersja+' · '+dev.sha+' · sekwencja '+dev.sekwencja+'. '+(dev.zmiany??[]).join(' '):'Brak odczytu gałęzi')+' '+(stanowisko.dane?.powod??'Nie potwierdzono dopuszczenia danych.')
  if(!$('frazy').options.length&&stanowisko.probki.length){
    $('proby-wersja').textContent='Wymowa · próba kodu '+dev.wersja+' · '+dev.sha.slice(0,8)+' · ocena słuchowa osobno'
    for(const p of stanowisko.probki)$('frazy').add(new Option(p.tekst,p.mowa))
    $('brzmienie').textContent=$('frazy').value
    glosyLokalne()
  }
  const k=s.produkt.klient,g=s.produkt.proba,c=g?.czasy??{}
  $('glos-origin').textContent=k?'Przy starcie · port '+k.port+' · mikrofon: '+({prompt:'Chrome może zapytać o dostęp',granted:'zezwolono',denied:'odmowa'}[k.zgoda]??'nie ustalono')+' · polityka: '+(k.polityka===true?'dozwolony':k.polityka===false?'blokada':'nie ustalono'):'Uruchom One, żeby sprawdzić urządzenia.'
  $('zgodnosc').textContent=''
  const bad=k?.kontrola && (k.aktualne!==true||k.sha!==s.produkt.sha||Date.now()-k.odczyt>45000)
  $('stan-one').textContent=(bad?'Nie udało się potwierdzić zgodności wersji BiegaMy. ':k?.aktualne?'Okno i serwer są zgodne. ':'')+
    (kand?'Do oceny '+kand.wersja+'. ':reg&&!reg.kandydat?'Brak nominowanego kandydata. ':'')+
    (dev&&reg&&dev.wersja!==reg.wersja?'Zespół pracuje nad '+dev.wersja+'. To osobna wersja.':'')
  $('warstwy').textContent='Centrum na dysku przy starcie · '+(stanowisko.centrum??'—')+
    ' · Wybrano '+(s.produkt.sha||'—')+(k?.przygotowano?' · Lokalny manifest z '+data(k.przygotowano)+'. ':' · Data instalacji One niepotwierdzona. ')+
    (k?.kontrola?'Serwer '+k.serwer+' · klient '+k.klient+' · manifest One '+k.version+' · build '+k.build+
    ' · API '+k.api+' · Voice '+k.voice+' · okno '+(k.szer??'—')+' × '+(k.wys??'—')+' · '+(k.standalone?'tryb standalone':'okno przeglądarki')+' · kontrola '+(k.odczyt?data(k.odczyt):'—'):'Brak bieżącego odczytu klienta.')+
    (s.produkt.druga&&reg?' Po zakończeniu próby wróć do '+reg.wersja+' w odrębnym katalogu.':' Brak potwierdzonego starszego wydania dla tych danych.')
  $('zgodnosc').textContent=''
  if(k?.kontrola)$('zgodnosc').textContent=(k.ponowiono?'Odświeżono pierwszy odczyt po konflikcie. ':'')+k.kontrola+' · serwer '+k.serwer.slice(0,8)+' · Chrome '+k.klient.slice(0,8)+(k.zapas?' · zgodne pliki zapasowe PWA '+k.zapas:' · Nie udało się potwierdzić zgodności wersji BiegaMy. Sprawdź aktualizacje w One po zapisaniu pracy. Zamknij One i otwórz ponownie. Nie czyść danych witryny.')
  const sesja=k&&[k.sha,k.port,k.nawigacja].join('/')
  if(sesja!==sesjaOdbioru){uslyszane.clear();odsluch=null;sesjaOdbioru=sesja}
  if(k)$('glos-origin').textContent+=' · PL przy starcie '+(k.pakiet??'nieustalony')+' · '+(k.adam?'Adam wykryty':k.pl?'głos PL wykryty':'brak potwierdzenia głosu PL')+' · '+(k.vosk?'Vosk':k.trybGlosu==='wspolny'?'Chrome · adapter One':k.trybGlosu==='nieznany'?'Nieznany kontrakt, bez nakładki':'Chrome')
  $('tury').textContent='Odsłuchy potwierdzone w tej sesji Centrum — '+Math.min(uslyszane.size,5)+' z 5. Po każdej turze sprawdź wynik i potwierdź odsłuch.'
  const kroki={mikrofon:'Mikrofon wykryty',zgoda:'Dostęp do urządzenia',sygnal:'Sygnał wejściowy',pakiet:'Polski pakiet',start:'Rozpoznawanie uruchomione',audio:'Odbiór audio w Chrome',mowa:'Początek mowy',fragment:'Tekst częściowy',transkrypcja:'Transkrypcja końcowa',final:'Tekst do wysłania',zwolniono:'Zwolnienie urządzenia',klik:'Przekazanie do formularza',pytanie:'Pytanie w rozmowie',odpowiedz:'Odpowiedź w rozmowie',wyswietlono:'Dymek gotowy',wyborPL:'Wybrano polski głos',wymowa:'Przygotowano wymowę',zleconoTTS:'Zlecono odczyt',synteza:'Synteza rozpoczęta',koniecTTS:'Koniec syntezy',ucho:'Odsłuch potwierdzony osobiście'}
  $('glos-etapy').replaceChildren(...Object.entries(kroki).map(([id,t])=>{
    const li=document.createElement('li')
    li.textContent=t+' · '+(id==='ucho'&&g&&g.id===odsluch?'potwierdzono':Object.hasOwn(c,id)?'tak ('+c[id]+' ms od kliknięcia)':id==='pakiet'&&k?.pakiet==='available'?'dostępny przy starcie':'brak potwierdzenia')
    return li
  }))
  $('slychac').hidden=c.synteza==null||odsluch===g?.id
  $('slychac').onclick=()=>{if(g&&c.synteza!=null){odsluch=g.id;uslyszane.add(g.id);wykonaj('stan')}}
  $('glos-blad').textContent=g?.blad?g.blad+' · '+(g.blad.startsWith('stt-')?'Wejście otwarte. Sprawdź komunikat rozpoznawania w rozmowie.':g.blad.startsWith('wejscie-')?'Sprawdź wejście i zgodę dla bieżącego portu.':'Sprawdź komunikat w rozmowie i powtórz próbę.'):''
  if(g?.id&&!g.blad){
    const wskazowka=c.bladOne!=null?'One nie zwróciło odpowiedzi.':odsluch===g.id?'Odsłuch potwierdzony przez użytkownika.':c.synteza!=null?'Rozpoczęto odczyt. Potwierdź osobiście, czy słychać odpowiedź.':
      c.zleconoTTS!=null?'Głos wybrany, odczyt zlecony. Brak potwierdzenia rozpoczęcia.':
      s.produkt.druga&&c.odpowiedz!=null?'Brak odczytu. Pytanie tekstowe pozostaje ciche. Sprawdź głos w ustawieniach rozmowy.':
      c.odpowiedz!=null?'Odpowiedź jest w rozmowie, brak rozpoczęcia odczytu. Sprawdź „Czytaj nowe odpowiedzi” i „Sprawdź odczyt”.':
      c.pytanie!=null?'Pytanie w rozmowie. Oczekiwanie na odpowiedź.':
      c.klik!=null?'Kliknięcie wysyłki bez potwierdzenia w rozmowie.':
      c.koniec!=null&&c.transkrypcja!=null?'Rozpoznano tekst. Sprawdź pole pytania i ewentualne polecenie lokalne.':
      c.koniec!=null?'Rozpoznawanie zamknięte bez pełnego tekstu. Sprawdź szkic.':
      c.fragment!=null?'Widoczny fragment, oczekiwanie na koniec wypowiedzi.':''
    $('glos-blad').textContent=wskazowka||(c.start!=null?'Rozpoznawanie rozpoczęte. Brak wyniku.':c.zgoda!=null?'Mikrofon otwarty. Brak startu rozpoznawania.':'Oczekiwanie na dostęp do mikrofonu.')
  }else if(!g?.id)$('glos-blad').textContent=stanDyktowania(k,g?.panel)
  $('wersje-one').textContent='One · '+(k?.sha===s.produkt.sha&&k.serwer===k.sha?'dysk, moduł serwera i klient zgodne przy starcie':k?'rozbieżność klienta i wydania':'oczekuje na start')+(k?.api?' · API '+k.api+' · PWA '+k.version+' · '+k.build.slice(0,12)+' · Service Worker '+(k.sw?'aktywny':k.worker?'zarejestrowany':'niepotwierdzony'):' · brak potwierdzenia API Alpha')+' · głos '+(k?.voice??'nie sprawdzono')
  sesjaQA=!!s.produkt.panelQA
  $('janusz-koniec').hidden=!s.produkt.panelQA
  $('qa-info').textContent=s.produkt.qa
  $('qa-otwarte').textContent=(s.produkt.live?'Przed próbami zamknij One. ':'')+s.produkt.qa
  $('qa-start').hidden=s.produkt.live||s.produkt.qa.includes('Brak Playwright')
  const raport=s.produkt.janusz
  $('pf-janusz').textContent=raport?.stan==='odczyt'?'Janusz · ustalenia: '+raport.ile+' · P0: '+raport.p0+' · P1: '+raport.p1+' · '+data(raport.czas):'Raport Janusza · '+(raport?.stan??'brak')
  $('pf-wersje').textContent='Wybrane · '+s.produkt.sha+' · klient '+(k?.klient??'niepotwierdzony')+' · serwer '+(k?.serwer??'niepotwierdzony')
  $('pf-telefony').textContent='Filip i Kasia · wersje telefonów niepotwierdzone. Dostęp wyłącznie lokalny.'
  if($('produkt').hidden&&!s.prosto?.nominowana)$('zaawansowane').open=true
  if(s.prosto)prosto(s.prosto,s.produkt,!!(hpl||s.mirror||s.gc.live||s.czat||s.flagship||s.wspolne.dziala))
  rev=s.rev
  {
  const o=s.operator, live=s.wspolne.dziala, lista=$('wybor-lab')
  const wybrane=labRev===o.rev&&lista.value||o.sha
  labRev=o.rev
  const nowe=o.sha===o.lista[0].sha
  $('wieslaw').hidden=live||s.flagship
  $('wieslaw').textContent=s.czat?'Wróć do rozmowy ↗':'Eksperyment · głos'
  $('info-czat').textContent=live||s.flagship?'Zatrzymaj aktywne studio, aby otworzyć osobny scenariusz.':'Enter wysyła, Shift + Enter zaczyna nowy wiersz. Po zamknięciu okna kolejny start przywróci pierwotny plan.'
  $('nowa-rozmowa').hidden=$('stop-rozmowa').hidden=!s.czat
  $('etykieta').textContent=nowe?'BiegaMy One — nominacja lokalna':'Poprzednie stabilne wydanie · laboratorium'
  $('poprzednie').hidden=s.czat||live||s.flagship||!o.poprzedni||!nowe
  $('poprzednie').textContent=nowe?'Poprzednie stabilne wydanie':'Wróć do najnowszego One'
  const m=o.manifest,k=s.wspolne.klient,h=o.siec
  $('dowod').textContent=s.gc.live?'GC III · '+s.gc.sha.slice(0,8):s.mirror?'Visual Mirror M1 · bez zapisu':s.czat?'🟠 Oddzielna rozmowa · 49252d1d':s.flagship?'🟠 Flagship · 53731dd5':live?(k?.sha===o.sha?'🟢 Serwer i Chrome · zgodny moduł wejścia '+k.sha.slice(0,8):'🔵 Trwa sprawdzanie okna'):'Zainstalowane · '+o.gotowe.map(x=>x.slice(0,8)).join(' / ')
  $('aktualizuj-start').hidden=nowe||s.czat||live||s.flagship
  $('online').textContent=(nowe?'Nominacja lokalna ':'🟡 Dostępne wydanie ')+m.sha.slice(0,8)+' · '+o.info+' '+s.plan.faza+(h?.roznica!=null?' · '+h.roznica+' zmian do gałęzi rozwojowej':'')
  $('pochodzenie').textContent=[m.numer,'Moduły nominacji · '+m.moduly.join(', '),m.integrator,m.data+' · Node '+m.node,'Zatwierdzono lokalnie '+m.sha,'GitHub '+(h?h.droga+' · '+h.sha+' · '+data(h.czas):'brak odczytu'),h?.roznica!=null?'Od wybranej wersji do GitHub · '+h.roznica+' zmian':'',h?.zmiany,'Bramki nominacji · '+Object.keys(m.kontrole).join(', ')+' · sprawdzone przy odbiorze',k?'Chrome · '+data(k.czas)+' · SW '+(k.sw?'aktywny':'nieaktywny')+' · SHA-256 modułu '+k.modul:'',m.baza,m.ograniczenia].filter(Boolean).join('\n')
  $('jezioro').hidden=$('silownia').hidden=$('rozmowa').hidden=s.czat||!nowe||live||s.flagship
  $('flagship').hidden=s.czat||live||!s.klubGotowy||!o.gotowe.includes(o.lista[0].sha)
  $('flagship').textContent=s.flagship?'Wróć do Flagship Studio':'Flagship Studio · 53731dd5'
  $('stop-klub').hidden=!s.flagship
  $('hpl').hidden=live||s.czat||s.flagship||s.gc.live||s.mirror
  $('stop-hpl').hidden=!hpl
  $('hpl-stan').textContent=s.hpl.sha.slice(0,8)+' · '+(hpl?'Okno działa · stan kamery w lustrze':$('hpl').hidden?'Zakończ aktywne laboratorium przed próbą':'20 przysiadów · kamera po zgodzie · bez zapisu do One')
  $('mirror-m1').hidden=hpl||live||s.czat||s.flagship||s.gc.live
  $('stop-m1').hidden=!s.mirror
  $('gc').hidden=hpl||s.mirror||live||s.czat||s.flagship
  $('gc').textContent=s.gc.live?'Wróć do GC III':'Otwórz GC III'
  $('stop-gc').hidden=!s.gc.live
  $('gc-opis').textContent=s.gc.sha.slice(0,8)+(s.gc.live&&s.gc.klient?.sha===s.gc.sha?' · klient i serwer zgodne':' · osobne dane · M1, stadion S6, odznaki i ulice · 3 kontrole GitHub OK')+(live||s.czat||s.flagship?' · najpierw zakończ aktywną sesję':'')
  $('wspolne').hidden=hpl||s.mirror||s.gc.live||s.czat||s.flagship
  $('pomiar').hidden=!live
  $('fps').textContent=s.metryka
  $('serwer').textContent=s.czat?'Wiesław czeka na pytanie':s.flagship?'Flagship Studio działa':live?'One działa':'One zatrzymane'
  $('stop').hidden=$('restart').hidden=!live
  $('info-lab').textContent=o.info
  $('podsumowanie').textContent=['Wybrane wydanie '+o.sha,s.czat?'Wiesław 49252d1d · osobna rozmowa':s.flagship?'Flagship Studio · działa':live?'Okno i serwer uruchomione':'Brak aktywnej sesji One w tym Centrum',o.info,...(s.komputer?.wiersze??[]).map(x=>x.nazwa+' · '+x.opis),'Gotowe lokalnie: '+o.gotowe.map(x=>x.slice(0,8)).join(', '),'Ostatnia kontrola: '+data(Date.now())].join('\n')
  if(lista.length!==o.lista.length)lista.replaceChildren(...o.lista.map((x,i)=>new Option((i?'Poprzednia':'Najnowsza')+' · '+x.sha.slice(0,8),x.sha)))
  lista.value=wybrane
  lista.onchange=()=>{
    const sha=lista.value,gotowe=o.gotowe.includes(sha)
    $('zmiany').textContent=o.lista.find(x=>x.sha===sha).opis+(sha===o.sha?' · wybrano':'')
    $('przygotuj').hidden=s.flagship||live||s.czat||gotowe||sha!==m.sha
    $('wybierz').hidden=s.flagship||live||s.czat||!gotowe||sha===o.sha
    $('powrot').hidden=s.flagship||s.czat||live||!o.poprzedni
  }
  lista.onchange()
  }
  $('wspolne').textContent=s.wspolne.dziala?'Wróć do BiegaMy One ↗':'Poprzednie wydanie One'
  $('info-wspolne').textContent='Studio, ludzie i dziesięć tygodni historii. Dane zmyślone · wydanie '+s.wspolne.sha.slice(0,8)+(s.wspolne.dziala?(s.wspolne.zegarek?' · symulator zegarka':' · bez symulatora zegarka'):'')
  $('info-wspolne').title=s.wspolne.sha
  $('wejscia').hidden=hpl||s.mirror||s.gc.live||s.czat||s.wspolne.dziala||s.flagship
  $('studio-opis').textContent=s.wspolne.dziala?'Sesja trwa. Wróć do wspólnego wydania. Właściciel ma dostęp do recepcji, stanowisk i podcastu. Zawodnik znajdzie trenera w Laboratorium.':'Wybierz ekran startowy wspólnego wydania. Next używa danych przykładowych.'
  $('world2').textContent=s.world2.dziala?'Wróć do World 2.0 ↗':'Uruchom World 2.0 ↗'
  $('info-world2').textContent='Sterowanie W i + / − · tylko symulacja · '+s.world2.sha.slice(0,8)
  $('info-world2').title=s.world2.sha
  $('wybor').textContent=s.wybor.dziala?'Wróć do wyboru biegu ↗':'Uruchom RC3 z wyborem biegu ↗'
  $('info-wybor').textContent='Historia → Zapisane biegi a plan · dane syntetyczne · '+s.wybor.sha.slice(0,8)
  $('rc3').textContent=s.rc3.dziala?'Wróć do RC3 ↗':'Uruchom oryginalny RC3 ↗'
  $('info-rc3').textContent='Wersja porównawcza · osobny dziennik · '+s.rc3.sha.slice(0,8)
  $('tydzien').textContent=s.tydzien.dziala?'Wróć do tygodnia ↗':'Uruchom tydzień ↗'
  $('info-tydzien').textContent='Plan trenera i ręczny zapis biegu · dane syntetyczne · '+s.tydzien.sha.slice(0,8)
  $('atleta3').textContent=s.atleta3.dziala?'Wróć do Real Athlete III ↗':'Uruchom Real Athlete III ↗'
  $('info-atleta3').textContent='Testy na danych syntetycznych · bez zegarka · '+s.atleta3.sha.slice(0,8)
  $('atleta2').textContent=s.atleta2.dziala?'Wróć do Real Athlete II ↗':'Uruchom Real Athlete II ↗'
  $('info-atleta2').textContent='Testy na danych syntetycznych · bez zegarka · '+s.atleta2.sha.slice(0,8)
  $('atleta').textContent=s.atleta.dziala?'Wróć do Real Athlete ↗':'Uruchom Real Athlete ↗'
  $('info-atleta').textContent='Testy na danych syntetycznych · '+s.atleta.sha.slice(0,8)+(s.atleta.dziala?(s.atleta.zegarek?' · symulator zegarka':' · bez symulatora zegarka'):'')
  $('rc2').textContent=s.rc2.dziala?'Wróć do RC2 ↗':'Uruchom RC2 ↗'
  $('lab').textContent='Dane syntetyczne. Kandydat przed odbiorem Bety.'+(s.rc2.dziala?(s.rc2.zegarek?' Zegarek symulowany.':' Port 8191 zajęty. Symulator zegarka niedostępny.'):'')
  $('lab').title=s.rc2.sha
  const live=s.aktywny==='kopia',p=s.katalog[live?'live':'one'],b=s.wyniki[s.aktywny]
  if(hpl||s.gc.live||s.mirror){
    for(const id of ['flagship','jezioro','silownia','rozmowa','wieslaw','poprzednie','aktualizuj-start','wybierz','przygotuj','powrot'])if($(id))$(id).hidden=true
  }
  if(s.produkt.live){
    for(const id of ['wspolne','wejscia','gc','mirror-m1','hpl','wieslaw','rozmowa','jezioro','silownia','flagship'])if($(id))$(id).hidden=true
    $('dowod').textContent=bad?'Nie udało się potwierdzić zgodności wersji BiegaMy.':k?.aktualne?'One · '+k.version+' · serwer i klient zgodne':'Sprawdzam Product First…'
    $('status').textContent=nazwa+' · '+s.produkt.sha.slice(0,8)+' · zamknij okno One przed zmianą wydania'
  }else $('status').textContent='Centrum działa · One '+(hpl?'M4 działa':s.mirror?'M1 działa':s.gc.live?'GC III działa':s.czat?'rozmowa działa':s.flagship?'Flagship działa':s.wspolne.dziala?'działa':'zatrzymane')
  $('status').className=''
  $('nazwa').textContent=p.nazwa
  $('opis').textContent='PWA '+p.id+' · '+p.sha.slice(0,8)+'\n'
  if(b.data)$('opis').append(document.createElement('br'),'Aktualizacja lokalna · '+data(b.data))
  if(s.data)$('opis').append(document.createElement('br'),'Zmiana wyboru · '+data(s.data))
  $('pakiety').replaceChildren()
  for(const [k,v] of Object.entries(s.wyniki)){
    const r=s.katalog[k==='kopia'?'live':k],el=document.createElement('p')
    el.textContent=v.blad??v.n+' plików · testy '+r.test+' · serwer '+v.port.toLowerCase()
    const ok=!v.blad&&['Działa','Uśpiony'].includes(v.port)
    $('pakiety').append(wiersz(k==='kopia'?'Kopia Live':r.nazwa,r.sha.slice(0,8),ok?'ok':'blad'),el)
  }
  $('one').hidden=!!b.blad
  $('live').hidden=$('world').hidden=!!s.wyniki.live.blad
  const kopia=s.wyniki.kopia
  $('pobierz').hidden=!!kopia||!!s.wyniki.live.blad
  $('przeglad').hidden=live||!kopia||!!kopia.blad
  $('zatwierdz').hidden=$('przeglad').hidden||!s.otwarta
  $('przywroc').hidden=!live||!!s.wyniki.one.blad
  $('kandydat').textContent=live?'Otwierasz dziennik w wersji Live. Możesz wrócić do One Demo.':kopia?.blad??(kopia?(s.otwarta?'Jeśli dziennik Live działa prawidłowo, możesz ustawić go jako domyślny.':'Otwórz kopię Live do sprawdzenia. Wróć tutaj po odbiorze.'):(s.hosting?'Live · 712bc8cf z zatwierdzonego HTTPS.':'Archiwalne Live · 712bc8cf. Źródło lokalne. Pliki trafią do osobnego katalogu.'))
  $('odczyt').textContent=s.sprawdzono?'GitHub · '+data(s.sprawdzono):'Ostatnie znane wersje z lokalnego Git'
  $('lista').replaceChildren(...s.lista.map(({sha},i)=>{
    const pole=wiersz(nazwy[i],sha?.slice(0,10)??'Brak odczytu')
    if(sha)pole.title=sha
    return pole
  }))
  $('prototyp').hidden=!s.prototyp
  $('brak').hidden=s.prototyp
  $('telefon').textContent='Live · '+s.katalog.live.id+' · '+(s.telefon?'Host zweryfikowany':s.hosting?'Host niedostępny lub inna wersja':'Brak hostingu HTTPS. Kod QR pojawi się po weryfikacji adresu.')
  $('qr').hidden=$('adres').hidden=!s.telefon
  if(s.telefon){
    const {adres,pola}=s.telefon,c=$('qr'),ctx=c.getContext('2d')
    $('adres').textContent=$('adres').href=adres
    c.width=c.height=(pola.length+8)*5
    ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height)
    ctx.fillStyle='black'
    pola.forEach((row,y)=>row.forEach((v,x)=>{if(v)ctx.fillRect(20+x*5,20+y*5,5,5)}))
  }
}
let sesjaQA=false
// Pytanie w oknie Centrum zamiast okna przeglądarki: przyciski są po polsku także w przeglądarce ustawionej na inny język. Escape znaczy „Anuluj”.
function zapytaj(tekst){
  const d=$('pytanie')
  $('pytanie-tekst').textContent=tekst
  d.returnValue='';d.showModal()
  return new Promise(ok=>d.addEventListener('close',()=>ok(d.returnValue==='tak'),{once:true}))
}
async function wykonaj(akcja,cicho=false){
  if(akcja==='pakiet-one'&&!await zapytaj($('pakiet-one').textContent+'? Utworzę osobną kopię z danymi przykładowymi. Wydanie bieżące pozostanie bez zmian.'))return
  if(sesjaQA&&['pakiet-one','produkt','produkt-kasia','wersja-one','alpha-ii','alpha-ii-kasia','alpha-ii-vosk','alpha-ii-okno','para-filip','para-kasia'].includes(akcja)){ $('zaawansowane').open=true; $('janusz-koniec').scrollIntoView({block:'center'});void zapytaj('Zakończ próbę i zamknij bezczynny panel Janusza przed otwarciem One.');return }
  if(akcja==='janusz-full'&&!await zapytaj('Pełna próba obciąży komputer. Uruchomić teraz, gdy nikt nie korzysta z One?'))return
  if(wTrakcie)return
  if(pytaniaProste[akcja]&&!await zapytaj(pytaniaProste[akcja]()))return
  if(akcja==='biegamy-wczesniej')akcja='produkt'
  if(akcja==='stop-hpl'&&!await zapytaj('Zamknąć lustro? Najpierw pobierz raport.'))return
  if(akcja==='stop-m1'&&!await zapytaj('Zakończyć symulację lustra M1?'))return
  if(akcja==='stop-gc'&&!await zapytaj('Zakończyć GC III? Najpierw zapisz zmiany i zakończ trening.'))return
  if(akcja==='zatwierdz'&&!await zapytaj('Czy kopia Live przeszła Twój odbiór? One otworzy dziennik Live. Dotychczasowy dziennik pozostanie w One Demo.'))return
  const msg=$('komunikat')
  wTrakcie=true
  const btn=document.querySelectorAll('button:not(#odsluchaj):not(#ucisz):not(dialog button)')
  btn.forEach(b=>b.disabled=true);if(!cicho)msg.textContent=['biegamy','biegamy-kasia'].includes(akcja)?'Otwieram BiegaMy. Pierwszy raz trwa kilka minut, nie zamykaj tego okna.':akcja==='pakiet-one'?'Sprawdzam nominację i przygotowuję dane przykładowe. Może to potrwać kilka minut…':akcja==='przygotuj'?'Pobieram wydanie i sprawdzam start studia. Poczekaj kilka minut…':akcja==='pomiar'?'Trwa pomiar gry…':akcja==='rc2'?'Sprawdzam RC2 i loguję konto próbne…':['wieslaw','nowa-rozmowa','flagship','rozmowa','wspolne','recepcja','stanowiska','podcast','next','lustro'].includes(akcja)?'Otwieram studio. Za pierwszym razem buduje się jego historia, to może potrwać kilka minut…':'Sprawdzam…'
  try{
    const r=await fetch('/'+akcja,{method:'POST',headers:{'X-Centrum':stan,'X-Kandydat':$('pakiet-one').dataset.sha??'','X-Rev':String(rev),'X-Lab':String(labRev),'X-Wydanie':$('wybor-lab').value}})
    if(!r.ok&&akcja==='hpl')throw Error('Sprawdź wersję HPL, pliki modelu i zakończ poprzednią sesję.')
    if(!r.ok&&akcja==='pomiar')throw Error('Brak pełnej próbki. Uruchom trening nad jeziorem, utrzymaj widoczność okna i sprawdź pauzę.')
    if(!r.ok&&akcja==='przygotuj')throw Error('Przygotowanie przerwane. Sprawdź nominację, miejsce na dysku i kompletność kopii. Wybór pozostał bez zmian.')
    if(r.status===412)throw Error(await r.text())
    if(r.status===424)throw Error('Brak plików startowych One. Uzupełnij kopię wspólnego wydania, potem wykonaj diagnostykę.')
    if(!r.ok&&[422,423].includes(r.status)&&['wieslaw','nowa-rozmowa','flagship','rozmowa','recepcja','stanowiska','podcast','next','lustro','wspolne','rc3','wybor','rc2','atleta','atleta2','atleta3','tydzien','world2'].includes(akcja)){
      throw Error('Start zatrzymany. Sprawdź kopię wydania, Chrome i inne otwarte okna. Kliknij „Wykonaj diagnostykę”, aby odblokować ręczny start.')
    }
    if(!r.ok)throw Error(({507:'Za mało pamięci. Spróbuj ponownie po zakończeniu bieżącej pracy.',409:'Inne okno zmieniło wybór. Wykonaj diagnostykę.',503:'Brak połączenia z GitHubem. Lokalne wersje pozostają dostępne.'})[r.status]??'Nie udało się wykonać operacji. Sprawdź pliki i dostępność serwera.')
    const s=await r.json()
    widok(s)
    if(akcja==='diagnostyka'){$('zaawansowane').open=true;$('glos-test').open=true;$('wynik').open=true}
    if(akcja==="aktualizacje")$("wersje").open=true
    if(!cicho){
      msg.className=''
      msg.textContent=({'biegamy':'BiegaMy działa w osobnym oknie.','biegamy-kasia':'BiegaMy działa w osobnym oknie, konto Kasi.','biegamy-stop':'BiegaMy zatrzymane. Dane zostały.','biegamy-kopia':'Kopia zrobiona i sprawdzona.','biegamy-przywroc':'Wróciły dane z kopii. Poprzednie leżą obok.','produkt':'Product First · Filip · dane syntetyczne','produkt-kasia':'Product First · Kasia · dane syntetyczne','stop-hpl':'Lustro zamknięte.',hpl:'Lustro M4 · aby rozpocząć, włącz kamerę w oknie treningu.','stop-rozmowa':'Zakończono próbę.',wieslaw:'Otwarto rozmowę na profilu Zawodnik 02.','stop-klub':'Zatrzymano Flagship Studio.',pomiar:'Wynik znajdziesz w raporcie lokalnym.',stop:'One zatrzymane.',restart:'One uruchomione ponownie.',aktualizacje:s.operator.info,przygotuj:'Test startu przeszedł. Możesz wybrać wydanie.',wybierz:'Zmieniono wydanie.',powrot:'Przełączono wydanie. Kliknij URUCHOM.',diagnostyka:'Diagnostyka zakończona. Możesz ponownie wybrać wydanie.',stan:'Sprawdzono lokalne pliki i serwery · '+data(Date.now()),sprawdz:'Odczytano checkpointy. Wersja lokalna bez zmian.',pobierz:'Kopia gotowa do odbioru. Domyślna wersja bez zmian.',zatwierdz:'Ustawiono Live jako domyślne wydanie.',przywroc:'Przywrócono One Demo.'})[akcja]??'Otwarto osobne okno.'
    }
  }catch(e){
    msg.className='blad'
    msg.textContent=e instanceof TypeError?'Brak połączenia z centrum. Otwórz skrót ponownie.':e instanceof SyntaxError?'Nie udało się odczytać odpowiedzi Centrum. Sprawdź stan aplikacji.':e.message
    if(e instanceof TypeError){clearInterval(odczyt);$('status').className='blad';$('status').textContent='Centrum niedostępne'}
  }finally{wTrakcie=false;btn.forEach(b=>b.disabled=false)}
}
document.querySelectorAll('button:not(#odsluchaj):not(#ucisz):not(dialog button)').forEach(b=>b.onclick=async()=>!(['stop','restart','stop-klub','nowa-rozmowa','stop-rozmowa'].includes(b.id)&&!await zapytaj(b.id.endsWith('rozmowa')?'Zakończyć próbę? Następna sesja zacznie się bez tej rozmowy i zmian planu.':'Zamknąć okno One? Najpierw zapisz rozpoczętą pracę.'))&&wykonaj(b.id==='poprzednie'&&$('poprzednie').textContent.startsWith('Wróć')?'powrot':b.id==='stan'?'diagnostyka':b.id))
$('stan').onclick=()=>wykonaj('diagnostyka')
$('polacz').onclick=()=>{$('dom').hidden=!$('dom').hidden;if(!$('dom').hidden)wykonaj('dom-sprawdz')}
$('glos-sprawdz').onclick=()=>wykonaj('stan')
$('slychac').onclick=null
$('raport').onclick=()=>{$('wynik').open=true;$('wynik').scrollIntoView({block:'center'});wykonaj('stan')}
$('proba-sygnalu').onclick=async()=>{
  const lista=$('wyniki-sygnalu')
  try{
    const {proba,probaRobota}=await import('/sygnal.mjs')
    lista.replaceChildren(...[...proba(),probaRobota()].map(t=>{const el=document.createElement('li');el.textContent=t;return el}))
  }catch{lista.textContent='Nie udało się przeprowadzić próby. Sprawdź połączenie z Centrum.'}
}
function mozliwosci(){
  const glosy=window.speechSynthesis?.getVoices().filter(g=>g.localService&&/^pl(-|$)/i.test(g.lang))
  const dane=[
    ['Kamera',!!navigator.mediaDevices?.getUserMedia],
    ['Bluetooth LE',!!navigator.bluetooth?.requestDevice],
    ['Pełny ekran',document.fullscreenEnabled]
  ]
  const wpisy=dane.map(([nazwa,ok])=>nazwa+' · '+(ok?'przeglądarka udostępnia API':'brak API w tym oknie'))
  wpisy.push('Lokalne głosy polskie · '+(glosy?.length||'nie wykryto'))
  $('mozliwosci').replaceChildren(...wpisy.map(t=>{const li=document.createElement('li');li.textContent=t;return li}))
}
window.speechSynthesis?.addEventListener('voiceschanged',mozliwosci)
mozliwosci()
wykonaj('stan')
const odczyt=setInterval(()=>{if(!document.hidden)wykonaj('stan',true)},15000)

function glosyLokalne(){
 const syn=window.speechSynthesis
 const sel=$('lokalne-pl'), stary=sel.value
 const lista=(syn?.getVoices()??[]).filter(v=>v.localService&&/^pl(-PL)?$/i.test(v.lang))
 sel.replaceChildren(...lista.map(v=>new Option(v.name,v.voiceURI)))
 sel.value=(lista.find(v=>v.voiceURI===stary)??lista.find(v=>/Adam/i.test(v.name))??lista[0])?.voiceURI??''
 $('odsluchaj').disabled=!lista.length||!$('frazy').value
 if(!lista.length)$('test-info').textContent='Brak lokalnego polskiego głosu w tym oknie.'
}
let czytanie
function ucisz(){
 if(czytanie){czytanie=null;window.speechSynthesis.cancel();$('test-info').textContent='Zatrzymano'}
}
$('odsluchaj').onclick=()=>{
 const syn=window.speechSynthesis
 const v=syn?.getVoices().find(v=>v.voiceURI===$('lokalne-pl').value&&v.localService&&/^pl(-PL)?$/i.test(v.lang))
 if(!v||!$('frazy').value)return glosyLokalne()
 ucisz()
 const u=czytanie=new SpeechSynthesisUtterance($('frazy').value)
 u.voice=v;u.lang='pl-PL'
 const stan=t=>{if(czytanie===u)$('test-info').textContent=t}
 u.onstart=()=>stan('Odtwarzam próbkę')
 u.onend=()=>stan('Koniec próbki. Słyszalność oceń osobiście.')
 u.onerror=()=>stan('Błąd odczytu. Sprawdź wyjście audio i głos.')
 syn.speak(u)
}
$('ucisz').onclick=ucisz
$('frazy').onchange=()=>{ucisz();$('brzmienie').textContent=$('frazy').value}
$('glos-test').ontoggle=()=>{if(!$('glos-test').open)ucisz()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)ucisz()})
window.addEventListener('pagehide',ucisz)
window.speechSynthesis?.addEventListener('voiceschanged',glosyLokalne)
