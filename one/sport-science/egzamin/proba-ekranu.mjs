// Próba w prawdziwym Chromium na próbnym serwerze One: node egzamin/proba-ekranu.mjs <katalog one z nałożoną łatką> [katalog na zrzuty]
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
  const a=await konto('Zawodnik 02',390)
  // Trening z planu: sześć razy kilometr. Plan powstaje przed biegiem.
  const plan=await polecenie(a,'wlasnyTrening',{id:null,typ:'Interwały',data:dzien(0),metry:9500,wersja:0,odcinki:[{rodzaj:'Bieg',metry:2000,powtorzenia:1,tempo:null,przerwa:0},{rodzaj:'Interwał',metry:1000,powtorzenia:6,tempo:235,tempoDo:245,przerwa:0,truchtSek:120},{rodzaj:'Bieg',metry:1500,powtorzenia:1,tempo:null,przerwa:0}]})
  console.log('plan',plan.s,JSON.stringify(plan.j))
  // 1. Jeden plik: zapis, podsumowanie, mapa, wykresy i odpowiedź bez drugiego wyboru pliku.
  const d=await dodajPlik(a,plik('09-6x1km',0,1))
  await d.locator('[data-blok="wykresy"] svg').first().waitFor()
  ok('po jednym wczytaniu pliku wykresy otwierają się same')
  const sk=odp(d).locator('[data-blok="najwazniejsze"]');await sk.locator('b').waitFor();ok('najważniejsze liczby są od razu po otwarciu pliku, bez pytania',/6 powtórzeń/.test(await tekst(sk))&&/km/.test(await tekst(sk)));console.log(await tekst(sk));await sk.scrollIntoViewIfNeeded();await foto(a,'0-najwazniejsze')
  await sk.getByRole('button',{name:'Czy ostatnie powtórzenia były słabsze?'}).click();await odp(d).locator('h4',{hasText:'ostatnie'}).waitFor();ok('pytanie do stuknięcia daje konkretną odpowiedź',/powtórzeni/.test(await tekst(odp(d).locator('[aria-live]')))&&await sk.locator('[data-podpowiedzi]').count()===0)
  await odp(d).getByRole('button',{name:'Co sądzisz o tym biegu?'}).click();let przed=await policzone(odp(d));ok('pytać można jeszcze przed zapisem, a analiza nie udaje, że zna plan',/6 (powtórzeń|×|odcink)/.test(przed)&&!/Plan miał/.test(przed))
  await d.getByRole('button',{name:'Zapisz trening'}).click();await spokoj(a);await d.getByText('zapisany w dzienniku').waitFor();await a.waitForFunction(()=>!document.querySelector('details.samodzielny-gpx [data-blok="co-sadzisz"] h4'))
  ok('po zapisie jest jeden panel, a nie dwa',await d.locator('[data-blok="co-sadzisz"]').count()===1)
  ok('mapa i powtórka są od razu',await d.getByRole('button',{name:'Odtwórz',exact:true}).count()===1)
  const b=odp(d);await b.getByRole('button',{name:'Co sądzisz o tym biegu?'}).click()
  let t=await policzone(b);console.log(t);await foto(a,'1-po-imporcie')
  ok('odpowiedź zna dystans i powtórzenia z pliku',/6 (powtórzeń|×|odcink)/.test(t)&&/km/.test(t))
  ok('nie pyta ponownie o dystans, tempo ani datę',!/podaj|wpisz (dystans|tempo|datę)|jaki dystans/i.test(t))
  await b.locator('summary',{hasText:'Skąd te liczby'}).click();ok('każda liczba ma źródło i sposób',/Źródło: .*Sposób: /s.test(await tekst(b)))
  await b.getByLabel('Zapytaj o ten bieg').fill('ktore powtorzenie bylo najszybsze');await b.getByRole('button',{name:'Zapytaj',exact:true}).click();await b.locator('h4',{hasText:'ktore'}).waitFor();t=await policzone(b);console.log(t);await foto(a,'2-dopytanie')
  ok('dopytanie własnymi słowami bez polskich znaków',/powtórzenie [1-6]/.test(t))
  const wykres=b.getByRole('button',{name:'Pokaż na wykresie'}).first();await wykres.click()
  ok('moment zaznacza ten sam fragment na wykresie',!/Fragment 0:00/.test(await tekst(d.locator('[data-blok="fragment"]'))));await foto(a,'3-fragment')
  await b.getByRole('button',{name:'Odtwórz ten fragment'}).first().click();ok('powtórka staje na początku tego fragmentu',+await d.locator('input[aria-label="Moment treningu"]').inputValue()>0)
  await b.getByRole('button',{name:'Czy wykonałem plan?'}).click();await b.locator('h4',{hasText:'plan'}).waitFor();console.log(await tekst(b));await foto(a,'4-plan')
  ok('plan zapisany w One i wykonanie z pliku spotykają się w odpowiedzi',/Plan miał 6 powtórzeń, zrobione: 6/.test(await tekst(b)))
  await b.getByLabel('Zapytaj o ten bieg').fill('Gdzie straciłem najwięcej czasu?');await b.getByRole('button',{name:'Zapytaj',exact:true}).click();await b.locator('h4',{hasText:'straciłem'}).waitFor();t=await policzone(b);console.log(t);ok('przerwy w serii nie są stratą',/Przerwy są częścią tego treningu/.test(t));await foto(a,'4b-strata')
  // 2. Powrót do wpisu: ten sam bieg, bez pliku.
  await klik(a,'Wróć do tygodnia').catch(()=>{});await klik(a,'Dziennik treningów').catch(()=>{})
  const karta=a.locator('[data-trening^="fit"],[data-trening^="gpx"],[data-trening]').first(),k=odp(karta)
  await k.getByRole('button',{name:'Co sądzisz o tym biegu?'}).click();t=await policzone(k)
  ok('wpis w dzienniku zna ten sam bieg bez ponownego pliku',/6 (powtórzeń|×|odcink)/.test(t)&&!/Otwórz plik/.test(t))
  await k.getByLabel('Zapytaj o ten bieg').fill('najszybszy kilometr');await k.getByRole('button',{name:'Zapytaj',exact:true}).click();await k.locator('h4',{hasText:'najszybszy'}).waitFor()
  await k.getByRole('button',{name:'Pokaż na wykresie'}).first().click();await karta.locator('[data-blok="fragment"] h4').waitFor();await foto(a,'5-wpis')
  ok('z wpisu otwierają się wykresy na właściwym fragmencie, bez wybierania pliku',!/Fragment 0:00/.test(await tekst(karta.locator('[data-blok="fragment"]'))))
  // 3. Nowa karta przeglądarki: przebiegu już nie ma, więc mówi, czego nie wie, i prowadzi do pliku.
  await a.reload();await a.locator('.konta button').filter({hasText:'Zawodnik 02'}).click();await spokoj(a);await klik(a,'Dziennik treningów')
  const k2=odp(a.locator('[data-trening]').first());await k2.getByRole('button',{name:'Co sądzisz o tym biegu?'}).click();t=await policzone(k2);console.log(t);await foto(a,'6-bez-pliku')
  ok('bez pliku podaje dystans i czas z dziennika, a o resztę prosi plikiem',/km/.test(t)&&/Otwórz plik tego biegu/.test(t)&&!/tętno \d/i.test(t))
  await k2.getByRole('button',{name:'Otwórz plik tego biegu'}).click();const ek=a.locator('[data-trening]').first().locator('[data-blok="przebieg-pliku"]');await ek.locator('input[type=file]').setInputFiles(plik('09-6x1km',0,1))
  await ek.locator('[data-blok="wykresy"] svg').first().waitFor();await a.waitForFunction(()=>/6 (powtórzeń|×|odcink)/.test(document.querySelector('[data-blok="co-sadzisz"]').innerText));ok('po wskazaniu pliku ta sama odpowiedź uzupełnia się sama')
  await ek.locator('input[type=file]').setInputFiles(plik('03-spokojne-10km',3));await a.getByText('ma inną godzinę startu').waitFor();ok('plik innego biegu nie podmienia analizy',/6 (powtórzeń|×|odcink)/.test(await tekst(k2)))
  await ek.locator('input[type=file]').setInputFiles(plik('09-6x1km',0,1));await a.getByText('ma inną godzinę startu').waitFor({state:'detached'})
  // Trasa zapamiętana za osobną zgodą: po zamknięciu strony analiza działa bez pliku.
  await a.getByRole('button',{name:'Zapamiętaj trasę na tym urządzeniu'}).first().click();await a.getByText('Trasa zapamiętana.').first().waitFor()
  const zgodny=async()=>{await a.reload();await a.locator('.konta button').filter({hasText:'Zawodnik 02'}).click();await spokoj(a);await klik(a,'Dziennik treningów')}
  await zgodny();const k3=odp(a.locator('[data-trening]').first());await k3.getByRole('button',{name:'Co sądzisz o tym biegu?'}).click();t=await policzone(k3);ok('trasa zapamiętana za zgodą wystarcza do pełnej analizy następnego dnia',/6 (powtórzeń|×|odcink)/.test(t)&&!/Otwórz plik/.test(t))
  await k3.getByLabel('Zapytaj o ten bieg').fill('najszybszy kilometr');await k3.getByRole('button',{name:'Zapytaj',exact:true}).click();await k3.locator('h4',{hasText:'najszybszy'}).waitFor();await k3.getByRole('button',{name:'Pokaż na mapie'}).first().click();await a.locator('[data-trening]').first().locator('[data-blok="fragment"] h4').waitFor();ok('i do pokazania miejsca na mapie')
  // 5. Nic o trasie i tętnie nie wyszło.
  const ruch=wyslane.join('\n');ok('współrzędne i tętno nie wyszły do serwera',!/51[.,]1\d|17[.,]0\d|"tetno"|"lat"|"lon"|"slad":\[/.test(ruch))
  const tr=await konto('Studio • trzy role',390);ok('ekran startowy trenera jest bez zmian',await tr.locator('[data-blok="co-sadzisz"]').count()===0)
  assert.deepEqual(bledy,[]);ok('bez błędów strony, odmów i żądań na zewnątrz')
  console.log(wyniki.length+' sprawdzeń, wszystkie zaliczone')
}catch(e){console.error(e.message);for(const k of przegladarka.contexts())for(const p of k.pages()){console.error((await p.locator('main').innerText().catch(()=>'')).slice(0,2500));if(ZRZUTY)await p.screenshot({path:join(ZRZUTY,'blad.png')})}console.error(bledy);process.exitCode=1}
finally{await przegladarka.close();s.stdin.end();s.kill();await once(s,'exit').catch(()=>{})}
