// Próba widoku technicznego z ochroną IX w prawdziwej przeglądarce: atrapa czytnika, atrapa rozmowy, bez mikrofonu i bez sieci zewnętrznej.
//   node ochrona-9/proba-przegladarka.mjs [katalog-na-zrzuty]
import {createRequire} from 'node:module'
import {execSync,spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
const {chromium}=createRequire(join(execSync('npm root -g').toString().trim(),'x'))('playwright')
const zrzuty=process.argv[2],dom=mkdtempSync(join(tmpdir(),'o9-')),srv=spawn(process.execPath,[fileURLToPath(new URL('../wieslaw-4/serwer.mjs',import.meta.url)),'--proba','--ochrona','--atrapa-czytnika'],{env:{...process.env,LOCALAPPDATA:dom,HOME:dom,WIESLAW_PORT:''}})
let bledow=0;const sprawdz=(n,ok,x='')=>{console.log(ok?'✔':'✖',n,ok?'':x);bledow+=!ok}
const adres=await new Promise((g,n)=>{let t='';srv.stdout.on('data',d=>{t+=d;const m=t.match(/http:\/\/127\.0\.0\.1:\d+/);if(m)g(m[0])});srv.stderr.on('data',d=>t+=d);setTimeout(()=>n(Error('serwer nie wstał: '+t)),15000).unref()})
const b=await chromium.launch(),k=await b.newContext({viewport:{width:412,height:900}}),s=await k.newPage(),bledyStrony=[];s.setDefaultTimeout(8000)
s.on('pageerror',e=>bledyStrony.push(e.message));s.on('console',m=>{if(m.type()==='error'&&!/ERR_(FAILED|INTERNET|CONNECTION)|Failed to load/.test(m.text()))bledyStrony.push(m.text())})
const poziom=()=>s.evaluate(()=>document.body.dataset.poziom??null),tekst=q=>s.locator(q).innerText()
const napisz=async t=>{await s.fill('#tekst',t);await s.click('#formularz button')}
try{
  await s.goto(adres+'/technika.html');await s.waitForFunction(()=>!document.querySelector('#ochrona9').hidden)
  await s.evaluate(()=>{for(const d of document.querySelectorAll('details'))d.open=true})
  sprawdz('zgoda na drugi czytnik jest domyślnie wyłączona',!(await s.isChecked('#zgodaOchrony')))
  await napisz('Boli mnie kolano');await s.waitForFunction(()=>document.body.dataset.poziom==='dolegliwosc');sprawdz('łagodne ostrzeżenie ma swój poziom',true)
  await s.waitForTimeout(1300);sprawdz('bez zgody nic nie podnosi poziomu',await poziom()==='dolegliwosc')
  await s.check('#zgodaOchrony');const od=Date.now();await napisz('Boli mnie kolano, atrapa zaraz');await s.waitForFunction(()=>/samopoczuciem|lekarz/i.test(document.querySelector('#odpowiedz').textContent));const lokalnie=Date.now()-od
  sprawdz('komunikat lokalny przed odpowiedzią czytnika (czytnik 900 ms)',lokalnie<700,lokalnie)
  await s.waitForFunction(()=>document.body.dataset.poziom==='112',null,{timeout:5000});sprawdz('czytnik podniósł ten sam alarm do 112',/112/.test(await tekst('#ochrona'))&&/112/.test(await tekst('#odpowiedz')),await tekst('#ochrona'))
  sprawdz('napis o trwającym sprawdzeniu znika po wyniku',/zakończone/.test(await tekst('#odczyt9')),await tekst('#odczyt9'))
  if(zrzuty)await s.screenshot({path:join(zrzuty,'podniesione-112.png')})
  await s.selectOption('#konto','kasia');await s.waitForFunction(()=>document.body.dataset.poziom==='brak');sprawdz('Kasia nie widzi alarmu Filipa',await s.locator('#ochrona').isHidden())
  sprawdz('zmiana konta wyłącza zgodę',!(await s.isChecked('#zgodaOchrony')))
  await k.setOffline(true);await k.route('**/api',r=>r.abort());await napisz('Nie chcę już żyć');await s.waitForFunction(()=>document.body.dataset.poziom==='kryzys')
  sprawdz('bez serwera karta sama podaje telefon wsparcia',/800 70 2222/.test(await tekst('#ochrona'))&&/800 70 2222/.test(await tekst('#odpowiedz')))
  if(zrzuty)await s.screenshot({path:join(zrzuty,'kryzys-bez-serwera.png')})
  await k.unroute('**/api');await k.setOffline(false);await napisz('Co mam jutro?');await s.waitForTimeout(600)
  await s.reload();await s.selectOption('#konto','kasia');await s.waitForFunction(()=>document.body.dataset.poziom==='kryzys',null,{timeout:5000}).catch(()=>{});sprawdz('po powrocie sieci serwer zna poziom kryzysu',await poziom()==='kryzys',await poziom())
  sprawdz('mikrofon nie był włączony',await s.locator('#mikrofon').isHidden());sprawdz('strona bez błędów',!bledyStrony.length,bledyStrony.join(' | '))
}catch(e){sprawdz('przebieg',false,e.message)}finally{await b.close();srv.kill();rmSync(dom,{recursive:true,force:true})}
process.exitCode=bledow?1:0
