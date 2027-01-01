// Prawdziwy ekran One w Chromium: plik FIT i TCX ze sprzecznym śladem dodany do dziennika i do planu. Emulacja, nie telefon. Konta laboratoryjne.
// Uruchomienie: ONE=<katalog one> node odbior/sprzeczny-slad-ekran.mjs [katalog zrzutów]
import {spawn} from 'node:child_process'
import {mkdtempSync,mkdirSync,rmSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const {chromium}=createRequire(process.env.PLAYWRIGHT_GDZIE??'/opt/node22/lib/node_modules/')('playwright')
const ONE=process.env.ONE,G=process.argv[2],kat=mkdtempSync(join(tmpdir(),'ekran-')),OSOBA=process.env.OSOBA??'Ela Kalina'
if(G)mkdirSync(G,{recursive:true})
const {swiatPrzebiegu,doFit,doTcx}=await import(pathToFileURL(join(ONE,'swiat-przebieg.mjs')).href)
const utc=Math.floor((Date.now()-5*36e5)/6e4)*6e4,pr=(u,udzial=2/3)=>{const p=swiatPrzebiegu([{s:3600,v:10000/3600*udzial}],{utc:u,szum:0,tetno:false}),n=p.probki.length-1;p.probki.forEach((x,i)=>{x.d=Math.round(1e6*i/n)/100});return p}
writeFileSync(join(kat,'s.fit'),doFit(pr(utc)));writeFileSync(join(kat,'s.tcx'),doTcx(pr(utc-864e5)))
const srv=spawn(process.execPath,['--no-warnings','one/product-first/director.mjs'],{cwd:join(ONE,'..'),env:{...process.env,BM_DIRECTOR_HOME:join(kat,'dom'),BM_ZYWE:join(kat,'dom')},stdio:['pipe','pipe','inherit']})
const url=await new Promise((ok,zle)=>{let t='';srv.stdout.on('data',d=>{t+=d;const m=/http:\/\/127\.0\.0\.1:\d+/.exec(t);if(m)ok(m[0]+'/')});srv.on('exit',()=>zle(Error(t)))})
const b=await chromium.launch({args:['--disable-background-networking']}),bledy=[],wynik={}
try{
  const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Europe/Warsaw',locale:'pl-PL'}),p=await c.newPage();p.setDefaultTimeout(15000)
  p.on('pageerror',e=>bledy.push(String(e)))
  await c.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')||/^(data|blob):/.test(r.request().url())?r.continue():r.abort())
  await p.goto(url);await p.locator('.osoby article',{has:p.getByRole('heading',{name:OSOBA,exact:true})}).getByRole('button',{name:'Wejdź',exact:true}).click()
  await p.locator('.pf-hero').waitFor();const menu=async n=>{const l=p.locator('button:visible').filter({hasText:new RegExp('^'+n+'$')});if(!await l.count())await p.getByRole('button',{name:'Całe menu',exact:true}).filter({visible:true}).first().click();await l.first().click();await p.waitForTimeout(600)}
  if(process.env.SPIS){await menu(process.env.SPIS);console.log(await p.evaluate(()=>[...document.querySelectorAll('button,summary,a')].filter(e=>e.offsetParent).map(e=>e.innerText.replace(/\s+/g,' ').slice(0,50)).join(' | ')));throw Error('spis')}
  for(const format of ['fit','tcx']){
    await menu('Dzisiaj');await menu('Dodaj aktywność');await p.locator('.u-pliki > summary').filter({visible:true}).click();await p.getByRole('button',{name:'Dodaj bieg z pliku do dziennika',exact:true}).filter({visible:true}).first().click();await p.waitForTimeout(900)
    const d=p.locator('.samodzielny-gpx').first()
    await d.locator('input[type=file]').setInputFiles(join(kat,'s.'+format));await d.getByRole('button',{name:/Potwierdzam zapis|Cały bieg/}).first().waitFor()
    const w=wynik[format]={podglad:(await d.locator('p.uwaga').allInnerTexts())};if(G)await p.screenshot({path:join(G,format+'-podglad.png')})
    const [z]=await Promise.all([p.waitForRequest(r=>r.postData()?.includes('"zapiszGpx"')),d.getByRole('button',{name:/Potwierdzam zapis|Cały bieg/}).first().click()])
    const q=JSON.parse(z.postData()).q;w.wyslanyZnak=q.slad??null;w.odpowiedz=(await z.response()).status();await p.waitForTimeout(1500)
    const k=p.locator('[data-trening^="gpx/"]').filter({hasText:format==='fit'?'10 km':'6,67 km'}).first();if(format==='tcx'){w.komunikat=await d.innerText().then(t=>t.split('\n').slice(-2).join(' ')).catch(()=>null);w.wDzienniku=await p.evaluate(()=>document.body.innerText.includes('6,67 km'));continue}await k.waitFor();w.karta=(await k.innerText()).split('\n').filter(x=>/Ślad GPS|Dystans jest|km/.test(x)).slice(0,4);if(G)await k.screenshot({path:join(G,format+'-karta.png')})
    const g=k.getByRole('button',{name:'Dystans jest dobry',exact:true});w.przycisk=await g.count()
    if(w.przycisk&&format==='fit'){await g.click();await p.waitForTimeout(1200);w.poPotwierdzeniu=/Ślad GPS i licznik/.test(await k.innerText())?'znak został':'znak znikł'}
  }
}catch(e){if(e.message!=='spis'){wynik.blad=e.message.slice(0,600);if(G)await b.contexts()[0]?.pages()[0]?.screenshot({path:join(G,'blad.png')})}}
finally{wynik.bledyStrony=bledy;console.log(JSON.stringify(wynik,null,1));await b.close();srv.stdin.end();srv.kill();rmSync(kat,{recursive:true,force:true})}
