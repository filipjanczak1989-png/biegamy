const $=id=>document.getElementById(id)
const stan=document.querySelector('meta[name=sesja]').content
const nazwy=['One PWA','Wiesław Live','Integracja One','Cloud Lab','Convergence']
const data=t=>new Date(t).toLocaleString('pl-PL',{dateStyle:'medium',timeStyle:'short'})
let rev=0,wTrakcie=false
function wiersz(t,opis,kolor=''){
  const d=document.createElement('div'),c=document.createElement('code')
  d.className='wiersz'
  c.textContent=opis
  c.className=kolor
  d.append(t,c)
  return d
}
// Gotowość komputera: najpierw jedno zdanie, potem wiersze. Rada stoi tylko przy tym, czego brakuje.
function komputer(g){
  if(!g)return
  const brak=g.wiersze.filter(w=>!w.ok&&w.konieczne)
  $('werdykt').textContent=g.gotowe?'Gotowe do uruchomienia':'Jeszcze nie ruszy'
  $('werdykt').className=g.gotowe?'ok':'blad'
  $('gotowosc').replaceChildren(...[...brak,...g.wiersze.filter(w=>!brak.includes(w))].map(w=>{
    const li=document.createElement('li'),b=document.createElement('strong'),o=document.createElement('span')
    li.className=w.ok?'jest':w.konieczne?'brak':'bez'
    b.textContent=w.nazwa
    o.textContent=w.opis+(w.rada?'. '+w.rada:'')
    li.append(b,o)
    return li
  }))
}
function sklad(m){
  if(!m){$('info-sklad').textContent='To wydanie nie ma jeszcze manifestu albo jego folder nie jest gotowy.';return}
  $('info-sklad').textContent='Wydanie '+m.wydanie.slice(0,8)+' z '+data(m.z)+' · Node '+m.node+' · Three.js '+m.three+' · składników '+m.skladniki.razem+(m.skladniki.brak.length||m.skladniki.zmienione.length||m.skladniki.rozbieznosci?', nie wszystkie są zgodne':', wszystkie zgodne')
  $('info-sklad').title=m.wydanie
  const stany={dopuszczony:'dopuszczony',laboratorium:'pokaz','tylko-laboratorium':'laboratorium',niedopuszczony:'poza wydaniem'}
  $('moduly').replaceChildren(...m.moduly.map(x=>{const w=wiersz(x.nazwa,(stany[x.stan]??x.stan)+(x.commit?' · '+x.commit.slice(0,8):''),x.stan==='niedopuszczony'?'':'ok');if(x.powod)w.title=x.powod;return w}))
  $('dostawy').replaceChildren(...m.dostawy.map(x=>{const w=wiersz(x.nazwa,x.sha.slice(0,8)+(x.celowoPominieta?' · pominięta':''),x.celowoPominieta?'':'ok');w.title=x.galaz+' '+x.sha;return w}))
}
const BEZ_NUMERU=/^0{40}$/
function widok(s){
  rev=s.rev
  komputer(s.gotowosc)
  sklad(s.sklad)
  $('wspolne').textContent=s.wspolne.dziala?'BiegaMy One działa — WRÓĆ':'BiegaMy One — URUCHOM'
  $('info-wspolne').textContent='Trener, zawodnik, studio, World i Miasto Dobra w jednym oknie · wydanie '+(BEZ_NUMERU.test(s.wspolne.sha)?'jeszcze bez numeru':s.wspolne.sha.slice(0,8))+(s.wspolne.dziala?(s.wspolne.zegarek?' · z próbnym zegarkiem':' · bez próbnego zegarka, port 8191 zajęty'):'')
  $('flagship').textContent=s.flagship.dziala?'Wróć do dużego studia ↗':'Duże studio · 500 klientów ↗'
  $('info-wspolne').title=s.wspolne.sha
  $('poprzednie').textContent=s.poprzednie.dziala?'Wróć do poprzedniego wydania ↗':'Otwórz poprzednie wydanie ↗'
  $('info-poprzednie').textContent='Wydanie '+s.poprzednie.sha.slice(0,8)+'. Ma własne studio i własnych ludzi, więc obie wersje możesz mieć otwarte naraz.'+(s.poprzednie.dziala&&!s.poprzednie.zegarek?' Bez symulatora zegarka, port 8191 zajęty.':'')
  $('info-poprzednie').title=s.poprzednie.sha
  $('wejscia').hidden=s.wspolne.dziala
  $('studio-opis').textContent=s.wspolne.dziala?'Sesja trwa. Wróć do wspólnego wydania. Właściciel ma dostęp do recepcji, stanowisk i podcastu. Zawodnik znajdzie Wiesława w Laboratorium.':'Wybierz ekran startowy wspólnego wydania. Next używa danych przykładowych.'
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
  $('status').textContent=s.wspolne.dziala?'BiegaMy One działa':'Centrum gotowe'
  $('status').className=s.gotowosc&&!s.gotowosc.gotowe?'blad':''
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
  $('kandydat').textContent=live?'Otwierasz dziennik w wersji Live. Możesz wrócić do One Demo.':kopia?.blad??(kopia?(s.otwarta?'Jeśli dziennik Live działa prawidłowo, możesz ustawić go jako domyślny.':'Otwórz kopię Live do sprawdzenia. Wróć tutaj po odbiorze.'):(s.hosting?'Live · 712bc8cf z zatwierdzonego HTTPS.':'Wiesław Live · 712bc8cf. Źródło lokalne. Pliki trafią do osobnego katalogu.'))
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
async function wykonaj(akcja,cicho=false){
  if(wTrakcie)return
  if(akcja==='zatwierdz'&&!confirm('Czy kopia Live przeszła Twój odbiór? One otworzy dziennik Live. Dotychczasowy dziennik pozostanie w One Demo.'))return
  const msg=$('komunikat')
  wTrakcie=true
  const btn=document.querySelectorAll('button')
  btn.forEach(b=>b.disabled=true);if(!cicho)msg.textContent=akcja==='rc2'?'Sprawdzam RC2 i loguję konto próbne…':['wspolne','poprzednie','flagship','recepcja','stanowiska','podcast','next','lustro'].includes(akcja)?'Otwieram studio. Za pierwszym razem buduje się jego historia, to może potrwać kilka minut…':'Sprawdzam…'
  try{
    const r=await fetch('/'+akcja,{method:'POST',headers:{'X-Centrum':stan,'X-Rev':String(rev)}})
    if(r.status===424)throw Error('Brak plików startowych One. Uzupełnij kopię '+(akcja==='poprzednie'?'poprzedniego':'wspólnego')+' wydania, potem wykonaj diagnostykę.')
    if(!r.ok&&akcja==='paczka')throw Error('Nie udało się zapisać paczki. Sprawdź, czy kopia wydania jest kompletna i nietknięta.')
    if(!r.ok&&[422,423].includes(r.status)&&['recepcja','stanowiska','podcast','next','lustro','wspolne','poprzednie','flagship','rc3','wybor','rc2','atleta','atleta2','atleta3','tydzien','world2'].includes(akcja)){
      throw Error('Start zatrzymany. Sprawdź kopię wydania, Chrome i inne otwarte okna. Kliknij „Wykonaj diagnostykę”, aby odblokować ręczny start.')
    }
    if(!r.ok)throw Error(({409:'Inne okno zmieniło wybór. Wykonaj diagnostykę.',503:'Brak połączenia z GitHubem. Lokalne wersje pozostają dostępne.'})[r.status]??'Nie udało się wykonać operacji. Sprawdź pliki i dostępność serwera.')
    const s=await r.json()
    widok(s)
    if(s.paczka){
      // Plik trafia do „Pobranych”. Leży też w folderze wydania, w one/zywe-lokalne/diagnostyka.
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([s.paczka.tresc],{type:'application/json'}))
      a.download=s.paczka.nazwa
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),10000)
    }
    if(!cicho){
      msg.className=''
      msg.textContent=({diagnostyka:'Diagnostyka zakończona. Możesz ponownie wybrać wydanie.',stan:'Sprawdzono lokalne pliki i serwery · '+data(Date.now()),sprawdz:'Odczytano checkpointy. Wersja lokalna bez zmian.',pobierz:'Kopia gotowa do odbioru. Domyślna wersja bez zmian.',zatwierdz:'Ustawiono Live jako domyślne wydanie.',przywroc:'Przywrócono One Demo.',paczka:s.paczka?(s.paczka.razem?'Paczka zapisana w „Pobranych”. Błędów: '+s.paczka.razem+', różnych: '+s.paczka.rodzajow+'. ':'Paczka zapisana w „Pobranych”. W dzienniku nie ma żadnego błędu. ')+'Nie ma w niej danych osób.':''})[akcja]??'Otwarto osobne okno.'
    }
  }catch(e){
    msg.className='blad'
    msg.textContent=e instanceof TypeError?'Brak połączenia z centrum. Otwórz skrót ponownie.':e.message
    if(e instanceof TypeError){clearInterval(odczyt);$('status').className='blad';$('status').textContent='Centrum offline'}
  }finally{wTrakcie=false;btn.forEach(b=>b.disabled=false)}
}
document.querySelectorAll('button').forEach(b=>b.onclick=()=>wykonaj(b.id==='stan'?'diagnostyka':b.id))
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
const odczyt=setInterval(()=>{if(!document.hidden)wykonaj('stan',true)},60000)
