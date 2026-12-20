import {bilety} from './bilety.mjs'
import {przygotuj} from './android/pakiet.mjs'
import {readFileSync} from 'node:fs'
import {oryginal} from './oryginal.mjs'
import {grupa} from './zespol.mjs'
import {serwer} from './serwer.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {mkdtempSync,writeFileSync,mkdirSync,rmSync} from 'node:fs'
import {setTimeout as czekaj} from 'node:timers/promises'
import assert from 'node:assert/strict'
const chrome=process.env.BM_CHROMIUM
assert.ok(chrome)
const kody=bilety()
const chroniony=serwer(null,null,undefined,kody).listen(0,'127.0.0.1')
await once(chroniony,'listening')
const duzy=serwer(null,null,grupa(500)).listen(0,'127.0.0.1')
await once(duzy,'listening')
const adresDuzy='http://127.0.0.1:'+duzy.address().port
const http=serwer().listen(0,'127.0.0.1')
await once(http,'listening')
const adres='http://127.0.0.1:'+http.address().port
const profil=mkdtempSync(join(tmpdir(),'one-proba-'))
const proc=spawn(chrome,['--headless=new','--enable-webgl','--disable-extensions','--disable-sync','--no-first-run',
  '--dns-prefetch-disable','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--disable-background-networking','--remote-debugging-pipe','--user-data-dir='+profil,'about:blank'],
  {stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true})
const zamkniety=once(proc,'close')
const pytania=new Map()
let izolacja
let ramkaId
const zasoby=[]
http.on('request',req=>zasoby.push(req.url))
let bufor='',nr=0,sessionId,blad=false,koniec=false
const poczatek=performance.now()
let etap='wejście'
let odlaczona=false
let awaria=false
const diagnostyka=zdarzenie=>console.log({etap,zdarzenie,ms:Math.round(performance.now()-poczatek),odlaczona,awaria})
const limit=setTimeout(()=>{diagnostyka('limit czasu');proc.kill()},150000)
function przerwij(){
  koniec=true
  for(const p of pytania.values())p.blad(Error('Brak Chromium'))
  pytania.clear()
}
proc.once('close',przerwij)
proc.stdio[3].on('error',przerwij)
proc.stdio[4].on('error',przerwij)
proc.stdio[4].setEncoding('utf8')
proc.stdio[4].on('data',fragment=>{
  bufor+=fragment
  while(bufor.includes('\0')){
    const i=bufor.indexOf('\0')
    const m=JSON.parse(bufor.slice(0,i))
    bufor=bufor.slice(i+1)
    if(m.method==='Fetch.requestPaused'&&m.sessionId===sessionId)void izolacja.przechwyc(m.params)
    if(m.method==='Page.javascriptDialogOpening'){
      const dozwolone=['Odebrać dostęp w tym studiu do restartu próby?',
        'Przywrócić początkowe role w tej organizacji? Zgoda na analizę pozostanie wyłączona.']
      const accept=m.params.type==='confirm'&&dozwolone.includes(m.params.message)&&m.params.url===adres+'/'
      if(!accept)blad=true
      void polecenie('Page.handleJavaScriptDialog',{accept})
    }
    if(m.method==='Runtime.executionContextCreated'&&m.params.context.auxData?.isDefault)ramkaId=m.params.context.id
    if(m.method==='Network.requestWillBeSent')zasoby.push(m.params.request.url)
    if(m.method==='Runtime.exceptionThrown'){
      console.log(izolacja?'Błąd skryptu wejścia lokalnego':m.params.exceptionDetails.exception?.description?.slice(0,240))
      blad=true
    }
    if(etap==='World'){
      if(m.method==='Inspector.targetCrashed'||m.method==='Target.targetCrashed'){
        awaria=true
        diagnostyka('awaria procesu')
      }
      if(m.method==='Target.detachedFromTarget'&&m.params.sessionId===sessionId){
        odlaczona=true
        diagnostyka('odłączenie ramki')
      }
    }
    const p=pytania.get(m.id)
    if(!p)continue
    pytania.delete(m.id)
    if(m.error){diagnostyka(p.method);p.blad(Error(m.error.message))}
    else p.ok(m.result)
  }
})
function polecenie(method,params={}){
  return new Promise((ok,blad)=>{
    if(koniec)return blad(Error('Przerwane'))
    const id=++nr
    pytania.set(id,{ok,blad,method})
    proc.stdio[3].write(JSON.stringify({method,params,id,sessionId})+'\0')
  })
}
async function js(expression){
  const w=await polecenie('Runtime.evaluate',{expression,returnByValue:true,userGesture:true})
  assert.ok(!w.exceptionDetails,expression)
  return w.result.value
}
async function ekran(t){
  for(let i=0;i<80;i++){
    if(await js("document.querySelector('main')!==null && !document.querySelector('main').inert && document.body.innerText.includes("+JSON.stringify(t)+")"))return
    await czekaj(80)
  }
  throw Error('Nie wyświetlono '+t)
}
async function klik(t){
  await ekran(t)
  await js("[...document.querySelectorAll('button')].find(x=>x.textContent==="+JSON.stringify(t)+").click()")
}
async function rozmiar(width,height){
  await polecenie('Emulation.setDeviceMetricsOverride',{width,height,mobile:false,deviceScaleFactor:1})
}
async function foto(n,t){
  await ekran(t)
  await czekaj(180)
  assert.ok(await js('document.documentElement.scrollWidth<=innerWidth'),n)
  const {data}=await polecenie('Page.captureScreenshot',{format:'jpeg',quality:86})
  const obraz=process.env.BM_PROBA_LOKALNA==='1'&&!n.startsWith('ix-')?join(profil,n+'.jpg'):new URL('./widoki/'+n+'.jpg',import.meta.url)
  writeFileSync(obraz,Buffer.from(data,'base64'))
  console.log(n)
}
async function rola(i){
  await js("(()=>{const s=document.querySelector('nav select');s.selectedIndex="+i+";s.dispatchEvent(new Event('change'))})()")
}
try{
  mkdirSync(new URL('./widoki/',import.meta.url),{recursive:true})
  const {targetId}=await polecenie('Target.createTarget',{url:'about:blank'})
  sessionId=(await polecenie('Target.attachToTarget',{targetId,flatten:true})).sessionId
  await polecenie('Runtime.enable')
  await polecenie('Network.enable')
  await polecenie('Page.enable')
  if(!process.argv.includes('--telefon'))await scenariuszKlubu()
  async function scenariuszKlubu(){
  await rozmiar(1366,820)
  await polecenie('Page.navigate',{url:adres})
  await foto('konta','Wybierz perspektywę')
  await klik('Studio • trzy role')
  await foto('trener','Plan tygodnia')
  await klik('Przygotuj szkic')
  await foto('zmiana','Podgląd zmiany')
  await klik('Zatwierdź zmianę')
  await ekran('Plan zatwierdzony')
  // Druga, niezależna sesja syntetycznego zawodnika wycofuje zgodę.
  const post=async(typ,q,sesja)=>fetch(adres+'/v1',{method:'POST',headers:{origin:adres,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja})})
  const zawodnik=await (await post('demo',{konto:'b2'})).json()
  assert.equal((await post('zgoda',{tak:false},zawodnik)).status,200)
  await ekran('Lista została odświeżona')
  assert.equal(await js("document.body.innerText.includes('Zawodnik 02')"),false)
  await rola(1)
  await ekran('Mój tydzień')
  assert.equal(await js("document.querySelector('.tydzien b').textContent"),'Mobilność')
  await rozmiar(390,844)
  await foto('telefon','Mój tydzień')
  await rozmiar(1366,940)
  await foto('wspolny','Mój tydzień')
  await klik('Mój dzień')
  await foto('dzien-nowy','Mobilność w tygodniu')
  assert.equal(await js("document.querySelectorAll('.dni-planu li').length"),7)
  assert.equal(await js("document.querySelectorAll('.dni-planu [aria-current=date]').length"),1)
  await rozmiar(390,844)
  await foto('dzien-nowy-telefon','Wyzwanie dnia')
  assert.ok(await js("document.querySelector('.akcje-dnia').getBoundingClientRect().bottom<=innerHeight"))
  await rozmiar(820,1100)
  await foto('dzien-nowy-tablet','Cel tygodnia')
  await rozmiar(1366,940)
  await klik('Jedzenie')
  await ekran('Dodaj posiłek')
  await js("document.querySelector('input[type=number]').value=350")
  await klik('Dodaj posiłek')
  await foto('jedzenie','Razem · 350 kcal')
  await rozmiar(820,1100)
  await foto('tablet','Razem · 350 kcal')
  await js("document.querySelector('details').open=true;document.querySelectorAll('details input').forEach((e,i)=>e.value=[150,200,6,8,26][i])")
  await klik('Zapisz porcję')
  await ekran('Razem · 650 kcal')
  await foto('porcja','Skład z etykiet (1 z 2) · Białko 9 g')
  await klik('Pokaż posiłki')
  await ekran('Brak posiłków.')
  await js("document.querySelector('input[type=date]').value=document.querySelector('input[type=date]').max")
  await klik('Pokaż posiłki')
  await ekran('tylko odczyt')
  assert.equal(await js("document.querySelector('.zapis [aria-live]').innerText.includes('650 kcal')"),true)
  await klik('Wróć do tygodnia')
  await klik('Mój dzień')
  await ekran('Jedzenie · 650 kcal')
  await klik('Wiadomości')
  await ekran('Wyślij')
  await rozmiar(1366,940)
  await klik('Wróć do tygodnia')
  await klik('Wiadomości')
  await klik('Wyślij')
  await ekran('Wiadomość zapisana lokalnie.')
  await klik('Wróć do tygodnia')
  await klik('Odznaki')
  await ekran('Oryginalny katalog')
  assert.ok(await js("document.querySelectorAll('article').length>=144"))
  await foto('odznaki','Pierwszy krok')
  await rozmiar(390,844)
  await foto('medale','Pierwszy krok')
  await rozmiar(1366,940)
  assert.ok(await js("Array.from(document.querySelectorAll('article img')).some(i=>i.naturalWidth>0)"))
  await klik('Wróć do tygodnia')
  await klik('Miasto Dobra')
  await ekran('Wynik historyczny niedostępny.')
  await ekran('2026-08-15 do 2026-09-20')
  await foto('miasto','Warunki odznak akcji')
  await klik('Wróć do tygodnia')
  assert.ok(!zasoby.some(x=>x.includes('/world/')||x.includes('/silnik/')))
  await klik('Kalendarz')
  await ekran('Plan zatwierdzony ·')
  await czekaj(1200)
  await foto('tydzien','Wróć do tygodnia')
  assert.equal(await js("document.querySelector('iframe')?.dataset.gotowy"),'tak')
  await klik('Wróć do tygodnia')
  await klik('Ćwicz · Wt · 0/16')
  await ekran('Potwierdź powtórzenie')
  await czekaj(5400)
  await klik('Potwierdź powtórzenie')
  await ekran('1 / 8')
  await foto('mobilnosc','1 / 8')
  await klik('Pauza')
  await klik('Wróć do tygodnia')
  await ekran('Wznów · Wt · 1/16')
  await rola(0)
  await ekran('Wt 1/16')
  await rola(1)
  await klik('Wznów · Wt · 1/16')
  await ekran('1 / 8')
  for(let i=2;i<=8;i++){
    await klik('Potwierdź powtórzenie')
    await ekran(i===8?'Przerwa ·':i+' / 8')
  }
  await klik('Zakończ')
  await klik('Wznów · Wt · 8/16')
  await ekran('Most')
  await klik('Zakończ')
  await klik('Wznów · Wt · 8/16')
  await ekran('Most')
  await czekaj(15500)
  await ekran('0 / 8')
  for(let i=1;i<=8;i++){
    await klik('Potwierdź powtórzenie')
    await ekran(i===8?'Mobilność ukończona':i+' / 8')
  }
  await ekran('Trener zobaczy wynik, jeśli ma dostęp.')
  await foto('koniec','16 / 16')
  await klik('Wróć do tygodnia')
  await ekran('Podsumowanie · Wt · 16/16')
  await klik('Historia')
  await klik('Zapisz w historii · Wt')
  await ekran('Zapisano ukończoną mobilność')
  await klik('Wróć do tygodnia')
  await klik('Społeczność')
  await klik('Udostępnij mobilność · Wt')
  await foto('grupa','Wpis jest widoczny dla grupy.')
  const [publikacja]=await (await post('wpisyGrupy',{},zawodnik)).json()
  const numer={nr:publikacja.nr}
  for(const akcja of ['reakcja','wsparcie'])assert.equal((await post(akcja,numer,zawodnik)).status,200)
  await klik('Odśwież widok')
  await foto('wsparcie','Wiadomość z grupy · Brawo za regularność!')
  await klik('Wycofaj wpis · Wt')
  await ekran('Grupa nie widzi już tego wpisu.')
  await klik('Odśwież widok')
  await ekran('Wpis wycofany.')
  assert.deepEqual(await (await post('wpisyGrupy',{},zawodnik)).json(),[])
  await klik('Wróć do tygodnia')
  await ekran('Podsumowanie · Wt · 16/16')
  await rola(0)
  await ekran('Wt 16/16')
  await klik('Analiza serii')
  await klik('Dodaj komentarz')
  await foto('analiza-serii','Komentarz zapisany przy serii.')
  await klik('Wróć do planowania')
  await klik('Raport sezonu')
  await ekran('Zapisane sesje mobilności · 1')
  await js("document.querySelector('main details').open=true")
  await foto('sezon','Z komentarzem · 1')
  await klik('Odtwórz wcześniejszy tydzień w szkicu')
  await ekran('Podgląd zmiany')
  await klik('Odrzuć')
  await ekran('Odrzucono szkic.')
  await ekran('Wt 16/16')
  await klik('Wiadomości')
  await klik('Oznacz jako przeczytaną')
  await ekran('Wiadomość przeczytana.')
  await klik('Wyślij')
  await ekran('Wiadomość zapisana lokalnie.')
  await rola(1)
  await ekran('Nieprzeczytane wśród ostatnich 30 wiadomości · 1')
  await klik('Wiadomości')
  await foto('skrzynka','Oznacz jako przeczytaną')
  await klik('Oznacz jako przeczytaną')
  await ekran('Wiadomość przeczytana.')
  await klik('Wróć do tygodnia')
  await klik('Czesław Next')
  await czekaj(1500)
  await foto('next','Wróć do tygodnia')
  await klik('Wróć do tygodnia')
  etap='World'
  diagnostyka('otwarcie')
  await klik('World')
  await czekaj(3000)
  await foto('world','Wróć do tygodnia')
  assert.ok(zasoby.some(x=>x.includes('/world/three.module.js')))
  const rodzic=sessionId
  sessionId=undefined
  const cele=await polecenie('Target.getTargets')
  const cel=cele.targetInfos.find(t=>t.url===adres+'/world/index.html')
  sessionId=cel?(await polecenie('Target.attachToTarget',{targetId:cel.targetId,flatten:true})).sessionId:rodzic
  const ramka=async expression=>{
    const wynik=await polecenie('Runtime.evaluate',{contextId:cel?undefined:ramkaId,expression,returnByValue:true})
    if(wynik.exceptionDetails)throw Error(wynik.exceptionDetails.exception?.description??'Błąd ramki')
    return wynik.result.value
  }
  await polecenie('Inspector.enable')
  await ramka("window.utrataGPU=false;document.querySelector('canvas').addEventListener('webglcontextlost',()=>window.utrataGPU=true);true")
  assert.equal(await ramka("document.visibilityState"),'visible')
  assert.equal(await ramka("document.querySelector('#start').disabled"),false)
  diagnostyka('gotowy renderer')
  await ramka("(()=>{const e=document.querySelector('#grafika');e.value='Medium';e.dispatchEvent(new Event('change'))})()")
  await ramka("document.querySelector('#naped').value='symulator';document.querySelector('#start').click()")
  const odczyt=()=>ramka("parseInt(document.querySelector('#metry').textContent)")
  for(let i=0;i<100&&await odczyt()<26;i++)await czekaj(200)
  const dystans=await odczyt()
  const punkty=await ramka("Number(document.querySelector('#punkty').textContent)")
  console.log({dystans,punkty})
  if(dystans<26)console.log(await ramka("JSON.stringify([document.visibilityState,document.querySelector('#tekst')?.textContent, document.querySelector('#dalej')?.hidden])"))
  assert.ok(dystans>=26&&punkty>=10)
  const graId=sessionId
  sessionId=rodzic
  await foto('world-bieg','Wróć do tygodnia')
  sessionId=graId
  const pauza=()=>ramka("document.querySelector('#pauza').click()")
  await pauza()
  const przed=await odczyt()
  await czekaj(550)
  assert.equal(await odczyt(),przed)
  await pauza()
  await czekaj(1500)
  assert.ok(await odczyt()>przed)
  for(let i=0;i<20&&!await ramka("document.querySelector('#fps').textContent");i++)await czekaj(100)
  const obraz=await ramka("({fps:document.querySelector('#fps').textContent,utrata:window.utrataGPU,widoczna:!document.hidden})")
  assert.match(obraz.fps,/^[1-9]\d* FPS$/)
  assert.equal(obraz.utrata,false)
  assert.equal(obraz.widoczna,true)
  console.log(obraz)
  // Jednorazowe opóźnienie następnego żądania, bez blokowania głównego wątku.
  const oczekuj=async warunek=>{
    for(let i=0;i<80;i++){
      if(await ramka(warunek))return
      await czekaj(100)
    }
    throw Error('World nie osiągnął stanu: '+warunek)
  }
  await ramka("(()=>{const raf=window.requestAnimationFrame;window.requestAnimationFrame=fn=>{window.requestAnimationFrame=raf;return setTimeout(()=>raf(fn),650)}})()")
  const powod="document.querySelector('canvas').dataset.pauza"
  await oczekuj(powod+"==='klatka'")
  const przedAwaria=await odczyt()
  const opoznienie=await ramka("Number(document.querySelector('canvas').dataset.opoznienie)")
  assert.ok(opoznienie>500)
  sessionId=rodzic
  await foto('ix-pauza','Wróć do tygodnia')
  sessionId=graId
  assert.equal(await ramka("document.querySelector('#grafika').value"),'Medium')
  assert.equal(await ramka("document.querySelector('#oszczedny').getClientRects().length"),1)
  await ramka("document.querySelector('#oszczedny').click()")
  assert.equal(await ramka("document.querySelector('#grafika').value"),'Low')
  assert.equal(await odczyt(),przedAwaria)
  await pauza()
  await oczekuj("parseInt(document.querySelector('#metry').textContent)>"+przedAwaria)
  const rozszerzenie=await ramka("!!(window.symulacjaUtraty=document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context'))")
  if(rozszerzenie){
    await ramka("window.symulacjaUtraty.loseContext()")
    await oczekuj(powod+"==='webgl'")
    const zapamietane=await odczyt()
    assert.equal(await ramka("document.querySelector('#pauza').disabled"),true)
    await czekaj(400)
    await ramka("window.symulacjaUtraty.restoreContext()")
    await oczekuj(powod+"==='odzyskano'")
    assert.equal(await odczyt(),zapamietane)
    await pauza()
    await oczekuj("parseInt(document.querySelector('#metry').textContent)>"+zapamietane)
  }
  console.log({opoznienie,rozszerzenie})
  await ramka("document.querySelector('#stop').click()")
  sessionId=rodzic
  await ekran('Wynik wirtualny zapisany')
  diagnostyka('zapis')
  etap='po grze'
  await klik('Wróć do tygodnia')
  await ekran('World · symulator')
  await js("[...document.querySelectorAll('summary')].find(x=>x.textContent.startsWith('World ·')).click()")
  await ekran('Ostatnie rozgrywki')
  assert.equal(await js("document.querySelectorAll('details[open] ol li').length"),1)
  await klik('Miasto Dobra')
  await ekran('Wynik wirtualny nie kwalifikuje się.')
  await klik('Zamknij próbę World')
  await foto('archiwum','Archiwum próby · bez naliczenia')
  await klik('Wróć do tygodnia')
  assert.equal(zasoby.filter(x=>/^https?:/.test(x)&&!x.startsWith(adres+'/')).length,0)
  await klik('Wczytaj dwie próbki')
  await ekran('To ten sam trening')
  await js("window.scrollTo(0,document.body.scrollHeight)")
  await foto('import','Suma próby · 5 km')
  await klik('To ten sam trening')
  await ekran('Wszystkie wpisy rozpatrzone')
  await klik('Sprawdź odznaki próbne')
  await ekran('Nowe odznaki próbne · 4')
  await js("(()=>{const s=document.querySelector('option[value=proba]').parentElement;s.value='proba';s.dispatchEvent(new Event('change'))})()")
  assert.equal(await js("document.querySelectorAll('article').length"),4)
  await foto('odznaki-proby','Nowe odznaki próbne · 4')
  await klik('Wróć do tygodnia')
  await klik('Cofnij decyzję')
  await ekran('To dwa treningi')
  await klik('To ten sam trening')
  await ekran('Wszystkie wpisy rozpatrzone')
  assert.ok(await js("document.body.innerText.includes('Suma próby · 5 km')"))
  await klik('Sprawdź odznaki próbne')
  await ekran('Nowe odznaki próbne · 0')
  await klik('Wróć do tygodnia')
  await ekran('Wszystkie wpisy rozpatrzone')
  await js("document.querySelector('.importy details').open=true;document.querySelector('.importy input').value=4000")
  await klik('Zapisz korektę')
  await ekran('Tempo w ruchu · 6:15 /km')
  await js("document.querySelector('.importy details').open=true;window.scrollTo(0,document.body.scrollHeight)")
  await foto('korekta','Wkład do celu w tygodniu importu · 13%')
  await klik('Wycofaj z raportu')
  await ekran('Tempo w ruchu · brak danych')
  await js("document.querySelector('.importy details').open=true")
  await klik('Przywróć do raportu')
  await ekran('Tempo w ruchu · 6:15 /km')
  await rola(0)
  await ekran('Tempo w ruchu · 6:15 /km')
  await rola(1)
  await ekran('Wszystkie wpisy rozpatrzone')
  await js("window.scrollTo(0,0)")
  await rozmiar(390,844)
  await klik('Historia')
  await foto('historia-serii','Trener · Seria ukończona.')
  await klik('Oceń odznaki mobilności')
  await ekran('Nowe odznaki za mobilność')
  await rozmiar(1366,940)
  await rola(2)
  await klik('Zarezerwuj')
  await klik('Potwierdź wejście')
  await klik('Rozpocznij sesję')
  await ekran('Sesja trwa.')
  await czekaj(1200)
  await klik('Zakończ sesję')
  await foto('wizyta','Raport wizyty')
  await rola(1)
  await klik('Moje wizyty')
  await ekran('Pozostałe wejścia na karnecie · 3')
  await rozmiar(390,844)
  await foto('ix-wizyta','Sesja zakończona ·')
  await rozmiar(1366,940)
  await klik('Wróć do tygodnia')
  await ekran('Moje wizyty')
  await rola(2)
  await ekran('Raport wizyty')
  await klik('Symuluj parowanie')
  await foto('studio','Połączono w symulacji')
  await klik('Odbierz dostęp')
  await ekran('Dostęp odwołany.')
  assert.equal((await post('demo',{konto:'b2'})).status,403)
  await klik('Przywróć członkostwo · Zawodnik 02')
  await ekran('Przywrócono członkostwo testowe.')
  const przywrocony=await (await post('demo',{konto:'b2'})).json()
  assert.equal((await (await post('wlasne',{},przywrocony)).json()).zgoda,false)
  await klik('Zmień konto')
  await klik('Administrator siłowni')
  await ekran('Zarządzanie stanowiskami')
  assert.equal(await js("document.body.innerText.includes('Zarezerwuj')"),false)
  await klik('Symuluj parowanie')
  await foto('administrator','Połączono w symulacji')
  await klik('Odłącz')
  await ekran('Symuluj parowanie')
  await klik('Zmień konto')
  await klik('Operator platformy')
  await foto('operator','Dziennik operatora')
  assert.equal(await js("document.body.innerText.includes('Zawodnik 01')"),false)
  // Dwie karty w jednym profilu przeglądarki, dwie odrębne sesje serwera.
  const kartaTrenera=sessionId
  sessionId=undefined
  const druga=await polecenie('Target.createTarget',{url:'about:blank'})
  const kartaZawodnika=(await polecenie('Target.attachToTarget',{targetId:druga.targetId,flatten:true})).sessionId
  sessionId=kartaZawodnika
  await polecenie('Page.enable')
  await polecenie('Runtime.enable')
  await polecenie('Page.navigate',{url:adres})
  await klik('Zawodnik 02')
  await klik('Moje wizyty')
  await ekran('Pozostałe wejścia na karnecie · 4')
  await ekran('Brak rezerwacji.')
  assert.equal(await js("document.body.innerText.includes('Sesja zakończona')"),false)
  await klik('Wróć do tygodnia')
  await klik('Przywróć dostęp trenerowi')
  await ekran('Zaktualizowano zgodę testową.')
  sessionId=kartaTrenera
  await polecenie('Page.bringToFront')
  await klik('Zmień konto')
  await klik('Studio • trzy role')
  await klik('Zawodnik 02')
  await klik('Wiadomości')
  await ekran('Rozmowa testowa')
  sessionId=kartaZawodnika
  await polecenie('Page.bringToFront')
  await klik('Cofnij dostęp trenerowi')
  await ekran('Zaktualizowano zgodę testową.')
  sessionId=kartaTrenera
  assert.ok(await js("document.hidden && getComputedStyle(document.querySelector('main')).visibility==='hidden'"))
  await polecenie('Page.bringToFront')
  await ekran('Plan tygodnia')
  assert.equal(await js("document.body.innerText.includes('Zawodnik 02')||document.body.innerText.includes('Rozmowa testowa')"),false)
  console.log('Dwie karty • wycofanie zgody w trakcie rozmowy')
  sessionId=undefined
  await polecenie('Target.closeTarget',{targetId:druga.targetId})
  sessionId=kartaTrenera
  await polecenie('Page.navigate',{url:adresDuzy})
  await ekran('Wybierz perspektywę')
  await klik('Studio • trzy role')
  await ekran('Wyniki · 500')
  await klik('Następna')
  await ekran('Zawodnik 13')
  await klik('Zawodnik 18')
  await ekran('Plan tygodnia')
  await rola(1)
  await ekran('Mój tydzień')
  await rola(0)
  await ekran('Zawodnik 18')
  assert.equal(await js("document.querySelector('[aria-pressed=true]').textContent"),'Zawodnik 18')
  await js("document.querySelector('input[type=search]').value='500'")
  await klik('Szukaj')
  await foto('zespol','Zawodnik 500')
  await klik('Zamień dni')
  await ekran('Podgląd zmiany')
  await klik('Odrzuć')
  await ekran('Odrzucono szkic.')
  await rozmiar(390,844)
  await foto('zespol-telefon','Zawodnik 500')
  const polaDni="document.querySelectorAll('.tydzien button')"
  const planTygodnia=()=>js("Array.from(document.querySelectorAll('.tydzien b'),b=>b.textContent)")
  const planPrzed=await planTygodnia()
  const wybierzDzien=async i=>{
    await js(polaDni+'['+i+'].focus()')
    for(const type of ['keyDown','keyUp'])await polecenie('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:type==='keyDown'?'\r':''})
  }
  await wybierzDzien(0)
  await ekran('wybierz drugi dzień')
  assert.equal(await js("document.activeElement===document.querySelector('.tydzien button')"),true)
  await wybierzDzien(0)
  await ekran('Anulowano wybór.')
  await wybierzDzien(0)
  await ekran('wybierz drugi dzień')
  await wybierzDzien(1)
  await ekran('Podgląd zmiany')
  assert.deepEqual(await planTygodnia(),[planPrzed[1],planPrzed[0],...planPrzed.slice(2)])
  await klik('Odrzuć')
  await ekran('Odrzucono szkic.')
  assert.deepEqual(await planTygodnia(),planPrzed)
  await js("(()=>{const d="+polaDni+",dataTransfer=new DataTransfer();d[0].dispatchEvent(new DragEvent('dragstart',{dataTransfer}));d[1].dispatchEvent(new DragEvent('drop',{dataTransfer,bubbles:true}))})()")
  await ekran('Podgląd zmiany')
  assert.deepEqual(await planTygodnia(),[planPrzed[1],planPrzed[0],...planPrzed.slice(2)])
  await klik('Odrzuć')
  await ekran('Odrzucono szkic.')
  assert.deepEqual(await planTygodnia(),planPrzed)
  console.log('Trener • Enter, anulowanie, zamiana, zdarzenia przeciągania, odrzucenie')
  await js("document.querySelector('.tydzien').scrollIntoView({block:'center'})")
  await foto('plan-mobilny','Zawodnik 500')
  await js("document.querySelector('main details').open=true;document.querySelector('details input').value='Zawodnik 01'")
  await klik('Znajdź tydzień')
  await klik('Kopiuj do szkicu')
  await ekran('Podgląd zmiany')
  assert.equal(await js("document.querySelector('[aria-pressed=true]').textContent"),'Zawodnik 500')
  await klik('Odrzuć')
  await ekran('Odrzucono szkic.')
  assert.equal(blad,false)
  }
  etap='kod'
  await rozmiar(390,844)
  await polecenie('Page.navigate',{url:'http://127.0.0.1:'+chroniony.address().port})
  await foto('mobile-logowanie','Zaloguj się')
  await js("document.querySelector('.centrum-link').click()")
  await ekran('Postęp integracji')
  await ekran('Wspólna aplikacja')
  assert.ok(await js("document.querySelectorAll('#obrazy img').length>=42"))
  assert.ok(await js("document.documentElement.scrollWidth<=innerWidth"))
  await foto('mobile-odbior','Centrum odbioru')
  await js("document.querySelector('header a').click()")
  await ekran('Zaloguj się')
  const wpiszKod=async text=>{
    await js("document.querySelector('.logowanie input').focus()")
    await polecenie('Input.insertText',{text})
  }
  await wpiszKod('niepoprawny')
  await klik('Zaloguj się')
  await ekran('Kod jest nieprawidłowy')
  assert.equal(await js("document.querySelector('.logowanie input').value"),'')
  await wpiszKod(kody.wydaj('DeMo'))
  for(const type of ['keyDown','keyUp'])await polecenie('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:type==='keyDown'?'\r':''})
  await ekran('Plan tygodnia')
  await klik('Zmień konto')
  await ekran('Zaloguj się')
  await js("(()=>{const e=document.querySelector('.logowanie select');e.value='b2';e.dispatchEvent(new Event('change'))})()")
  await wpiszKod(kody.wydaj('B2'))
  await klik('Zaloguj się')
  await ekran('Mój tydzień')
  console.log('Logowanie • odmowa, Enter, przycisk, zmiana konta')
  etap='pakiet bez serwera'
  sessionId=undefined
  const tryb=await polecenie('Target.createTarget',{url:'about:blank'})
  sessionId=(await polecenie('Target.attachToTarget',{targetId:tryb.targetId,flatten:true})).sessionId
  await polecenie('Runtime.enable')
  await polecenie('Page.enable')
  await rozmiar(390,844)
  const baza='https://appassets.androidplatform.net/'
  const zApk=process.env.BM_ZASOBY_APK
  const dir=zApk||join(profil,'pakiet')
  const pliki=przygotuj(join(profil,'pakiet'))
  if(zApk){
    for(const n of pliki){
      if(n!=='znak.png')assert.deepEqual(readFileSync(join(dir,n)),readFileSync(join(profil,'pakiet',n)),n)
    }
    console.log('Odczyt bezpośrednio z rozpakowanych zasobów APK',pliki.length)
  }
  const polityka=readFileSync(new URL('./android/app/src/main/java/run/biegamy/one/lab/Panel.kt',import.meta.url),'utf8').match(/"Content-Security-Policy" to "([^"]+)"/)[1]
  const odmowy=[]
  izolacja={async przechwyc({requestId,request}){
    const nazwa=request.url.slice(baza.length)||'index.html'
    if(!request.url.startsWith(baza)||!pliki.includes(nazwa)||request.method!=='GET'){
      odmowy.push(nazwa)
      return polecenie('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'})
    }
    const typ={png:'image/png',css:'text/css',html:'text/html',mjs:'text/javascript',js:'text/javascript'}[nazwa.split('.').at(-1)]
    await polecenie('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[
      {name:'Content-Type',value:typ+'; charset=utf-8'},
      {name:'Content-Security-Policy',value:polityka}
    ],body:readFileSync(join(dir,nazwa)).toString('base64')})
  }}
  await polecenie('Fetch.enable',{patterns:[{urlPattern:'*'}]})
  await polecenie('Emulation.setTimezoneOverride',{timezoneId:'America/New_York'})
  const zamroz=async data=>(await polecenie('Page.addScriptToEvaluateOnNewDocument',{source:'Date.now=()=>'+Date.parse(data)})).identifier
  const pierwszaData=await zamroz('2026-01-04T22:59:00Z')
  await polecenie('Page.navigate',{url:baza})
  await ekran('2026-01-04')
  await klik('Jedzenie')
  await ekran('Dodaj posiłek')
  await js("document.querySelector('input[type=number]').value=350")
  await klik('Dodaj posiłek')
  await ekran('Razem · 350 kcal')
  await js("document.querySelector('details').open=true;document.querySelectorAll('details input').forEach((e,i)=>e.value=[150,200,6,8,26][i])")
  await klik('Zapisz porcję')
  await ekran('Razem · 650 kcal')
  await ekran('Skład z etykiet (1 z 2) · Białko 9 g')
  await klik('Dzień')
  await foto('mobile-dzien','Jedzenie · 650 kcal')
  await klik('Ćwicz · Wt · 0/16')
  await foto('mobile-ruch','Potwierdź powtórzenie')
  await ekran('Potwierdź powtórzenie')
  await czekaj(5400)
  await klik('Potwierdź powtórzenie')
  await ekran('1 / 8')
  await polecenie('Page.reload',{ignoreCache:true})
  await foto('android-offline','Wznów · Wt · 1/16')
  await ekran('Mój dzień')
  await klik('Historia')
  await ekran('W toku')
  await klik('Dzień')
  await klik('Wznów · Wt · 1/16')
  await ekran('1 / 8')
  await klik('Pauza')
  assert.equal(await js("[...document.querySelectorAll('button')].find(x=>x.textContent==='Potwierdź powtórzenie').disabled"),true)
  await klik('Wznów')
  // Zapis przerwany przed zatwierdzeniem nie powinien zwiększyć licznika.
  await js("(()=>{const t=IDBObjectStore.prototype;const zapis=t.put;t.put=function(...args){t.put=zapis;const r=zapis.apply(this,args);this.transaction.abort();return r}})()")
  await klik('Potwierdź powtórzenie')
  await ekran('Nie potwierdzono zapisu')
  await klik('Sprawdź zapis')
  await klik('Wznów · Wt · 1/16')
  for(let i=2;i<=8;i++){
    await klik('Potwierdź powtórzenie')
    await ekran(i===8?'Przerwa ·':i+' / 8')
  }
  await polecenie('Page.reload',{ignoreCache:true})
  await klik('Wznów · Wt · 8/16')
  await ekran('Most')
  await czekaj(15500)
  await ekran('0 / 8')
  for(let i=1;i<=8;i++){
    await klik('Potwierdź powtórzenie')
    await ekran(i===8?'Mobilność ukończona':i+' / 8')
  }
  await ekran('16 / 16')
  await ekran('Wynik zapisano tylko na tym urządzeniu.')
  await polecenie('Page.reload',{ignoreCache:true})
  await klik('Podsumowanie · Wt · 16/16')
  await ekran('Mobilność ukończona')
  await ekran('Wynik zapisano tylko na tym urządzeniu.')
  assert.equal(await js("document.body.innerText.includes('Trener zobaczy')"),false)
  assert.equal(await js("[...document.querySelectorAll('button')].find(x=>x.textContent==='Potwierdź powtórzenie').hidden"),true)
  console.log('Offline • 1/16, anulowanie transakcji, powrót po 8/16 i 16/16')
  await klik('Wróć do tygodnia')
  await ekran('Jedzenie · 650 kcal')
  await polecenie('Page.removeScriptToEvaluateOnNewDocument',{identifier:pierwszaData})
  await zamroz('2026-01-04T23:01:00Z')
  await polecenie('Emulation.setTimezoneOverride',{timezoneId:'Asia/Tokyo'})
  await polecenie('Page.reload',{ignoreCache:true})
  await ekran('2026-01-05')
  await ekran('Ćwicz · Wt · 0/16')
  await ekran('Dziś nie ma jeszcze wpisów.')
  await klik('Jedzenie')
  await klik('Pokaż posiłki')
  await ekran('2026-01-04 · tylko odczyt')
  await ekran('Razem · 650 kcal')
  await ekran('Białko 9 g')
  await js("document.querySelector('.zapis [aria-live]').scrollIntoView({block:'center'})")
  await foto('ix-archiwum','Tłuszcz 12 g')
  await klik('Dzień')
  await ekran('Dziś nie ma jeszcze wpisów.')
  await klik('Historia')
  await foto('mobile-historia','2025-12-30 · Ukończono')
  await ekran('Mobilność · 16/16')
  assert.equal(await js("document.querySelectorAll('article.zapis').length"),1)
  await klik('Plan')
  await ekran('Mój tydzień')
  await foto('ix-plan','Biegi są do wglądu.')
  assert.equal(await js("document.querySelector('.dni-planu [aria-current=date] b').textContent"),'Pon')
  await klik('Ćwicz · Wt · 0/16')
  await ekran('Potwierdź powtórzenie')
  await czekaj(5300)
  await klik('Potwierdź powtórzenie')
  await ekran('1 / 8')
  await klik('Zakończ i zachowaj postęp')
  await klik('Historia')
  await ekran('2026-01-06 · W toku')
  await ekran('2025-12-30 · Ukończono')
  assert.equal(await js("document.querySelectorAll('article.zapis').length"),2)
  console.log('Dwa tygodnie i posiłki • czas polski w dwóch strefach urządzenia')
  assert.deepEqual(odmowy,[])
  assert.equal(blad,false)
  sessionId=undefined
  await polecenie('Target.closeTarget',{targetId:tryb.targetId})
  const czysta=await polecenie('Target.createTarget',{url:'about:blank'})
  sessionId=(await polecenie('Target.attachToTarget',{targetId:czysta.targetId,flatten:true})).sessionId
  await polecenie('Runtime.enable')
  izolacja=oryginal(adres,polecenie,js)
  await izolacja.sprawdz()
  assert.equal(blad,false)
}finally{
  sessionId=undefined
  await polecenie('Browser.close').catch(()=>proc.kill())
  await zamkniety.catch(()=>{})
  clearTimeout(limit)
  chroniony.close()
  chroniony.closeAllConnections()
  duzy.close()
  duzy.closeAllConnections()
  http.close()
  http.closeAllConnections()
  rmSync(profil,{recursive:true,maxRetries:5,retryDelay:300})
}
