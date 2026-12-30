// Odbiór demonstratora w prawdziwej przeglądarce (Chromium przez Playwright). Uruchamiany ręcznie, bo wymaga przeglądarki:
//   node one/mapy/odbior/przegladarka.mjs [katalog na zrzuty]
// Sprawdza: brak błędów i naruszeń polityki treści, przybliżanie, przesuwanie, klawiaturę, gesty dotykowe, sprzężenie mapy z wykresami,
// zaznaczanie, widok dla innych, brak poziomego przewijania na telefonie, czas rysowania długiej trasy oraz oba tryby mapy:
// prywatny (zero połączeń zewnętrznych) i z podkładem online (dopiero po zgodzie, tylko do dostawcy kafli). Przy okazji robi galerię ekranów.
// Część z podkładem wymaga sieci i zainstalowanej biblioteki (npm ci w one/mapy); bez nich jest pomijana z wyraźnym napisem.
import {createRequire} from 'node:module'
import {mkdirSync,existsSync,readFileSync} from 'node:fs'
import {serwer} from '../demo/serwer.mjs'
import {SCENARIUSZE} from '../scenariusze.mjs'

const wymagaj=createRequire(import.meta.url)
let chromium
for(const skad of ['playwright','/opt/node22/lib/node_modules/playwright'])try{({chromium}=wymagaj(skad));break}catch{}
if(!chromium){console.log('Brak Playwrighta: odbiór w przeglądarce pominięty.');process.exit(2)}
const galeria=process.argv[2]??null
if(galeria)mkdirSync(galeria,{recursive:true})
const s=serwer()
await new Promise(r=>s.listen(0,'127.0.0.1',r))
const DOSTAWCA=JSON.parse(readFileSync(new URL('../podklad/openfreemap.json',import.meta.url))),jestBiblioteka=existsSync(new URL('../node_modules/maplibre-gl/dist/maplibre-gl-csp.js',import.meta.url))
const posrednik=process.env.HTTPS_PROXY||process.env.https_proxy
const adres='http://127.0.0.1:'+s.address().port+'/mapy/demo/index.html?',b=await chromium.launch({...(posrednik?{proxy:{server:posrednik,bypass:'127.0.0.1'}}:{}),args:['--enable-unsafe-swiftshader']}),wyniki=[],bledy=[]
const sprawdz=(ok,opis)=>{wyniki.push([!!ok,opis]);console.log((ok?'  ✔ ':'  ✖ ')+opis)}
async function strona(zapytanie,{szer=1440,wys=1000,online=false,blokuj=false}={}){
  const telefon=szer<600,k=await b.newContext({viewport:{width:szer,height:wys},deviceScaleFactor:telefon?2:1,hasTouch:telefon,isMobile:telefon}),st=await k.newPage(),obce=[]
  if(blokuj)await k.route(u=>u.hostname===DOSTAWCA.host,r=>r.abort())
  st.on('console',m=>{if(m.type()==='error'&&!blokuj)bledy.push(zapytanie+': '+m.text())})
  st.on('pageerror',e=>bledy.push(zapytanie+': '+e))
  st.on('response',r=>{if(r.status()>=400)bledy.push(zapytanie+': '+r.status()+' '+r.url())})
  st.on('request',r=>{
    if(r.url().startsWith('http://127.0.0.1:'))return
    const u=new URL(r.url())
    obce.push({host:u.hostname,sciezka:u.pathname,naglowki:r.headers(),kiedy:Date.now()})
    if(!online||u.hostname!==DOSTAWCA.host)bledy.push(zapytanie+': połączenie poza serwer demonstratora '+r.url())
  })
  await st.goto(adres+zapytanie)
  await st.waitForFunction(()=>globalThis.demoMapy&&(globalThis.demoMapy.mapa.stan().punktow===0||globalThis.demoMapy.mapa.stan().skala>1))
  await st.waitForTimeout(250)
  return {st,obce,zamknij:()=>k.close(),stan:()=>st.evaluate(()=>globalThis.demoMapy.mapa.stan()),zrzut:async(nazwa,caly=false)=>{if(galeria)await st.screenshot({path:galeria+'/'+nazwa+'.png',fullPage:caly})}}
}
// 1. Wszystkie scenariusze, oba motywy, telefon i komputer: bez błędów, bez poziomego przewijania.
for(const {id} of SCENARIUSZE)for(const [szer,wys,motyw] of [[1440,1000,''],[390,844,'&motyw=jasny']]){
  const x=await strona('s='+id+motyw,{szer,wys}),stan=await x.stan(),przewija=await x.st.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1)
  sprawdz(!przewija,id+' '+szer+' px: bez poziomego przewijania')
  sprawdz(id==='bez-gps'?stan.punktow===0:stan.punktow>100&&stan.rysowanych>1&&stan.rysowanych<=6000,id+' '+szer+' px: trasa narysowana ('+stan.rysowanych+' z '+stan.punktow+' punktów)')
  const dotyk=await x.st.evaluate(()=>[...document.querySelectorAll('#demo button,#demo select,.mapa-przyciski button,.mapa-tryb button')].filter(e=>e.offsetParent&&(e.getBoundingClientRect().height<36||e.getBoundingClientRect().width<36)).length)
  sprawdz(dotyk===0,id+' '+szer+' px: przyciski mają co najmniej 36 px')
  await x.zamknij()
}
// 2. Sterowanie mapą: przyciski, kółko z Ctrl, przeciąganie, klawiatura, podwójne kliknięcie, powrót do całości.
{
  const x=await strona('s=spokojny-10km'),p=await x.st.locator('.mapa-rama>canvas').boundingBox(),sx=p.x+p.width/2,sy=p.y+p.height/2,a=await x.stan()
  await x.st.click('.mapa-przyciski button[aria-label="Przybliż"]');await x.st.waitForTimeout(340)
  const po=await x.stan()
  sprawdz(Math.abs(po.skala/a.skala-1.6)<.01,'przycisk przybliża 1,6×')
  await x.st.mouse.move(sx,sy);await x.st.mouse.down();await x.st.mouse.move(sx+120,sy+60,{steps:6});await x.st.mouse.up();await x.st.waitForTimeout(340)
  const prz=await x.stan()
  sprawdz(Math.abs((po.srodek[0]-prz.srodek[0])*prz.skala-120)<2&&Math.abs((po.srodek[1]-prz.srodek[1])*prz.skala-60)<2,'przeciągnięcie przesuwa mapę o tyle, ile ręka')
  await x.st.evaluate(()=>document.activeElement.blur())
  await x.st.mouse.move(sx,sy);await x.st.mouse.wheel(0,-300);await x.st.waitForTimeout(340)
  sprawdz((await x.stan()).skala===prz.skala&&await x.st.locator('.mapa-podpowiedz').isVisible(),'samo kółko nie porywa przewijania strony i pokazuje podpowiedź')
  await x.st.keyboard.down('Control');await x.st.mouse.wheel(0,-100);await x.st.keyboard.up('Control');await x.st.waitForTimeout(340)
  sprawdz((await x.stan()).skala>prz.skala*1.5,'Ctrl i kółko przybliżają')
  await x.st.locator('.mapa-rama>canvas').focus()
  const przed=await x.stan()
  await x.st.keyboard.press('ArrowRight');await x.st.keyboard.press('-');await x.st.waitForTimeout(340)
  const kl=await x.stan()
  sprawdz(kl.srodek[0]>przed.srodek[0]&&kl.skala<przed.skala,'strzałki i minus działają z klawiatury')
  for(let i=0;i<40;i++)await x.st.keyboard.press('+')
  await x.st.waitForTimeout(340)
  sprawdz((await x.stan()).metrowNaPiksel>=.149,'przybliżanie kończy się na 15 cm na piksel')
  await x.zrzut('05-komputer-przyblizenie-ciemny')
  await x.st.keyboard.press('0');await x.st.waitForTimeout(340)
  sprawdz(Math.abs((await x.stan()).skala/a.skala-1)<.001,'zero wraca do całej trasy')
  await x.st.mouse.dblclick(sx,sy);await x.st.waitForTimeout(340)
  sprawdz((await x.stan()).skala>a.skala*1.7,'podwójne kliknięcie przybliża')
  await x.zamknij()
}
// 3. Sprzężenie: punkt na mapie pokazuje odczyt na wszystkich wykresach, a punkt na wykresie pokazuje miejsce na mapie i ustawia suwak.
{
  const x=await strona('s=6x800&barwa=tempo')
  await x.st.evaluate(()=>document.querySelector('.mapa-trasy').dispatchEvent(new CustomEvent('mapa-wskaz',{detail:{t:900,stale:true}})))
  await x.st.waitForTimeout(120)
  const dymki=await x.st.locator('.sig-dymek:visible').count(),suwak=Number(await x.st.locator('.dm-odtwarzanie input').inputValue())
  sprawdz(dymki===3&&suwak===900,'wskazanie na mapie: '+dymki+' wykresy pokazują odczyt, suwak na '+suwak+' s')
  await x.st.locator('.sig-wykres svg').nth(1).scrollIntoViewIfNeeded()
  const w=await x.st.locator('.sig-wykres svg').nth(1).boundingBox()
  await x.st.mouse.move(w.x+w.width*.6,w.y+w.height/2);await x.st.waitForTimeout(120)
  const s2=Number(await x.st.locator('.dm-odtwarzanie input').inputValue())
  sprawdz(s2>1200&&await x.st.locator('.sig-dymek:visible').count()===3,'wskazanie na wykresie tętna przenosi się na pozostałe wykresy i suwak ('+s2+' s)')
  // Zaznaczenie przeciągnięciem po wykresie i wierszem tabeli.
  await x.st.mouse.down();await x.st.mouse.move(w.x+w.width*.8,w.y+w.height/2,{steps:8});await x.st.mouse.up();await x.st.waitForTimeout(120)
  sprawdz((await x.st.locator('.dm-fragment b').textContent()).startsWith('Fragment'),'przeciągnięcie po wykresie zaznacza fragment')
  await x.st.locator('#demo table').nth(1).locator('tbody tr').nth(2).click();await x.st.waitForTimeout(120)
  sprawdz(await x.st.locator('tr[aria-selected=true]').count()>=1&&/0,8\d km|0,79 km|0,80 km/.test(await x.st.locator('.dm-fragment').textContent()),'wiersz powtórzenia podświetla 800 m na mapie: '+await x.st.locator('.dm-fragment').textContent())
  await x.zrzut('03-komputer-interwaly-zaznaczenie-ciemny')
  await x.zamknij()
}
// 4. Widok dla innych: żaden rysowany punkt nie leży w strefie, a znacznik startu znika.
{
  const x=await strona('s=spokojny-10km&widok=inni&motyw=jasny'),w=await x.st.evaluate(async()=>{
    const {odleglosc}=await import('/przebieg.mjs'),{POCZATEK}=await import('/mapy/trasy-probne.mjs'),p=globalThis.demoMapy.przebieg
    return {blisko:p.probki.filter(q=>q.lat!==undefined&&odleglosc(q,POCZATEK)<180).length,ukryte:p.ukryte.length,metry:p.metry}
  })
  sprawdz(w.blisko===0&&w.ukryte>=2&&w.metry>9900,'widok dla innych: zero punktów bliżej niż 180 m od domu, ukryte przejścia: '+w.ukryte+', dystans bez zmian')
  await x.zrzut('06-komputer-widok-dla-innych-jasny')
  await x.zamknij()
}
// 5. Własny plik z dysku: zostaje w przeglądarce.
{
  const {doGpx}=await import('../../swiat-przebieg.mjs'),{trasaProbna,KSZTALTY}=await import('../trasy-probne.mjs'),x=await strona('s=spacer-2km')
  await x.st.setInputFiles('#demo input[type=file]',{name:'moj.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(doGpx(trasaProbna([{s:1200,v:3}],{ksztalt:KSZTALTY.osemka(200),dystansUrzadzenia:false})))})
  await x.st.waitForTimeout(500)
  sprawdz((await x.st.locator('.dm-opis').first().textContent()).includes('plik GPX')&&(await x.stan()).punktow===1201,'plik GPX z dysku jest czytany na miejscu')
  await x.st.setInputFiles('#demo input[type=file]',{name:'zly.fit',mimeType:'application/octet-stream',buffer:Buffer.from('to nie jest plik treningu, tylko kilka słów')})
  await x.st.waitForTimeout(300)
  sprawdz(await x.st.locator('[role=alert]').count()===1,'zły plik daje czytelną odmowę zamiast pustej strony')
  await x.zamknij()
}
// 6. Płynność: czas pełnego przerysowania długiej trasy przy zmianie przybliżenia.
{
  const x=await strona('s=dluga&barwa=wysokosc'),ms=await x.st.evaluate(async()=>{
    const m=globalThis.demoMapy.mapa,klatka=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))),czasy=[]
    for(let i=0;i<24;i++){const t=performance.now();m.przybliz(i%2?1/1.31:1.37);await klatka();czasy.push(performance.now()-t)}
    return czasy.sort((a,b)=>a-b)
  })
  sprawdz(ms[12]<40&&ms.at(-1)<250,'100 km, 36 tys. próbek: mediana '+ms[12].toFixed(1)+' ms na przerysowanie z nowym uproszczeniem, najgorsze '+ms.at(-1).toFixed(0)+' ms')
  await x.zrzut('07-komputer-100km-wysokosc-ciemny')
  await x.zamknij()
}
// 7. Dotyk na telefonie: dwa palce przybliżają wokół środka między nimi, dwa szybkie dotknięcia przybliżają, puszczony palec daje rozpęd.
{
  const x=await strona('s=spokojny-10km',{szer:390,wys:844}),cdp=await x.st.context().newCDPSession(x.st)
  await x.st.locator('.mapa-rama').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-80))
  const p=await x.st.locator('.mapa-rama>canvas').boundingBox(),sx=Math.round(p.x+p.width/2),sy=Math.round(p.y+p.height/2)
  const dotyk=(typ,pkt)=>cdp.send('Input.dispatchTouchEvent',{type:typ,touchPoints:pkt.map(([x,y],id)=>({x,y,id}))})
  const pod=()=>x.st.evaluate(([px,py])=>{const s=globalThis.demoMapy.mapa.stan(),r=document.querySelector('.mapa-rama>canvas').getBoundingClientRect();return [s.srodek[0]+(px-r.left-r.width/2)/s.skala,s.srodek[1]+(py-r.top-r.height/2)/s.skala]},[sx,sy])
  const a=await x.stan(),miejsceA=await pod()
  await dotyk('touchStart',[[sx-30,sy],[sx+30,sy]])
  for(let i=1;i<=10;i++){await dotyk('touchMove',[[sx-30-i*6,sy],[sx+30+i*6,sy]]);await x.st.waitForTimeout(16)}
  await dotyk('touchEnd',[]);await x.st.waitForTimeout(200)
  const b2=await x.stan(),miejsceB=await pod()
  sprawdz(Math.abs(b2.skala/a.skala-3)<.15&&Math.hypot(miejsceA[0]-miejsceB[0],miejsceA[1]-miejsceB[1])*b2.skala<2,'dwa palce: rozsunięcie z 60 do 180 px przybliża '+(b2.skala/a.skala).toFixed(2)+'×, punkt między palcami zostaje w miejscu')
  await dotyk('touchStart',[[sx-90,sy],[sx+90,sy]])
  for(let i=1;i<=10;i++){await dotyk('touchMove',[[sx-90+i*6,sy+i*4],[sx+90-i*6,sy+i*4]]);await x.st.waitForTimeout(16)}
  await dotyk('touchEnd',[]);await x.st.waitForTimeout(200)
  const c=await x.stan()
  sprawdz(Math.abs(c.skala/b2.skala-1/3)<.03&&Math.abs((b2.srodek[1]-c.srodek[1])*c.skala-40)<4,'dwa palce: zsunięcie oddala '+(b2.skala/c.skala).toFixed(2)+'× i jednocześnie przesuwa mapę o 40 px')
  for(const _ of [0,1]){await dotyk('touchStart',[[sx,sy]]);await dotyk('touchEnd',[]);await x.st.waitForTimeout(90)}
  await x.st.waitForTimeout(340)
  const d=await x.stan()
  sprawdz(Math.abs(d.skala/c.skala-2)<.02,'dwa szybkie dotknięcia przybliżają 2×')
  await dotyk('touchStart',[[sx,sy]])
  for(let i=1;i<=8;i++){await dotyk('touchMove',[[sx-i*14,sy]]);await x.st.waitForTimeout(16)}
  await dotyk('touchEnd',[])
  const zaraz=await x.stan();await x.st.waitForTimeout(600)
  const potem=await x.stan(),ciag=(potem.srodek[0]-d.srodek[0])*d.skala
  sprawdz(ciag>112+25&&ciag<112+260&&(zaraz.srodek[0]-d.srodek[0])*d.skala<ciag,'szybkie przesunięcie palcem o 112 px daje rozpęd: mapa dojeżdża do '+ciag.toFixed(0)+' px')
  await dotyk('touchStart',[[sx,sy]]);await x.st.waitForTimeout(30)
  for(let i=1;i<=8;i++){await dotyk('touchMove',[[sx+i*5,sy]]);await x.st.waitForTimeout(60)}
  await x.st.waitForTimeout(150);await dotyk('touchEnd',[]);await x.st.waitForTimeout(400)
  const wolno=await x.stan()
  sprawdz(Math.abs((potem.srodek[0]-wolno.srodek[0])*wolno.skala-40)<2,'powolne przesunięcie i zatrzymanie palca: bez rozpędu, dokładnie 40 px')
  await x.zamknij()
}
// 8. Dwa tryby mapy. Prywatny jest domyślny i nie pobiera nawet biblioteki. Podkład wymaga zgody, a prośby idą wyłącznie do dostawcy kafli.
{
  const x=await strona('s=spokojny-10km&barwa=tempo',{online:true})
  const bib=()=>x.st.evaluate(()=>({ml:typeof globalThis.maplibregl,skrypty:[...document.scripts].filter(s=>s.src.includes('biblioteka')).length,stan:document.querySelector('.mapa-stan').textContent,tryb:globalThis.demoMapy.podklad.tryb()}))
  let w=await bib()
  sprawdz(x.obce.length===0&&w.ml==='undefined'&&w.skrypty===0&&w.tryb==='prywatna'&&w.stan.startsWith('Mapa prywatna'),'tryb prywatny jest domyślny: zero połączeń zewnętrznych, biblioteka podkładu nie jest nawet pobrana')
  await x.st.getByRole('button',{name:'Night',exact:true}).click()
  await x.st.waitForSelector('dialog.mapa-zgoda[open]');await x.st.waitForTimeout(400)
  const tekst=await x.st.locator('dialog.mapa-zgoda').innerText(),fokus=await x.st.evaluate(()=>document.activeElement.textContent)
  sprawdz(['adres IP','około 1,5 km',DOSTAWCA.host,'Nie wysyłamy przebiegu trasy','Cofniesz'].every(t=>tekst.includes(t))&&fokus==='Zostań przy mapie prywatnej'&&x.obce.length===0,'okno zgody mówi, co zobaczy dostawca i czego nie dostanie; domyślnie zaznaczona jest odmowa; do tej chwili nic nie wyszło')
  await x.zrzut('17-komputer-zgoda-na-podklad-ciemny')
  await x.st.getByRole('button',{name:'Zostań przy mapie prywatnej'}).click();await x.st.waitForTimeout(500)
  w=await bib()
  sprawdz(x.obce.length===0&&w.ml==='undefined'&&w.tryb==='prywatna','odmowa: mapa zostaje prywatna, nic nie zostało pobrane')
  await x.st.getByRole('button',{name:'Night',exact:true}).click()
  await x.st.waitForSelector('dialog.mapa-zgoda[open]')
  await x.st.keyboard.press('Escape');await x.st.waitForTimeout(400)
  sprawdz(x.obce.length===0&&(await bib()).tryb==='prywatna','zamknięcie okna klawiszem Escape znaczy odmowę')
  if(!jestBiblioteka)console.log('  – podkład online pominięty: brak biblioteki (npm ci w one/mapy)')
  else{
    await x.st.getByRole('button',{name:'Night',exact:true}).click()
    await x.st.getByRole('button',{name:'Zgadzam się, pokaż podkład'}).click()
    await x.st.waitForFunction(()=>/^Podkład:|Zostaje mapa prywatna|Nie udało|nie ma/.test(document.querySelector('.mapa-stan').textContent),null,{timeout:30000}).catch(()=>{})
    w=await bib()
    if(!w.stan.startsWith('Podkład:'))console.log('  – podkład online pominięty: dostawca nieosiągalny z tego miejsca ('+w.stan+')')
    else{
      await x.st.waitForFunction(()=>globalThis.demoMapy.podklad.stan().tlo?.kafli>=4,null,{timeout:30000}).catch(()=>{})
      await x.st.waitForTimeout(1500)
      const zgodne=()=>x.st.evaluate(async()=>{
        const {POCZATEK}=await import('/mapy/trasy-probne.mjs'),{mapa,podklad}=globalThis.demoMapy
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
        return Math.max(...[[0,0],[.01,.02],[-.02,.01]].map(([a,b])=>{const m=mapa.naEkranie(POCZATEK.lat+a,POCZATEK.lon+b),t=podklad.rzut(POCZATEK.lat+a,POCZATEK.lon+b);return Math.hypot(m[0]-t[0],m[1]-t[1])}))
      })
      const hosty=[...new Set(x.obce.map(q=>q.host))],zNaglowkiem=x.obce.filter(q=>q.naglowki.referer||q.naglowki.cookie||q.naglowki.authorization).length,rodzaje=[...new Set(x.obce.map(q=>q.sciezka.split('/')[1]))].sort()
      sprawdz(hosty.length===1&&hosty[0]===DOSTAWCA.host&&zNaglowkiem===0,'po zgodzie: '+x.obce.length+' próśb, wszystkie do '+DOSTAWCA.host+' ('+rodzaje.join(', ')+'), żadna nie niesie adresu strony, ciasteczek ani uwierzytelnienia')
      sprawdz(x.obce.every(q=>/^\/planet(\/[0-9a-z_]+\/\d+\/\d+\/\d+\.pbf)?$|^\/fonts\/[A-Za-z%0-9 ]+\/\d+-\d+\.pbf$/.test(q.sciezka)),'prośby do dostawcy to wyłącznie opis źródła, numery kafli i czcionki: bez trasy i bez współrzędnych')
      sprawdz(await zgodne()<.6,'podkład i trasa mają tę samą kamerę: różnica rzutu poniżej 0,6 px')
      const p=await x.st.locator('.mapa-rama>canvas').boundingBox(),sx=p.x+p.width/2,sy=p.y+p.height/2
      await x.zrzut('18-komputer-podklad-online-ciemny')
      await x.st.mouse.move(sx,sy);await x.st.mouse.down();await x.st.mouse.move(sx-150,sy+90,{steps:8});await x.st.mouse.up()
      await x.st.keyboard.down('Control');await x.st.mouse.wheel(0,-140);await x.st.keyboard.up('Control');await x.st.waitForTimeout(300)
      sprawdz(await zgodne()<.6,'po przesunięciu i przybliżeniu podkład dalej leży pod trasą co do piksela')
      await x.st.waitForTimeout(2500)
      await x.zrzut('19-komputer-podklad-online-przyblizenie-ciemny')
      await x.st.locator('label.ds-motyw').click();await x.st.waitForTimeout(3000)
      const wNocy=await x.st.evaluate(()=>({styl:globalThis.demoMapy.podklad.stan().tlo.styl,jasny:globalThis.demoMapy.mapa.stan().jasny,motyw:globalThis.demoMapy.mapa.stan().motywJasny}))
      sprawdz(wNocy.styl==='BiegaMy Night'&&wNocy.jasny===false&&wNocy.motyw===true&&await zgodne()<.6,'Night zostaje ciemny w jasnej aplikacji, a trasa bierze barwy od mapy, nie od motywu')
      await x.st.getByRole('button',{name:'Minimal',exact:true}).click();await x.st.waitForTimeout(2500)
      const wMin=await x.st.evaluate(()=>({styl:globalThis.demoMapy.podklad.stan().tlo.styl,okno:document.querySelectorAll('dialog[open]').length}))
      sprawdz(wMin.styl==='BiegaMy Minimal jasny'&&wMin.okno===0,'zmiana stylu na Minimal nie pyta drugi raz o zgodę i idzie za jasnym motywem')
      await x.zrzut('21-komputer-podklad-minimal-jasny')
      await x.st.getByRole('button',{name:'Day',exact:true}).click();await x.st.waitForTimeout(2500)
      sprawdz((await x.st.evaluate(()=>globalThis.demoMapy.podklad.stan().tlo.styl))==='BiegaMy Day'&&await zgodne()<.6,'Day: jasny podkład, ta sama kamera')
      await x.st.evaluate(()=>globalThis.demoMapy.mapa.dopasuj());await x.st.waitForTimeout(3000)
      await x.zrzut('20-komputer-podklad-online-jasny')
      await x.st.getByRole('button',{name:'Prywatna',exact:true}).click();await x.st.waitForTimeout(300)
      const odciecie=Date.now();await x.st.waitForTimeout(1500)
      await x.st.mouse.move(sx,sy);await x.st.mouse.down();await x.st.mouse.move(sx+200,sy,{steps:5});await x.st.mouse.up();await x.st.waitForTimeout(800)
      w=await bib()
      sprawdz(w.tryb==='prywatna'&&x.obce.filter(q=>q.kiedy>odciecie).length===0&&await x.st.locator('.mapa-tlo canvas').count()===0,'powrót do trybu prywatnego: podkład znika, a przesuwanie mapy nie wysyła już żadnej prośby')
      await x.st.getByRole('button',{name:'Night',exact:true}).click();await x.st.waitForTimeout(600)
      sprawdz(await x.st.locator('dialog.mapa-zgoda[open]').count()===1,'po cofnięciu zgody ponowne włączenie znów pyta')
      await x.st.keyboard.press('Escape')
    }
  }
  await x.zamknij()
  if(jestBiblioteka){
    // Dostawca nieosiągalny (brak sieci): mapa sama wraca do trybu prywatnego i mówi dlaczego.
    const y=await strona('s=spokojny-10km',{online:true,blokuj:true})
    await y.st.getByRole('button',{name:'Night',exact:true}).click()
    await y.st.getByRole('button',{name:'Zgadzam się, pokaż podkład'}).click()
    await y.st.waitForFunction(()=>document.querySelector('.mapa-stan').textContent.includes('Zostaje mapa prywatna'),null,{timeout:20000}).catch(()=>{})
    const w2=await y.st.evaluate(()=>({stan:document.querySelector('.mapa-stan').textContent,tryb:globalThis.demoMapy.podklad.tryb(),rys:globalThis.demoMapy.mapa.stan().rysowanych}))
    sprawdz(w2.tryb==='prywatna'&&w2.stan.includes('Dostawca mapy nie odpowiada')&&w2.rys>1,'bez sieci: po 12 s mapa wraca do trybu prywatnego z wyjaśnieniem, trasa cały czas widoczna')
    await y.zamknij()
  }
}
// 9. Warstwy, pełny ekran, pamięć widoku i miejsca, przez które trasa przechodzi kilka razy. Ekran 1366 × 584 (niski laptop).
{
  const x=await strona('s=stadion-400&barwa=jednolita',{szer:1366,wys:584})
  const ekran=await x.st.evaluate(()=>({przewija:document.documentElement.scrollWidth>document.documentElement.clientWidth+1,rama:document.querySelector('.mapa-rama').getBoundingClientRect().height,okno:innerHeight}))
  sprawdz(!ekran.przewija&&ekran.rama>=300&&ekran.rama<ekran.okno,'1366 × 584: bez poziomego przewijania, mapa ma '+Math.round(ekran.rama)+' px wysokości i mieści się w oknie')
  await x.st.locator('.mapa-przyciski button[aria-label="Warstwy mapy"]').click()
  await x.st.locator('.mapa-warstwy label',{hasText:'Kilometry'}).click();await x.st.waitForTimeout(100)
  sprawdz((await x.stan()).warstwy.kilometry===false&&(await x.stan()).warstwy.postoje===true,'warstwy: kilometry dają się wyłączyć, reszta zostaje')
  await x.st.locator('.mapa-przyciski button[aria-label="Warstwy mapy"]').click()
  await x.st.locator('.mapa-przyciski button[aria-label="Pełny ekran"]').click();await x.st.waitForTimeout(200)
  const pelny=await x.st.evaluate(()=>{const r=document.querySelector('.mapa-trasy').getBoundingClientRect();return [r.left,r.top,r.width,r.height,innerWidth,innerHeight]})
  sprawdz(pelny[0]===0&&pelny[1]===0&&pelny[2]===pelny[4]&&pelny[3]===pelny[5]&&(await x.stan()).pelnyEkran,'pełny ekran: mapa zajmuje całe okno '+pelny[4]+' × '+pelny[5])
  await x.zrzut('22-laptop-1366x584-pelny-ekran-stadion')
  // Kilka okrążeń po tym samym torze: dotknięcie mówi, ile razy trasa tędy szła, a następne dotknięcia pokazują kolejne przejścia.
  await x.st.evaluate(()=>{globalThis.wskazania=[];document.querySelector('.mapa-trasy').addEventListener('mapa-wskaz',e=>{if(e.detail.stale)globalThis.wskazania.push(e.detail)})})
  const cel=await x.st.evaluate(()=>{const {mapa,przebieg}=globalThis.demoMapy,q=przebieg.probki.find(q=>q.lat!==undefined&&q.t>=40),r=document.querySelector('.mapa-rama>canvas').getBoundingClientRect(),[a,b]=mapa.naEkranie(q.lat,q.lon);return [r.left+a,r.top+b]})
  for(const _ of [0,1,2]){await x.st.mouse.click(cel[0],cel[1]);await x.st.waitForTimeout(450)}
  const ws=await x.st.evaluate(()=>globalThis.wskazania.map(w=>({t:Math.round(w.t),ile:w.przejscia.length})))
  sprawdz(ws.length===3&&ws[0].ile>=3&&new Set(ws.map(w=>w.t)).size===3,'okrążenia: w jednym miejscu toru '+ws[0]?.ile+' przejść, trzy dotknięcia pokazują trzy różne chwile ('+ws.map(w=>w.t+' s').join(', ')+')')
  await x.st.locator('.mapa-rama>canvas').focus();await x.st.keyboard.press('Escape');await x.st.waitForTimeout(150)
  sprawdz(!(await x.stan()).pelnyEkran,'Escape zamyka pełny ekran')
  // Pamięć: po przejściu do innego treningu i powrocie mapa stoi w tym samym miejscu i przybliżeniu.
  await x.st.locator('.mapa-przyciski button[aria-label="Przybliż"]').click();await x.st.waitForTimeout(340)
  const zostawione=await x.stan()
  await x.st.selectOption('#demo select','gorska');await x.st.waitForTimeout(500)
  await x.st.selectOption('#demo select','stadion-400');await x.st.waitForTimeout(500)
  const powrot=await x.stan()
  sprawdz(Math.abs(powrot.skala/zostawione.skala-1)<1e-6&&Math.abs(powrot.srodek[0]-zostawione.srodek[0])<1e-12,'powrót do treningu: to samo miejsce i przybliżenie mapy')
  await x.zamknij()
}
// 10. Słaby telefon. EMULACJA, nie fizyczny Samsung Galaxy M12: ekran 360 × 800 przy gęstości 2, procesor spowolniony sześciokrotnie.
{
  const x=await strona('s=maraton&barwa=tempo',{szer:360,wys:800}),cdp=await x.st.context().newCDPSession(x.st)
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:6})
  const t0=Date.now()
  await x.st.selectOption('#demo select','dluga');await x.st.waitForFunction(()=>globalThis.demoMapy.mapa.stan().punktow>30000)
  const wczytanie=Date.now()-t0
  const ms=await x.st.evaluate(async()=>{
    const m=globalThis.demoMapy.mapa,klatka=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))),czasy=[]
    for(let i=0;i<16;i++){const t=performance.now();m.przybliz(i%2?1/1.31:1.37);await klatka();czasy.push(performance.now()-t)}
    const przesuw=[];for(let i=0;i<20;i++){const t=performance.now();m.przybliz(1,180+i,300);m.ustaw({wskaz:i*500});await klatka();przesuw.push(performance.now()-t)}
    return {zmiana:czasy.sort((a,b)=>a-b),ruch:przesuw.sort((a,b)=>a-b)}
  })
  console.log('  · emulacja słabego telefonu (procesor ×6 wolniej, 360 × 800): 100 km i 36 tys. próbek wczytane w '+wczytanie+' ms; zmiana przybliżenia: mediana '+ms.zmiana[8].toFixed(0)+' ms, najgorsza '+ms.zmiana.at(-1).toFixed(0)+' ms; przesuwanie wskaźnika: mediana '+ms.ruch[10].toFixed(0)+' ms')
  sprawdz(wczytanie<20000&&ms.zmiana[8]<250&&ms.ruch[10]<120,'emulacja słabego telefonu: mapa prywatna zostaje używalna na 100 km')
  const przewija=await x.st.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1),male=await x.st.evaluate(()=>[...document.querySelectorAll('.mapa-przyciski button,.mapa-tryb button')].filter(e=>e.getBoundingClientRect().height<44).length)
  sprawdz(!przewija&&male===0,'360 px: bez poziomego przewijania, sterowanie mapą ma co najmniej 44 px wysokości i leży na dole, pod kciukiem')
  await x.zrzut('23-telefon-360-emulacja-100km')
  await x.zamknij()
}
// 11. Galeria.

if(galeria)for(const [nazwa,zapytanie,szer,wys,caly] of [
  ['01-komputer-spokojny-10km-tempo-ciemny','s=spokojny-10km&barwa=tempo&t=1500',1440,1000,true],['02-komputer-gorska-wysokosc-jasny','s=gorska&barwa=wysokosc&motyw=jasny&km=4',1440,1000,false],
  ['04-komputer-utrata-gps-tetno-ciemny','s=utrata-gps&barwa=tetno',1440,1000,false],['08-komputer-maraton-jasny','s=maraton&barwa=tempo&motyw=jasny',1440,1000,false],
  ['09-komputer-podklad-probny-ciemny','s=polmaraton&podklad=probny&barwa=jednolita',1440,1000,false],
  ['10-telefon-spokojny-10km-ciemny','s=spokojny-10km&barwa=tempo',390,844,true],['11-telefon-utrata-gps-jasny','s=utrata-gps&barwa=tetno&motyw=jasny&t=1500',390,844,false],
  ['12-telefon-stadion-jasny','s=stadion-400&motyw=jasny&barwa=jednolita',390,844,false],['13-telefon-postoje-ciemny','s=postoje&barwa=tempo',390,844,false],
  ['14-telefon-bez-gps-ciemny','s=bez-gps',390,844,false],['15-telefon-spacer-telefon-jasny','s=spacer-2km&motyw=jasny',390,844,false],['16-telefon-nawroty-dla-innych-ciemny','s=nawroty-petle&widok=inni',390,844,false]]){
  const x=await strona(zapytanie,{szer,wys})
  if(szer<600&&!caly)await x.st.locator('.mapa-rama').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-12))
  await x.st.waitForTimeout(200)
  await x.zrzut(nazwa,caly)
  await x.zamknij()
}
sprawdz(bledy.length===0,'bez błędów konsoli, nieudanych pobrań i połączeń poza serwer demonstratora'+(bledy.length?': '+bledy.slice(0,5).join(' | '):''))
await b.close();s.close()
const zle=wyniki.filter(x=>!x[0])
console.log('Odbiór w przeglądarce: '+(wyniki.length-zle.length)+' z '+wyniki.length+' sprawdzeń przeszło.')
process.exit(zle.length?1:0)
