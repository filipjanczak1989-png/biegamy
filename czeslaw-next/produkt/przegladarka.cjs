// Osobna próba po zamknięciu łańcucha. Domyślnie wyłącznie plik offline.
// Podaj ścieżkę do Chromium w zmiennej BM_CHROMIUM.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {pathToFileURL}=require('node:url');
const przegladarka=process.env.BM_CHROMIUM;
if(!przegladarka || !fs.existsSync(przegladarka)) throw Error('Ustaw BM_CHROMIUM.');
const url=pathToFileURL(path.resolve(__dirname,'../../czeslaw-next.html')).href;
const katalog=fs.mkdtempSync(path.join(__dirname,'.test-chromium-'));
const proces=spawn(przegladarka,['--headless=new','--disable-webgl','--disable-gpu',
  '--disable-extensions','--disable-background-networking','--no-first-run','--disable-sync',
  '--remote-debugging-pipe','--user-data-dir='+katalog,'about:blank'],
  {stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
const czeka=new Map();
let siec=0;
let numer=0, sesja, bufor='', bledy=0;
const limit=setTimeout(()=>{
  process.exitCode=1;
  proces.kill();
},90000);
proces.once('exit',()=>{
  clearTimeout(limit);
  if(czeka.size) process.exitCode=1;
  if(path.dirname(katalog)===__dirname && path.basename(katalog).startsWith('.test-chromium-')) {
    fs.rmSync(katalog,{recursive:true,maxRetries:5,retryDelay:400});
  }
});
function wyslij(method,params={}) {
  return new Promise((ok,blad)=>{
    const id=++numer;
    czeka.set(id,{ok,blad});
    proces.stdio[3].write(JSON.stringify({id,method,params,sessionId:sesja})+'\0');
  });
}
proces.stdio[4].setEncoding('utf8');
proces.stdio[4].on('data',fragment=>{
  bufor+=fragment;
  while(bufor.includes('\0')) {
    const koniec=bufor.indexOf('\0');
    const m=JSON.parse(bufor.slice(0,koniec));
    bufor=bufor.slice(koniec+1);
    if(m.method==='Network.requestWillBeSent' && /^https?:/.test(m.params.request.url)) siec++;
    if(m.method==='Runtime.exceptionThrown') bledy++;
    if(!czeka.has(m.id)) continue;
    const {ok,blad}=czeka.get(m.id);
    czeka.delete(m.id);
    if(m.error) blad(Error(m.error.message));
    else ok(m.result);
  }
});
async function odczyt(expression) {
  const x=await wyslij('Runtime.evaluate',{expression,returnByValue:true,userGesture:true});
  assert.equal(x.exceptionDetails,undefined);
  return x.result.value;
}
async function czekaj(warunek) {
  const doCzasu=Date.now()+14000;
  while(!await odczyt(warunek)) {
    if(Date.now()>doCzasu) throw Error(warunek);
    await new Promise(ok=>setTimeout(ok,100));
  }
}
async function klik(t) {
  await odczyt("Array.from(document.querySelectorAll('button')).find(b=>b.textContent==="+
    JSON.stringify(t)+" && b.getClientRects().length).click()");
}
async function testuj() {
  const karta=(await wyslij('Target.getTargets')).targetInfos.find(t=>t.type==='page');
  sesja=(await wyslij('Target.attachToTarget',{targetId:karta.targetId,flatten:true})).sessionId;
  await wyslij('Runtime.enable');
  await wyslij('Network.enable');
  await wyslij('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await wyslij('Page.navigate',{url:url+'?diag=1'});
  await czekaj("!!document.querySelector('#miejsce h1')");
  for(const [width,height] of [[1366,768],[1920,1080],[390,844]]) {
    await wyslij('Emulation.setDeviceMetricsOverride',{width,height,mobile:false,deviceScaleFactor:1});
    assert.ok(await odczyt('document.body.scrollWidth<=innerWidth'));
  }
  // Kolejna osoba nie powinna widzieć poprzedniego, nawet niewysłanego pytania.
  const rozmowa="Array.from(document.querySelectorAll('.kafelki button')).find(b=>b.textContent.includes('Rozmowa')).click()";
  await odczyt(rozmowa);
  await odczyt("document.querySelector('#miejsce input').value='próba lokalna'");
  await odczyt("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))");
  await czekaj("!!document.querySelector('.kafelki')");
  await odczyt(rozmowa);
  assert.equal(await odczyt("document.querySelector('#miejsce input').value"),'');
  await odczyt("document.querySelector('#miejsce input').value='boli'");
  await klik('Zapytaj');
  await czekaj("document.querySelector('h1').textContent==='Przerywamy'");
  await klik('Wróć do recepcji');
  await klik('Studio');
  assert.equal(await odczyt("Array.from(document.querySelectorAll('button')).some(b=>b.textContent==='Włącz kamerę' && b.getClientRects().length)"),false);
  await klik('Ćwicz bez kamery');
  await czekaj("document.querySelector('#miejsce .wynik').textContent==='0 / 5'");
  await klik('+ Powtórzenie');
  await klik('Pauza');
  await czekaj("document.querySelector('#miejsce .wynik').textContent==='Pauza'");
  await klik('Wznów');
  for(let i=0;i<4;i++) await klik('+ Powtórzenie');
  await czekaj("document.querySelector('h1').textContent==='1 z 1 etapów'");
  await klik('Wróć do recepcji');
  await klik('Oddech');
  await klik('Rozpocznij');
  await czekaj("document.querySelector('h1').textContent.includes('Wydech')");
  await klik('■ Stop');
  await klik('Start');
  await klik('Coach');
  await czekaj("!!document.querySelector('.karta svg')");
  await klik('Race');
  await odczyt("document.querySelector('#miejsce select').value='48h';document.querySelectorAll('#miejsce input[type=checkbox]')[1].click()");
  await klik('Rozegraj zawody');
  await czekaj("document.body.innerText.includes('48:00:00')");
  await klik('Run');
  await klik('Rozpocznij');
  await czekaj("document.querySelectorAll('.miara strong')[1].textContent!=='0 m'");
  await klik('■ Stop');
  await klik('Odtwórz ostatnie próbki');
  await klik('Start');
  await czekaj("document.querySelector('#diag pre').textContent && JSON.parse(document.querySelector('#diag pre').textContent).zadania===0");
  assert.equal(bledy,0);
  assert.equal(siec,0);
  console.log('Chromium offline OK');
}
testuj().catch(e=>{process.exitCode=1;console.error(e.message);}).finally(async()=>{
  sesja=undefined;
  await wyslij('Browser.close');
});
