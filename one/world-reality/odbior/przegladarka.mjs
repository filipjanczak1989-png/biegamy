// Odbiór demonstratora w przeglądarce (Chromium bez ekranu, grafika programowa). To emulacja: nie zastępuje odbioru na telefonie ani na bieżni.
// Uruchomienie: node one/world-reality/odbior/przegladarka.mjs [katalog na zrzuty i nagranie]
import {createRequire} from 'node:module'
import {writeFileSync,mkdirSync,readdirSync,renameSync,statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {serwer} from '../demo/serwer.mjs'
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright')
const TU=fileURLToPath(new URL('.',import.meta.url)),GAL=process.argv[2]??fileURLToPath(new URL('../galeria/',import.meta.url));mkdirSync(GAL,{recursive:true})
const s=serwer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const adres='http://127.0.0.1:'+s.address().port
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required','--enable-precise-memory-info']})
const wyniki=[],pomiary={};let dobre=0
const ok=(nazwa,warunek,szczegol='')=>{wyniki.push({nazwa,ok:!!warunek,szczegol});if(warunek)dobre++;console.log((warunek?'OK  ':'ZLE ')+nazwa+(szczegol?' ['+szczegol+']':''))}
const sr=x=>x.reduce((n,y)=>n+y,0)/x.length
async function strona(opcje,zapytanie=''){
  const k=await b.newContext(opcje),p=await k.newPage(),obce=[],bledy=[]
  p.on('request',z=>{if(!z.url().startsWith(adres)&&!z.url().startsWith('data:')&&!z.url().startsWith('blob:'))obce.push(z.url())})
  p.on('pageerror',e=>bledy.push(e.message));p.on('console',m=>{if(m.type()==='error')bledy.push(m.text())})
  await p.goto(adres+'/world-reality/demo/index.html'+zapytanie);await p.waitForSelector('#wr[data-gotowe]',{timeout:20000})
  return {k,p,obce,bledy}
}
const stan=p=>p.evaluate(()=>({o:__wr.obraz(),f:__wr.film(),u:__wr.uchyb(),pasek:__wr.odczytPaska()}))
const predkosc=(p,kmh)=>p.evaluate(v=>{const s=document.querySelector('.wr-ster input[type=range]');s.value=v;s.dispatchEvent(new Event('input'))},kmh)
const uchyby=async (p,ile,co=400)=>{const w=[];for(let i=0;i<ile;i++){await p.waitForTimeout(co);const u=await p.evaluate(()=>__wr.uchyb());if(u!==null)w.push(Math.abs(u))}return w}
const guzik=(p,n)=>p.getByRole('button',{name:n,exact:true})

// Sesja A: bieg swobodny z pomiarem. Synchronizacja, zmiana tempa, pauza, utrata i odzyskanie pomiaru, podsumowanie, Replay.
{
  const {k,p,obce,bledy}=await strona({viewport:{width:1280,height:900},deviceScaleFactor:2},'?trening=swobodny&kmh=10')
  ok('strona wstaje bez błędów i bez połączeń poza własny serwer',!bledy.length&&!obce.length,bledy.concat(obce).join(' | '))
  ok('sześć szlaków World do wyboru',await p.locator('.wr-ster select').first().locator('option').count()===6)
  let x=await stan(p);ok('przed startem film stoi na początku trasy',x.f.pauza&&x.pasek===0&&x.o.faza==='gotowa')
  await guzik(p,'Start').click();await p.waitForTimeout(400)
  x=await stan(p);ok('odliczanie 3-2-1 przed ruszeniem',x.o.faza==='odliczanie'&&x.o.odliczanie>=2&&x.f.pauza&&await p.locator('.wr-odliczanie').textContent()!=='')
  await p.waitForTimeout(3600);x=await stan(p);ok('po odliczaniu sesja biegnie z pomiaru',x.o.faza==='bieg'&&x.o.zrodlo==='pomiar'&&!x.f.pauza&&x.o.dystans>0)
  let u=await uchyby(p,12);pomiary.synchronizacja10={sredni:+sr(u).toFixed(2),maks:+Math.max(...u).toFixed(2),probek:u.length}
  ok('film trzyma dystans biegacza przy 10 km/h (uchyb do 1 m)',u.length>=10&&Math.max(...u)<=1,'średnio '+sr(u).toFixed(2)+' m, najwięcej '+Math.max(...u).toFixed(2)+' m')
  await p.screenshot({path:GAL+'/01-bieg-pomiar.png'})
  const t10=(await stan(p)).f.tempo;await predkosc(p,16);await p.waitForTimeout(2600);x=await stan(p);u=await uchyby(p,8)
  pomiary.synchronizacja16={sredni:+sr(u).toFixed(2),maks:+Math.max(...u).toFixed(2)}
  ok('przyspieszenie do 16 km/h przyspiesza film i nie gubi dystansu',x.f.tempo>t10*1.3&&Math.max(...u)<=1.5,'tempo odtwarzania '+t10.toFixed(2)+' → '+x.f.tempo.toFixed(2)+', uchyb do '+Math.max(...u).toFixed(2)+' m')
  await predkosc(p,6);await p.waitForTimeout(2600);const t6=(await stan(p)).f.tempo;u=await uchyby(p,6)
  ok('zwolnienie do 6 km/h zwalnia film',t6<x.f.tempo*.55&&Math.max(...u)<=1,'tempo odtwarzania '+t6.toFixed(2)+', uchyb do '+Math.max(...u).toFixed(2)+' m')
  await predkosc(p,10);await p.waitForTimeout(1500)
  await guzik(p,'Pauza').click();await p.waitForTimeout(300);const a=await stan(p);await p.waitForTimeout(1500);const c=await stan(p)
  ok('pauza zatrzymuje dystans i film, czas pauzy rośnie osobno',a.o.faza==='pauza'&&c.o.dystans===a.o.dystans&&c.f.pauza&&c.pasek===a.pasek&&c.o.czas>a.o.czas)
  await p.screenshot({path:GAL+'/02-pauza.png'})
  await guzik(p,'Wznów').click();await p.waitForTimeout(2500);x=await stan(p)
  ok('wznowienie rusza dalej z tego samego miejsca, bez utraty pomiaru',x.o.faza==='bieg'&&x.o.dystans>c.o.dystans&&x.o.dystans-c.o.dystans<12&&x.o.symulowane===0,'+'+(x.o.dystans-c.o.dystans).toFixed(1)+' m')
  await guzik(p,'Utrać pomiar').click();await p.waitForTimeout(4200);x=await stan(p)
  ok('utrata pomiaru: film płynie ostatnim tempem, metry idą jako symulowane',x.o.faza==='utrata'&&x.o.zrodlo==='symulacja'&&x.o.symulowane>0&&!x.f.pauza&&/SYMULACJA/.test(await p.locator('.wr-znaki').textContent()),'symulowane '+x.o.symulowane+' m')
  await p.screenshot({path:GAL+'/03-utrata-pomiaru.png'})
  await p.waitForTimeout(7500);const w1=await stan(p);await p.waitForTimeout(1500);const w2=await stan(p)
  ok('po 10 s bez pomiaru film staje i dystans nie rośnie',w1.o.faza==='wstrzymana'&&w2.o.dystans===w1.o.dystans&&w2.f.pauza&&w2.o.symulowane>=20&&w2.o.symulowane<=24,'symulowane '+w2.o.symulowane+' m')
  await p.screenshot({path:GAL+'/04-film-wstrzymany.png'})
  await guzik(p,'Odzyskaj pomiar').click();await p.waitForTimeout(2500);x=await stan(p);u=await uchyby(p,5)
  ok('odzyskanie pomiaru: bieg z pomiaru, bez nadrabiania dystansu',x.o.faza==='bieg'&&x.o.zrodlo==='pomiar'&&x.o.symulowane===w2.o.symulowane&&x.o.dystans-w2.o.dystans<9&&Math.max(...u)<=1,'+'+(x.o.dystans-w2.o.dystans).toFixed(1)+' m w 2,5 s')
  await p.locator('body').click({position:{x:5,y:5}});await p.keyboard.press('ArrowUp');const kl=await p.locator('.wr-predkosc').textContent();await p.keyboard.press(' ');await p.waitForTimeout(200)
  ok('klawiatura: strzałka zmienia prędkość, spacja pauzuje',/10,5 km\/h/.test(kl)&&(await stan(p)).o.faza==='pauza',kl)
  await p.keyboard.press(' ');await p.waitForTimeout(1200)
  await guzik(p,'Zakończ').click();await p.waitForSelector('#wr-wynik h2')
  const pod=await p.evaluate(()=>__wr.podsumowanie())
  ok('podsumowanie rozdziela kilometry realne i symulowane',Math.abs(pod.dystans.realne+pod.dystans.symulowane-pod.dystans.razem)<=.2&&pod.dystans.symulowane>=20&&pod.doStatystyk.metry===pod.dystans.realne&&/nie wchodzą do statystyk/.test(await p.locator('#wr-statystyki').textContent()),JSON.stringify(pod.dystans))
  ok('podsumowanie rozdziela czas całkowity, ruch, pauzy i czas bez pomiaru',pod.czas.pauzy>=1.5&&pod.czas.bezPomiaru>=9&&pod.czas.ruch<pod.czas.calkowity&&Math.abs(pod.czas.ruch+pod.czas.pauzy+pod.czas.postoj-pod.czas.calkowity)<=.3,JSON.stringify(pod.czas))
  ok('zdarzenia sesji są w podsumowaniu w kolejności',['start','pauza','wznowienie','utrata pomiaru','film wstrzymany','pomiar odzyskany','koniec'].every((r,i,l)=>pod.zdarzenia.findIndex(z=>z.rodzaj===r)>=(i?pod.zdarzenia.findIndex(z=>z.rodzaj===l[i-1]):0)),pod.zdarzenia.map(z=>z.rodzaj).join(', '))
  await p.locator('#wr-wynik').scrollIntoViewIfNeeded();await p.screenshot({path:GAL+'/05-podsumowanie.png',fullPage:true})
  await guzik(p,'Odtwórz ×8').click();await p.waitForTimeout(1500);const r1=await p.evaluate(()=>__wr.powtorka());await guzik(p,'Zatrzymaj').click();await p.waitForTimeout(700)
  const r2=await p.evaluate(()=>({r:__wr.powtorka(),pasek:__wr.odczytPaska(),napis:document.querySelector('.wr-znak').textContent,d:document.querySelector('.wr-liczba b').textContent}))
  ok('Replay odtwarza zapis ośmiokrotnie szybciej',r1.gra&&r1.t>6&&r1.t<20&&/Replay/.test(r2.napis),'po 1,5 s chwila '+r1.t.toFixed(1)+' s')
  await p.locator('#wr-wynik input[type=range]').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input'))},pod.czas.calkowity/2);await p.waitForTimeout(900)
  const r3=await p.evaluate(()=>({pasek:__wr.odczytPaska(),d:document.querySelector('.wr-liczba b').textContent}))
  ok('Replay: klatka filmu zgadza się z dystansem zapisu w wybranej chwili',r3.pasek!==null&&Math.abs(r3.pasek-Number(r3.d.replace(',','.').replace(/[^\d.]/g,''))*1000%400)<=6,'pasek '+r3.pasek+' m, licznik '+r3.d)
  ok('oś Replay ma pasma pomiaru, symulacji i pauzy z legendą słowną',await p.locator('.wr-os i[data-rodzaj="pomiar"]').count()>=2&&await p.locator('.wr-os i[data-rodzaj="symulacja"]').count()>=1&&await p.locator('.wr-os i[data-rodzaj="pauza"]').count()>=1&&await p.locator('.wr-legenda li').count()===4)
  await p.screenshot({path:GAL+'/06-replay.png',fullPage:true})
  ok('sesja A bez błędów w konsoli i bez obcych połączeń',!bledy.length&&!obce.length,bledy.concat(obce).join(' | '))
  await k.close()
}
// Sesja B: trening strukturalny z prowadzącym, nagrywana. Kończy się sama po ostatnim kroku.
{
  const {k,p,bledy}=await strona({viewport:{width:1280,height:720},recordVideo:{dir:GAL,size:{width:1280,height:720}}},'?trening=proba&kmh=10&prowadzacy=lab-a')
  ok('plan pokazuje czas całości jako przedział i osobno czas przerw',/0:33–0:3\d/.test(await p.locator('.wr-uwaga').first().textContent())&&/przerwy: 0:05/.test(await p.locator('.wr-uwaga').first().textContent()),await p.locator('.wr-uwaga').first().textContent())
  await guzik(p,'Start').click();await p.waitForTimeout(4200)
  let x=await stan(p);ok('krok 1: rozbieg z widełkami tempa i oceną',x.o.krok.nr===0&&x.o.krok.wobec==='w celu'&&/Krok 1 z 4/.test(await p.locator('.wr-krok').textContent()))
  ok('prowadzący laboratoryjny ma miejsce na ekranie i mówi jednym zdaniem',x.o.prowadzacy.id==='lab-a'&&/^Prowadzący A: /.test(await p.locator('.wr-zdanie').textContent())&&await p.evaluate(()=>{const c=document.querySelector('.wr-scena canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n})>50,await p.locator('.wr-zdanie').textContent())
  await p.waitForTimeout(5500);await predkosc(p,15);await p.waitForTimeout(2500);x=await stan(p)
  ok('krok 2: odcinek na dystans, licznik pokazuje metry do końca',x.o.krok.nr===1&&x.o.krok.zostalo.metry>0&&x.o.krok.zostalo.metry<60&&x.o.krok.wobec==='w celu',JSON.stringify(x.o.krok.zostalo))
  await p.screenshot({path:GAL+'/07-trening-strukturalny.png'})
  await p.waitForFunction(()=>__wr.obraz().krok.nr===2,null,{timeout:20000});await predkosc(p,0);await p.waitForTimeout(1500);x=await stan(p)
  ok('krok 3: przerwa na czas, film stoi razem z biegaczem',x.o.krok.nr===2&&x.o.krok.rodzaj==='przerwa'&&x.f.pauza&&x.o.krok.zostalo.sekundy<5)
  await p.waitForFunction(()=>__wr.obraz().krok.nr===3,null,{timeout:20000});await predkosc(p,15)
  await p.waitForFunction(()=>__wr.obraz().faza==='koniec',null,{timeout:20000});await p.waitForSelector('#wr-wynik table')
  const pod=await p.evaluate(()=>__wr.podsumowanie())
  ok('trening kończy się sam po ostatnim kroku, cztery kroki wykonane',pod.zdarzenia.at(-1).powod==='trening wykonany'&&pod.kroki.every(q=>q.stan==='wykonany')&&await p.locator('#wr-wynik tbody tr').count()===4,pod.kroki.map(q=>q.nazwa+' '+q.sekundy+' s '+q.metry+' m').join('; '))
  ok('kroki mają własny czas i dystans: odcinek 60 m, przerwa 5 s, odcinek 8 s',Math.abs(pod.kroki[1].metry-60)<=1.5&&Math.abs(pod.kroki[2].sekundy-5)<=.1&&Math.abs(pod.kroki[3].sekundy-8)<=.1&&pod.kroki[2].metry<5)
  await p.locator('#wr-wynik').scrollIntoViewIfNeeded();await p.waitForTimeout(600);await guzik(p,'Odtwórz ×8').click();await p.waitForTimeout(4500)
  ok('sesja B bez błędów w konsoli',!bledy.length,bledy.join(' | '))
  const film=p.video();await k.close();renameSync(await film.path(),GAL+'/nagranie-sesji.webm');pomiary.nagranie={plik:'nagranie-sesji.webm',bajty:statSync(GAL+'/nagranie-sesji.webm').size}
}
// Sześć szlaków: każde nagranie wstaje, a pasek na pierwszej klatce mówi 0 m.
{
  const {k,p,bledy}=await strona({viewport:{width:1280,height:800}}),w=[]
  for(const id of ['polska','iten','gory','morze','miasto','stadion']){
    await p.locator('.wr-ster select').first().selectOption(id);await p.waitForFunction(i=>document.querySelector('video').src.endsWith(i+'.webm')&&document.querySelector('video').readyState>=2,id,{timeout:15000});await p.waitForTimeout(350)
    w.push(id+':'+await p.evaluate(()=>__wr.odczytPaska()));if(id==='gory'||id==='stadion')await p.locator('.wr-scena').screenshot({path:GAL+'/08-szlak-'+id+'.png'})
  }
  ok('każdy z sześciu szlaków ma działające nagranie od 0 m',w.every(x=>x.endsWith(':0'))&&!bledy.length,w.join(' '))
  await k.close()
}
// Telefon 360 × 800 z procesorem spowolnionym sześć razy: bieg 22 km/h przez szew pętli. Pomiar wydajności i synchronizacji.
for(const [nazwa,opcje,dlawik,sek] of [['komputer',{viewport:{width:1280,height:800}},1,20],['telefon-x6',{viewport:{width:360,height:800},deviceScaleFactor:2,isMobile:true,hasTouch:true},6,72]]){
  const {k,p,bledy}=await strona(opcje,'?tryb=symulacja&kmh=22&prowadzacy=lab-b')
  if(dlawik>1){const c=await k.newCDPSession(p);await c.send('Emulation.setCPUThrottlingRate',{rate:dlawik})}
  if(nazwa==='telefon-x6'){
    const m=await p.evaluate(()=>({poziomo:document.documentElement.scrollWidth>innerWidth,scena:document.querySelector('.wr-scena').getBoundingClientRect().top<400,male:[...document.querySelectorAll('.wr button')].filter(b=>b.getBoundingClientRect().height<44).length}))
    ok('telefon 360 px: bez przewijania w poziomie, scena na pierwszym ekranie, przyciski od 44 px',!m.poziomo&&m.scena&&!m.male,JSON.stringify(m))
  }
  await guzik(p,'Start').tap?.().catch(()=>{}) ;if((await stan(p)).o.faza==='gotowa')await guzik(p,'Start').click()
  await p.waitForTimeout(4500);await p.evaluate(()=>__wr.zerujKlatki());const pocz=await p.evaluate(()=>({f:__wr.film().jakosc,pam:performance.memory?.usedJSHeapSize??null}))
  const u=await uchyby(p,Math.round(sek*2),500),kon=await p.evaluate(()=>({kl:__wr.klatki(),f:__wr.film().jakosc,pam:performance.memory?.usedJSHeapSize??null,o:__wr.obraz(),tempo:__wr.film().tempo}))
  if(nazwa==='telefon-x6')await p.screenshot({path:GAL+'/09-telefon.png'})
  pomiary[nazwa]={sekund:sek,predkoscKmh:22,tempoOdtwarzania:+kon.tempo.toFixed(2),klatekNaSekunde:+(kon.kl.ile/sek).toFixed(1),dlugichKlatekProcent:+(kon.kl.dlugie/kon.kl.ile*100).toFixed(1),najdluzszaKlatkaMs:Math.round(kon.kl.maks*1000),
    klatekFilmu:kon.f.wszystkie-pocz.f.wszystkie,zgubionychKlatekFilmu:kon.f.zgubione-pocz.f.zgubione,uchybSredniM:+sr(u).toFixed(2),uchybMaksM:+Math.max(...u).toFixed(2),odczytowPaska:u.length,dystansM:kon.o.dystans,okrazenie:kon.o.okrazenie,stertaMB:kon.pam?+(kon.pam/1048576).toFixed(1):null,przyrostStertyMB:kon.pam?+((kon.pam-pocz.pam)/1048576).toFixed(1):null}
  if(nazwa==='telefon-x6')ok('szew pętli: po 400 m film wraca na początek i dalej trzyma dystans',kon.o.okrazenie>=2&&Math.max(...u.slice(-10))<=3,'okrążenie '+kon.o.okrazenie+', uchyb w ostatnich 5 s do '+Math.max(...u.slice(-10)).toFixed(2)+' m')
  ok(nazwa+': sesja 22 km/h bez błędów',!bledy.length,bledy.join(' | '))
  await k.close()
}
pomiary.zasoby=Object.fromEntries(readdirSync(TU+'../zasoby').filter(f=>f.endsWith('.webm')).map(f=>[f,statSync(TU+'../zasoby/'+f).size]))
writeFileSync(TU+'wynik.json',JSON.stringify({kiedy:new Date().toISOString().slice(0,10),srodowisko:'Chromium bez ekranu, grafika programowa (SwiftShader); telefon to emulacja ekranu 360 × 800 i procesor spowolniony 6 razy',razem:wyniki.length,dobre,wyniki,pomiary},null,1)+'\n')
console.log('\nRAZEM '+dobre+'/'+wyniki.length);console.log(JSON.stringify(pomiary,null,1))
await b.close();s.close();process.exit(dobre===wyniki.length?0:1)
