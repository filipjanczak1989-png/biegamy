// Odbiór warstwy „Moja historia biegania” w przeglądarce (Chromium). To emulacja na komputerze, nie odbiór na fizycznym telefonie.
//   node one/sports-story/odbior/przegladarka.mjs <katalog na zrzuty i nagranie>
import {createRequire} from 'node:module'
import {mkdirSync,readdirSync,renameSync,readFileSync,rmSync} from 'node:fs'
import {serwer} from '../../mapy/demo/serwer.mjs'
import {RODZAJE,FORMATY} from '../karty.mjs'
import {PREZENTACJE} from '../prezentacje.mjs'

const wymagaj=createRequire(import.meta.url)
let chromium
for(const skad of ['playwright','/opt/node22/lib/node_modules/playwright'])try{({chromium}=wymagaj(skad));break}catch{}
if(!chromium){console.log('Brak Playwrighta.');process.exit(2)}
const katalog=process.argv[2]
if(!katalog){console.log('Podaj katalog.');process.exit(2)}
mkdirSync(katalog,{recursive:true})
const s=serwer();await new Promise(r=>s.listen(0,'127.0.0.1',r))
const baza='http://127.0.0.1:'+s.address().port+'/sports-story/demo/index.html',posrednik=process.env.HTTPS_PROXY||process.env.https_proxy
const b=await chromium.launch({...(posrednik?{proxy:{server:posrednik,bypass:'127.0.0.1'}}:{}),args:['--enable-unsafe-swiftshader']})
let ok=0,zle=0
const sprawdz=(war,opis,szczegol='')=>{war?ok++:zle++;console.log((war?'  ✔ ':'  ✖ ')+opis+(szczegol?' ['+szczegol+']':''))}
const strona=async(opcje={},q='')=>{
  const k=await b.newContext({viewport:{width:1280,height:900},deviceScaleFactor:1,acceptDownloads:true,...opcje}),st=await k.newPage(),obce=[],bledy=[]
  st.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1')&&!r.url().startsWith('data:')&&!r.url().startsWith('blob:'))obce.push(r.url())})
  st.on('console',m=>{if(m.type()==='error')bledy.push(m.text())});st.on('pageerror',e=>bledy.push(String(e)))
  const idz=async q=>{await st.goto(baza+'?'+q);await st.waitForFunction(()=>globalThis.demoStory?.gotowe)}
  await idz(q)
  return {k,st,obce,bledy,idz}
}
const png=bajty=>{const typy=[];for(let i=8;i<bajty.length;){const dl=bajty.readUInt32BE(i);typy.push(bajty.toString('latin1',i+4,i+8));i+=12+dl}return {w:bajty.readUInt32BE(16),h:bajty.readUInt32BE(20),typy:[...new Set(typy)]}}
const pobierz=async st=>{
  await st.getByRole('button',{name:'Podgląd i zapis'}).click()
  await st.locator('dialog.ss-okno[open]').waitFor()
  const [p]=await Promise.all([st.waitForEvent('download'),st.getByRole('button',{name:'Pobierz PNG'}).click()])
  const bajty=readFileSync(await p.path()),nazwa=p.suggestedFilename()
  await st.getByRole('button',{name:'Wróć do edycji'}).click()
  return {bajty,nazwa}
}

console.log('1. Karty: dziesięć rodzajów w czterech formatach')
{
  const {k,st,obce,bledy,idz}=await strona()
  let sciete=[],zleWymiary=[],niegotowe=[]
  for(const r of Object.keys(RODZAJE))for(const f of Object.keys(FORMATY)){
    await idz('rodzaj='+r+'&format='+f+(r==='interwaly'?'&s=6x800':'')+'&opis=Krótki opis własny, który ma się zmieścić w dwóch wierszach karty.')
    if(r==='zdjecie')await st.getByRole('button',{name:'Zdjęcie próbne'}).click()
    const w=await st.evaluate(()=>({stan:demoStory.model.stan,sciete:demoStory.raport?.sciete??[],c:[document.querySelector('.ss-podglad canvas')?.width,document.querySelector('.ss-podglad canvas')?.height]}))
    if(w.stan!=='gotowa')niegotowe.push(r+' '+f)
    if(w.sciete.length)sciete.push(r+' '+f+': '+w.sciete.join(','))
    if(w.c[0]!==FORMATY[f][0]||w.c[1]!==FORMATY[f][1])zleWymiary.push(r+' '+f)
  }
  sprawdz(!niegotowe.length,'40 kart powstaje',niegotowe.join('; '))
  sprawdz(!sciete.length,'żaden tekst nie jest ucięty',sciete.slice(0,4).join('; '))
  sprawdz(!zleWymiary.length,'płótno ma wymiar formatu',zleWymiary.join('; '))
  await idz('rodzaj=interwaly&s=spokojny-10km')
  sprawdz(await st.getByRole('button',{name:'Interwały',exact:true}).isDisabled()&&await st.locator('.ss-podglad .ss-brak').isVisible(),'karta bez danych jest niedostępna i mówi dlaczego')
  console.log('2. Podgląd przed zapisem, plik PNG, personalizacja')
  await idz('rodzaj=mapa&format=4:5')
  sprawdz(await st.getByRole('button',{name:'Pobierz PNG'}).count()===0&&await st.getByRole('button',{name:/Udostępnij/}).count()===0,'bez podglądu nie ma przycisku pobierania ani udostępniania')
  const {bajty,nazwa}=await pobierz(st),p=png(bajty)
  sprawdz(p.w===1080&&p.h===1350&&nazwa==='biegamy-mapa-4x5.png','plik PNG ma 1080 × 1350',nazwa+' '+p.w+'×'+p.h)
  sprawdz(!p.typy.some(t=>['eXIf','tEXt','iTXt','zTXt','tIME'].includes(t)),'plik nie ma metadanych',p.typy.join(' '))
  const przed=await st.evaluate(()=>document.querySelector('.ss-podglad canvas').toDataURL().length)
  await st.getByRole('button',{name:'Jasny',exact:true}).click();await st.getByRole('button',{name:'Turkus'}).click();await st.getByRole('button',{name:'Prosty'}).click()
  await st.locator('input[data-pole=tempo]').uncheck()
  const po=await st.evaluate(()=>({d:document.querySelector('.ss-podglad canvas').toDataURL().length,m:demoStory.model}))
  sprawdz(po.d!==przed&&po.m.motyw==='jasny'&&po.m.akcent==='turkus'&&po.m.kroj==='prosty'&&!po.m.pola.includes('tempo'),'motyw, kolor, krój i wybór liczb zmieniają kartę')
  sprawdz(!po.m.pola.includes('tetno')&&await st.locator('input[data-pole=tetno]').count()===0,'tętna nie ma, dopóki właściciel go nie dołączy')
  await st.getByLabel('Dołącz tętno (dana o zdrowiu)').check()
  sprawdz(await st.locator('input[data-pole=tetno]').count()===1,'po dołączeniu tętno staje się polem do wyboru')
  sprawdz(await st.locator('input[data-rola=podklad-karty]').isDisabled(),'podkład mapy na karcie jest zablokowany bez zgody na mapę online')
  console.log('3. Zdjęcie użytkownika: metadane nie przechodzą do karty')
  await idz('rodzaj=zdjecie&format=9:16')
  const jpg=Buffer.from((await st.evaluate(()=>{const c=document.createElement('canvas');c.width=640;c.height=480;const g=c.getContext('2d');g.fillStyle='#3a6';g.fillRect(0,0,640,480);g.fillStyle='#fff';g.fillRect(200,150,240,180);return c.toDataURL('image/jpeg',.9)})).split(',')[1],'base64')
  const znak='TAJNE-MIEJSCE-52.2297N-21.0122E-APARAT-PROBNY',tresc=Buffer.concat([Buffer.from('Exif\0\0'),Buffer.from(znak)]),app1=Buffer.concat([Buffer.from([0xff,0xe1,(tresc.length+2)>>8,(tresc.length+2)&255]),tresc])
  const zExif=Buffer.concat([jpg.subarray(0,2),app1,jpg.subarray(2)])
  await st.locator('input[type=file]').setInputFiles({name:'IMG_20261003_wakacje.jpg',mimeType:'image/jpeg',buffer:zExif})
  await st.waitForFunction(()=>demoStory.model?.zeZdjeciem)
  const zd=await pobierz(st),tekst=zd.bajty.toString('latin1')
  sprawdz(zExif.toString('latin1').includes(znak)&&!tekst.includes(znak)&&!tekst.includes('Exif')&&!tekst.includes('IMG_2026'),'znacznik miejsca i aparatu ze zdjęcia nie trafia do pliku karty')
  sprawdz(png(zd.bajty).h===1920&&!zd.nazwa.includes('IMG'),'karta ze zdjęciem ma 1080 × 1920, a nazwa pliku nie pochodzi od zdjęcia',zd.nazwa)
  await st.screenshot({path:katalog+'/01-studio-kart.png'})
  sprawdz(!obce.length,'karty nie łączą się z niczym poza własnym serwerem',obce.slice(0,2).join(' '))
  sprawdz(!bledy.length,'bez błędów w konsoli',bledy.slice(0,2).join(' | '))
  await k.close()
}

console.log('4. Analiza: momenty, wykresy i mapa')
{
  const {k,st,obce,bledy,idz}=await strona({},'z=analiza&s=gorska')
  const skala0=await st.evaluate(()=>demoStory.mapa.stan().skala)
  await st.locator('button[data-moment=podbieg]').click();await st.waitForTimeout(700)
  const skala1=await st.evaluate(()=>demoStory.mapa.stan().skala)
  sprawdz(skala1>skala0*1.3&&await st.locator('button[data-moment=podbieg]').getAttribute('aria-pressed')==='true','wybór momentu podświetla go i przybliża mapę',(skala1/skala0).toFixed(2)+'×')
  await st.locator('button[data-moment=podbieg]').click();await st.waitForTimeout(700)
  sprawdz(Math.abs(await st.evaluate(()=>demoStory.mapa.stan().skala)/skala0-1)<.02,'ponowne kliknięcie wraca do całej trasy')
  const r=await st.locator('.mapa-rama').boundingBox()
  await st.mouse.move(r.x+r.width/2,r.y+r.height/2);await st.mouse.move(r.x+r.width/2+3,r.y+r.height/2+2);await st.waitForTimeout(200)
  let dymki=0;for(const d of await st.locator('.ss-wykresy .sig-dymek').all())if(await d.isVisible())dymki++
  sprawdz(dymki>=2,'wskazanie na mapie pokazuje odczyt na wykresach',dymki+' wykresów')
  sprawdz(await st.locator('.ss-wykresy figure').count()>=3,'są wykresy tempa, tętna i wysokości')
  await idz('z=analiza&s=nawroty-petle')
  sprawdz(/Bez wykresu: .*tętno/.test(await st.locator('.ss-wykresy').textContent())&&/Bez tętna/.test(await st.locator('.ss-braki').textContent()),'brak tętna jest wyjaśniony słowami')
  sprawdz(/nie miał zapisanego planu/.test(await st.locator('#demo').textContent())||await st.locator('.ss-tabela').count()>=2,'plan i wykonanie: tabela albo jasne zdanie o braku planu')
  await idz('z=analiza&s=bez-gps')
  sprawdz(/Bez śladu GPS/.test(await st.locator('.ss-braki').textContent())&&/nie wiem, czy to ta sama trasa/.test(await st.locator('#demo').textContent()),'trening bez GPS: analiza działa i mówi, czego nie wie')
  await idz('z=analiza&s=spokojny-10km&drugi=polmaraton')
  sprawdz(await st.locator('.ss-tabela tbody tr').count()>=5&&await st.locator('figure[data-wykres^="Różnica czasu"]').count()===1,'porównanie dwóch treningów: tabela i przebieg różnicy')
  await st.screenshot({path:katalog+'/02-analiza.png',fullPage:true})
  sprawdz(!obce.length,'analiza w trybie prywatnym nie łączy się z nikim',obce.slice(0,2).join(' '))
  sprawdz(!bledy.length,'bez błędów w konsoli',bledy.slice(0,2).join(' | '))
  await k.close()
}

console.log('5. Prezentacje dla Wiesława')
{
  const {k,st,obce,bledy,idz}=await strona({},'z=prezentacje')
  for(const id of Object.keys(PREZENTACJE)){
    await idz('z=prezentacje&prez='+id+'&komentarz=Spokojnie, to dobry kierunek.&komentarzDo=suma')
    const n=await st.locator('.ss-kropki button').count()
    await st.locator('.ss-scena').focus()
    for(let i=1;i<n;i++)await st.keyboard.press('ArrowRight')
    const koniec=await st.evaluate(()=>demoStory.pokaz.nr())
    sprawdz(n>=3&&n<=6&&koniec===n-1&&await st.locator('.ss-komentarz').count()===1,PREZENTACJE[id].nazwa+': '+n+' ekranów, klawiatura dochodzi do ostatniego')
  }
  await idz('z=prezentacje&prez=tydzien&komentarz=Spokojnie, to dobry kierunek.&komentarzDo=suma')
  sprawdz((await st.locator('.ss-komentarz p').textContent())==='Spokojnie, to dobry kierunek.','komentarz podany z zewnątrz staje na swoim ekranie')
  await st.getByRole('button',{name:'Następny ekran'}).click()
  sprawdz(await st.locator('.ss-komentarz.ss-pusty').count()===1&&await st.locator('.ss-wykres figure').count()===1,'ekran bez komentarza ma puste miejsce, wykres jest wspólnym wykresem One')
  await st.screenshot({path:katalog+'/03-prezentacja-komputer.png'})
  sprawdz(!obce.length&&!bledy.length,'bez połączeń i bez błędów',[...obce,...bledy].slice(0,2).join(' | '))
  await k.close()
}

console.log('6. Replay')
{
  const {k,st,obce,bledy,idz}=await strona({recordVideo:{dir:katalog+'/wideo',size:{width:900,height:760}},viewport:{width:900,height:760}},'z=replay&s=utrata-gps&predkosc=120')
  await st.getByRole('button',{name:'Odtwórz'}).click()
  const stany=[]
  for(let i=0;i<40;i++){await st.waitForTimeout(250);stany.push(await st.evaluate(()=>{const x=demoStory.replay.stan();return {t:x.t,x:x.klatka.x,gra:x.gra,tekst:document.querySelector('.ss-replay-zdarzenie').textContent}}))}
  const wLuce=stany.filter(x=>x.x===null),tempo=(stany.at(-1).t-stany[0].t)/(39*.25)
  sprawdz(stany.at(-1).t>stany[0].t+600,'odtwarzanie posuwa zegar treningu',Math.round(stany.at(-1).t)+' s')
  sprawdz(Math.abs(tempo/120-1)<.2,'prędkość ×120 zgadza się z zegarem ściany',tempo.toFixed(0)+'×')
  sprawdz(wLuce.length>0&&wLuce.every(x=>/Luka w śladzie GPS|Odcinek ukryty/.test(x.tekst))&&wLuce.some(x=>/Luka w śladzie GPS/.test(x.tekst)),'w luce GPS i w okolicy domu znacznik znika, a komunikat mówi dlaczego',wLuce.length+' odczytów w luce')
  await st.getByRole('button',{name:'×300'}).click();await st.waitForTimeout(400)
  await st.getByRole('button',{name:'Pauza'}).click()
  const stoj=await st.evaluate(()=>demoStory.replay.stan().t);await st.waitForTimeout(500)
  sprawdz(await st.evaluate(()=>demoStory.replay.stan().t)===stoj,'pauza zatrzymuje zegar')
  await st.locator('.ss-replay-ster input[type=range]').fill('600')
  sprawdz(await st.evaluate(()=>demoStory.replay.stan().t)===600&&/10:00/.test(await st.locator('.ss-replay-odczyt').textContent()),'suwak przewija do wybranej chwili')
  const kaw=await st.evaluate(()=>demoStory.replay.stan())
  sprawdz(kaw.kawalkow>=3&&kaw.przerw>=3,'tor jest w kawałkach: luki i ukryta okolica domu nie są łączone',kaw.kawalkow+' kawałki, '+kaw.przerw+' przerwy')
  await st.screenshot({path:katalog+'/04-replay.png'})
  await idz('z=replay&s=postoje&predkosc=300')
  await st.getByRole('button',{name:'Odtwórz'}).click()
  let postoj=false;for(let i=0;i<60&&!postoj;i++){await st.waitForTimeout(60);postoj=await st.evaluate(()=>demoStory.replay.stan().klatka.naPostoju)}
  sprawdz(postoj,'postój jest widoczny w odtwarzaniu')
  await idz('z=replay&s=bez-gps')
  sprawdz(/nie ma śladu GPS/.test(await st.locator('.ss-brak').textContent()),'trening bez GPS: Replay mówi, że nie ma czego odtwarzać')
  sprawdz(!obce.length&&!bledy.length,'bez połączeń i bez błędów',[...obce,...bledy].slice(0,2).join(' | '))
  await k.close()
  const pliki=readdirSync(katalog+'/wideo')
  if(pliki.length){renameSync(katalog+'/wideo/'+pliki[0],katalog+'/replay-nagranie.webm');rmSync(katalog+'/wideo',{recursive:true,force:true})}
  sprawdz(pliki.length===1,'nagranie Replay zapisane')
}

console.log('7. Mały ekran telefonu (360 × 800) i niski ekran komputera (1366 × 584): emulacja')
for(const [nazwa,w,h,tel] of [['telefon',360,800,true],['niski-komputer',1366,584,false]]){
  const {k,st,bledy,idz}=await strona({viewport:{width:w,height:h},deviceScaleFactor:tel?2:1,hasTouch:tel,isMobile:tel})
  for(const [z,q] of [['karty','z=karty&rodzaj=mapa&format=9:16'],['analiza','z=analiza'],['prezentacje','z=prezentacje&prez=dni30&ekran=1'+(tel?'&telefon':'')],['replay','z=replay']]){
    await idz(q)
    const m=await st.evaluate(()=>({szer:document.documentElement.scrollWidth,okno:innerWidth,male:[...document.querySelectorAll('#demo button,#demo select,#demo input[type=text]')].filter(e=>e.offsetParent&&!e.closest('.mapa-rama,.sig-wykres,.mapa-tryb,.mapa-warstwy')&&e.getBoundingClientRect().height<43.5).map(e=>e.textContent.trim()||e.getAttribute('aria-label')).slice(0,3)}))
    sprawdz(m.szer<=m.okno+1,nazwa+' / '+z+': bez przewijania w poziomie',m.szer+' na '+m.okno)
    sprawdz(!m.male.length,nazwa+' / '+z+': przyciski mają co najmniej 44 px',m.male.join(', '))
    if(z==='karty'){const c=await st.locator('.ss-podglad canvas').boundingBox();sprawdz(c.height<=h*.75&&c.width<=w,nazwa+': podgląd karty 9:16 mieści się na ekranie',Math.round(c.width)+'×'+Math.round(c.height))}
    if(z==='replay'&&!tel){const r=await st.locator('.ss-replay').boundingBox();sprawdz(r.y+r.height<=await st.evaluate(()=>document.documentElement.scrollHeight)&&(await st.locator('.ss-replay-rama').boundingBox()).height>=200,nazwa+': Replay ma co najmniej 200 px toru')}
    await st.screenshot({path:katalog+'/05-'+nazwa+'-'+z+'.png'})
  }
  sprawdz(!bledy.length,nazwa+': bez błędów w konsoli',bledy.slice(0,2).join(' | '))
  await k.close()
}

console.log('8. Słabszy telefon: emulacja 360 × 800 z procesorem spowolnionym sześciokrotnie (to nie jest pomiar na Samsungu M12)')
{
  const {k,st,idz}=await strona({viewport:{width:360,height:800},deviceScaleFactor:2,hasTouch:true,isMobile:true})
  const cdp=await k.newCDPSession(st);await cdp.send('Emulation.setCPUThrottlingRate',{rate:6})
  let t0=Date.now();await idz('z=karty&rodzaj=mapa&format=9:16');const wejscie=Date.now()-t0
  const rys=await st.evaluate(async()=>{const m=await import('/sports-story/karty.mjs'),c=document.createElement('canvas');c.width=demoStory.model.w;c.height=demoStory.model.h;const t=performance.now();for(let i=0;i<5;i++)m.rysujKarte(c.getContext('2d'),demoStory.model);const r=(performance.now()-t)/5;const t2=performance.now();await m.doPng(demoStory.model);return {r,png:performance.now()-t2}})
  sprawdz(wejscie<8000,'studio kart otwiera się poniżej 8 s',wejscie+' ms')
  sprawdz(rys.r<120,'przerysowanie karty 1080 × 1920 poniżej 120 ms',rys.r.toFixed(0)+' ms')
  sprawdz(rys.png<6000,'plik PNG 1080 × 1920 powstaje poniżej 6 s',rys.png.toFixed(0)+' ms')
  await idz('z=replay&s=maraton&predkosc=300')
  await st.getByRole('button',{name:'Odtwórz'}).click()
  const k0=await st.evaluate(()=>demoStory.replay.stan().klatek);await st.waitForTimeout(3000)
  const fps=(await st.evaluate(()=>demoStory.replay.stan().klatek)-k0)/3
  sprawdz(fps>=20,'Replay maratonu: co najmniej 20 klatek na sekundę',fps.toFixed(0)+' kl./s')
  t0=Date.now();await idz('z=prezentacje&prez=sezon&telefon');const prez=Date.now()-t0
  sprawdz(prez<8000,'prezentacja sezonu otwiera się poniżej 8 s',prez+' ms')
  await k.close()
}

console.log('9. Karta z podkładem mapy: tylko po zgodzie')
{
  const {k,st,obce,idz}=await strona({},'z=analiza&s=spokojny-10km&miejsce=miasto')
  await st.getByRole('button',{name:'Minimal',exact:true}).click()
  await st.getByRole('button',{name:'Zgadzam się, pokaż podkład'}).click()
  await st.waitForFunction(()=>/^Podkład:|Zostaje mapa prywatna|Nie udało|nie ma/.test(document.querySelector('.mapa-stan').textContent),null,{timeout:25000}).catch(()=>{})
  const jest=(await st.locator('.mapa-stan').textContent()).startsWith('Podkład:')
  if(!jest)console.log('  – POMINIĘTE: dostawca kafli nieosiągalny w tym środowisku. Karta z podkładem do sprawdzenia w demonstratorze z siecią.')
  else{
    await st.getByRole('tab',{name:'Karty'}).click()
    const pole=st.locator('input[data-rola=podklad-karty]')
    sprawdz(await pole.isEnabled(),'po zgodzie pole podkładu na karcie jest dostępne')
    const przed=await st.evaluate(()=>document.querySelector('.ss-podglad canvas').toDataURL().length)
    await pole.check();await st.waitForFunction(()=>demoStory.model?.podklad,null,{timeout:20000}).catch(()=>{})
    const m=await st.evaluate(()=>({p:demoStory.model.podklad,d:document.querySelector('.ss-podglad canvas').toDataURL().length,podpis:demoStory.model.elementy.some(e=>e.rola==='podpis mapy')}))
    sprawdz(m.p&&m.d!==przed&&m.podpis,'karta dostaje podkład BiegaMy Minimal z podpisem źródeł')
    sprawdz(obce.length>0&&obce.every(u=>new URL(u).host==='tiles.openfreemap.org'),'połączenia tylko z dostawcą kafli',obce.length+' próśb')
    await st.screenshot({path:katalog+'/06-karta-z-podkladem.png'})
  }
  await k.close()
}
await b.close();s.close()
console.log('\nWynik: '+ok+' z '+(ok+zle)+' sprawdzeń. Emulacja w Chromium na komputerze; odbiór na fizycznym telefonie pozostaje do wykonania.')
process.exit(zle?1:0)
