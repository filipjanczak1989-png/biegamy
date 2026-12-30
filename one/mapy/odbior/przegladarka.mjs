// Odbiór demonstratora w prawdziwej przeglądarce (Chromium przez Playwright). Uruchamiany ręcznie, bo wymaga przeglądarki:
//   node one/mapy/odbior/przegladarka.mjs [katalog na zrzuty]
// Sprawdza: brak błędów i naruszeń polityki treści, przybliżanie, przesuwanie, klawiaturę, sprzężenie mapy z wykresami, zaznaczanie,
// widok dla innych, brak poziomego przewijania na telefonie i czas rysowania długiej trasy. Przy okazji robi galerię ekranów.
import {createRequire} from 'node:module'
import {mkdirSync} from 'node:fs'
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
const adres='http://127.0.0.1:'+s.address().port+'/mapy/demo/index.html?',b=await chromium.launch(),wyniki=[],bledy=[]
const sprawdz=(ok,opis)=>{wyniki.push([!!ok,opis]);console.log((ok?'  ✔ ':'  ✖ ')+opis)}
async function strona(zapytanie,{szer=1440,wys=1000}={}){
  const telefon=szer<600,k=await b.newContext({viewport:{width:szer,height:wys},deviceScaleFactor:telefon?2:1,hasTouch:telefon,isMobile:telefon}),st=await k.newPage()
  st.on('console',m=>{if(m.type()==='error')bledy.push(zapytanie+': '+m.text())})
  st.on('pageerror',e=>bledy.push(zapytanie+': '+e))
  st.on('response',r=>{if(r.status()>=400)bledy.push(zapytanie+': '+r.status()+' '+r.url())})
  st.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:'))bledy.push(zapytanie+': połączenie poza serwer demonstratora '+r.url())})
  await st.goto(adres+zapytanie)
  await st.waitForFunction(()=>globalThis.demoMapy&&(globalThis.demoMapy.mapa.stan().punktow===0||globalThis.demoMapy.mapa.stan().skala>1))
  await st.waitForTimeout(250)
  return {st,zamknij:()=>k.close(),stan:()=>st.evaluate(()=>globalThis.demoMapy.mapa.stan()),zrzut:async(nazwa,caly=false)=>{if(galeria)await st.screenshot({path:galeria+'/'+nazwa+'.png',fullPage:caly})}}
}
// 1. Wszystkie scenariusze, oba motywy, telefon i komputer: bez błędów, bez poziomego przewijania.
for(const {id} of SCENARIUSZE)for(const [szer,wys,motyw] of [[1440,1000,''],[390,844,'&motyw=jasny']]){
  const x=await strona('s='+id+motyw,{szer,wys}),stan=await x.stan(),przewija=await x.st.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1)
  sprawdz(!przewija,id+' '+szer+' px: bez poziomego przewijania')
  sprawdz(id==='bez-gps'?stan.punktow===0:stan.punktow>100&&stan.rysowanych>1&&stan.rysowanych<=6000,id+' '+szer+' px: trasa narysowana ('+stan.rysowanych+' z '+stan.punktow+' punktów)')
  const dotyk=await x.st.evaluate(()=>[...document.querySelectorAll('#demo button,#demo select,.mapa-przyciski button')].filter(e=>e.offsetParent&&(e.getBoundingClientRect().height<36||e.getBoundingClientRect().width<36)).length)
  sprawdz(dotyk===0,id+' '+szer+' px: przyciski mają co najmniej 36 px')
  await x.zamknij()
}
// 2. Sterowanie mapą: przyciski, kółko z Ctrl, przeciąganie, klawiatura, podwójne kliknięcie, powrót do całości.
{
  const x=await strona('s=spokojny-10km'),p=await x.st.locator('.mapa-rama canvas').boundingBox(),sx=p.x+p.width/2,sy=p.y+p.height/2,a=await x.stan()
  await x.st.click('.mapa-przyciski button[aria-label="Przybliż"]');await x.st.waitForTimeout(80)
  const po=await x.stan()
  sprawdz(Math.abs(po.skala/a.skala-1.6)<.01,'przycisk przybliża 1,6×')
  await x.st.mouse.move(sx,sy);await x.st.mouse.down();await x.st.mouse.move(sx+120,sy+60,{steps:6});await x.st.mouse.up();await x.st.waitForTimeout(80)
  const prz=await x.stan()
  sprawdz(Math.abs((po.srodek[0]-prz.srodek[0])*prz.skala-120)<2&&Math.abs((po.srodek[1]-prz.srodek[1])*prz.skala-60)<2,'przeciągnięcie przesuwa mapę o tyle, ile ręka')
  await x.st.evaluate(()=>document.activeElement.blur())
  await x.st.mouse.move(sx,sy);await x.st.mouse.wheel(0,-300);await x.st.waitForTimeout(80)
  sprawdz((await x.stan()).skala===prz.skala&&await x.st.locator('.mapa-podpowiedz').isVisible(),'samo kółko nie porywa przewijania strony i pokazuje podpowiedź')
  await x.st.keyboard.down('Control');await x.st.mouse.wheel(0,-100);await x.st.keyboard.up('Control');await x.st.waitForTimeout(80)
  sprawdz((await x.stan()).skala>prz.skala*1.5,'Ctrl i kółko przybliżają')
  await x.st.locator('.mapa-rama canvas').focus()
  const przed=await x.stan()
  await x.st.keyboard.press('ArrowRight');await x.st.keyboard.press('-');await x.st.waitForTimeout(80)
  const kl=await x.stan()
  sprawdz(kl.srodek[0]>przed.srodek[0]&&kl.skala<przed.skala,'strzałki i minus działają z klawiatury')
  for(let i=0;i<40;i++)await x.st.keyboard.press('+')
  await x.st.waitForTimeout(80)
  sprawdz((await x.stan()).metrowNaPiksel>=.149,'przybliżanie kończy się na 15 cm na piksel')
  await x.zrzut('05-komputer-przyblizenie-ciemny')
  await x.st.keyboard.press('0');await x.st.waitForTimeout(80)
  sprawdz(Math.abs((await x.stan()).skala/a.skala-1)<.001,'zero wraca do całej trasy')
  await x.st.mouse.dblclick(sx,sy);await x.st.waitForTimeout(80)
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
// 7. Galeria.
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
