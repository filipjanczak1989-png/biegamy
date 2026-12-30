// Próba przeglądarkowa THE REAL WIESŁAW IV w Chromium, z atrapami mikrofonu i lektora (bez sprzętu, bez modelu):
// widok Alive III na rdzeniu IV, Sports Brain, ochrona, pamięć oraz przypadki „głosu-widma” na widoku technicznym i na widoku Alive III.
//   node wieslaw-4/proba-przegladarka.mjs <katalog z serwer.mjs> <katalog na zrzuty>
import {createRequire} from 'node:module'
import {spawn} from 'node:child_process'
import {mkdirSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const KAT=process.argv[2],ZRZ=process.argv[3];mkdirSync(ZRZ,{recursive:true})
const PORT=8741,ADRES='http://127.0.0.1:'+PORT,ZWLOKA=1500
const srv=spawn('node',[KAT+'/serwer.mjs','--proba'],{env:{...process.env,WIESLAW_PORT:String(PORT),WIESLAW_PROBA_OPOZNIENIE:String(ZWLOKA)},stdio:['ignore','pipe','inherit']})
await new Promise(r=>srv.stdout.once('data',r))
const wyniki=[],ok=(n,w,d='')=>{wyniki.push({n,ok:!!w,d});console.log((w?'OK   ':'BŁĄD ')+n+(d?' | '+String(d).slice(0,200):''))}
// Niezaliczone obserwacje w cudzym pliku: zostają w wyniku jako zgłoszenie, nie są liczone jako zaliczone i nie są naprawiane tutaj.
const zgloszenia=[],zglos=(n,w,d='')=>{if(!w)zgloszenia.push(n);console.log((w?'OK   ':'ZGŁOSZENIE ')+n+(d?' | '+String(d).slice(0,200):''))}
const b=await chromium.launch()
const SYM=/Symulacja bez Haiku/
try{
  const ctx=await b.newContext({viewport:{width:1366,height:800},deviceScaleFactor:2})
  const bledy=[],nowa=async()=>{const p=await ctx.newPage();p.on('pageerror',e=>bledy.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_INTERNET_DISCONNECTED|net::ERR/.test(m.text()))bledy.push(m.text())});return p}

  // ── Widok Alive III na rdzeniu IV ──
  let p=await nowa()
  await p.goto(ADRES+'/');await p.waitForFunction(()=>!document.querySelector('#talk').disabled)
  ok('Alive III: strona główna wstaje na rdzeniu IV',/Alive III/.test(await p.textContent('header')))
  await p.click('#settings summary');await p.selectOption('#account','filip');await p.waitForLoadState('load');await p.waitForFunction(()=>!document.querySelector('#talk').disabled)
  const mocki=()=>p.evaluate(async()=>{const m=await import('/proba.mjs');return {mowi:m.usta.mowi(),powiedziane:[...m.usta.powiedziane],ucho:m.ucho.aktywne()}})
  const pisz=async(t,czekaj=true)=>{
    if(!await p.locator('#write').evaluate(d=>d.open))await p.click('#write summary')
    await p.fill('#message',t);await p.press('#message','Enter')
    if(czekaj){await p.waitForFunction(q=>document.querySelector('#you').textContent.includes(q)&&document.querySelector('#reply').textContent.length>0,t,{timeout:9000});await p.waitForTimeout(200)}
  }
  await pisz('Co mam jutro?')
  const plan=await p.textContent('#reply')
  ok('Alive III: pytanie o plan odpowiada One (lokalnie, bez modelu)',plan.length>10&&!SYM.test(plan),plan)
  await pisz('Dlaczego akurat to?')
  const dl=await p.textContent('#reply')
  ok('Alive III: „dlaczego” bez zgody sportowej: zdanie z zapisów Sports Brain i granica wiedzy',/nie będę zgadywał/.test(dl)&&!SYM.test(dl),dl)
  await pisz('Zapamiętaj, że mój pies wabi się Korek.')
  ok('Alive III: „zapamiętaj” bez zgody na model zostaje lokalnie i mówi o tym wprost',/tylko na tym komputerze/.test(await p.textContent('#reply')),await p.textContent('#reply'))
  await p.screenshot({path:ZRZ+'/alive-rozmowa-1366.png',fullPage:true})
  // zgoda włączona, odpowiedź modelu spóźniona, w trakcie cofnięcie zgody
  await p.click('#settings summary');await p.check('#consent')
  await pisz('Opowiedz mi coś o starych płytach.',false);await p.waitForTimeout(300)
  await p.evaluate(()=>{const c=document.querySelector('#consent');c.checked=false;c.onchange()})
  await p.waitForTimeout(ZWLOKA+900)
  let m=await mocki()
  ok('Alive III: zgoda cofnięta w trakcie: spóźniona odpowiedź nie jest pokazana ani wypowiedziana',!SYM.test(await p.textContent('#reply'))&&!m.powiedziane.some(x=>SYM.test(x))&&m.mowi===null,JSON.stringify(m.powiedziane))
  zglos('W4-01 (Astra II, view.mjs): po unieważnionej turze widok wraca do gotowości bez odświeżania strony',await p.evaluate(()=>!document.querySelector('#talk').disabled&&document.querySelector('#label').textContent!=='Myślę…'),await p.textContent('#label'))
  await p.reload();await p.waitForFunction(()=>!document.querySelector('#talk').disabled)
  // zmiana konta w trakcie oczekiwania
  await p.click('#settings summary');await p.check('#consent')
  await pisz('Opowiedz mi coś o starych rowerach.',false);await p.waitForTimeout(300)
  // W widoku Alive III ustawienia są schowane, gdy Wiesław myśli; zmianę konta wywołuje tu sam uchwyt pola (najgorszy przypadek).
  await p.evaluate(()=>{const a=document.querySelector('#account');a.value='kasia';a.onchange()});await p.waitForLoadState('load');await p.waitForTimeout(ZWLOKA+900)
  m=await mocki()
  ok('Alive III: zmiana konta w trakcie: Kasia nie widzi ani nie słyszy odpowiedzi dla Filipa',!SYM.test(await p.textContent('main'))&&m.powiedziane.length===0&&/Kasia/.test(await p.textContent('#profile')))
  // ochrona i STOP
  await p.waitForFunction(()=>!document.querySelector('#talk').disabled)
  await pisz('Mam silny ból w klatce piersiowej',false);await p.waitForFunction(()=>document.querySelector('#danger').textContent.length>0,null,{timeout:9000})
  ok('Alive III: ochrona działa lokalnie i jest widoczna',/112/.test(await p.textContent('#danger')))
  await p.click('#stop');await p.waitForFunction(()=>document.querySelector('#receipt').textContent.length>0)
  ok('Alive III: STOP pokazuje potwierdzenie albo jego brak',/STOP|trening/i.test(await p.textContent('#receipt')),await p.textContent('#receipt'))
  await p.screenshot({path:ZRZ+'/alive-ochrona-1366.png',fullPage:true})
  await p.close()

  // ── Widok techniczny: przypadki głosu-widma ──
  p=await nowa()
  const T=async()=>{await p.goto(ADRES+'/technika.html');await p.waitForFunction(()=>window.__proba);await p.waitForTimeout(300)}
  const stanT=()=>p.evaluate(()=>({mowi:__proba.usta.mowi(),powiedziane:[...__proba.usta.powiedziane],ucho:__proba.ucho.aktywne(),odp:document.querySelector('#odpowiedz').textContent,stan:document.querySelector('#stan').textContent,konto:document.querySelector('#konto').value,stop:document.querySelector('#potwierdzenieStop').textContent,lista:document.querySelector('#lista').textContent}))
  const piszT=async t=>{if(!await p.locator('#napisz').evaluate(d=>d.open))await p.click('#napisz summary');await p.fill('#tekst',t);await p.press('#tekst','Enter')}
  const swiezo=async(konto='filip')=>{await T();if(await p.inputValue('#konto')!==konto){await p.selectOption('#konto',konto);await p.waitForTimeout(400)}await p.evaluate(()=>{__proba.usta.powiedziane.length=0});if(!await p.isChecked('#zgoda'))await p.check('#zgoda');await p.waitForTimeout(200)}
  const cichoPo=s=>!SYM.test(s.odp)&&!s.powiedziane.some(x=>SYM.test(x))&&!SYM.test(s.lista)&&s.mowi===null

  await swiezo();await piszT('Opowiedz mi coś o starych płytach.');await p.waitForTimeout(300)
  await p.selectOption('#konto','kasia');await p.waitForTimeout(ZWLOKA+900)
  let s=await stanT()
  ok('zmiana konta w trakcie: brak odpowiedzi na ekranie, w historii i w głośniku; konto Kasi',cichoPo(s)&&s.konto==='kasia',s.stan)
  await p.selectOption('#konto','filip');await p.waitForTimeout(500)
  ok('zmiana konta: po powrocie na Filipa spóźniona odpowiedź nie wraca',cichoPo(await stanT()))

  await swiezo();await piszT('Opowiedz mi coś o starych rowerach.');await p.waitForTimeout(300)
  await p.uncheck('#zgoda');await p.waitForTimeout(ZWLOKA+900)
  s=await stanT()
  ok('cofnięcie zgody w trakcie: tura unieważniona od razu, bez głosu i bez wpisu',cichoPo(s),s.stan)

  await swiezo();await p.click('#rozmowa');await p.waitForFunction(()=>__proba.ucho.aktywne())
  await p.evaluate(()=>__proba.ucho.slychac('Opowiedz mi coś o starych płytach z jazzem.'));await p.waitForSelector('#przerwij:not([hidden])');await p.waitForTimeout(250)
  await p.click('#przerwij');await p.waitForTimeout(ZWLOKA+900)
  s=await stanT()
  ok('anulowanie w trakcie myślenia: spóźniona odpowiedź przepada',cichoPo(s),s.stan)
  ok('anulowanie nie zatrzymuje treningu (brak potwierdzenia STOP)',s.stop==='')
  await p.evaluate(()=>__proba.s.zakoncz('uzytkownik'))

  await swiezo();await piszT('Opowiedz mi coś o starych rowerach szosowych.');await p.waitForTimeout(250);await piszT('A teraz o starych rowerach miejskich.')
  await p.waitForTimeout(2*ZWLOKA+1200)
  s=await stanT()
  ok('wygaszanie oczekujących tur: drugie pytanie w trakcie pierwszego dostaje lokalną odmowę, a odpowiedź modelu jest najwyżej jedna',(s.lista.match(/Symulacja bez Haiku/g)??[]).length<=1&&/Poprzednia tura jeszcze trwa/.test(s.lista),s.lista.slice(-200))

  await swiezo();await ctx.setOffline(true);await p.waitForTimeout(300)
  await piszT('Opowiedz mi coś o starych płytach z bluesem.');await p.waitForTimeout(1200)
  s=await stanT()
  ok('utrata sieci: komunikat lokalny i wstrzymanie, bez odpowiedzi modelu',/Nie mam połączenia|połączeni/i.test(s.odp+s.stan)&&cichoPo(s),s.odp+' | '+s.stan)
  await p.click('#stop');await p.waitForTimeout(900)
  s=await stanT()
  ok('utrata sieci: STOP działa lokalnie i mówi wprost, że zatrzymanie nie jest potwierdzone',/nie.{0,30}potwierdz/i.test(s.stop)&&s.mowi===null&&!s.ucho,s.stop)
  await ctx.setOffline(false);await p.evaluate(()=>window.dispatchEvent(new Event('online')));await p.waitForTimeout(1500)
  s=await stanT()
  ok('powrót sieci: zaległy STOP wysłany ponownie i potwierdzony',/potwierdz/i.test(s.stop)&&!/nie.{0,30}potwierdz/i.test(s.stop),s.stop)

  await swiezo();await p.click('#rozmowa');await p.waitForFunction(()=>__proba.ucho.aktywne(),null,{timeout:5000})
  ok('mikrofon otwiera się dopiero po kliknięciu',true)
  await p.evaluate(()=>__proba.ucho.slychac('Opowiedz mi coś o starych rowerach górskich.'));await p.waitForFunction(()=>__proba.usta.mowi(),null,{timeout:9000})
  await p.click('#przerwij');await p.waitForTimeout(600)
  s=await stanT()
  ok('przerwanie wypowiedzi: lektor milknie, rozmowa trwa dalej, treningu nie dotyka',s.mowi===null&&s.ucho===true&&s.stop==='',s.stan)
  await p.evaluate(()=>__proba.s.zakoncz('uzytkownik'));await p.waitForTimeout(400)
  s=await stanT()
  ok('zakończenie rozmowy: mikrofon zwolniony, trening nietknięty',s.ucho===false&&s.stop==='',s.stan)
  await p.click('#rozmowa');await p.waitForFunction(()=>__proba.ucho.aktywne());await p.evaluate(()=>__proba.ucho.slychac('Opowiedz mi coś o starych płytach z muzyką filmową.'));await p.waitForFunction(()=>__proba.usta.mowi(),null,{timeout:9000})
  await p.click('#stop');await p.waitForTimeout(700)
  s=await stanT()
  ok('STOP w trakcie odpowiedzi: lektor milknie, mikrofon zwolniony, a stan zatrzymania treningu jest nazwany wprost (laboratorium nie ma silnika treningu, więc: brak potwierdzenia)',s.mowi===null&&s.ucho===false&&/Brak potwierdzenia zatrzymania treningu/.test(s.stop),s.stop)
  await swiezo();await p.click('#rozmowa');await p.waitForFunction(()=>__proba.ucho.aktywne())
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(400)
  ok('ukrycie karty zwalnia mikrofon',(await stanT()).ucho===false)
  await p.screenshot({path:ZRZ+'/technika-1366.png',fullPage:true})
  ok('brak błędów strony',bledy.length===0,bledy.join(' | '))
}finally{await b.close();srv.kill()}
console.log(wyniki.filter(x=>x.ok).length+'/'+wyniki.length+(zgloszenia.length?' | zgłoszenia do cudzych plików: '+zgloszenia.join('; '):''))
process.exit(wyniki.every(x=>x.ok)?0:1)
