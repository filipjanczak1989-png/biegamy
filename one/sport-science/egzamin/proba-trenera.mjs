// Trener na ekranie, w prawdziwym Chromium: analiza biegu zawodnika tylko z tego, co trener i tak dostaje. node egzamin/proba-trenera.mjs <katalog one z łatką 21> [katalog na zrzuty]
// Dane są zmyślone. Każde żądanie poza adres serwera, błąd strony i odmowa serwera kończy próbę błędem.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {createInterface} from 'node:readline'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {PRZYKLADY,zbuduj} from '../przyklady-biegu.mjs'
import {doFit} from '../../swiat-przebieg.mjs'
const ONE=resolve(process.argv[2]??'.'),ZRZUTY=process.argv[3],{chromium}=createRequire(import.meta.url)('playwright')
const dzien=n=>new Date(Date.now()-n*864e5).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
const plik=(id,ileTemu,godz=6)=>{const p=PRZYKLADY.find(x=>x.id===id);return {name:id+'.fit',mimeType:'application/octet-stream',buffer:Buffer.from(doFit([zbuduj(p.kroki,{...p.opcje,utc:Date.parse(dzien(ileTemu)+'T0'+godz+':00:00Z')})]))}}
const s=spawn(process.execPath,['--no-warnings','proba-serwer.mjs','--beta'],{cwd:join(ONE,'convergence'),stdio:['pipe','pipe','inherit']}),linie=createInterface({input:s.stdout})[Symbol.asyncIterator]()
const url=(await linie.next()).value.trim(),przegladarka=await chromium.launch(),bledy=[],wyslane=[],wyniki=[]
const ok=(nazwa,x=true)=>{assert.ok(x,nazwa);wyniki.push(nazwa);console.log('OK · '+nazwa)}
async function konto(nazwa,szer){
  const k=await przegladarka.newContext({viewport:{width:szer,height:900},deviceScaleFactor:2}),p=await k.newPage();p.setDefaultTimeout(12000)
  p.on('pageerror',e=>bledy.push(String(e)))
  p.on('response',r=>{if(r.status()>=400)bledy.push(r.status()+' '+r.url()+' '+(r.request().postData()??'').slice(0,160))})
  p.on('request',r=>{if(r.url().endsWith('/v1')){const d=r.postDataJSON();wyslane.push(JSON.stringify(d));if(d.typ!=='wejscie')p.ostatnie=d}})
  await p.route(u=>!u.href.startsWith(url+'/')&&!/^(blob|data):/.test(u.href),r=>{bledy.push('poza serwer: '+r.request().url());return r.abort()})
  await p.goto(url);await p.locator('.konta button').filter({hasText:nazwa}).click();await spokoj(p);return p
}
const spokoj=p=>p.waitForFunction(()=>!document.querySelector('[inert]')),klik=async(p,n)=>{await p.getByRole('button',{name:n,exact:true}).first().click();await spokoj(p)}
const foto=async(p,n)=>{if(ZRZUTY)await p.screenshot({path:join(ZRZUTY,n+'.png')});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'przewijanie w poziomie: '+n)}
const polecenie=(p,typ,q)=>p.evaluate(async([d,typ,q])=>{const r=await fetch('/v1',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...d,typ,q})});return {s:r.status,j:await r.json()}},[{...p.ostatnie,typ:undefined,q:undefined},typ,q])
const odp=p=>p.locator('[data-blok="co-sadzisz"]').first(),tekst=async l=>(await l.innerText()).replace(/\u00a0/g,' ')
const policzone=async b=>{await b.locator('h4').waitFor();return tekst(b)}
async function dodajPlik(p,f){
  await klik(p,'Dziennik treningów');const d=p.locator('details.samodzielny-gpx')
  await d.locator('summary').first().click();await d.locator('input[type=file]').first().setInputFiles(f)
  await d.locator('[data-blok="wykresy"] svg').first().waitFor();await d.locator('[data-blok="co-sadzisz"]').waitFor();return d
}
try{
  const a=await konto('Zawodnik 02',390),d=await dodajPlik(a,plik('09-6x1km',0,6)),f=plik('09-6x1km',0,6)
  await d.getByRole('button',{name:'Zapisz trening'}).click();await spokoj(a);await d.getByText('zapisany w dzienniku').waitFor()
  await odp(d).getByRole('button',{name:'Co sądzisz o tym biegu?'}).click();await policzone(odp(d));await odp(d).getByLabel('Zapytaj o ten bieg').fill('jakie było tętno');await odp(d).getByRole('button',{name:'Zapytaj',exact:true}).click();await odp(d).locator('h4',{hasText:'tętno'}).waitFor()
  ok('zawodnik nadal widzi w analizie swoje tętno',/ud\./.test(await tekst(odp(d))))
  const t=await konto('Studio • trzy role',390);await t.getByRole('button',{name:/^Zawodnik 02/}).last().click();await spokoj(t);await klik(t,'Dziennik treningów')
  const wpis=t.locator('.treningi [data-trening]').first(),k=wpis.locator('[data-blok="co-sadzisz"]');await k.waitFor();ok('trener ma analizę pod biegiem zawodnika')
  await k.getByRole('button',{name:'Co sądzisz o tym biegu?'}).click();let w=await policzone(k);console.log(w);await k.scrollIntoViewIfNeeded();await foto(t,'t1-dziennik')
  ok('z dziennika trener dostaje dystans i czas, a brak kilometrów jest powiedziany wprost',/km/.test(w)&&/Plik zostaje u zawodnika/.test(w)&&!/Twój|Twoj|moje/.test(w))
  const p=t.locator('[data-blok="analiza-pliku"]');await p.locator('summary').first().click();await p.locator('input[type=file]').first().setInputFiles(f);const q=p.locator('[data-blok="co-sadzisz"]');await q.waitFor()
  const sk=q.locator('[data-blok="najwazniejsze"]');await sk.locator('b').waitFor();w=await tekst(sk);console.log(w);await sk.scrollIntoViewIfNeeded();await foto(t,'t2-plik');ok('gdy trener otworzy przekazany plik, widzi powtórzenia',/6 powtórzeń/.test(w))
  for(const y of ['jakie było tętno','czy na podbiegach trzymał wysiłek','które powtórzenie było najszybsze']){await q.getByRole('button',{name:'Co sądzisz o tym biegu?'}).click();await q.locator('h4',{hasText:'sądzisz'}).waitFor();await q.getByLabel('Zapytaj o ten bieg').fill(y);await q.getByRole('button',{name:'Zapytaj',exact:true}).click();await q.locator('h4',{hasText:y}).waitFor();w=await tekst(q);console.log(w.slice(0,500));ok('bez liczb z tętna: '+y,!/ud\./.test(w))}
  ok('pytanie o powtórzenie daje konkretną odpowiedź',/powtórzenie [1-6]/.test(w))
  // Zawodnik cofa zgodę, a trener ma ekran otwarty. Odmowa 401 albo 403 jest tu oczekiwana.
  const c=await polecenie(a,'genesis',{typ:'cofnij',odbiorca:'demo',zakresy:['treningi'],klucz:'cofnij-proba'});console.log('cofnij',c.s,JSON.stringify(c.j).slice(0,160));assert.equal(c.s,200)
  // One kończy sesję trenera, więc znika cały ekran, często zanim zdąży kliknąć. Panel ma dodatkowo własną odmowę, którą sprawdza panel-biegu.test.mjs.
  await k.getByRole('button',{name:'Co sądzisz o tym biegu?'}).click({timeout:2000}).catch(()=>{});await t.waitForFunction(()=>!/10,9.km|4:00/.test(document.body.innerText));await foto(t,'t3-po-cofnieciu');ok('po cofnięciu zgody z ekranu trenera znikają liczby tego biegu',await t.locator('[data-blok="co-sadzisz"]').filter({hasText:/10,9.km|4:00/}).count()===0)
  const ruch=wyslane.join('\n');ok('współrzędne i tętno nie wyszły do serwera',!/51[.,]1\d|17[.,]0\d|"tetno"|"lat"|"lon"|"slad":\[/.test(ruch))
  const obce=bledy.filter(x=>!/^40[13] /.test(x));assert.deepEqual(obce,[]);ok('bez błędów strony i żądań na zewnątrz')
  console.log(wyniki.length+' sprawdzeń, wszystkie zaliczone')
}catch(e){console.error(e.message);for(const k of przegladarka.contexts())for(const p of k.pages()){console.error((await p.locator('main').innerText().catch(()=>'')).slice(0,2500));if(ZRZUTY)await p.screenshot({path:join(ZRZUTY,'blad.png')})}console.error(bledy);process.exitCode=1}
finally{await przegladarka.close();s.stdin.end();s.kill();await once(s,'exit').catch(()=>{})}
