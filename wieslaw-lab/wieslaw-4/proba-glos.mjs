// Próba głosu bez sprzętu: trzy tryby rozmowy, test lektora, diagnostyka mowy, dwie karty, wielokrotny STOP i potwierdzenie obecności.
// Prawdziwy Chromium, atrapy mikrofonu i lektora, symulator zamiast modelu. Nie jest dowodem o fizycznym mikrofonie, głośniku ani głosie Windows.
//   node proba-glos.mjs <katalog wieslaw-4> <katalog na zrzuty>
import {spawn} from 'node:child_process'
import {mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const KAT=process.argv[2],ZRZ=process.argv[3];mkdirSync(ZRZ,{recursive:true})
const wyniki=[],ok=(n,w,d='')=>{wyniki.push({n,ok:!!w,d});console.log((w?'OK   ':'BŁĄD ')+n+(d!==''?' | '+String(d).slice(0,220):''))}
async function serwer(port,argumenty=[],zwloka=0){
  const s=spawn('node',[KAT+'/serwer.mjs','--proba',...argumenty],{env:{...process.env,WIESLAW_PORT:String(port),WIESLAW_PROBA_OPOZNIENIE:String(zwloka)},stdio:['ignore','pipe','inherit']})
  await new Promise((tak,nie)=>{s.stdout.on('data',d=>{if(String(d).includes('http://127.0.0.1:'+port))tak()});s.on('exit',()=>nie(Error('serwer nie wstał')))})
  return s
}
const b=await chromium.launch()
const serwery=[]
try{
  const A='http://127.0.0.1:8751'
  serwery.push(await serwer(8751,['--widok','technika'],600))
  const ctx=await b.newContext({viewport:{width:1366,height:900},deviceScaleFactor:2})
  const bledy=[],zadania=[]
  const nowa=async()=>{const p=await ctx.newPage();p.on('pageerror',e=>bledy.push(e.message));p.on('request',r=>{if(r.url().endsWith('/turn')&&r.method()==='POST')try{zadania.push(JSON.parse(r.postData()).action)}catch{}});return p}
  const atrapy=p=>p.evaluate(()=>({mowi:__proba.usta.mowi(),powiedziane:[...__proba.usta.powiedziane],slucha:__proba.ucho.aktywne(),otwarcia:__proba.ucho.otwarcia(),stan:document.body.dataset.stan,tryb:document.body.dataset.tryb}))
  const pisz=async(p,t)=>{const ile=await p.locator('#lista article.on').count();await p.fill('#tekst',t);await p.press('#tekst','Enter');await p.waitForFunction(n=>document.querySelectorAll('#lista article.on').length>n,ile,{timeout:9000})}
  let p=await nowa()
  await p.goto(A+'/');await p.waitForSelector('input[name=tryb]:checked')
  ok('strona główna z --widok technika to widok techniczny z wyborem trybu',await p.locator('input[name=tryb]').count()===3&&await p.isChecked('input[name=tryb][value=rozmowa]'))

  // ── 1. Piszę i czytam ──
  await p.check('input[name=tryb][value=pisze]')
  ok('piszę i czytam: przycisk rozmowy głosowej znika, pole pisania jest otwarte',await p.isHidden('#rozmowa')&&await p.isVisible('#tekst'))
  await pisz(p,'Co mam jutro?');await p.waitForTimeout(1500)
  let a=await atrapy(p)
  ok('piszę i czytam: odpowiedź na ekranie, lektor milczy, mikrofon nie ruszył',a.powiedziane.length===0&&a.otwarcia===0&&!a.slucha,JSON.stringify(a))
  await p.screenshot({path:ZRZ+'/tryb-pisze.png',fullPage:true})

  // ── 2. Piszę, Wiesław odpowiada głosem ──
  await p.check('input[name=tryb][value=pisze-glos]')
  await p.evaluate(()=>{__proba.usta.powiedziane.length=0})
  await pisz(p,'Co mam jutro?');await p.waitForFunction(()=>__proba.usta.powiedziane.length===1)
  a=await atrapy(p)
  ok('piszę, Wiesław odpowiada głosem: odpowiedź jest czytana, a mikrofon nie ruszył',a.powiedziane.length===1&&a.otwarcia===0&&a.stan==='gotowy',JSON.stringify(a).slice(0,200))
  ok('w trakcie odczytu widać „Przerwij odpowiedź”',await p.isVisible('#przerwij'))
  await p.click('#przerwij')
  a=await atrapy(p)
  ok('przerwanie odczytu ucisza lektora od razu i nie włącza mikrofonu',a.mowi===null&&a.otwarcia===0)
  await p.waitForTimeout(2500)
  a=await atrapy(p)
  ok('po odczycie i po czasie mikrofon nadal wyłączony',a.otwarcia===0&&!a.slucha)
  await p.screenshot({path:ZRZ+'/tryb-pisze-glos.png',fullPage:true})
  await p.reload();await p.waitForSelector('input[name=tryb]:checked')
  ok('wybrany tryb zostaje po odświeżeniu strony',await p.isChecked('input[name=tryb][value=pisze-glos]'))

  // ── Test lektora i gotowość rozpoznawania, bez mikrofonu ──
  await p.click('#ustawienia summary');await p.click('#testLektora')
  await p.waitForFunction(()=>/Lektor działa|Lektor nie zadziałał|Brak lokalnego/.test(document.querySelector('#wynikLektora').textContent),null,{timeout:9000})
  const tl=await p.textContent('#wynikLektora');a=await atrapy(p)
  ok('test lektora: głos ruszył i skończył, wynik z czasami, mikrofon nietknięty',/Lektor działa: Atrapa lektora\. Dźwięk ruszył po \d+ ms, całość \d+ ms/.test(tl)&&a.otwarcia===0,tl)
  await p.click('#testUcha');await p.waitForFunction(()=>/Mikrofon nie został włączony/.test(document.querySelector('#wynikUcha').textContent))
  a=await atrapy(p)
  ok('gotowość rozpoznawania: wynik nazwany, mikrofon nie został włączony',/gotowe: lokalne rozpoznawanie/.test(await p.textContent('#wynikUcha'))&&a.otwarcia===0,await p.textContent('#wynikUcha'))
  await p.click('#diagnostykaMowy summary')
  const dz=await p.textContent('#dziennikMowy')
  ok('diagnostyka mowy: początek, „dźwięk ruszył” i koniec syntezy, bez treści wypowiedzi',/synteza\s+początek/.test(dz)&&/dźwięk ruszył/.test(dz)&&/synteza\s+koniec/.test(dz)&&!/Tu Wiesław|jutro/i.test(dz),dz.slice(-200))
  await p.screenshot({path:ZRZ+'/test-lektora-i-diagnostyka.png',fullPage:true})
  const brak=await nowa();await brak.goto(A+'/technika.html#lektor=brak');await brak.waitForSelector('input[name=tryb]:checked')
  await brak.click('#ustawienia summary');await brak.click('#testLektora');await brak.waitForFunction(()=>document.querySelector('#wynikLektora').textContent.length>20&&!/Czytam/.test(document.querySelector('#wynikLektora').textContent))
  ok('test lektora bez polskiego głosu: komunikat mówi, co doinstalować w Windows',/Brak lokalnego polskiego głosu.*Adam albo Paulina/.test(await brak.textContent('#wynikLektora')),await brak.textContent('#wynikLektora'))
  await brak.close()

  // ── 3. Rozmawiam swobodnie ──
  await p.check('input[name=tryb][value=rozmowa]')
  await p.evaluate(()=>{__proba.usta.powiedziane.length=0})
  await pisz(p,'Co mam jutro?');await p.waitForFunction(()=>__proba.usta.powiedziane.length===1)
  a=await atrapy(p)
  ok('rozmawiam swobodnie: wiadomość wpisana przed rozpoczęciem rozmowy dostaje odpowiedź głosem, mikrofon czeka na przycisk',a.otwarcia===0&&a.stan==='gotowy')
  await p.click('#przerwij');await p.click('#rozmowa');await p.waitForFunction(()=>__proba.ucho.aktywne())
  a=await atrapy(p)
  ok('przycisk zaczyna rozmowę: mikrofon słucha',a.slucha&&a.otwarcia===1&&await p.isVisible('#mikrofon'))
  await p.evaluate(()=>__proba.ucho.slychac('Co mam jutro?',{koncowy:true}))
  await p.waitForFunction(()=>__proba.usta.powiedziane.length===2,null,{timeout:9000})
  await p.waitForFunction(()=>document.body.dataset.stan==='slucham'&&__proba.ucho.aktywne(),null,{timeout:15000})
  ok('wypowiedź głosem: odpowiedź czytana, potem znowu słucha',true)

  // ── Dwie karty ──
  const q=await nowa();await q.goto(A+'/technika.html');await q.waitForSelector('input[name=tryb]:checked')
  await q.click('#rozmowa');await q.waitForFunction(()=>document.body.dataset.stan==='wstrzymana',null,{timeout:5000})
  let c=await atrapy(q)
  ok('druga karta nie otwiera mikrofonu, gdy pierwsza słucha, i mówi dlaczego',c.otwarcia===0&&!c.slucha&&/innej karcie/.test(await q.textContent('#podpowiedz')),await q.textContent('#podpowiedz'))
  await q.screenshot({path:ZRZ+'/druga-karta.png',fullPage:true})
  await q.click('#napisz summary');await pisz(q,'Co mam jutro?')
  ok('w drugiej karcie można pisać',(await q.textContent('#odpowiedz')).length>5)
  a=await atrapy(p)
  ok('pierwsza karta słucha dalej',a.slucha)
  await p.bringToFront();await p.click('#rozmowa');await p.waitForFunction(()=>document.body.dataset.stan==='zakonczona')
  const otwarc=(await atrapy(p)).otwarcia
  await q.bringToFront();await q.click('#przerwij').catch(()=>{});await q.click('#rozmowa');await q.waitForFunction(()=>__proba.ucho.aktywne(),null,{timeout:5000})
  c=await atrapy(q)
  ok('po zakończeniu rozmowy w pierwszej karcie druga może zacząć',c.slucha&&c.otwarcia===1)
  await p.waitForTimeout(3000);a=await atrapy(p)
  ok('pierwsza karta po zakończeniu: mikrofon sam nie wrócił',!a.slucha&&a.otwarcia===otwarc,JSON.stringify(a).slice(0,120))

  // ── Wielokrotny STOP ──
  zadania.length=0
  await q.evaluate(()=>{for(let i=0;i<6;i++)document.querySelector('#stop').click()})
  await q.waitForFunction(()=>!document.querySelector('#potwierdzenieStop').hidden,null,{timeout:5000});await q.waitForTimeout(600)
  c=await atrapy(q)
  ok('sześć kliknięć STOP: jedno żądanie do serwera, mikrofon i lektor wyłączone',zadania.filter(x=>x==='stop').length===1&&!c.slucha&&c.mowi===null&&c.stan==='wstrzymana','żądań stop: '+zadania.filter(x=>x==='stop').length)
  ok('licznik pokazuje powtórzone STOP',/STOP 6 \(powtórzone w trakcie 5\)/.test(await q.textContent('#liczniki')),await q.textContent('#liczniki'))
  await q.waitForTimeout(2500);c=await atrapy(q)
  ok('po STOP mikrofon sam nie wraca',!c.slucha&&c.otwarcia===1)
  await q.close()

  // ── Potwierdzenie obecności przed modelem (symulator) ──
  await p.bringToFront();await p.check('input[name=tryb][value=pisze]');await p.check('#zgoda');await p.waitForTimeout(300)
  const t0=Date.now();await pisz(p,'Opowiedz mi coś o ślimakach.');const t1=Date.now()-t0
  ok('tura do modelu z potwierdzeniem obecności: odpowiedź przychodzi bez dodatkowego czekania (opóźnienie atrapy modelu 600 ms)',/Symulacja bez Haiku/.test(await p.textContent('#odpowiedz'))&&t1<1400,t1+' ms | '+await p.textContent('#odpowiedz')+' | '+await p.textContent('#zrodlo'))
  await ctx.setOffline(true)
  await p.fill('#tekst','A o żółwiach?');await p.press('#tekst','Enter');await p.waitForTimeout(2500)
  ok('bez sieci: pytanie nie dostaje odpowiedzi modelu, jest komunikat o braku połączenia',/Nie mam połączenia/.test(await p.textContent('#odpowiedz')),await p.textContent('#odpowiedz'))
  await ctx.setOffline(false)
  ok('brak błędów strony w widoku technicznym',bledy.length===0,bledy.join(' ; '))

  // ── Zmiana konta w trakcie odczytu ──
  await ctx.setOffline(false);await p.reload();await p.waitForSelector('input[name=tryb]:checked');await p.check('input[name=tryb][value=pisze-glos]')
  await pisz(p,'Co mam jutro?');await p.waitForFunction(()=>__proba.usta.mowi()!==null,null,{timeout:5000})
  const filipowa=await p.textContent('#odpowiedz')
  await p.selectOption('#konto','kasia');await p.waitForLoadState('load');await p.waitForSelector('input[name=tryb]:checked');await p.waitForTimeout(800)
  a=await atrapy(p)
  ok('zmiana konta w trakcie odczytu: lektor milknie, mikrofon nie rusza, na ekranie nie ma odpowiedzi poprzedniej osoby',a.mowi===null&&a.otwarcia===0&&!(await p.textContent('main')).includes(filipowa.slice(0,40)),JSON.stringify(a).slice(0,120))
  await p.selectOption('#konto','filip');await p.waitForLoadState('load');await p.waitForSelector('input[name=tryb]:checked')

  // ── Domyślny tryb z serwera i widok Alive III ──
  const B='http://127.0.0.1:8752'
  serwery.push(await serwer(8752,['--tryb','pisze-glos']))
  const ctx2=await b.newContext({viewport:{width:1366,height:900},deviceScaleFactor:2}),bledy2=[]
  const r=await ctx2.newPage();r.on('pageerror',e=>bledy2.push(e.message))
  await r.goto(B+'/technika.html');await r.waitForSelector('input[name=tryb]:checked')
  ok('--tryb pisze-glos: widok techniczny startuje w tym trybie',await r.isChecked('input[name=tryb][value="pisze-glos"]')&&await r.isHidden('#rozmowa'))
  await r.goto(B+'/');await r.waitForFunction(()=>!document.querySelector('#talk').disabled)
  const m=()=>r.evaluate(async()=>{const x=await import('/proba.mjs');return {powiedziane:[...x.usta.powiedziane],otwarcia:x.ucho.otwarcia(),slucha:x.ucho.aktywne()}})
  await r.click('#write summary');await r.fill('#message','Co mam jutro?');await r.press('#message','Enter')
  for(let i=0;i<60&&(await m()).powiedziane.length<1;i++)await r.waitForTimeout(150)
  let d=await m()
  ok('Alive III (pliki Astry II bez zmian), tryb pisze-glos: odpowiedź na wpisaną wiadomość jest czytana, mikrofon nie rusza',d.powiedziane.length===1&&d.otwarcia===0,JSON.stringify(d).slice(0,160))
  await r.waitForTimeout(2500)
  await r.click('#talk');await r.waitForTimeout(1200);d=await m()
  ok('Alive III, tryb pisze-glos: przycisk rozmowy nie otwiera mikrofonu',d.otwarcia===0&&!d.slucha,JSON.stringify(d).slice(0,160))
  await r.screenshot({path:ZRZ+'/alive-pisze-glos.png',fullPage:true})
  ok('brak błędów strony w widoku Alive III',bledy2.length===0,bledy2.join(' ; '))
}catch(e){ok('próba doszła do końca',false,e.stack?.split('\n').slice(0,3).join(' | '))}
finally{await b.close();for(const s of serwery)s.kill()}
const zle=wyniki.filter(w=>!w.ok)
console.log(wyniki.length-zle.length+'/'+wyniki.length)
process.exitCode=zle.length?1:0
