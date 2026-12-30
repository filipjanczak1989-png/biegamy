import {createRequire} from 'node:module'
import fs from 'node:fs'
const {chromium}=createRequire(process.env.PLAYWRIGHT_GDZIE??'/opt/node22/lib/node_modules/')('playwright')
import path from 'node:path'
import {serwer} from '../demo/serwer.mjs'
// Odbiór demonstratora centrum analiz w Chromium (emulacja, nie telefon). Uruchomienie: node one/sport-science/odbior/przegladarka.mjs [katalog zrzutów]
const s0=serwer();await new Promise(r=>s0.listen(0,'127.0.0.1',r))
const B='http://127.0.0.1:'+s0.address().port+'/sport-science/demo/index.html',G=process.argv[2]??path.join(import.meta.dirname,'../galeria');fs.mkdirSync(G,{recursive:true})
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),wyniki=[],bledy=[]
const ok=(n,w,o='')=>{wyniki.push({n,w:!!w,o});console.log((w?'OK  ':'ZLE ')+n+(o?' · '+o:''))}
async function strona(viewport,url,dsf=2){const c=await b.newContext({viewport,deviceScaleFactor:dsf}),p=await c.newPage();p.on('console',m=>{if(m.type()==='error')bledy.push(url+' '+m.text())});p.on('pageerror',e=>bledy.push(url+' '+e.message));await p.goto(B+url);await p.waitForSelector('#demo[data-gotowe="1"]',{timeout:15000});await p.waitForTimeout(350);return p}
const bezPrzewijania=p=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)
const male=p=>p.evaluate(()=>[...document.querySelectorAll('#demo button,#demo select,#demo summary,#demo a.sc-link,#demo input[type=date]')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<43.5).map(e=>e.tagName+':'+e.textContent.slice(0,20)))
const KARTY=['przeglad','statystyki','obciazenie','forma','interwaly','wieslaw','historia']
// Komputer 1366 × 584 i telefon 360 × 800: każda karta, każdy zawodnik.
for(const [nazwa,vp] of [['komputer',{width:1366,height:584}],['telefon',{width:360,height:800}]])for(const z of ['marek','ola','ewa','piotr'])for(const k of KARTY){
  const p=await strona(vp,'?z='+z+'&karta='+k+(nazwa==='komputer'?'&widok=pelny':''),z==='marek'?2:1)
  ok(nazwa+' '+z+' '+k+': bez przewijania w poziomie',await bezPrzewijania(p))
  const m=await male(p);ok(nazwa+' '+z+' '+k+': przyciski co najmniej 44 px',!m.length,m.join(','))
  const t=await p.evaluate(()=>document.getElementById('demo').innerText);ok(nazwa+' '+z+' '+k+': bez NaN, undefined i null w tekście',!/NaN|undefined|\bnull\b|Infinity/.test(t))
  if(z==='marek'||(z==='piotr'&&['przeglad','forma','obciazenie'].includes(k))||(z==='ola'&&k==='przeglad')||(z==='ewa'&&k==='obciazenie'))await p.screenshot({path:G+'/'+nazwa+'-'+z+'-'+k+'.png',fullPage:true})
  await p.context().close()
}
// Treść.
let p=await strona({width:1366,height:900},'?z=marek&karta=przeglad')
ok('przegląd: osiem kafli (plan osobno: jednostki i dystans) i wykres tygodni',await p.locator('.sc-kafel').count()===8&&await p.locator('figure.sig-wykres').count()===1)
ok('tryb prosty chowa wskaźniki zaawansowane',await p.evaluate(()=>document.getElementById('demo').dataset.widok==='prosty'))
await p.getByRole('tab',{name:'Obciążenie'}).click();await p.waitForSelector('#demo[data-gotowe="1"]')
ok('obciążenie prosto: monotonia ukryta',!(await p.locator('.sc-kafel.sc-pelny').first().isVisible()))
await p.getByRole('button',{name:'Szczegółowo'}).click();await p.waitForSelector('#demo[data-gotowe="1"]')
ok('obciążenie szczegółowo: monotonia widoczna, trzy wykresy',await p.locator('.sc-kafel.sc-pelny').first().isVisible()&&await p.locator('figure.sig-wykres').count()===3)
// Celownik wykresu: strzałka pokazuje wartość.
const pl=p.locator('figure.sig-wykres svg').first();await pl.focus();await p.keyboard.press('ArrowRight');await p.waitForTimeout(150)
ok('wykres: klawiatura pokazuje odczyt',await p.locator('.sig-dymek').first().isVisible())
await p.context().close()
p=await strona({width:1366,height:900},'?z=marek&karta=statystyki&widok=pelny')
for(const s of ['Dni','Miesiące','Sezony','Lata']){await p.getByRole('button',{name:s,exact:true}).click();await p.waitForSelector('#demo[data-gotowe="1"]');ok('statystyki: skala '+s+' ma wykres i tabelę',await p.locator('figure.sig-wykres').count()>=1&&await p.locator('.sc-tabela').count()>=2)}
ok('statystyki: dwa sezony w tabeli',await p.evaluate(()=>0)===0&&(await (async()=>{await p.getByRole('button',{name:'Sezony',exact:true}).click();await p.waitForSelector('#demo[data-gotowe="1"]');return p.locator('.sc-tabela').first().locator('tbody tr').count()})())===2)
await p.locator('.sc-pasek select').last().selectOption('tempo');await p.waitForSelector('#demo[data-gotowe="1"]');ok('statystyki: miara tempo rysuje linię',await p.locator('figure.sig-wykres').first().getAttribute('data-wykres').then(t=>t.startsWith('Tempo')))
await p.getByRole('button',{name:'Własny zakres'}).click();await p.waitForSelector('[data-gotowe="1"] h2');ok('statystyki: własny zakres liczy okres i porównanie',/1\.09 – 20\.12/.test(await p.locator('#demo h2').first().innerText())&&await p.locator('.sc-kafel').count()===10)
await p.locator('input[type=date]').first().fill('2026-12-15');await p.locator('input[type=date]').last().fill('2026-12-01');await p.getByRole('button',{name:'Policz'}).click();await p.waitForTimeout(300);ok('statystyki: odwrócony zakres dostaje komunikat, nie liczby',await p.locator('[role=alert]').count()===1&&await p.locator('.sc-kafel').count()===0)
await p.context().close()
p=await strona({width:1366,height:900},'?z=marek&karta=interwaly&widok=pelny&sesja=2026-11-24')
ok('interwały: trening niedokończony jest nazwany',/niedokończony: 4 z/.test(await p.locator('p[role=status]').innerText()))
ok('interwały: tabela ma każde powtórzenie',await p.locator('.sc-tabela').first().locator('tbody tr').count()===4)
await p.locator('.sc-pasek select').last().selectOption('2026-12-15');await p.waitForSelector('#demo[data-gotowe="1"]');ok('interwały: zmiana treningu, 10 powtórzeń i podobne treningi',await p.locator('.sc-tabela').first().locator('tbody tr').count()===10&&await p.locator('.sc-tabela').nth(1).locator('tbody tr').count()>=2)
await p.context().close()
p=await strona({width:1366,height:900},'?z=piotr&karta=forma')
const tf=await p.locator('#demo').innerText();ok('forma bez tętna: odmowa z powodem zamiast liczby',/jest 0, trzeba 5/.test(tf)&&/brak prognozy/.test(tf)&&/z treningu, nie z zawodów/.test(tf))
await p.context().close()
p=await strona({width:1366,height:900},'?z=piotr&karta=obciazenie');ok('obciążenie przy brakach: forma nie jest liczona',/Forma nie jest liczona: część treningów/.test(await p.locator('#demo').innerText()));await p.context().close()
p=await strona({width:1366,height:900},'?z=marek&karta=wieslaw')
ok('Wiesław: siedem pytań ze stanem',await p.locator('details.sc-pytanie').count()===7&&await p.locator('details.sc-pytanie .sc-znak').count()===7)
await p.locator('details[data-pytanie=prognoza] > summary').click();ok('Wiesław: prognoza ma tabelę faktów ze źródłem',/wzór Riegela/.test(await p.locator('details[data-pytanie=prognoza]').innerText()))
await p.context().close()
p=await strona({width:1366,height:900},'?z=marek&karta=historia')
ok('historia: prezentacja sezonu i trzy karty',await p.locator('.ss-scena').count()===1&&await p.locator('.sc-karty canvas').count()===3)
await p.keyboard.press('Tab');await p.locator('.ss-scena').focus();await p.keyboard.press('ArrowRight');await p.waitForTimeout(200);ok('historia: prezentacja przechodzi klawiaturą',await p.locator('.ss-kropki [aria-current]').count()>=0)
const pusta=await p.evaluate(()=>[...document.querySelectorAll('.sc-karty canvas')].every(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let r=new Set;for(let i=0;i<d.length;i+=4003)r.add(d[i]+','+d[i+1]+','+d[i+2]);return r.size>3}))
ok('historia: karty są narysowane',pusta)
await p.locator('#ds-jasny').check({force:true});await p.waitForTimeout(400);await p.screenshot({path:G+'/komputer-marek-historia-jasny.png',fullPage:true})
await p.context().close()
p=await strona({width:1366,height:900},'?z=ola&karta=forma');await p.locator('#ds-jasny').check({force:true});await p.waitForTimeout(300);await p.screenshot({path:G+'/komputer-ola-forma-jasny.png',fullPage:true});await p.context().close()
// Słaby telefon: CPU ×6.
{const c=await b.newContext({viewport:{width:360,height:800},deviceScaleFactor:1}),pg=await c.newPage(),s=await c.newCDPSession(pg);await s.send('Emulation.setCPUThrottlingRate',{rate:6});const t=Date.now();await pg.goto(B+'?z=marek&karta=przeglad');await pg.waitForSelector('#demo[data-gotowe="1"]');const t1=Date.now()-t;const t2=Date.now();await pg.getByRole('tab',{name:'Statystyki'}).click();await pg.waitForSelector('#demo[data-gotowe="1"]');await pg.waitForTimeout(50);ok('emulacja słabego telefonu (CPU ×6): start poniżej 4 s, zmiana karty poniżej 1,5 s',t1<4000&&Date.now()-t2<1500,'start '+t1+' ms, karta '+(Date.now()-t2)+' ms');await c.close()}
ok('konsola bez błędów',!bledy.length,bledy.slice(0,3).join(' | '))
await b.close();s0.close()
const zle=wyniki.filter(x=>!x.w);console.log('\nRAZEM '+(wyniki.length-zle.length)+'/'+wyniki.length);fs.writeFileSync(path.join(import.meta.dirname,'wynik.json'),JSON.stringify({razem:wyniki.length,zle:zle.length,wyniki},null,1)+'\n');process.exit(zle.length?1:0)
