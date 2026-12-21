import {archiwumDoProby} from './proba-historii.mjs'
import {bilety} from './bilety.mjs'
import {przygotuj} from './android/pakiet.mjs'
import {readFileSync,existsSync} from 'node:fs'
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
const kalendarzProby=({org,konto})=>org==='bm'&&konto==='b2'?{
  org,konto,zawodnik:'profil',plany:[{id:'czwartek',athlete_id:'profil',date:'2026-01-01',type:'Bieg',distance_km:10,status:'planned'}]
}:null
const chroniony=serwer(null,null,undefined,kody,await archiwumDoProby(),kalendarzProby).listen(0,'127.0.0.1')
await once(chroniony,'listening')
const duzy=serwer(null,null,grupa(500)).listen(0,'127.0.0.1')
await once(duzy,'listening')
const adresDuzy='http://127.0.0.1:'+duzy.address().port
const http=serwer().listen(0,'127.0.0.1')
await once(http,'listening')
const adres='http://127.0.0.1:'+http.address().port
const profil=mkdtempSync(join(tmpdir(),'one-proba-'))
const proc=spawn(chrome,['--mute-audio','--headless=new','--enable-webgl','--disable-extensions','--disable-sync','--no-first-run',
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
const calaTrasa=process.argv.includes('--meta')
const limit=setTimeout(()=>{diagnostyka('limit czasu');proc.kill()},calaTrasa?310000:150000)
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
  if(n==='xix-stop')assert.equal(await js("document.activeElement===document.querySelector('dialog[open] button')"),true)
  else await ekran(t)
  await czekaj(180)
  assert.ok(await js('document.documentElement.scrollWidth<=innerWidth'),n)
  const {data}=await polecenie('Page.captureScreenshot',{format:'jpeg',quality:86})
  const obraz=process.env.BM_PROBA_LOKALNA==='1'&&!process.env.BM_ZRZUT?.split(',').includes(n)?join(profil,n+'.jpg'):new URL('./widoki/'+n+'.jpg',import.meta.url)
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
  async function probaBiegow(){
  await rola(0)
  await ekran('Tempo w ruchu · 6:15 /km')
  await klik('Analiza serii')
  await klik('Zaplanuj bieg')
  await ekran('Nowy bieg')
  await js("document.querySelector('main input[type=date]').value='2026-01-01';document.querySelector('main input[type=number]').value=8")
  await klik('Sprawdź plan')
  await klik('Zatwierdź bieg')
  await ekran('Dystans pozwala powiązać bieg z planem.')
  await ekran('Wykonano 4 km · 50%')
  await js("[...document.querySelectorAll('h2')].find(x=>x.textContent==='Realizacja biegów').scrollIntoView({block:'center'})")
  await foto('xii-raport','4 km poniżej planu')
  await ekran('Powiązane biegi · 4 km z 8 km · 50%')
  await js("const okres=document.querySelector('.raport-okresu').previousElementSibling.querySelector('select');okres.value='rok';okres.onchange()")
  await ekran('2026-01-01 do 2026-12-31')
  assert.equal(await js("okres.closest('.wiersz').querySelectorAll('input')[1].getClientRects().length"),0)
  await foto('xiv-rok','Plan okresu · 8 km')
  const folder=mkdtempSync(join(profil,'raport-'))
  await polecenie('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:folder})
  await klik('Pobierz raport JSON')
  await ekran('Przygotowano raport z danych próbnych.')
  const plik=join(folder,'plan-2026-01-01-2026-12-31.json')
  for(let i=0;i<60&&!existsSync(plik);i++)await czekaj(50)
  await polecenie('Browser.setDownloadBehavior',{behavior:'default'})
  assert.deepEqual(JSON.parse(readFileSync(plik,'utf8')),{
    zrodlo:'Import próbny',wersjaPlanu:1,od:'2026-01-01',doDnia:'2026-12-31',liczba:1,powiazane:1,
    bezWyniku:0,planMetry:8000,powiazanyPlanMetry:8000,wykonanoMetry:4000,procent:50
  })
  await js("okres.value='sezon';okres.onchange()")
  await ekran('Wybierz ostatni dzień sezonu.')
  await js("const zakresDat=okres.closest('.wiersz').querySelectorAll('input');zakresDat[0].value='2025-12-15';zakresDat[1].value='2025-12-14';zakresDat[1].onchange()")
  await ekran('Koniec sezonu nie może poprzedzać początku.')
  assert.equal(await js("okres.closest('.wiersz').querySelector('button').disabled"),true)
  await js("zakresDat[1].value='2026-03-29';zakresDat[1].onchange();okres.scrollIntoView({block:'center'})")
  await ekran('2025-12-15 do 2026-03-29')
  await foto('iron-sezon','Powiązane biegi · 4 km z 8 km · 50%')
  await polecenie('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:folder})
  try{
    await klik('Pobierz raport JSON')
    const sezon=join(folder,'plan-2025-12-15-2026-03-29.json')
    for(let i=0;i<60&&!existsSync(sezon);i++)await czekaj(50)
    assert.deepEqual(JSON.parse(readFileSync(sezon,'utf8')),{...JSON.parse(readFileSync(plik,'utf8')),od:'2025-12-15',doDnia:'2026-03-29'})
  }finally{await polecenie('Browser.setDownloadBehavior',{behavior:'default'})}
  await klik('Zmień bieg')
  await ekran('Zmiana biegu')
  await js("document.querySelector('main input[type=number]').value=10")
  await klik('Sprawdź plan')
  await klik('Zatwierdź bieg')
  await ekran('Znaleziono trening, ale dystans nie potwierdza powiązania.')
  await ekran('Brak powiązanego wyniku')
  await ekran('Brak wyników do porównania.')
  await klik('Kopiuj za tydzień')
  await ekran('Kopia biegu')
  await klik('Sprawdź plan')
  await klik('Zatwierdź bieg')
  await foto('xi-plan','2026-01-08 · Spokojny bieg · 10 km')
  await rola(1)
  await ekran('Wszystkie wpisy rozpatrzone')
  await rozmiar(390,844)
  await klik('Historia')
  await ekran('Historia planu · 3')
  await ekran('Znaleziono trening, ale dystans nie potwierdza powiązania.')
  assert.equal(await js("document.body.innerText.includes('Zmień bieg')"),false)
  await rozmiar(1366,940)
  }
  // Gra przez przyciski i suwak. Czas rzeczywisty, bez zmieniania zegara ani stanu silnika.
  async function przejdzTrase(ramka,rodzic){
    const graId=sessionId
    await ramka(`(()=>{
      const wybierz=(id,v)=>{
        const e=document.getElementById(id)
        e.value=v
        e.dispatchEvent(new Event('change'))
      }
      wybierz('grafika','Low')
      wybierz('tryb','przygoda')
      wybierz('naped','symulator')
      wybierz('kadencja','190')
      document.querySelector('#start').click()
      const czasy=[]
      const m=window.obserwacja={klatki:0,luki:0,max:0,pamiec:performance.memory?.usedJSHeapSize}
      let obserwator
      if(globalThis.PerformanceObserver?.supportedEntryTypes?.includes('longtask')){
        m.dlugieZadania=[]
        obserwator=new PerformanceObserver(lista=>{
          for(const e of lista.getEntries()){
            m.dlugieZadania.push([Math.round(e.startTime),Math.round(e.duration)])
            if(m.dlugieZadania.length>5)m.dlugieZadania.shift()
          }
        })
        obserwator.observe({type:'longtask'})
      }
      let poprzednia
      requestAnimationFrame(function f(t){
        if(poprzednia){
          const dt=t-poprzednia
          if(czasy.length<30000)czasy.push(dt)
          if(dt>m.max){m.max=dt;m.doMs=Math.round(t)}
          if(dt>150)m.luki++
        }
        m.klatki++
        poprzednia=t
        if(document.querySelector('#menu').hidden)requestAnimationFrame(f)
        })
      window.statystykiKlatek=()=>{
          obserwator?.disconnect()
          if(!czasy.length)return
          const uporzadkowane=czasy.slice()
          uporzadkowane.sort((a,b)=>a-b)
          m.p50=uporzadkowane[Math.ceil(.5*czasy.length)-1]
          m.p95=uporzadkowane[Math.ceil(.95*czasy.length)-1]
          m.probki=czasy.length
      }
    })()`)
    const obserwuj=()=>ramka(`({m:parseInt(document.querySelector('#metry').textContent),
      pkt:Number(document.querySelector('#punkty').textContent),pauza:document.querySelector('canvas').dataset.pauza,
      silnik:JSON.parse(document.querySelector('canvas').dataset.pomiar),stan:document.querySelector('#info').textContent,utrata:window.utrataGPU,
      czas:document.querySelector('#czas').textContent,pamiecPo:performance.memory?.usedJSHeapSize,...window.obserwacja})`)
    const poczatek=performance.now()
    let ostatniPomiar
    const czekajNa=async metry=>{
      while(performance.now()-poczatek<275000){
        const w=await obserwuj()
        ostatniPomiar=w
        if(w.pauza||w.utrata)throw Error('Przerwa podczas trasy '+JSON.stringify(w))
        if(w.m>=metry)return w
        await czekaj(250)
      }
      throw Error('Nie osiągnięto '+metry+' m. Ostatni pomiar '+JSON.stringify(ostatniPomiar))
    }
    const skrec=kierunek=>ramka("document.querySelector('[data-akcja="+kierunek+"]').click()")
    for(let i=0;i<4;i++){
      const m=i*200
      await czekajNa(m+55)
      await skrec('lewo')
      await czekajNa(m+82)
      await skrec('prawo')
      await skrec('prawo')
      await czekajNa(m+106)
      await skrec('lewo')
      await skrec('lewo')
      await czekajNa(m+155)
      await skrec('prawo')
      const w=await czekajNa(m+200)
      console.log(w)
      assert.equal(w.pkt,165*(i+1))
      assert.ok(w.silnik.klatki>0&&w.silnik.maxKrok>0)
    }
    await ramka('window.statystykiKlatek()')
    const wynik=await obserwuj()
    console.log(wynik)
    assert.equal(wynik.m,800)
    assert.ok(wynik.silnik.klatki>0&&wynik.silnik.maxKrok>0&&wynik.silnik.maxKrok<=500)
    assert.ok(wynik.silnik.pominiete>=wynik.silnik.maxSeria)
    assert.equal(wynik.utrata,false)
    assert.match(wynik.stan,/obręcze 16 · bramki 4/)
    sessionId=rodzic
    await foto('iron-meta','Wynik wirtualny zapisany · 660 pkt · 800 m')
    sessionId=graId
    await ramka("document.querySelector('#start').click()")
    await czekajNa(26)
    await ramka("document.querySelector('#stop').click()")
    sessionId=rodzic
    await ekran('Wynik wirtualny zapisany · 10 pkt')
    await klik('Wróć do tygodnia')
    await ekran('World · symulator')
    await js("[...document.querySelectorAll('summary')].find(x=>x.textContent.startsWith('World ·')).click()")
    await ekran('800 m · 660 pkt')
    assert.equal(await js("document.querySelectorAll('details[open] ol li').length"),2)
    console.log('Pełna trasa z powtórką, czas w ms',Math.round(performance.now()-poczatek))
  }
  async function probaWorld(meta=false){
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
  if(meta){
    await przejdzTrase(ramka,rodzic)
    return
  }
  await ramka(`(()=>{
    const pomiar=window.pomiarGry={start:performance.now(),klatki:0,max:0,ponad150:0,przerwy:[],pamiec:performance.memory?.usedJSHeapSize}
    let poprzednia
    function mierz(t){
      if(pomiar.koniec)return
      if(poprzednia!==undefined){
        const dt=t-poprzednia
        pomiar.klatki++
        pomiar.max=Math.max(pomiar.max,dt)
        if(dt>150)pomiar.ponad150++
        if(dt>500&&pomiar.przerwy.length<10)pomiar.przerwy.push([Math.round(t-pomiar.start),Math.round(dt)])
      }
      poprzednia=t
      requestAnimationFrame(mierz)
    }
    requestAnimationFrame(mierz)
  })()`)
  await ramka("(()=>{const e=document.querySelector('#grafika');e.value='Medium';e.dispatchEvent(new Event('change'))})()")
  await ramka("document.querySelector('#naped').value='symulator';document.querySelector('#start').click()")
  await ramka("window.zmianyPunktow=0;window.licznikZmian=new MutationObserver(lista=>window.zmianyPunktow+=lista.length);window.licznikZmian.observe(document.querySelector('#punkty'),{childList:true});true")
  const odczyt=()=>ramka("parseInt(document.querySelector('#metry').textContent)")
  for(let i=0;i<100&&await odczyt()<26;i++)await czekaj(200)
  const dystans=await odczyt()
  const punkty=await ramka("Number(document.querySelector('#punkty').textContent)")
  console.log({dystans,punkty})
  if(dystans<26)console.log(await ramka("JSON.stringify({widok:document.visibilityState,komunikat:document.querySelector('#tekst')?.textContent,utrata:window.utrataGPU,...document.querySelector('canvas').dataset})"))
  console.log(await ramka("JSON.stringify(Object.assign(window.pomiarGry,{koniec:performance.now(),pamiecPo:performance.memory?.usedJSHeapSize,utrata:window.utrataGPU}))"))
  assert.ok(dystans>=26&&punkty>=10)
  const zmiany=await ramka("window.licznikZmian.disconnect();window.zmianyPunktow")
  console.log({zmiany})
  assert.equal(zmiany,1)
  const graId=sessionId
  sessionId=rodzic
  await foto('world-bieg','Wróć do tygodnia')
  sessionId=graId
  const pauza=()=>ramka("document.querySelector('#pauza').click()")
  await pauza()
  const przed=await odczyt()
  await ramka("window.rafPauzy=0;window.rafWorld=window.requestAnimationFrame;window.requestAnimationFrame=f=>{window.rafPauzy++;return window.rafWorld(f)};true")
  await czekaj(550)
  assert.equal(await ramka("window.requestAnimationFrame=window.rafWorld;window.rafPauzy"),0)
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
  const diagnostykaKlatki=await ramka("JSON.parse(document.querySelector('canvas').dataset.pomiar)")
  console.log(diagnostykaKlatki)
  assert.ok(diagnostykaKlatki.maxRaf>500&&diagnostykaKlatki.maxKrok>500&&diagnostykaKlatki.ponad150>=1)
  const czasy=await ramka("['logikaMs','renderMs'].map(k=>Number(document.querySelector('canvas').dataset[k]))")
  console.log({czasy})
  assert.ok(czasy.every(x=>Number.isFinite(x)&&x>=0))
  sessionId=rodzic
  await foto('iron-pauza','Wróć do tygodnia')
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
  }
  if(process.argv.includes('--podcast')){
    await rozmiar(1366,940)
    await polecenie('Page.navigate',{url:adres})
    await klik('Studio • trzy role')
    await ekran('Plan tygodnia')
    await rola(2)
    console.log('Lokalne polskie głosy Chrome',await js("speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.startsWith('pl')).length"))
    await js(`Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
      getVoices:()=>[],addEventListener(){},speak(){throw Error('brak')},cancel(){}}});true`)
    await klik('Podcast Studio')
    await ekran('Zatwierdź próbę napisów')
    await klik('Zatwierdź pytanie')
    await ekran('Czeka na zgodę próbną')
    await klik('Zatwierdź próbę napisów')
    await ekran('Pokaż napis')
    // Wstrzymaj pierwsze potwierdzenie i sprawdź, czy obce źródło nie odblokuje panelu.
    await js(`window.addEventListener('message',function czekajNaOBS(e){
      if(e.data?.typ!=='gotowyOBS'||e.source===window)return
      e.stopImmediatePropagation()
      window.removeEventListener('message',czekajNaOBS,true)
      window.gotowyOBS=()=>window.dispatchEvent(new MessageEvent('message',{source:e.source,origin:e.origin,data:e.data}))
    },true);true`)
    await klik('Otwórz okno OBS')
    for(let i=0;i<60&&!await js('!!window.gotowyOBS');i++)await czekaj(50)
    assert.equal(await js("!!window.gotowyOBS"),true)
    await js("window.postMessage({typ:'gotowyOBS'},location.origin);true")
    await czekaj(100)
    assert.equal(await js("document.body.innerText.includes('W OBS wybierz')"),false)
    await js("window.gotowyOBS();true")
    await ekran('W OBS wybierz')
    await klik('Pokaż napis')
    await ekran('Dziennik plansz · 1')
    await czekaj(350)
    await foto('xii-podcast','Eksportuj tekst')
    assert.match(await js("document.querySelector('iframe').contentDocument.querySelector('#napis').textContent"),/gwizdka/)
    const sprawdzNapis=doc=>js("(()=>{const d="+doc+";const p=d.querySelector('#napis');const r=p.getBoundingClientRect();return d.querySelector('.gazeta').getBoundingClientRect().width===0&&p.textContent.includes('gwizdka')&&r.top>=0&&r.bottom<=d.documentElement.clientHeight&&r.right<=d.documentElement.clientWidth})()")
    assert.equal(await sprawdzNapis("document.querySelector('iframe').contentDocument"),true)
    const panelId=sessionId
    sessionId=undefined
    const oknoOBS=(await polecenie('Target.getTargets')).targetInfos.find(t=>t.type==='page'&&t.url===adres+'/podcast.html')
    assert.ok(oknoOBS)
    sessionId=(await polecenie('Target.attachToTarget',{targetId:oknoOBS.targetId,flatten:true})).sessionId
    assert.equal(await sprawdzNapis('document'),true)
    const obrazOBS=await polecenie('Page.captureScreenshot',{format:'jpeg',quality:86})
    if(process.env.BM_ZRZUT?.split(',').includes('xii-obs'))writeFileSync(new URL('./widoki/xii-obs.jpg',import.meta.url),Buffer.from(obrazOBS.data,'base64'))
    sessionId=panelId
    await klik('Odsłuch')
    await ekran('Głos niedostępny · napisy')
    await klik('Zatwierdź pytanie')
    assert.equal(await js("Array.from(document.querySelectorAll('button')).some(b=>b.textContent==='Mów')"),false)
    await klik('Zatwierdź lokalny odsłuch')
    await js(`speechSynthesis.getVoices=()=>[{lang:'pl-PL',localService:true,name:'Symulator'}]
      window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}}
      speechSynthesis.speak=u=>{window.probaGlosu=u;u.onstart();u.onboundary({name:'word'})}
      speechSynthesis.pause=()=>{}
      speechSynthesis.resume=()=>{}
      true`)
    await klik('Mów')
    await ekran('Symulator ·')
    await klik('Pauza')
    await ekran('Wznów')
    await foto('xiii-glos','Wznów')
    await klik('Wznów')
    await ekran('Symulator ·')
    await klik('Stop')
    await ekran('Zatrzymano')
    await czekaj(80)
    assert.equal(await js("document.querySelector('iframe').contentDocument.querySelector('#napis').textContent"),'')
    await klik('Zatwierdź pytanie')
    await ekran('Mów')
    await js(`(()=>{
      window.probaGlosu=null
      const oryginal=window.fetch
      window.fetch=async (url,op)=>{
        const odpowiedz=await oryginal(url,op)
        if(op?.body&&JSON.parse(op.body).q?.akcja==='mowa'){
          window.fetch=oryginal
          await new Promise(resolve=>{window.odblokuj=resolve})
        }
        return odpowiedz
      }
      return true
    })()`)
    await klik('Mów')
    for(let i=0;i<60&&!await js("Boolean(window.odblokuj&&document.querySelector('dialog[open]'))");i++)await czekaj(50)
    assert.equal(await js("Boolean(window.odblokuj&&document.querySelector('dialog[open]'))"),true)
    await foto('xix-stop',null)
    await polecenie('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r'})
    await polecenie('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13})
    assert.equal(await js("document.querySelector('dialog[open]')===null"),true)
    await js('window.odblokuj();true')
    await ekran('Dziennik plansz · 3')
    await ekran('Emisja zatrzymana')
    assert.equal(await js("window.probaGlosu===null"),true)
    assert.equal(await js("document.querySelector('iframe').contentDocument.querySelector('#napis').textContent"),'')
    await klik('Cofnij zgodę próbną')
    await ekran('Zatwierdź próbę napisów')
    assert.equal(await js("document.body.innerText.includes('Eksportuj tekst')"),false)
    // W niezależnym oknie realizator wycofuje zgodę podczas aktywnego głosu.
    await klik('Zatwierdź próbę napisów')
    await klik('Zatwierdź pytanie')
    await klik('Zatwierdź lokalny odsłuch')
    await js("window.przerwano=0;speechSynthesis.cancel=()=>window.przerwano++;true")
    await klik('Mów')
    await ekran('Symulator ·')
    sessionId=undefined
    const drugie=await polecenie('Target.createTarget',{url:'about:blank',newWindow:true})
    sessionId=(await polecenie('Target.attachToTarget',{targetId:drugie.targetId,flatten:true})).sessionId
    await polecenie('Runtime.enable')
    await polecenie('Page.enable')
    await polecenie('Page.navigate',{url:adres})
    await klik('Studio • trzy role')
    await ekran('Plan tygodnia')
    await rola(2)
    await klik('Podcast Studio')
    await ekran('Dziennik plansz · 4')
    await klik('Cofnij zgodę próbną')
    await ekran('Zatwierdź próbę napisów')
    sessionId=panelId
    await ekran('Zmieniono dostęp')
    assert.equal(await js("window.przerwano"),1)
    assert.equal(await js("document.querySelector('iframe')===null"),true)
    await foto('iron-zgoda','Zmieniono dostęp')
    sessionId=undefined
    assert.equal((await polecenie('Target.getTargets')).targetInfos.some(x=>x.targetId===oknoOBS.targetId),false)
    sessionId=panelId
    await klik('Podcast Studio')
    await ekran('Zatwierdź próbę napisów')
    assert.equal(await js("document.body.innerText.includes('Eksportuj tekst')"),false)
    await klik('Wróć do studia')
    await ekran('Podcast Studio')
    assert.equal(blad,false)
    console.log('Próba napisów, zgoda i jej cofnięcie')
  }else if(process.argv.includes('--wizyta')){
    await rozmiar(390,844)
    await polecenie('Page.navigate',{url:adres})
    await klik('Studio • trzy role')
    await ekran('Plan tygodnia')
    await rola(1)
    await klik('Moje wizyty')
    if(process.argv.includes('--kolejka')){
      const apiKlienta=async(typ,q,sesja)=>{
        const r=await fetch(adres+'/v1',{method:'POST',headers:{origin:adres,'content-type':'application/json'},
          body:JSON.stringify({typ,q,sesja,rewizja:0}),signal:AbortSignal.timeout(6000)})
        assert.equal(r.status,200,typ)
        return r.json()
      }
      const b=await apiKlienta('demo',{konto:'b2'})
      const dane={zajecia:'rano',cykl:0}
      await apiKlienta('zapiszMnie',dane,b)
      await klik('Odśwież widok')
      await klik('Dołącz do kolejki · 08:30')
      await ekran('Lista oczekujących · pozycja 1')
      await klik('Opuść listę · 08:30')
      await ekran('Opuszczono listę oczekujących.')
      await klik('Dołącz do kolejki · 08:30')
      await foto('noc-kolejka','Lista oczekujących · pozycja 1')
      assert.equal(await js("document.body.innerText.includes('Brak rezerwacji.')"),false)
      assert.equal(await js("document.body.innerText.includes('Zawodnik 02')"),false)
      await rola(2)
      await ekran('Oczekujący · 1')
      await ekran('Pozycja na liście · 1')
      await apiKlienta('wypiszMnie',dane,b)
      const stan=await apiKlienta('mojeWizyty',{grafik:true},b)
      assert.equal(stan.wejscia,4)
      assert.equal(stan.wpisy.length,0)
      await rola(1)
      await klik('Moje wizyty')
      await ekran('Zarezerwowano miejsce. Wejście potwierdzisz w recepcji.')
      await ekran('Pozostałe wejścia na karnecie · 4')
    }else{
      await klik('Zarezerwuj · 08:30')
      await ekran('Zarezerwowano miejsce.')
    }
    await rola(2)
    await klik('Potwierdź wejście')
    await ekran('Miejsce na czas wizyty')
    await js("document.querySelector('option[value=rower-01]').parentElement.value='rower-01'")
    await js("document.querySelector('option[value=rower-01]').parentElement.scrollIntoView({block:'center'})")
    await foto('iron-sala','Rozpocznij sesję')
    await klik('Rozpocznij sesję')
    await ekran('Sesja trwa.')
    await ekran('Stanowisko · Rower spinningowy 01')
    await ekran('4 z 5')
    await rola(1)
    await klik('Moje wizyty')
    await klik('Ćwicz z Czesławem')
    await klik('Potwierdź ruch')
    await ekran('1 / 8')
    await klik('Przerwij i zachowaj postęp')
    await ekran('Potwierdzenia ręczne · 1 z 16')
    await klik('Wznów trening wizyty')
    await foto('xii-trening','1 / 8')
    await ekran('Włącz prowadzenie')
    if(process.argv.includes('--glos')){
      for(let i=0;i<30&&!await js("speechSynthesis.getVoices().some(v=>v.localService&&v.lang.startsWith('pl'))");i++)await czekaj(100)
      const glosy=await js("speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.startsWith('pl')).length")
      console.log('Polskie głosy lokalne po oczekiwaniu',glosy)
      if(glosy){
        await js(`window.czasyMowy=[]
          const syn=speechSynthesis
          const oryginal=syn.speak.bind(syn)
          syn.speak=u=>{
            const w={start:performance.now(),slowa:0}
            window.czasyMowy.push(w)
            u.addEventListener('start',()=>w.od=performance.now()-w.start)
            u.addEventListener('boundary',e=>{if(e.name==='word')w.slowa++})
            u.addEventListener('end',()=>w.do=performance.now()-w.start)
            u.addEventListener('error',e=>w.blad=e.error)
            oryginal(u)
          }
          true`)
        const ile=await js("document.querySelectorAll('.przewodnik option[value^=\"system:\"]').length")
        for(let n=0;n<Math.min(ile,2);n++){
          await js("document.querySelectorAll('.przewodnik option[value^=\"system:\"]')["+n+"].selected=true")
          await klik('Odsłuch')
          for(let i=0;i<120&&!await js('!!(czasyMowy['+n+']?.do||czasyMowy['+n+']?.blad)');i++)await czekaj(100)
        }
        console.log('Zdarzenia lokalnej syntezy przy wyciszonym wyjściu',await js('czasyMowy'))
        await klik('Stop')
      }
    }
    for(let i=0;i<20&&!await js("document.activeElement?.textContent==='Potwierdź ruch'");i++)await czekaj(50)
    assert.equal(await js("document.activeElement?.textContent"),'Potwierdź ruch')
    for(const szer of [1080,2160]){
      await rozmiar(szer,szer*16/9)
      await ekran('NASTĘPNIE MOST BIODROWY')
      assert.equal(await js("document.querySelector('.prowadzenie .wiersz').getBoundingClientRect().bottom<=innerHeight&&document.documentElement.scrollWidth<=innerWidth"),true)
      if(szer===1080){
        await foto('xii-pion','1 / 8')
        await foto('xiii-pion','1 / 8')
      }
    }
    await rozmiar(390,844)
    for(let i=2;i<=16;i++)await klik('Potwierdź ruch')
    await ekran('Obie serie za nami!')
    await klik('Wróć do wizyt')
    await ekran('Potwierdzenia ręczne · 16 z 16')
    await rola(2)
    await klik('Zakończ sesję')
    await ekran('Raport wizyty')
    await rola(1)
    await klik('Moje wizyty')
    await ekran('Potwierdzenia ręczne · 16 z 16')
    await ekran('Pozostałe wejścia na karnecie · 3')
    await ekran('Stanowisko · Rower spinningowy 01')
    await foto('iron-paszport','Sesja zakończona ·')
    await foto('xii-wizyta','Sesja zakończona ·')
    assert.equal(blad,false)
    console.log('Trening wizyty · przerwa, wznowienie, 16 ruchów i jedno wejście')
  }else if(process.argv.includes('--world')||calaTrasa){
    await rozmiar(1366,940)
    await polecenie('Page.navigate',{url:adres})
    await klik('Studio • trzy role')
    await ekran('Plan tygodnia')
    await rola(1)
    await ekran('Mój tydzień')
    await probaWorld(calaTrasa)
    assert.equal(blad,false)
    console.log('Tylko World i zapis rozgrywki')
  }else if(process.argv.includes('--biegi')){
    await rozmiar(1366,940)
    await polecenie('Page.navigate',{url:adres})
    await klik('Studio • trzy role')
    await ekran('Plan tygodnia')
    await rola(1)
    await klik('Wczytaj dwie próbki')
    await klik('To ten sam trening')
    await ekran('Wszystkie wpisy rozpatrzone')
    await js("document.querySelector('.importy details').open=true;document.querySelector('.importy input').value=4000")
    await klik('Zapisz korektę')
    await ekran('Tempo w ruchu · 6:15 /km')
    await probaBiegow()
    await klik('Wróć do tygodnia')
    await ekran('Wszystkie wpisy rozpatrzone')
    await rola(0)
    await ekran('Plan tygodnia')
    await ekran('Tempo w ruchu · 6:15 /km')
    await klik('Analiza serii')
    await klik('Zaplanuj bieg')
    await ekran('Nowy bieg')
    await js("document.querySelector('main input[type=date]').value=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date());document.querySelector('main input[type=number]').value=7.125")
    await klik('Sprawdź plan')
    await klik('Zatwierdź bieg')
    await ekran('Historia planu · 4')
    await rola(1)
    await klik('Mój dzień')
    await ekran('Dziś w kalendarzu trenera')
    await rozmiar(390,844)
    await foto('xi-dzien','Spokojny bieg · 7,125\u00a0km')
    assert.match(await js("document.querySelector('.dni-planu [aria-current=date]').textContent"),/Spokojny bieg · 7,125\u00a0km/)
    await klik('Kalendarz')
    await ekran('Plan zatwierdzony ·')
    for(let i=0;i<80&&!await js("document.querySelector('iframe')?.dataset.gotowy");i++)await czekaj(80)
    assert.equal(await js("document.querySelector('iframe')?.dataset.gotowy"),'tak')
    const punkt=sessionId
    sessionId=undefined
    const ramki=(await polecenie('Target.getTargets')).targetInfos
    const kalendarz=ramki.find(t=>t.url===adres+'/tydzien.html')
    sessionId=kalendarz?(await polecenie('Target.attachToTarget',{targetId:kalendarz.targetId,flatten:true})).sessionId:punkt
    const daneKalendarza=await polecenie('Runtime.evaluate',{contextId:kalendarz?undefined:ramkaId,
      expression:"Array.from(document.querySelectorAll('.card-main'),x=>x.textContent)",returnByValue:true})
    assert.deepEqual(daneKalendarza.result.value,['7,125\u00a0km'])
    sessionId=punkt
    await foto('xi-kalendarz','Wróć do tygodnia')
    await klik('Wróć do tygodnia')
    await klik('Mój dzień')
    await klik('Zmiany w planie · 4')
    await klik('Oznacz zmiany jako przeczytane')
    await ekran('Przeczytano zmiany do wersji 4.')
    await klik('Wróć do tygodnia')
    await klik('Mój dzień')
    await ekran('Wiadomości')
    assert.equal(await js("document.body.innerText.includes('Zmiany w planie')"),false)
    assert.equal(blad,false)
    // Zasiej historię przez ten sam lokalny kontrakt, bez ingerencji w SQLite.
    const historia=async(typ,q,sesja)=>{
      const r=await fetch(adres+'/v1',{method:'POST',headers:{origin:adres,'content-type':'application/json'},
        body:JSON.stringify({typ,q,sesja,rewizja:0}),signal:AbortSignal.timeout(6000)})
      assert.equal(r.status,200)
      return r.json()
    }
    const trener=await historia('demo',{konto:'demo'})
    for(let i=4;i<34;i++){
      await historia('zlecBieg',{cel:'demo',id:i===4?null:5,wersja:i,metry:5000+i,typ:'Rytmy',data:'2026-01-15'},trener)
    }
    await klik('Odśwież widok')
    await klik('Zmiany w planie · 30')
    await ekran('Historia planu · 34')
    await js("[...document.querySelectorAll('summary')].find(x=>x.textContent.startsWith('Historia planu')).click()")
    await ekran('Wersja 34 ·')
    await klik('Starsze zmiany')
    await ekran('Wersja 1 ·')
    assert.equal(await js("document.body.innerText.includes('Wersja 5 ·')"),false)
    await klik('Nowsze zmiany')
    await ekran('Wersja 5 ·')
    assert.equal(await js("document.body.innerText.includes('Wersja 4 ·')"),false)
    assert.equal(blad,false)
    await rola(0)
    await ekran('Plan tygodnia')
    await klik('Analiza serii')
    await klik('Odwołaj bieg')
    await klik('Anuluj')
    await ekran('Historia planu · 34')
    await klik('Odwołaj bieg')
    await klik('Potwierdź odwołanie')
    await ekran('Historia planu · 35')
    await rola(1)
    await ekran('Wszystkie wpisy rozpatrzone')
    await rozmiar(390,844)
    await klik('Historia')
    await ekran('Odwołane biegi · 1')
    const odwolane=()=>js("[...document.querySelectorAll('summary')].find(x=>x.textContent.startsWith('Odwołane biegi')).click()")
    await odwolane()
    await foto('xi-odwolanie','2026-01-01 · Spokojny bieg · 10 km')
    assert.equal(await js("document.body.innerText.includes('Przywróć bieg')"),false)
    await rozmiar(1366,940)
    await rola(0)
    await ekran('Plan tygodnia')
    await klik('Analiza serii')
    await ekran('Odwołane biegi · 1')
    await odwolane()
    await klik('Przywróć bieg')
    await klik('Potwierdź przywrócenie')
    await ekran('Historia planu · 36')
    assert.equal(await js("document.body.innerText.includes('Odwołane biegi')"),false)
    await js("[...document.querySelectorAll('summary')].find(x=>x.textContent.startsWith('Historia planu')).click()")
    await ekran('Wersja 36 · Bieg nr 1 · przywrócono')
    await ekran('Wersja 35 · Bieg nr 1 · odwołano')
    assert.equal(blad,false)
    async function podglad(){
      await klik('Kopiuj kilka biegów')
      await ekran('Sprawdź kopię')
      await js("document.querySelectorAll('.wybor-biegu')[0].click();document.querySelectorAll('.wybor-biegu')[1].click();document.querySelectorAll('.wybor-osoby').forEach(x=>x.click());document.querySelector('main input[type=number]').value=28")
      await klik('Sprawdź kopię')
      await ekran('Liczba wpisów do zatwierdzenia · 4')
    }
    const pierwsza=sessionId
    await podglad()
    await foto('xii-kopia','Zatwierdź kopię')
    sessionId=undefined
    const innaKarta=await polecenie('Target.createTarget',{url:'about:blank',newWindow:true})
    sessionId=(await polecenie('Target.attachToTarget',{targetId:innaKarta.targetId,flatten:true})).sessionId
    await polecenie('Page.navigate',{url:adres})
    await klik('Studio • trzy role')
    await ekran('Plan tygodnia')
    await klik('Analiza serii')
    await ekran('Historia planu · 36')
    await klik('Zmień bieg')
    await ekran('Zmiana biegu')
    await js("document.querySelector('main input[type=number]').value=11")
    await klik('Sprawdź plan')
    await klik('Zatwierdź bieg')
    await ekran('Historia planu · 37')
    sessionId=undefined
    await polecenie('Target.closeTarget',{targetId:innaKarta.targetId})
    sessionId=pierwsza
    await klik('Zatwierdź kopię')
    await ekran('Nie zapisano kopii.')
    await klik('Wczytaj aktualny plan')
    await ekran('Historia planu · 37')
    await podglad()
    await klik('Zatwierdź kopię')
    await ekran('Historia planu · 39')
    await ekran('2026-01-29 · Spokojny bieg · 11 km')
    await klik('Cofnij ostatnią kopię')
    await ekran('Plany do zmiany · ')
    const listaKopii=await js("document.body.innerText.split('Plany do zmiany · ')[1].split('\\n')[0]")
    assert.deepEqual(listaKopii.split(', ').sort(),['Zawodnik 01','Zawodnik 02'])
    await foto('xii-cofanie','Potwierdź cofnięcie')
    await klik('Potwierdź cofnięcie')
    await ekran('Historia planu · 41')
    await klik('Zaplanuj bieg')
    await ekran('Nowy bieg')
    await js("document.querySelector('main input[type=date]').value='2026-03-01';document.querySelector('main input[type=date]').closest('.wiersz').querySelector('select').value='Rytmy';document.querySelector('main input[type=number]').value=6;[...document.querySelectorAll('summary')].find(x=>x.textContent==='Odcinki i przerwy').click()")
    await klik('Dodaj odcinek')
    await ekran('Długość (m)')
    await klik('Usuń odcinek')
    assert.equal(await js("document.querySelector('main input[type=number]').value"),'6')
    await klik('Dodaj odcinek')
    await js("(()=>{const r=document.querySelector('.odcinek');r.querySelector('select').value='Interwał';r.querySelectorAll('input').forEach((x,i)=>x.value=[400,5,200,245,'',''][i]);r.querySelector('input').dispatchEvent(new Event('input',{bubbles:true}));r.scrollIntoView({block:'center'})})()")
    await ekran('Razem · 2800 m')
    await klik('Sprawdź plan')
    await foto('xiv-odcinki','Zatwierdź bieg')
    await klik('Zatwierdź bieg')
    await ekran('Historia planu · 42')
    await klik('Zaplanuj bieg')
    await ekran('Nowy bieg')
    await js("document.querySelector('main input[type=date]').value='2026-03-03';document.querySelector('main input[type=date]').closest('.wiersz').querySelector('select').value='Interwały';[...document.querySelectorAll('summary')].find(x=>x.textContent==='Odcinki i przerwy').click()")
    for(let i=0;i<3;i++)await klik('Dodaj odcinek')
    await js(`(()=>{
      const etapy=[['Rozgrzewka',3000,1,0,'',''],['Interwał',1000,6,120,205,210],['Schłodzenie',2000,1,0,'','']]
      document.querySelectorAll('.odcinek').forEach((r,i)=>{
        r.querySelector('select').value=etapy[i][0]
        if(i===1)r.querySelectorAll('select')[2].value='truchtSek'
        r.querySelectorAll('input').forEach((p,j)=>p.value=etapy[i][j+1]??'')
        if(i===1){
          r.querySelector('.cele-etapu summary').click()
          r.querySelector('.cele-etapu select').value='4'
          r.querySelector('.cele-etapu input').value=178
        }
        r.querySelector('input').dispatchEvent(new Event('input',{bubbles:true}))
      })
      return true
    })()`)
    await ekran('Razem · 11 km + 10:00 min')
    await klik('Sprawdź plan')
    await js("document.querySelectorAll('.odcinek')[1].scrollIntoView({block:'center'})")
    await ekran('2026-03-03 · Interwały · 11 km + 10:00 min')
    await ekran('strefa tętna 4 · 178 kroków/min')
    await foto('iron-cele','3:25 do 3:30 min/km')
    await rozmiar(390,844)
    await js("document.querySelectorAll('.odcinek')[1].scrollIntoView({block:'center'})")
    await foto('iron-cele-mobilnie','3:25 do 3:30 min/km')
    await rozmiar(1366,940)
    await klik('Zatwierdź bieg')
    await ekran('Historia planu · 43')
    await ekran('Sam dystans nie potwierdza wykonania.')
    await ekran('6 × 1000 m · 3:25 do 3:30 min/km · między nimi 120 s truchtu · strefa tętna 4 · 178 kroków/min')

    await ekran('Interwał · 5 × 400 m · 4:05 min/km · między nimi 200 m truchtu')
    assert.equal(await js("document.body.innerText.includes('Cofnij ostatnią kopię')"),false)
    await rola(1)
    await ekran('Wszystkie wpisy rozpatrzone')
    await rozmiar(390,844)
    await klik('Historia')
    await klik('Odcinki z biegu nr 43')
    await ekran('Opisane powtórzenia · 0 z 8')
    await klik('Zapisz odcinek')
    await ekran('Podaj dystans lub czas odcinka.')
    const pomiarJS="const p=[...document.querySelectorAll('h3')].find(x=>x.textContent==='Zapis ręczny · wersja 43').parentElement;"
    await js("(()=>{"+pomiarJS+"const s=p.querySelector('select');s.value=2;s.onchange();const [m,t]=p.querySelectorAll('input');m.value=1000;t.value=211})()")
    await klik('Zapisz odcinek')
    await ekran('Wolniej')
    await js("(()=>{"+pomiarJS+"p.querySelectorAll('input')[1].value=207})()")
    await klik('Zapisz korektę odcinka')
    await ekran('Historia pomiarów · 2')
    await ekran('W zakresie')
    await klik('Zapisz korektę odcinka')
    await ekran('Pomiar już zapisany.')
    assert.equal(await js('document.documentElement.scrollWidth<=innerWidth'),true)
    await foto('noc-pomiar','Opisane powtórzenia · 1 z 8')
    await rozmiar(1366,940)
    await rola(0)
    await ekran('Plan tygodnia')
    await klik('Analiza serii')
    await klik('Odcinki z biegu nr 43')
    await ekran('1000 m · 207 s')
    assert.equal(await js("document.body.innerText.includes('Zapisz korektę odcinka')"),false)
    await js("(()=>{"+pomiarJS+"p.querySelector('summary').click();p.scrollIntoView({block:'center'})})()")
    await foto('noc-analiza','1000 m · 211 s')
    assert.equal(blad,false)
    console.log('Dwie karty, odrzucony stary plan, dwie osoby i cofnięcie')
    console.log('Kalendarz biegów, import, stronicowanie i odwołanie z przywróceniem')
  }else{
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
  await klik('Podsumuj tydzień')
  await ekran('Zapisana energia · 650 kcal')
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
  await ekran('Wt · 16/16 · W historii')
  await js("document.querySelector('.odczucia').open=true")
  await ekran('Zapisz ocenę')
  await js("document.querySelector('.odczucia select').value='good';document.querySelector('.odczucia textarea').value='Spokojne tempo';document.querySelector('.odczucia input').click()")
  await klik('Zapisz ocenę')
  await ekran('Samopoczucie · Dobrze')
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
  await ekran('Wt · 16/16 · W historii')
  await foto('x-trener','Spokojne tempo')
  {
    const trener=sessionId
    sessionId=undefined
    const {targetId}=await polecenie('Target.createTarget',{url:'about:blank'})
    sessionId=(await polecenie('Target.attachToTarget',{targetId,flatten:true})).sessionId
    await polecenie('Page.enable')
    await polecenie('Runtime.enable')
    await polecenie('Page.navigate',{url:adres})
    await klik('Studio • trzy role')
    await ekran('Plan tygodnia')
    await rola(1)
    await ekran('Mój tydzień')
    await klik('Historia')
    await ekran('Samopoczucie · Dobrze')
    await js("document.querySelector('.odczucia').open=true")
    assert.equal(await js("document.querySelector('.odczucia input').checked"),true)
    await js("document.querySelector('.odczucia input').click()")
    await klik('Zapisz zmianę')
    await ekran('Samopoczucie zapisane.')
    sessionId=undefined
    await polecenie('Target.closeTarget',{targetId})
    sessionId=trener
    await polecenie('Page.bringToFront')
    await ekran('Plan tygodnia')
    await klik('Analiza serii')
    await ekran('Dodaj komentarz')
    assert.equal(await js("document.body.innerText.includes('Spokojne tempo')"),false)
    console.log('Dwie karty • wycofanie udostępnienia oceny bez cofania relacji')
  }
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
  await probaWorld()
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
  await ekran('Brak kalendarza z dnia importu.')
  await foto('historia-serii','Trener · Seria ukończona.')
  await klik('Oceń odznaki mobilności')
  await ekran('Nowe odznaki za mobilność')
  await rozmiar(1366,940)
  await probaBiegow()
  await rola(2)
  await klik('Zarezerwuj')
  await ekran('Odwołaj rezerwację')
  await ekran('Zajęte miejsca · 1/1')
  await rozmiar(390,844)
  await js("document.querySelector('.linia details summary').focus()")
  for(const type of ['keyDown','keyUp'])await polecenie('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:type==='keyDown'?'\r':''})
  await ekran('Zwolnij miejsce')
  await js("document.querySelector('.linia details').scrollIntoView({block:'center'})")
  await foto('ix-rezygnacja','Zwolnij miejsce')
  assert.equal(await js("document.body.innerText.includes('Rezerwacja zapisana.')"),false)
  await klik('Zwolnij miejsce')
  await ekran('Miejsce zwolnione. Stan karnetu bez zmian.')
  await rozmiar(1366,940)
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
  await rozmiar(390,844)
  await klik('Zarezerwuj · 17:00')
  await ekran('Zarezerwowano miejsce. Wejście potwierdzisz w recepcji.')
  await js("document.querySelector('.zapis details').open=true")
  await foto('x-wizyta','Zwolnij miejsce · 17:00')
  await klik('Zwolnij miejsce · 17:00')
  await ekran('Zwolniono miejsce.')
  await ekran('Brak rezerwacji.')
  await ekran('Pozostałe wejścia na karnecie · 4')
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
  await klik('Historia')
  await ekran('Starsze serie')
  assert.equal(await js("document.querySelectorAll('.odczucia').length"),30)
  await js("[...document.querySelectorAll('button')].find(x=>x.textContent==='Starsze serie').focus()")
  for(const type of ['keyDown','keyUp'])await polecenie('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:type==='keyDown'?'\r':''})
  await foto('x-historia','Zapis · 2024-01-02 · archiwum')
  assert.equal(await js("document.activeElement.tagName"),'H1')
  assert.ok(await js("(()=>{const w=document.querySelector('.poczatek-tygodnia');return w.clientHeight<=2*parseFloat(getComputedStyle(w).fontSize)})()"))
  assert.equal(await js("document.querySelectorAll('.odczucia').length"),1)
  await klik('Najnowsze serie')
  await ekran('Starsze serie')
  assert.equal(await js("document.querySelectorAll('.odczucia').length"),30)
  console.log('Historia • przejście między 31 wpisami w chronionej sesji')
  await klik('Wróć do tygodnia')
  await klik('Wczytaj dwie próbki')
  await klik('To ten sam trening')
  await ekran('Wszystkie wpisy rozpatrzone')
  await klik('Historia')
  await foto('x-import','Dystans pozwala powiązać bieg z planem.')
  await ekran('PODGLĄD BEZ ZMIANY PLANU.')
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
  let aktywne=process.env.BM_POPRZEDNIE_APK||dir
  if(aktywne!==dir)assert.ok(zApk,'Wskaż też zweryfikowane assets nowego pakietu')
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
    ],body:readFileSync(join(aktywne,nazwa)).toString('base64')})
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
  if(aktywne!==dir){
    aktywne=dir
    console.log('Zmiana wersji zasobów przy zachowaniu tego samego IndexedDB')
  }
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
  await klik('Podsumuj tydzień')
  await ekran('Dni z wpisami · 1 z 7')
  await foto('xi-jedzenie','Zapisana energia · 650 kcal')
  await klik('Dzień')
  await ekran('Dziś nie ma jeszcze wpisów.')
  await klik('Historia')
  await foto('mobile-historia','2025-12-30 · Ukończono')
  await js("document.querySelector('.odczucia').open=true")
  await ekran('Zapisz ocenę')
  assert.equal(await js("document.querySelector('.odczucia input')===null"),true)
  await js("document.querySelector('.odczucia select').value='mid';document.querySelector('.odczucia textarea').value='Własna notatka'")
  await klik('Zapisz ocenę')
  await ekran('Samopoczucie · Przeciętnie')
  await polecenie('Page.reload',{ignoreCache:true})
  await ekran('Mój dzień')
  await klik('Historia')
  await ekran('Samopoczucie · Przeciętnie')
  await js("document.querySelector('.odczucia').open=true")
  assert.equal(await js("document.querySelector('.odczucia textarea').value"),'Własna notatka')
  await js("document.querySelector('.odczucia select').value='great'")
  await foto('x-ocena','Zapisz zmianę')
  await klik('Zapisz zmianę')
  await ekran('Samopoczucie · Świetnie')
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
  await ekran('Samopoczucie · Świetnie')
  assert.equal(await js("document.querySelectorAll('.odczucia').length"),1)
  await ekran('2025-12-30 · Ukończono')
  assert.equal(await js("document.querySelectorAll('article.zapis').length"),2)
  await klik('Jedzenie')
  await klik('Produkty, przepisy i cel')
  await ekran('Nie masz ustalonego celu.')
  await js("document.querySelector('.kuchnia input').value=2100")
  await klik('Zapisz cel')
  await ekran('Cel dzienny · 2100 kcal')
  await js("document.querySelector('.kuchnia details').open=true;document.querySelectorAll('.kuchnia details input').forEach((x,i)=>x.value=['Płatki',300,10,5,55][i])")
  await klik('Zapisz produkt')
  await ekran('Płatki · 300 kcal')
  await js("document.querySelectorAll('.kuchnia details')[1].open=true;document.querySelectorAll('.kuchnia details')[1].querySelectorAll('input').forEach((x,i)=>x.value=['Owsianka','Wymieszaj.',50][i])")
  await klik('Zapisz przepis')
  await ekran('Owsianka · 300 kcal')
  await js("document.querySelector('.katalog details').open=true;document.querySelector('.katalog').scrollIntoView({block:'center'})")
  await ekran('Cały przepis · 150 kcal · Białko 5 g')
  await foto('xii-przepis','Płatki · 50 g')
  await klik('Wstaw do porcji')
  await klik('Zapisz porcję')
  await ekran('Razem · 150 kcal')
  await klik('Podsumuj tydzień')
  await ekran('Zapisana energia · 800 kcal')
  await ekran('Cel · 2100 kcal')
  await ekran('Dni z wpisem i celem · 1 · Zapisano 150 kcal · Suma celów 2100 kcal')
  await foto('iron-bilans','2025-12-30 do 2026-01-05')
  await klik('7 dni wcześniej')
  await ekran('2025-12-23 do 2025-12-29')
  await ekran('Brak wpisów w tym okresie.')
  assert.equal(await js("document.body.innerText.includes('Zapisana energia · 800 kcal')"),false)
  await klik('Do dzisiaj')
  await ekran('Zapisana energia · 800 kcal')
  await polecenie('Page.reload',{ignoreCache:true})
  await ekran('Mój dzień')
  await klik('Jedzenie')
  await klik('Produkty, przepisy i cel')
  await ekran('Owsianka · 300 kcal')
  await ekran('Cel dzienny · 2100 kcal')
  await js("document.querySelectorAll('.kuchnia > .wiersz')[1].querySelectorAll('input').forEach((x,i)=>x.value=[80,60,220][i])")
  await klik('Zapisz makro')
  await ekran('Cel dzienny w gramach · Białko 80 g')
  await js("document.querySelector('.katalog details').open=true")
  await klik('Zmień przepis')
  await js("document.querySelectorAll('.kuchnia details')[1].querySelector('input[type=number]').value=100")
  await klik('Zapisz przepis')
  await ekran('Zapisano przepis.')
  await polecenie('Page.reload',{ignoreCache:true})
  await ekran('Mój dzień')
  await klik('Jedzenie')
  await klik('Produkty, przepisy i cel')
  await ekran('Cel dzienny w gramach · Białko 80 g')
  await js("document.querySelector('.katalog details').open=true")
  await ekran('Cały przepis · 300 kcal')
  await ekran('Razem · 150 kcal')
  await klik('Podsumuj tydzień')
  await ekran('Zapisana energia · 800 kcal')
  await ekran('Zapisano w tych dniach · Białko 5 g')
  await foto('xvi-makro','Dni z celem i pełnym składem · 1')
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
  }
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
