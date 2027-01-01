// Otwiera DEMONSTRATOR.html z dysku, przechodzi wszystkie 24 treningi, z plikiem i bez. node egzamin/proba-demonstratora.mjs [katalog na zrzuty]
import {createRequire} from 'node:module'
import {resolve,dirname,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const plik=pathToFileURL(resolve(dirname(fileURLToPath(import.meta.url)),'../DEMONSTRATOR.html')).href,Z=process.argv[2],{chromium}=createRequire(import.meta.url)('playwright')
const b=await chromium.launch(),bledy=[];let nie=0,ile=0
async function strona(){const p=await b.newPage({viewport:{width:1280,height:1000},deviceScaleFactor:Z?2:1});p.setDefaultTimeout(20000)
  p.on('pageerror',e=>bledy.push(String(e)));p.on('console',m=>m.type()==='error'&&bledy.push(m.text()));p.on('request',r=>/^https?:/.test(r.url())&&bledy.push('sieć: '+r.url()))
  p.gotowe=()=>p.waitForFunction(()=>/Policzone|Błąd/.test(document.querySelector('header [role=status]')?.textContent??'')&&document.querySelector('.demo-zaplecze h2'));await p.goto(plik);await p.gotowe();return p}
const p=await strona(),lista=await p.locator('header select option').evaluateAll(l=>l.map(x=>x.value)),strony=[p,await strona(),await strona()]
await Promise.all(strony.map(async(p,n)=>{for(const [i,id] of lista.entries())if(i%3===n)for(const bez of [false,true]){
  await p.locator('header input[type=checkbox]').setChecked(bez);await p.locator('header select').selectOption(id);await p.gotowe()
  const q=p.locator('[data-blok="co-sadzisz"]');if(!bez)await q.getByRole('button',{name:'Co sądzisz o tym biegu?'}).click();await q.locator('h4').waitFor()
  const t=await q.innerText(),zle=await p.locator('.demo-zaplecze h3 + .demo-przewin td:nth-child(4)').allInnerTexts();const z=zle.filter(x=>x==='nie').length;nie+=z;ile+=zle.length;if(z)bledy.push(id+': niezgodne z oczekiwaniem')
  if(!/km/.test(t)||/undefined|NaN|\[object/.test(await p.locator('main').innerText()))bledy.push(id+' '+bez+': '+t.slice(0,160))
  if(Z&&id==='09-6x1km'&&!bez){await p.screenshot({path:join(Z,'demo-duzy.png')});await p.setViewportSize({width:390,height:900});await p.screenshot({path:join(Z,'demo-telefon.png')});if(!await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))bledy.push('przewijanie w poziomie');await p.setViewportSize({width:1280,height:1000})}
}}))
await p.locator('header input[type=checkbox]').setChecked(false);await p.locator('header select').selectOption('09-6x1km');await p.gotowe();const d=p.locator('details',{hasText:'Próba oszustwa'});await d.locator('summary').click();await d.getByRole('button',{name:'Sprawdź'}).click();const dobrze=await d.locator('p').innerText();await d.locator('textarea').fill((await d.locator('textarea').inputValue()).replace('10,9','12,4'));await d.getByRole('button',{name:'Sprawdź'}).click();const zle=await d.locator('p').innerText()
if(!/pokrycie/.test(dobrze)||!/Zatrzymane/.test(zle))bledy.push('strażnik: '+dobrze+' / '+zle)
console.log(lista.length+' treningów, porównań z tym, co włożono: '+ile+', niezgodnych: '+nie+', błędów: '+bledy.length+(bledy.length?'\n'+bledy.slice(0,12).join('\n'):''),'\n'+zle);await b.close();process.exitCode=bledy.length||nie?1:0
