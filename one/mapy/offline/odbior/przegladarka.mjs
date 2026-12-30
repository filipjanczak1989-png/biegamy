// Odbiór laboratorium map offline w Chromium bez ekranu (grafika programowa). Emulacja: nie zastępuje odbioru na telefonie.
// Drugi przebieg startuje z tym samym profilem przy WYŁĄCZONYM serwerze: pliki aplikacji podaje z dysku sam odbiór (jak pakiet aplikacji),
// a każde inne żądanie jest odrzucane i liczone. Uruchomienie: node one/mapy/offline/odbior/przegladarka.mjs [katalog na zrzuty]
import {createRequire} from 'node:module'
import {writeFileSync,mkdirSync,mkdtempSync,readFileSync,rmSync,statSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {join,normalize} from 'node:path'
import {execFileSync} from 'node:child_process'
import {serwer} from '../demo/serwer.mjs'
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright')
const TU=fileURLToPath(new URL('.',import.meta.url)),ONE=fileURLToPath(new URL('../../../',import.meta.url)),NR=fileURLToPath(new URL('../../../../native-run/wzorzec/',import.meta.url)),GAL=process.argv[2]??fileURLToPath(new URL('../galeria/',import.meta.url));mkdirSync(GAL,{recursive:true})
const profil=mkdtempSync(join(tmpdir(),'mapy-offline-')),wyniki=[],pomiary={};let dobre=0
const ok=(nazwa,warunek,szczegol='')=>{wyniki.push({nazwa,ok:!!warunek,szczegol:String(szczegol)});if(warunek)dobre++;console.log((warunek?'OK  ':'ZLE ')+nazwa+(szczegol?' ['+szczegol+']':''))}
const s=serwer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const port=s.address().port,adres='http://127.0.0.1:'+port
const otworz=async (opcje={})=>{const k=await chromium.launchPersistentContext(profil,{args:['--enable-unsafe-swiftshader','--enable-precise-memory-info'],viewport:{width:1280,height:1000},deviceScaleFactor:2,...opcje}),p=k.pages()[0]??await k.newPage(),zadania=[],bledy=[]
  p.on('request',z=>zadania.push(z.url()));p.on('pageerror',e=>bledy.push(e.message));p.on('console',m=>{if(m.type()==='error')bledy.push(m.text())});return {k,p,zadania,bledy}}
const gotowa=p=>p.waitForSelector('#mo[data-gotowe]',{timeout:30000})
const O=(p,f,a)=>p.evaluate(f,a),stany=p=>O(p,()=>__offline.stany()),status=p=>p.locator('#mo-status').textContent()
const rola=(p,id,r)=>p.locator('li[data-id="'+id+'"] button[data-rola='+r+']')
const pobierz=async (p,id)=>{await rola(p,id,'pobierz').click();await p.waitForFunction(i=>__offline.stany()[i]?.stan==='dobre',id,{timeout:40000});await p.waitForTimeout(300)}
const styl=async (p,n)=>{await p.getByRole('button',{name:n,exact:true}).click();await p.waitForFunction(x=>__offline.tlo()?.tlo?.styl?.includes(x)&&__offline.tlo().tlo.kafli>0,n,{timeout:20000});await p.waitForTimeout(1800)}
const MBy=b=>+(b/1048576).toFixed(2)
// Pamięć: sterta JS strony (dokładna dzięki fladze przeglądarki) i pamięć rezydentna wszystkich procesów tej przeglądarki (strona, grafika, sieć).
function rss(){
  const w=execFileSync('ps',['-eo','pid=,ppid=,rss=,args=']).toString().split('\n').map(l=>l.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean).map(m=>({pid:+m[1],ppid:+m[2],rss:+m[3],args:m[4]}))
  const glowny=w.find(x=>x.args.includes(profil)&&!x.args.includes('--type='));if(!glowny)return null
  const ids=new Set([glowny.pid]);for(let i=0;i<4;i++)for(const x of w)if(ids.has(x.ppid))ids.add(x.pid)
  return +(w.filter(x=>ids.has(x.pid)).reduce((n,x)=>n+x.rss,0)/1024).toFixed(0)
}
pomiary.pamiec=[]
// Sterta jest mierzona po wymuszonym odśmiecaniu: pokazuje to, co strona naprawdę trzyma, a nie to, czego jeszcze nie sprzątnięto.
const pamiec=async (p,etap)=>{await p.waitForTimeout(700);const przed=MBy(await p.evaluate(()=>performance.memory.usedJSHeapSize)),c=await p.context().newCDPSession(p);await c.send('HeapProfiler.collectGarbage');await c.detach()
  pomiary.pamiec.push({etap,stertaJsMB:MBy(await p.evaluate(()=>performance.memory.usedJSHeapSize)),stertaPrzedOdsmiecaniemMB:przed,procesyMB:rss()})}
const katalog=JSON.parse(readFileSync(TU+'../katalog.json'))
pomiary.regiony=katalog.regiony.map(r=>({id:r.id,MB:MBy(r.bajty),kafli:r.kafli,poziomy:Object.fromEntries(Object.entries(r.poziomy).map(([z,x])=>[z,{kafli:x.kafli,kB:Math.round(x.bajty/1024)}]))}))
pomiary.czcionkiKB=Math.round(katalog.czcionki.reduce((n,c)=>n+c.bajty,0)/1024)

// Przebieg 1: z serwerem aplikacji. Pobieranie, budżet, trzy style, karta, Replay, urwane pobieranie, uszkodzenie, usuwanie.
{
  const {k,p,zadania,bledy}=await otworz();await p.goto(adres+'/');await gotowa(p)
  const obce=()=>zadania.filter(u=>!u.startsWith(adres)&&!u.startsWith('data:')&&!u.startsWith('blob:'))
  let st=await stany(p)
  ok('świeże urządzenie: żadnego regionu, widać samą trasę, Replay i kartę bez podkładu',Object.values(st).every(x=>x.stan==='brak')&&await O(p,()=>__offline.tlo())===null&&await p.locator('.mapa-rama canvas').count()===1&&await p.locator('.mo-karta canvas').count()===1&&/nie ma mapy na urządzeniu/.test(await p.locator('.mo-uwaga').nth(2).textContent()))
  await pamiec(p,'sama trasa, bez regionu')
  await p.screenshot({path:GAL+'/01-bez-regionu-sama-trasa.png',fullPage:true})
  await p.locator('.mo-rzad select').first().selectOption('2097152');await rola(p,'poznan-malta-pelny','pobierz').click();await p.waitForTimeout(600)
  ok('budżet 2 MB: region 4,9 MB odmówiony przed pobraniem',/w budżecie map zostało/.test(await status(p))&&(await stany(p))['poznan-malta-pelny'].stan==='brak'&&!zadania.some(u=>u.endsWith('poznan-malta-pelny.pmtiles')),await status(p))
  await pobierz(p,'poznan-malta-lekki');await pamiec(p,'po pobraniu regionu lekkiego (0,5 MB), mapa prywatna');ok('region lekki (0,5 MB) mieści się w budżecie 2 MB i przechodzi kontrolę sumy',/suma kontrolna zgodna/.test(await status(p)),await status(p))
  await styl(p,'Night');let t=await O(p,()=>__offline.tlo());ok('region lekki: mapa rysuje się z poziomów 10–12 (kafle nadciągnięte)',t.tlo.kafli>0&&t.tlo.zoom>12,'kamera '+t.tlo.zoom.toFixed(1))
  await p.locator('.mapa-rama').screenshot({path:GAL+'/02-region-lekki-night.png'});await pamiec(p,'Night z regionu lekkiego')
  await p.locator('.mo-rzad select').first().selectOption('8388608');await pobierz(p,'poznan-malta-pelny')
  const zaj=await O(p,()=>__offline.zajete());ok('budżet 8 MB: region pełny pobrany, licznik zajętości zgadza się z plikami',Math.abs(zaj-katalog.regiony.filter(r=>r.region==='poznan-malta').reduce((n,r)=>n+r.bajty,0))===0&&/Zajęte 5,4 MB z 8,0 MB/.test(await p.locator('.mo-rzad').first().textContent()),await p.locator('.mo-rzad span').first().textContent())
  const przedMapa=zadania.length
  for(const [n,plik] of [['Night','03-pelny-night'],['Day','04-pelny-day'],['Minimal','05-pelny-minimal']]){
    await styl(p,n);t=await O(p,()=>__offline.tlo());ok('BiegaMy '+n+' z archiwum na urządzeniu',t.tlo.styl.startsWith('BiegaMy '+n)&&t.tlo.kafli>0&&/Z pamięci urządzenia, bez połączeń zewnętrznych/.test(await p.locator('.mapa-stan').textContent()),t.tlo.styl+', '+t.tlo.kafli+' kafli')
    await p.locator('.mapa-rama').screenshot({path:GAL+'/'+plik+'.png'})
  }
  await pamiec(p,'po Night, Day i Minimal z regionu pełnego (4,9 MB)')
  ok('podpis praw na mapie: OpenMapTiles i OpenStreetMap',/OpenMapTiles/.test(await p.locator('.mapa-podpis').textContent())&&/OpenStreetMap/.test(await p.locator('.mapa-podpis').textContent()))
  await p.getByRole('button',{name:'Karta z podkładem offline'}).click();await p.waitForFunction(()=>__offline.karta()?.zPodkladem,null,{timeout:30000})
  ok('karta treningowa dostaje podkład z urządzenia',/podkład z urządzenia/.test(await p.locator('#mo-karta-stan').textContent()))
  await p.locator('.mo-karta').screenshot({path:GAL+'/06-karta-z-podkladem.png'});await pamiec(p,'po zbudowaniu karty z podkładem')
  await p.getByRole('button',{name:'Odtwórz',exact:true}).click();await p.waitForTimeout(1500)
  ok('Replay gra obok mapy offline',!/^0:00$/.test((await p.locator('.mo-dwa > div').nth(1).textContent()).match(/Czas(\d+:\d+)/)?.[1]??'0:00'))
  const l=await O(p,()=>__offline.licznik()),poMapie=zadania.slice(przedMapa)
  ok('mapa, karta i Replay nie wysłały żadnego żądania o kafle ani czcionki',l.kafli>0&&l.czcionek>0&&l.bledow===0&&!poMapie.some(u=>/regiony|czcionki|\.pbf/.test(u))&&!obce().length,'z urządzenia: '+l.kafli+' kafli, '+l.czcionek+' odczytów czcionek; żądań w tym czasie: '+poMapie.length)
  pomiary.odczyt={kafli:l.kafli,bajtowPoRozpakowaniuMB:MBy(l.bajtow),czcionek:l.czcionek}
  // Urwane pobieranie i brak regionu dla okolicy.
  await p.locator('.mo-rzad select').first().selectOption('16777216')
  await rola(p,'wroclaw-olimpijski-pelny','urwij').click();await p.waitForFunction(()=>__offline.stany()['wroclaw-olimpijski-pelny']?.stan==='niekompletne',null,{timeout:30000})
  st=await stany(p);ok('urwane pobieranie: region oznaczony jako niekompletny i nieużywany',/zerwane/.test(await status(p))&&/przerwane/.test(st['wroclaw-olimpijski-pelny'].powod),st['wroclaw-olimpijski-pelny'].powod)
  await p.locator('.mo-rzad select').nth(1).selectOption('wroclaw-olimpijski');await p.waitForTimeout(1500)
  ok('okolica bez gotowego regionu: prywatny ślad bez podkładu, z liczbami i Replay',await O(p,()=>__offline.tlo())===null&&await O(p,()=>__offline.mapa().podklad)==='prywatna'&&await p.getByRole('button',{name:'Night',exact:true}).count()===0&&await p.getByRole('button',{name:'Odtwórz',exact:true}).count()===1)
  await p.screenshot({path:GAL+'/07-niekompletny-sama-trasa.png',fullPage:true})
  await pobierz(p,'wroclaw-olimpijski-pelny');await styl(p,'Day')
  ok('ponowne pobranie naprawia niekompletny region',(await stany(p))['wroclaw-olimpijski-pelny'].stan==='dobre');await p.locator('.mapa-rama').screenshot({path:GAL+'/08-wroclaw-day.png'})
  // Uszkodzenie pliku.
  await p.locator('.mo-rzad select').nth(1).selectOption('poznan-malta');await p.waitForTimeout(1200)
  await rola(p,'poznan-malta-pelny','uszkodz').click();await p.waitForTimeout(800);await rola(p,'poznan-malta-pelny','sprawdz').click()
  await p.waitForFunction(()=>__offline.stany()['poznan-malta-pelny']?.stan==='uszkodzone',null,{timeout:20000});await p.waitForTimeout(1500)
  ok('uszkodzony plik: kontrola sumy to wykrywa, a mapa przechodzi na sprawny region lekki',/Suma kontrolna nie zgadza się/.test(await status(p))&&/lekki/.test(await p.locator('.mo-uwaga').nth(2).textContent()),await status(p))
  await p.screenshot({path:GAL+'/09-uszkodzony-region.png',fullPage:true})
  await rola(p,'poznan-malta-pelny','usun').click();await p.waitForTimeout(700);await rola(p,'poznan-malta-lekki','usun').click();await p.waitForTimeout(1200)
  await pamiec(p,'po usunięciu regionów Poznania, sama trasa')
  ok('usunięcie regionów zwalnia miejsce i zostawia samą trasę',(await stany(p))['poznan-malta-pelny'].stan==='brak'&&await O(p,()=>__offline.zajete())===katalog.regiony.find(r=>r.id==='wroclaw-olimpijski-pelny').bajty&&await O(p,()=>__offline.tlo())===null&&/Zwolniono/.test(await status(p)),await status(p))
  await pobierz(p,'poznan-malta-pelny');await styl(p,'Night')
  pomiary.magazyn=await O(p,async()=>({plikiMB:+(await __offline.zajete()/1048576).toFixed(2),szacunekPrzegladarkiMB:+((await __offline.szacunek()).usage/1048576).toFixed(2)}))
  ok('przebieg 1 bez błędów w konsoli i bez połączeń poza własny serwer',!bledy.length&&!obce().length,bledy.concat(obce()).slice(0,3).join(' | '))
  await k.close()
}
s.close();await new Promise(r=>setTimeout(r,300))
// Przebieg 2: po restarcie, serwer wyłączony, sieć odcięta. Pliki aplikacji z dysku, reszta odrzucona.
{
  const {k,p,bledy}=await otworz(),odrzucone=[],TYPY={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.ttf':'font/ttf','.png':'image/png','.svg':'image/svg+xml'}
  const BIB={'maplibre-gl.js':'maplibre-gl/dist/maplibre-gl-csp.js','maplibre-gl-worker.js':'maplibre-gl/dist/maplibre-gl-csp-worker.js','maplibre-gl.css':'maplibre-gl/dist/maplibre-gl.css','pmtiles.js':'pmtiles/dist/pmtiles.js'}
  await k.route('**/*',trasa=>{
    const u=new URL(trasa.request().url()),sc=decodeURIComponent(u.pathname),rozsz=sc.slice(sc.lastIndexOf('.'))
    if(u.origin!==adres||/\/regiony\/|\/czcionki\/|\.pmtiles$|\.pbf$/.test(sc)||!TYPY[rozsz]){odrzucone.push(u.href);return trasa.abort()}
    const bib=sc.match(/^\/mapy\/biblioteka\/([a-z.-]+)$/),plik=bib?join(ONE,'mapy/node_modules',BIB[bib[1]]):sc.startsWith('/native-run/wzorzec/')?join(NR,sc.slice(20)):normalize(join(ONE,sc.slice(1)))
    try{trasa.fulfill({status:200,headers:{'content-type':TYPY[rozsz],'content-security-policy':"default-src 'self'; img-src 'self' data: blob:; connect-src 'self'; worker-src 'self'"},body:readFileSync(plik)})}catch{odrzucone.push(u.href);trasa.abort()}
  })
  let serwerZyje=true;try{await fetch(adres+'/')}catch{serwerZyje=false}
  await p.goto(adres+'/mapy/offline/demo/index.html');await gotowa(p)
  await p.waitForFunction(()=>__offline.tlo()?.tlo?.kafli>0,null,{timeout:30000});await p.waitForTimeout(2500)
  const st=await stany(p),t=await O(p,()=>__offline.tlo()),l=await O(p,()=>__offline.licznik())
  ok('po restarcie bez serwera i bez sieci regiony są na urządzeniu',!serwerZyje&&st['poznan-malta-pelny'].stan==='dobre'&&st['wroclaw-olimpijski-pelny'].stan==='dobre','serwer wyłączony: '+!serwerZyje)
  ok('po restarcie wraca ostatnia okolica i styl, a mapa rysuje się z urządzenia',t.tryb==='night'&&t.tlo.styl==='BiegaMy Night'&&l.kafli>0&&l.bledow===0,t.tlo.styl+', '+l.kafli+' kafli z urządzenia')
  await p.locator('.mapa-rama').screenshot({path:GAL+'/10-po-restarcie-bez-sieci-night.png'})
  for(const n of ['Day','Minimal']){await styl(p,n)}
  await p.locator('.mapa-rama').screenshot({path:GAL+'/11-po-restarcie-bez-sieci-minimal.png'})
  await p.getByRole('button',{name:'Karta z podkładem offline'}).click();await p.waitForFunction(()=>__offline.karta()?.zPodkladem,null,{timeout:30000})
  ok('bez sieci: Day, Minimal i karta z podkładem działają',(await O(p,()=>__offline.tlo())).tlo.styl.startsWith('BiegaMy Minimal'))
  ok('bez sieci: żadne żądanie nie wyszło poza pliki aplikacji',odrzucone.length===0&&!bledy.length,odrzucone.concat(bledy).slice(0,3).join(' | '))
  await pamiec(p,'po restarcie bez sieci: Night, Day, Minimal i karta')
  await p.getByRole('button',{name:'Usuń wszystkie mapy'}).click();await p.waitForTimeout(1500)
  const po=await O(p,async()=>({zajete:await __offline.zajete(),tlo:__offline.tlo(),usage:(await __offline.szacunek()).usage}))
  ok('„Usuń wszystkie mapy” czyści magazyn do zera i zostawia prywatny ślad',po.zajete===0&&po.tlo===null&&Object.values(await stany(p)).every(x=>x.stan==='brak'),'szacunek przeglądarki po usunięciu: '+MBy(po.usage)+' MB')
  pomiary.magazynPoUsunieciuMB=MBy(po.usage)
  await k.close()
}
// Telefon 360 × 800.
{
  const s2=serwer();await new Promise(r=>s2.listen(port,'127.0.0.1',r))
  const {k,p,bledy}=await otworz({viewport:{width:360,height:800},isMobile:true,hasTouch:true});await p.goto(adres+'/');await gotowa(p)
  await pobierz(p,'poznan-malta-lekki');await styl(p,'Night')
  const m=await O(p,()=>({poziomo:document.documentElement.scrollWidth>innerWidth,male:[...document.querySelectorAll('.mo button')].filter(b=>b.getBoundingClientRect().height<44).length}))
  ok('telefon 360 px: bez przewijania w poziomie, przyciski od 44 px, mapa offline działa',!m.poziomo&&!m.male&&!bledy.length,JSON.stringify(m))
  await p.locator('.mapa-rama').scrollIntoViewIfNeeded();await p.screenshot({path:GAL+'/12-telefon-night.png'})
  await k.close();s2.close()
}
rmSync(profil,{recursive:true,force:true})
pomiary.zrzuty=readdirSync(GAL).filter(f=>f.endsWith('.png')).length
writeFileSync(TU+'wynik.json',JSON.stringify({kiedy:new Date().toISOString().slice(0,10),srodowisko:'Chromium bez ekranu, grafika programowa (SwiftShader), MapLibre GL 5.24.0, PMTiles 4.5.0; telefon to emulacja ekranu 360 × 800',razem:wyniki.length,dobre,wyniki,pomiary},null,1)+'\n')
console.log('\nRAZEM '+dobre+'/'+wyniki.length);console.log(JSON.stringify(pomiary))
process.exit(dobre===wyniki.length?0:1)
