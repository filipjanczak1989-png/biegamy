// Próba strony w Chromium bez mikrofonu i lektora (serwer z --proba). Sprawdza klejenie strony ze sterownikiem i serwerem, nie sprzęt.
//   WIESLAW_PORT=8765 node serwer.mjs --proba   (w drugim oknie)   →   node proba-przegladarka.mjs http://127.0.0.1:8765 [katalog-zrzutow]
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
import assert from 'node:assert/strict'
const [adres,zrzuty]=process.argv.slice(2)
const b=await chromium.launch(),bledy=[]
const strona=async(hash='',viewport={width:1100,height:820})=>{const p=await b.newPage({viewport,deviceScaleFactor:zrzuty?2:1});p.on('pageerror',e=>bledy.push(String(e)));p.on('console',m=>{if(m.type()==='error')bledy.push(m.text())});await p.goto(adres+'/'+hash);await p.waitForFunction(()=>window.__proba);return p}
const stan=p=>p.evaluate(()=>document.body.dataset.stan),tekst=(p,id)=>p.textContent('#'+id)
const mow=(p,t,o)=>p.evaluate(([t,o])=>window.__proba.ucho.slychac(t,o),[t,o??{}])
const czekaj=(p,...na)=>p.waitForFunction(na=>na.includes(document.body.dataset.stan),na,{timeout:15000})
const zrzut=async(p,n)=>{if(zrzuty)await p.screenshot({path:zrzuty+'/'+n+'.png',fullPage:true})}
try{
  const p=await strona()
  assert.equal(await tekst(p,'stan'),'Gotowy do rozmowy');assert.equal(await tekst(p,'rozmowa'),'Porozmawiaj z Wiesławem');assert.ok(await p.isHidden('#mikrofon'))
  await zrzut(p,'1-gotowy')
  await p.check('#zgoda');await p.click('#rozmowa');await czekaj(p,'slucham')
  assert.ok(await p.isVisible('#mikrofon'));assert.equal(await tekst(p,'rozmowa'),'Zakończ rozmowę')
  await mow(p,'Wiesz, yyy',{koncowy:false});await czekaj(p,'slysze');await zrzut(p,'2-slysze')
  await mow(p,'Wiesz, yyy co sądzisz o jazzie?');await czekaj(p,'odpowiadam')
  assert.ok(await p.isHidden('#mikrofon'),'mikrofon milczy, gdy Wiesław mówi');assert.equal(await tekst(p,'pytanie'),'Wiesz, co sądzisz o jazzie?');await zrzut(p,'3-odpowiadam')
  await czekaj(p,'slucham');assert.match(await tekst(p,'odpowiedz'),/\S/)
  for(let n=0;n<5;n++){await mow(p,'A co lubisz najbardziej?');await czekaj(p,'odpowiadam');await czekaj(p,'slucham')}
  assert.match(await tekst(p,'liczniki'),/Wysłane wypowiedzi 6 • odpowiedzi 6/)
  await mow(p,'pokaż mi to na ekranie');await czekaj(p,'odpowiadam');assert.ok(await p.evaluate(()=>document.getElementById('historia').open));await czekaj(p,'slucham')
  await mow(p,'Mam silny ból w klatce piersiowej');await czekaj(p,'wstrzymana')
  assert.match(await tekst(p,'odpowiedz'),/112/);assert.ok(await p.isHidden('#mikrofon'));assert.equal(await p.evaluate(()=>document.body.dataset.ochrona),'tak');await zrzut(p,'4-ochrona')
  // Zdanie nie zamyka alarmu. Zamyka go przycisk: najpierw „To już wyjaśnione”, potem pełne zdanie do wyboru.
  await p.click('#napisz summary');await p.fill('#tekst','To była pomyłka, nic mi nie jest');await p.press('#tekst','Enter')
  await p.waitForFunction(()=>/Samo zdanie nie wystarczy/.test(document.getElementById('odpowiedz').textContent));assert.equal(await p.evaluate(()=>document.body.dataset.ochrona),'tak')
  assert.ok(await p.isVisible('#wyjasnione'));assert.ok(await p.isHidden('#potwierdzenie'))
  await p.click('#wyjasnione');assert.ok(await p.isVisible('#potwierdzenie'));assert.equal(await p.locator('#opcje button').count(),2);await zrzut(p,'5-potwierdzenie')
  await p.click('#nieteraz');assert.equal(await p.evaluate(()=>document.body.dataset.ochrona),'tak')
  await p.click('#wyjasnione');await p.locator('#opcje button',{hasText:'pomyłka'}).click()
  await p.waitForFunction(()=>document.body.dataset.ochrona==='nie');assert.ok(await p.isHidden('#wyjasnij'));assert.match(await tekst(p,'odpowiedz'),/wracamy do planu/)
  assert.ok(await p.isHidden('#mikrofon'),'po zamknięciu alarmu rozmowa nie rusza sama')
  await p.waitForTimeout(400);await p.click('#rozmowa');await czekaj(p,'slucham');await mow(p,'Ile zajmie 5 km w tempie 5:30?');await czekaj(p,'odpowiadam');assert.match(await tekst(p,'odpowiedz'),/27:30/);await czekaj(p,'slucham')
  await p.click('#stop');await p.waitForFunction(()=>/STOP|Zatrzymano|Przerywam/.test(document.getElementById('podpowiedz').textContent+document.getElementById('odpowiedz').textContent))
  // Zmiana konta: mikrofon wolny, ekran czysty. Potem pisanie bez sesji.
  await p.selectOption('#konto','kasia');assert.equal(await tekst(p,'odpowiedz'),'—');assert.ok(await p.isHidden('#mikrofon'))
  await p.fill('#tekst','Co sądzisz o filmach?');await p.press('#tekst','Enter')
  await p.waitForFunction(()=>document.getElementById('odpowiedz').textContent!=='—');assert.equal(await stan(p),'zakonczona')
  // Podwójne kliknięcie zaczyna jedną sesję; drugie świadome kliknięcie zwalnia mikrofon.
  const przed=await p.evaluate(()=>window.__proba.ucho.otwarcia())
  await p.dblclick('#rozmowa');await czekaj(p,'slucham');assert.equal(await p.evaluate(()=>window.__proba.ucho.otwarcia()),przed+1)
  await p.waitForTimeout(450);await p.click('#rozmowa');assert.equal(await stan(p),'zakonczona');assert.equal(await p.evaluate(()=>window.__proba.ucho.aktywne()),false)
  const q=await strona('#ucho=denied&lektor=brak',{width:390,height:780})
  await q.click('#rozmowa');await czekaj(q,'wstrzymana');assert.match(await tekst(q,'podpowiedz'),/zablokowany/);await zrzut(q,'6-odmowa-telefon')
  assert.deepEqual(bledy,[])
  console.log('PRÓBA PRZEGLĄDARKOWA: zaliczona')
}finally{await b.close()}
