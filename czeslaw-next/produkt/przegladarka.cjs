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
const proces=spawn(przegladarka,['--headless=new',...(process.env.BM_LAB==='1'?[]:['--disable-webgl','--disable-gpu']),
  '--use-fake-device-for-media-stream','--disable-extensions','--disable-background-networking','--no-first-run','--disable-sync',
  '--remote-debugging-pipe','--user-data-dir='+katalog,'about:blank'],
  {stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
const lacze=require('./lacze.cjs').lacze((s,fn)=>proces.stdio[3].write(s,fn));
proces.stdio[3].on('error',lacze.zerwij);
proces.stdio[4].on('error',lacze.zerwij);
proces.stdio[4].once('end',lacze.zerwij);
let siec=0;
let sesja, bufor='', bledy=0;
const minuty=Number(process.env.BM_MINUTY);
const dlugi=process.env.BM_LAB==='1' && [1,10,60].includes(minuty);
const limit=setTimeout(()=>{
  lacze.zerwij();
  process.exitCode=1;
  proces.kill();
},240000+(dlugi?minuty*60000:0));
proces.once('close',kod=>{
  clearTimeout(limit);
  if(kod!==0 || lacze.liczba()) process.exitCode=1;
  lacze.zerwij();
  if(path.dirname(katalog)===__dirname && path.basename(katalog).startsWith('.test-chromium-')) {
    fs.rmSync(katalog,{recursive:true,maxRetries:5,retryDelay:400});
  }
});
function wyslij(method,params={}) {
  return lacze.wyslij(method,params,sesja);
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
    lacze.odbierz(m);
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
function atrapy(model=false) {
  const proba=window.proba={wyniki:0,watki:0};
  const punkty=[[325,65],[318,59],[332,59],[302,66],[343,66],[267,123],[383,123],[249,193],[401,193],[244,268],[406,268],[288,249],[362,249],[274,340],[376,340],[268,435],[382,435]];
  Object.defineProperty(navigator,'mediaDevices',{value:{
    async getUserMedia() {
      if(proba.odmowa) throw new DOMException('Odmowa','NotAllowedError');
      const c=document.createElement('canvas');
      c.width=640;
      c.height=480;
      const r=c.getContext('2d');
      const strumien=c.captureStream(12);
      proba.tor=strumien.getVideoTracks()[0];
      function obraz() {
        if(proba.tor.readyState==='ended') return;
        r.fillStyle='#141722';
        r.fillRect(0,0,640,480);
        r.save();
        r.scale(-1,1);
        r.fillStyle='#fff';
        r.font='bold 17px sans-serif';
        r.fillText('SYMULACJA',-610,45);
        r.restore();
        r.fillStyle=r.strokeStyle='#465065';
        r.beginPath();
        r.arc(325,65,35,0,Math.PI*2);
        r.fill();
        r.lineCap='round';
        for(const [x,y,a,b,w] of [[325,145,325,220,116],[267,123,244,268,34],[383,123,406,268,34],[288,249,268,435,48],[362,249,382,435,48]]) {
          r.lineWidth=w;
          r.beginPath();
          r.moveTo(x,y);
          r.lineTo(a,b);
          r.stroke();
        }
        requestAnimationFrame(obraz);
      }
      obraz();
      return strumien;
    }
  }});
  if(model) {
    proba.czasy=[];
    window.Worker=class extends window.Worker {
      constructor(url) {
        super(url);
        this.addEventListener('message',e=>{
          if(Number.isFinite(e.data.pomiar?.inferencja)) proba.czasy.push(e.data.pomiar.inferencja);
        });
      }
    };
    return;
  }
  window.Worker=class extends EventTarget {
    constructor(){super();proba.watki++;}
    terminate(){proba.watki--;}
    postMessage(d) {
      if(d.backend) {
        this.onmessage({data:{backend:d.backend}});
        this.onmessage({data:{gotowy:true}});
      } else {
        d.klatka.close();
        proba.wyniki++;
        this.onmessage({data:{wynik:[{score:.95,keypoints:punkty.map(([x,y],i)=>({x,y,score:proba.zaslon&&i===15?0:.95}))}]}});
      }
    }
  };
}
async function testuj() {
  const karta=(await wyslij('Target.getTargets')).targetInfos.find(t=>t.type==='page');
  sesja=(await wyslij('Target.attachToTarget',{targetId:karta.targetId,flatten:true})).sessionId;
  await wyslij('Page.enable');
  await wyslij('Runtime.enable');
  await wyslij('Network.enable');
  await wyslij('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await wyslij('Page.navigate',{url:url+'?diag=1'});
  await czekaj("!!document.querySelector('#miejsce h1')");
  for(const [width,height] of [[1366,768],[1920,1080],[390,844]]) {
    await wyslij('Emulation.setDeviceMetricsOverride',{width,height,mobile:false,deviceScaleFactor:1});
    assert.ok(await odczyt('document.body.scrollWidth<=innerWidth'));
    if(width===390) await foto('telefon');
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
  await rozmiar(1920,1080);
  await odczyt("document.querySelector('.karta-ruchu').open=true");
  await czekaj("!!document.querySelector('.instrukcja svg')");
  const liczbaRuchow=await odczyt(`(()=>{
    const x=document.querySelectorAll('#miejsce select')[1];
    let n=0;
    for(const o of x.options) {
      if(o.value==='wlasny') continue;
      x.value=o.value;
      x.dispatchEvent(new Event('input',{bubbles:true}));
      if(!document.querySelector('.instrukcja svg')) throw Error('Brak pokazu '+o.value);
      if(document.querySelector('.karta-ruchu label').hidden)n++;
    }
    return n;
  })()`);
  assert.ok(liczbaRuchow>=40);
  await odczyt("document.querySelectorAll('#miejsce select')[1].value='min10';document.querySelectorAll('#miejsce select')[1].dispatchEvent(new Event('input',{bubbles:true}))");
  await foto('biblioteka');
  await klik('Studio');

  assert.equal(await odczyt("Array.from(document.querySelectorAll('button')).some(b=>b.textContent==='Włącz kamerę' && b.getClientRects().length)"),false);
  await rozmiar(1366,768);
  await odczyt("document.querySelector('#miejsce select').value='A';document.querySelector('#miejsce select').dispatchEvent(new Event('input',{bubbles:true}))");
  await foto('studio-wybor');
  await klik('Ćwicz bez kamery');
  await czekaj("document.querySelector('#miejsce .wynik').textContent==='0 / 5'");
  await klik('+ Powtórzenie');
  await klik('Pauza');
  await czekaj("document.querySelector('#miejsce .wynik').textContent==='Pauza'");
  await klik('Wznów');
  for(let i=0;i<4;i++) await klik('+ Powtórzenie');
  await czekaj("document.querySelector('h1').textContent==='1 z 1 etapów'");
  await klik('Zapisz wynik testowy');
  await czekaj("document.body.innerText.includes('Zapisano · Przykład A')");
  await foto('studio-wynik');
  await klik('Wróć do recepcji');
  await klik('Studio');
  assert.equal(await odczyt("document.querySelector('#miejsce select').value"),'brak');
  await odczyt("document.querySelector('#miejsce select').value='B'");
  await klik('Ćwicz bez kamery');
  await klik('Coś boli');
  assert.equal(await odczyt("document.body.innerText.includes('Zapisz wynik testowy')"),false);
  await klik('Wróć do recepcji');
  await klik('Oddech');
  await klik('Rozpocznij');
  await czekaj("document.querySelector('h1').textContent.includes('Wydech')");
  await klik('■ Stop');
  await klik('Start');
  await klik('Coach');
  await czekaj("!!document.querySelector('.karta svg')");
  await rozmiar(1920,1080);
  await klik('Race');
  await odczyt("document.querySelector('#miejsce select').value='48h';document.querySelectorAll('#miejsce input[type=checkbox]')[1].click()");
  await klik('Rozegraj zawody');
  await czekaj("document.body.innerText.includes('48:00:00')");
  await odczyt("document.querySelector('#miejsce details').open=true;document.querySelector('#miejsce details select').value='szybciej';document.querySelector('#miejsce details input').value=30;document.querySelector('#miejsce details input').dispatchEvent(new Event('input',{bubbles:true}));true");
  assert.equal(await odczyt("document.querySelectorAll('#miejsce input[type=checkbox]')[1].checked"),false);
  await odczyt("document.querySelectorAll('#miejsce input[type=checkbox]')[1].click()");
  await klik('Rozegraj zawody');
  await czekaj("document.body.innerText.includes('Picie 00:30:00')");
  await odczyt("document.querySelector('#miejsce section details').open=true");
  await czekaj("document.body.innerText.includes('Okrążenie 1')");
  await foto('ultra-analiza');
  await odczyt(`(()=>{
    const [format,podzial,proba]=document.querySelectorAll('#miejsce select');
    format.value='dystans';
    format.dispatchEvent(new Event('change'));
    podzial.value='rowne';
    proba.value='20';
    proba.dispatchEvent(new Event('input',{bubbles:true}));
    const [awarie,akcept]=document.querySelectorAll('#miejsce input[type=checkbox]');
    awarie.click();
    akcept.click();
    return true;
  })()`);
  await klik('Rozegraj zawody');
  await czekaj("document.body.innerText.includes('01:39:00') && document.body.innerText.includes('+540 s')");
  await foto('ultra-tempo');
  await odczyt(`(()=>{
    const format=document.querySelector('#miejsce select');
    format.value='czas';
    format.dispatchEvent(new Event('change'));
    const [tempo,petla,dni,minuty]=document.querySelectorAll('#miejsce input[type=number]');
    tempo.value=150;
    petla.value=100;
    minuty.value=43200;
    minuty.dispatchEvent(new Event('input',{bubbles:true}));
    document.querySelectorAll('#miejsce input[type=checkbox]')[1].click();
    return true;
  })()`);
  await klik('Rozegraj zawody');
  await czekaj("document.body.innerText.includes('50 000 okrążeń')");
  await klik('Run');
  await odczyt("const planBiegu=document.querySelector('#miejsce select');planBiegu.value='interwaly';planBiegu.dispatchEvent(new Event('change'));true");
  await klik('Rozpocznij');
  await czekaj("document.querySelectorAll('.miara strong')[1].textContent!=='0 m'");
  await klik('Pauza');
  await odczyt("document.querySelectorAll('#miejsce input[type=checkbox]').forEach(x=>x.click());true");
  await klik('Wznów');
  await czekaj("document.body.innerText.includes('Brak GPS') && document.querySelectorAll('.miara strong')[2].textContent==='brak'");
  await klik('■ Stop');
  await klik('Odtwórz ostatnie próbki');
  await klik('Start');
  await czekaj("document.querySelector('#diag pre').textContent && JSON.parse(document.querySelector('#diag pre').textContent).zadania===0");
  async function rozmiar(width,height) {
    await wyslij('Emulation.setDeviceMetricsOverride',{width,height,mobile:false,deviceScaleFactor:1});
  }
  async function foto(id) {
    await new Promise(ok=>setTimeout(ok,480));
    const roz=await odczyt('[document.body.scrollWidth,innerWidth,document.body.scrollHeight,innerHeight]');
    console.log(id,roz);
    assert.ok(roz[0]<=roz[1]);
    if(['ultra-analiza','ultra-tempo','biblioteka','robot-panel'].includes(id)) assert.ok(roz[2]<=roz[3]);
    if(process.env.BM_WIDOKI==='1') {
      const obraz=await wyslij('Page.captureScreenshot',{format:'jpeg',quality:86});
      fs.writeFileSync(path.join(__dirname,'widoki',id+'.jpg'),Buffer.from(obraz.data,'base64'));
    }
  }
  await rozmiar(1366,768);
  await foto('start');
  await rozmiar(820,1180);
  await foto('tablet');
  await rozmiar(1366,768);
  if(await odczyt("document.fullscreenEnabled")) {
    await klik('Pełny ekran');
    await czekaj("!!document.fullscreenElement || document.querySelector('#dymek').textContent.includes('niedostępny')");
    if(await odczyt("!!document.fullscreenElement")) {
      await klik('Wyjdź z pełnego ekranu');
      await czekaj('!document.fullscreenElement');
      console.log('Pełny ekran OK');
    }
  }
  await odczyt("document.querySelector('.wiecej summary').click()");
  await klik('Głos');
  const kwestie=new Set();
  for(let i=0;i<10;i++) {
    await klik('Kolejna kwestia');
    kwestie.add(await odczyt("document.querySelector('#dymek').textContent"));
  }
  assert.equal(kwestie.size,10);
  await foto('glos-proba');
  await odczyt("document.querySelector('.wiecej summary').click()");
  await klik('Robot');
  await foto('robot-panel');
  assert.ok(await odczyt("Array.from(document.querySelectorAll('#miejsce button')).every(b=>b.getBoundingClientRect().bottom<=innerHeight)"));
  await klik('Ręcznik 1');
  await klik('Rozłącz');
  await klik('Stop ramion');
  await czekaj("document.body.innerText.includes('Utrata połączenia')");
  await klik('Nowa próba');
  await klik('Butelka 2');
  await czekaj("document.body.innerText.includes('Przedmiot na tacy')");
  await klik('Odbierz');
  await klik('Start');
  await odczyt("document.querySelector('.wiecej summary').click()");
  await klik('Diagnostyka');
  await czekaj("document.querySelector('#miejsce').innerText.includes('WASM')");
  await klik('Start');
  await klik('▶ Zobacz prezentację');
  const lista=['morning','studio','body','vision','lustro','oddech','run','replay','race','ultra','coach','brain','glos','robot','klub','live','diagnostyka'];
  for(const id of lista) {
    await czekaj("!document.querySelector('#trasa').hidden");
    assert.ok(await odczyt("document.querySelector('#numer').textContent.startsWith('DEMO   "+(lista.indexOf(id)+1)+" /')"));
    if(id==='robot'||id==='run') await new Promise(ok=>setTimeout(ok,1600));
    await foto(id);
    if(process.env.BM_AUTOMAT==='1') {
      const nr=lista.indexOf(id)+1;
      await czekaj("document.querySelector('#trasa').hidden || !document.querySelector('#numer').textContent.startsWith('DEMO   "+nr+" /')");
    } else await klik('Dalej ›');
  }
  await czekaj("!!document.querySelector('.kafelki')");
  await klik('Ustawienia');
  await foto('panel');
  await klik('Lustro');
  await klik('Uruchom bez kamery');
  await czekaj("document.querySelector('#miejsce .wynik').textContent==='0 / 5'");
  await klik('+ Powtórzenie');
  for(const [w,h] of [[1080,1920],[2160,3840]]) {
    await rozmiar(w,h);
    await foto('mirror-'+w);
    for(const wariant of ['liczba','bok']) {
      await odczyt("document.body.dataset.uklad='"+wariant+"'");
      await foto('mirror-'+wariant+'-'+w);
      assert.ok(await odczyt("document.querySelector('#miejsce .rzad').getBoundingClientRect().bottom<=innerHeight"));
    }
    await odczyt("document.body.dataset.uklad='scena'");
    assert.ok(await odczyt("(()=>{const a=document.querySelector('#miejsce .wynik').getBoundingClientRect();return a.height>0 && a.top>0 && a.bottom<document.querySelector('#miejsce .rzad').getBoundingClientRect().top})()"));
    assert.ok(await odczyt("document.querySelector('#miejsce .rzad').getBoundingClientRect().bottom<=innerHeight"));
    assert.equal(await odczyt("document.querySelector('#miejsce .wynik').textContent"),'1 / 5');
  }
  await klik('Pauza');
  await klik('Wznów');
  await klik('■ Stop');
  await klik('Wróć do recepcji');
  await rozmiar(1366,768);
  await klik('▶ Zobacz prezentację');
  await klik('■ Stop');
  await czekaj("document.querySelector('#trasa').hidden && !!document.querySelector('.kafelki')");
  assert.equal(bledy,0);
  assert.equal(siec,0);
  console.log('Chromium offline OK');
  // Sztuczny obraz i punkty. Ani przeglądarka, ani test nie otwierają urządzenia.
  const serwer=require('./serwer.cjs').serwer();
  await new Promise(ok=>serwer.listen(0,'127.0.0.1',ok));
  try {
    await wyslij('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
    await wyslij('Page.addScriptToEvaluateOnNewDocument',{source:'('+atrapy.toString()+')()'});
    await rozmiar(1080,1920);
    await wyslij('Page.navigate',{url:'http://127.0.0.1:'+serwer.address().port+'/czeslaw-next.html?wagi=lokalne'});
    await czekaj("window.proba && !!document.querySelector('.kafelki')");
    await klik('Lustro');
    await klik('Włącz kamerę');
    await klik('Szkielet');
    await czekaj("document.querySelector('#miejsce .wynik')?.textContent==='0 / 5'");
    await czekaj('window.proba.wyniki>3 && document.querySelector(".kadr canvas").width===640');
    await czekaj("document.querySelector('.status-kadru').textContent==='Sylwetka w kadrze'");
    await foto('mirror-symulacja');
    await odczyt('window.proba.zaslon=true');
    await czekaj("document.querySelector('.status-kadru').textContent==='Pokaż całą sylwetkę'");
    await odczyt('window.proba.zaslon=false');
    assert.equal(await odczyt("document.querySelector('#miejsce .wynik').textContent"),'0 / 5');
    await klik('■ Stop');
    await czekaj("window.proba.tor.readyState==='ended' && window.proba.watki===0");
    assert.equal(bledy,0);
    await klik('Wróć do recepcji');
    await odczyt("window.proba.odmowa=true");
    await klik('Lustro');
    await klik('Włącz kamerę');
    await czekaj("document.querySelector('#dymek').textContent.includes('niedostępny')");
    assert.equal(await odczyt('window.proba.watki'),0);
    await klik('Uruchom bez kamery');
    await klik('■ Stop');
    await klik('Wróć do recepcji');
    await wyslij('Page.addScriptToEvaluateOnNewDocument',{source:"Object.defineProperty(navigator,'deviceMemory',{value:2});Object.defineProperty(navigator,'userAgent',{value:'CrOS'});Object.defineProperty(window,'speechSynthesis',{value:undefined});"});
    await wyslij('Page.navigate',{url:url+'?diag=1'});
    await czekaj("!!document.querySelector('.kafelki')");
    await klik('Ustawienia');
    assert.equal(await odczyt("document.querySelector('#miejsce input').checked"),true);
    assert.ok(await odczyt("document.body.innerText.includes('Brak lokalnego głosu')"));
    await odczyt("document.querySelector('.wiecej summary').click()");
    await klik('Diagnostyka');
    await czekaj("document.body.innerText.includes('ChromeOS')");
    assert.equal(bledy,0);
    console.log('Nakładka, odmowa i emulacja interfejsów OK');
  } finally {
    serwer.close();
  }

}
async function strefy() {
  const {centrala}=await import('../strefy/centrala.mjs');
  const {serwer}=await import('../strefy/serwer.mjs');
  const s=centrala();
  const model=process.env.BM_MODEL==='1';
  const http=serwer(s,{vision:model});
  await new Promise(ok=>http.listen(0,'127.0.0.1',ok));
  const ekran={};
  const zegar=setInterval(s.kontrola,500);
  const czekajMs=t=>new Promise(ok=>setTimeout(ok,t));
  async function dodaj(rola) {
    sesja=undefined;
    const {targetId}=await wyslij('Target.createTarget',{url:'about:blank',newWindow:true,width:1000,height:760});
    sesja=ekran[rola]=(await wyslij('Target.attachToTarget',{targetId,flatten:true})).sessionId;
    await wyslij('Page.enable');
    await wyslij('Runtime.enable');
    if(rola==='Mirror') {
      await wyslij('Page.addScriptToEvaluateOnNewDocument',{source:'('+atrapy.toString()+')(true)'});
      await wyslij('Emulation.setDeviceMetricsOverride',{width:1080,height:1920,mobile:false,deviceScaleFactor:1});
    }
    await wyslij('Page.navigate',{url:'http://127.0.0.1:'+http.address().port+'/ekrany'+(model?'?wagi=lokalne':'')});
    await czekaj("!!document.querySelector('#miejsce input')");
    await odczyt("document.querySelector('#miejsce select').value='"+rola+"';document.querySelector('#miejsce input').value='"+s.kod(rola)+"';true");
    await klik('Połącz');
    await czekaj("!document.querySelector('#miejsce input[type=password]')");
    console.log(rola,await odczyt('[document.hidden,document.querySelector("h1").textContent]'));
  }
  async function zdjecie(r) {
    if(process.env.BM_WIDOKI!=='1') return;
    sesja=ekran[r];
    await czekajMs(480);
    const obraz=await wyslij('Page.captureScreenshot',{format:'jpeg',quality:86});
    fs.writeFileSync(path.join(__dirname,'widoki','studio-'+r+'.jpg'),Buffer.from(obraz.data,'base64'));
  }
  async function pomiar() {
    sesja=ekran.Mirror;
    for(let i=0;i<55 && !await odczyt('window.proba.czasy.length>=3');i++) await czekajMs(1000);
    const przed=await odczyt("JSON.parse(document.querySelector('#diag pre').textContent||'{}')");
    console.log('Przed pomiarem',przed);
    assert.ok(przed.n>0);
    await odczyt('window.proba.czasy=[]');
    const t=performance.now();
    await czekajMs(20000);
    const a=await odczyt('window.proba.czasy.slice()');
    const ms=performance.now()-t;
    a.sort((x,y)=>x-y);
    const po=await odczyt("JSON.parse(document.querySelector('#diag pre').textContent||'{}')");
    console.log('próba',Object.keys(ekran).length,{n:a.length,ms,fps:a.length*1000/ms,
      p50:a[Math.ceil(.50*a.length)-1],p95:a[Math.ceil(.95*a.length)-1],
      odrzucone:po.odrzucone-przed.odrzucone,backend:po.backend});
    assert.ok(a.length);
  }
  try {
    await dodaj('Mirror');
    await dodaj('Control');
    await zdjecie('Control');
    await klik('Rozpocznij');
    sesja=ekran.Mirror;
    await czekaj("document.querySelector('#miejsce .wynik')?.textContent==='0 / 5'");
    if(model) {
      assert.ok(await odczyt('!!window.proba'));
      await odczyt("document.querySelector('#miejsce details').open=true");
      await klik('Włącz kamerę');
      await pomiar();
    }
    await zdjecie('Mirror');
    await dodaj('Reception');
    await zdjecie('Reception');
    await dodaj('Robot');
    await zdjecie('Robot');
    await dodaj('OBS');
    await zdjecie('OBS');
    if(model) await pomiar();
    sesja=ekran.Control;
    await klik('+ Powtórzenie');
    sesja=ekran.Mirror;
    await czekaj("document.querySelector('#miejsce .wynik')?.textContent==='1 / 5'");
    await klik('Pauza');
    sesja=ekran.Control;
    await czekaj("document.querySelector('#miejsce .wynik')?.textContent==='Pauza'");
    await klik('Wznów');
    await klik('■ Stop');
    await czekaj("document.querySelector('h1').textContent==='Prowadź sesję'");
    await klik('Spokojny oddech');
    sesja=ekran.Mirror;
    await czekaj("document.querySelector('h1').textContent==='Oddech'");
    await wyslij('Network.enable');
    await wyslij('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
    await czekajMs(5500);
    await wyslij('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
    await czekaj("document.querySelector('h1').textContent==='Gotowe do treningu'");
    assert.equal(bledy,0);
    console.log('Pięć ekranów i powrót po utracie sieci OK');
  } finally {
    clearInterval(zegar);
    http.close();
  }
}
async function porownaj() {
  const http=require('../lab/serwer.cjs').serwer();
  await new Promise(ok=>http.listen(0,'127.0.0.1',ok));
  try {
    const dane=await wyslij('SystemInfo.getInfo');
    const material=dane.gpu.devices.map(x=>[x.vendorString,x.deviceString].join(' ')).join(' ');
    console.log('Grafika programowa zgłoszona przez Chromium',/swiftshader|llvmpipe|basic render/i.test(material));
    const cpu=['movenet/wasm','media/CPU','onnx/wasm'];
    if(dlugi && process.env.BM_OKNA==='3') {
      for(const koncowka of ['','?obs=1']) {
        await wyslij('Target.createTarget',{url:url+koncowka,newWindow:true});
      }
    }
    const lista=dlugi?['media/CPU&minuty='+minuty]:process.env.BM_POWTORZ==='1'?[...cpu.slice().reverse(),...cpu]:
      [...cpu,'movenet/webgl','media/GPU','onnx/webgpu'];
    for(const tryb of lista) {
      sesja=undefined;
      const {targetId}=await wyslij('Target.createTarget',{url:'about:blank'});
      sesja=(await wyslij('Target.attachToTarget',{targetId,flatten:true})).sessionId;
      try {
        await wyslij('Page.enable');
        await wyslij('Performance.enable');
        await wyslij('Page.navigate',{url:'http://127.0.0.1:'+http.address().port+'/?silnik='+tryb});
        for(let i=0;i<80+(dlugi?minuty*120:0);i++) {
          await new Promise(ok=>setTimeout(ok,500));
          if(await odczyt('!!globalThis.wynik')) break;
        }
        const w=await odczyt('globalThis.wynik')||{tryb,blad:'limit'};
        const {metrics}=await wyslij('Performance.getMetrics');
        for(const m of metrics) if(['TaskDuration','JSHeapUsedSize'].includes(m.name)) w[m.name]=m.value;
        console.log(JSON.stringify(w));
        if(dlugi && !require('./lacze.cjs').pelnyPomiar(w,minuty)) throw Error('Niepełny pomiar modelu.');
      } finally {
        sesja=undefined;
        await wyslij('Target.closeTarget',{targetId});
      }
    }
  } finally {http.close();}
}
(process.env.BM_LAB==='1'?porownaj():process.env.BM_STREFY==='1'?strefy():testuj()).catch(e=>{process.exitCode=1;console.error(e.message);}).finally(async()=>{
  sesja=undefined;
  await wyslij('Browser.close').catch(()=>{process.exitCode=1;proces.kill();});
});
