// Pokaz w prawdziwej przeglądarce: przełącznik, prośba, awarie. Bez mikrofonu i bez sieci zewnętrznej.   node towarzysz/proba-przegladarka.mjs [katalog-na-zrzuty]
import {createRequire} from 'node:module'
import {execSync,spawn} from 'node:child_process'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
const {chromium}=createRequire(join(execSync('npm root -g').toString().trim(),'x'))('playwright')
const zrzuty=process.argv[2],srv=spawn(process.execPath,[fileURLToPath(new URL('./pokaz.mjs',import.meta.url))],{env:{...process.env,NODE_NO_WARNINGS:'1'}});let bledow=0
const spr=(n,ok,x='')=>{console.log(ok?'✔':'✖',n,ok?'':x);bledow+=!ok}
const adres=await new Promise((g,n)=>{let t='';srv.stdout.on('data',d=>{t+=d;const m=t.match(/http:\/\/127\.0\.0\.1:\d+/);if(m)g(m[0])});srv.stderr.on('data',d=>t+=d);setTimeout(()=>n(Error(t)),15000)})
const b=await chromium.launch(),s=await (await b.newContext({viewport:{width:412,height:900},deviceScaleFactor:2})).newPage(),strona=[];s.setDefaultTimeout(8000);s.on('pageerror',e=>strona.push(e.message))
const t=q=>s.locator(q).innerText(),napisz=async x=>{await s.fill('#tekst',x);await s.click('#pytanie button')},zrzut=async n=>{if(zrzuty)await s.screenshot({path:join(zrzuty,n),fullPage:true})},czekaj=(f,a)=>s.waitForFunction(f,a)
const one=async n=>{const od=Date.now();await s.fill('#notatkaTekst',n);await s.click('#notatka button');await czekaj(n=>document.querySelector('#dziennik').textContent.includes(n),n);await s.click('#start');await czekaj(()=>/Trening trwa/.test(document.querySelector('#trening').textContent));await s.click('#stop');await czekaj(()=>/nie trwa/.test(document.querySelector('#trening').textContent));return Date.now()-od}
try{
  await s.goto(adres);await czekaj(()=>document.querySelectorAll('#plan li').length>0)
  spr('po wejściu Wiesław jest wyłączony, a pole rozmowy ukryte',await s.locator('#wlaczony').isHidden());await one('bez pomocnika');spr('One działa bez Wiesława',true);await zrzut('1-wylaczony.png')
  await s.click('#przelacz');await s.waitForSelector('#tekst');const plan=await t('#plan')
  await napisz('Usuń jutrzejszy trening');await s.waitForSelector('#propozycja:not([hidden])');spr('prośba czeka na człowieka, plan bez zmian',/czeka na Twoją decyzję/.test(await t('#propozycja'))&&await t('#plan')===plan);await zrzut('2-prosba.png')
  await s.click('[data-awaria=zawies]');await napisz('Hej');let ms=await one('przy zawieszonym');spr('zawieszony Wiesław: notatka, start i STOP przeszły w '+ms+' ms',ms<1500,ms)
  await czekaj(()=>/teraz nie odpowiada/.test(document.querySelector('#rozmowa').textContent));spr('po limicie jest zwykłe zdanie zamiast błędu',true);await zrzut('3-awaria.png')
  await s.click('[data-awaria=zabij]');await czekaj(()=>document.querySelector('#proces').textContent==='nie działa');await one('po zabiciu');spr('po zabiciu procesu One działa',true)
  await napisz('Wyłącz się');await czekaj(()=>document.querySelector('#wlaczony').hidden);spr('„Wyłącz się” działa bez procesu Wiesława',true)
  await s.fill('#notatkaTekst','ucisk w klatce piersiowej i duszno');await s.click('#notatka button');await s.waitForSelector('#ochrona:not([hidden])');spr('ostrzeżenie z notatki działa przy wyłączonym',/112/.test(await t('#ochronaTekst')));await zrzut('4-ochrona-bez-wieslawa.png')
  spr('ostrzeżenie zamyka się dwoma krokami, nie jednym',await s.locator('#opcje').isHidden())
  await s.click('#start');await s.waitForTimeout(300);spr('trening nie rusza przy ostrzeżeniu',/nie trwa/.test(await t('#trening')))
  await s.selectOption('#konto','kasia');await czekaj(()=>document.querySelector('#ochrona').hidden);spr('Kasia nie widzi ostrzeżenia Filipa',true)
  await s.click('[data-awaria=napraw]');await czekaj(()=>document.querySelector('#proces').textContent==='działa');await s.click('#przelacz');await s.waitForSelector('#tekst');await napisz('Co mam jutro?');await czekaj(()=>/utro/.test(document.querySelector('#rozmowa').lastChild.textContent));spr('po naprawie Wiesław wraca',true)
  spr('szerokość 412 bez przewijania w bok',await s.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));spr('bez błędów strony',!strona.length,strona.join())
}catch(e){spr('próba przerwana',false,e.message.slice(0,400))}finally{await b.close();srv.kill('SIGTERM')}
process.exitCode=bledow?1:0
