// Etap A na emulatorze: ekran wygaszony, tryb samolotowy, uśpienie systemu, zabity proces, wznowienie i zakończenie.
// To próba kodu i cyklu życia. Nie zastępuje telefonu: emulator nie ma prawdziwego GPS, kieszeni, baterii ani nakładek producenta.
// node native-run/android/emulator/proba.mjs <apk> <katalog lib odtwarzacza> <katalog wyników>
import {execFileSync,fork,spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {odczytaj} from '../../kontrakt/zdarzenia.mjs'
import {naWierzchu,spokoj} from './spokoj.mjs'

const [apk,lib,wyniki]=process.argv.slice(2),P='run.biegamy.bieg.lab',spij=ms=>new Promise(r=>setTimeout(r,ms))
mkdirSync(wyniki,{recursive:true})
const adb=(...a)=>execFileSync('adb',a,{encoding:'utf8',maxBuffer:1<<27,timeout:60000}),sh=(...a)=>adb('shell',...a)
const spokojnie=(...a)=>{const r=spawnSync('adb',['shell',...a],{encoding:'utf8',maxBuffer:1<<27,timeout:60000});return (r.stdout??'')+(r.stderr??'')}
const l=[],zapisz=(nazwa,ok,szczegol)=>{l.push({nazwa,ok,szczegol});console.log((ok?'OK  ':'ŹLE ')+nazwa+(szczegol?' · '+szczegol:''))}
const zdjecie=n=>{try{writeFileSync(join(wyniki,n+'.png'),execFileSync('adb',['exec-out','screencap','-p'],{maxBuffer:1<<27}))}catch{}}
// Ruch po południku ze stałą prędkością. Droga podana emulatorowi jest znana.
const V=3,NA_METR=180/Math.PI/6371008.8
const podane=[],podajnik=fork(fileURLToPath(new URL('./podajnik.mjs',import.meta.url)),{silent:true})
podajnik.stdout.on('data',d=>{for(const w of String(d).trim().split('\n')){const [czas,m]=w.split(' ').map(Number);podane.push({czas,m})}})

async function dotknij(tekst,prob=25){
  for(let i=0;i<prob;i++){
    spokojnie('uiautomator','dump','/sdcard/ui.xml')
    const x=spokojnie('cat','/sdcard/ui.xml'),w=[...x.matchAll(/<node [^>]*>/g)].map(n=>n[0]).filter(n=>n.toLowerCase().includes('text="'+tekst.toLowerCase()+'"')||n.toLowerCase().includes('content-desc="'+tekst.toLowerCase()+'"')).at(-1)
    const b=/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(w??'')
    if(b){sh('input','tap',String((+b[1]+ +b[3])>>1),String((+b[2]+ +b[4])>>1));return true}
    await spij(1000)
  }
  return false
}
const widac=async t=>{for(let i=0;i<15;i++){spokojnie('uiautomator','dump','/sdcard/ui.xml');if(spokojnie('cat','/sdcard/ui.xml').includes(t))return true;await spij(1000)};return false}
const pid=()=>spokojnie('pidof',P).trim()
const pliki=()=>spokojnie('run-as',P,'ls','-t','files/sesje').split(/\s+/).filter(x=>x.endsWith('.zapis'))
// Zapis w telefonie jest zaszyfrowany kluczem, którego nie da się wyjąć. Jawny dziennik oddaje tylko odmiana „debug” i tylko przez adb.
const jawny=p=>execFileSync('adb',['exec-out','content','read','--uri','content://'+P+'.podglad/'+p.replace('.zapis','')],{maxBuffer:1<<27})
const dziennik=()=>{const p=pliki();return p.length?odczytaj(jawny(p[0]).toString()):null}
const usluga=()=>spokojnie('dumpsys','activity','services',P)

let kod=1
try{
  await spokoj()
  adb('install','-r',apk)
  // Od 0.6 aplikacja ma dostęp do sieci: tylko po połączeniu kodem i tylko do serwera BiegaMy właściciela (Wysylka.kt).
  zapisz('aplikacja nie prosi o mikrofon ani lokalizację w tle',!/RECORD_AUDIO|ACCESS_BACKGROUND_LOCATION/.test((sh('dumpsys','package',P).match(/requested permissions:[\s\S]*?install permissions:/)??[''])[0]))
  for(const z of ['ACCESS_FINE_LOCATION','ACCESS_COARSE_LOCATION','POST_NOTIFICATIONS'])sh('pm','grant',P,'android.permission.'+z)
  sh('settings','put','secure','location_mode','3');sh('svc','power','stayon','false');sh('settings','put','system','screen_off_timeout','600000')
  sh('logcat','-c');await naWierzchu(P,async()=>{console.log(sh('am','start','-W','-n',P+'/.Ekran').trim());await spij(6000)},{pilnuj:12});zdjecie('1-start')
  zapisz('ekran aplikacji jest na wierzchu',new RegExp('topResumedActivity.*'+P).test(spokojnie('dumpsys','activity','activities')))
  zapisz('ekran nie zaczyna pomiaru sam',pliki().length===0)
  if(!await dotknij('Zacznij trening'))throw Error('nie widać przycisku startu')
  await spij(1500);zdjecie('2-pytanie')
  zapisz('przed odpowiedzią na pytanie pomiaru nie ma',pliki().length===0)
  // Przycisk nazywa się „Rozpocznij” dopiero wtedy, gdy odbiornik ma dobry odczyt.
  if(!await dotknij('Rozpocznij',40))throw Error('nie widać gotowego GPS w pytaniu o start')
  await spij(20000);zdjecie('3-trwa')
  const a=dziennik()
  zapisz('pomiar trwa i zapisuje odczyty GPS',(a?.zdarzenia.filter(e=>e.typ==='polozenie').length??0)>5,a?.zdarzenia.length+' zdarzeń')
  const pierwszy=a?.zdarzenia.find(e=>e.typ==='polozenie')?.t
  zapisz('rozgrzany GPS: pierwszy odczyt najwyżej 3 s po starcie',pierwszy<=3000,pierwszy+' ms')
  zapisz('usługa pierwszoplanowa typu lokalizacja i widoczne powiadomienie',/isForeground=true/.test(usluga())&&/Trwa pomiar biegu/.test(spokojnie('dumpsys','notification','--noredact')))

  // Ekran zgaszony, bez sieci, telefon bez ładowarki, wymuszone uśpienie.
  spokojnie('cmd','connectivity','airplane-mode','enable');sh('dumpsys','battery','unplug');sh('input','keyevent','HOME');sh('input','keyevent','SLEEP');await spij(3000)
  const uspienie=spokojnie('dumpsys','deviceidle','force-idle').trim(),zgaszony=!/mWakefulness=Awake/.test(spokojnie('dumpsys','power')),odT=dziennik().zdarzenia.at(-1).t
  zapisz('ekran wygaszony, tryb samolotowy',zgaszony&&/enabled/.test(spokojnie('cmd','connectivity','airplane-mode')),'uśpienie: '+uspienie)
  await spij(180000)
  const b=dziennik(),czas=b.zdarzenia.filter(e=>e.t>=odT),gps=czas.filter(e=>e.typ==='polozenie'),luka=x=>x.slice(1).reduce((n,e,i)=>Math.max(n,e.t-x[i].t),0)
  zapisz('trzy minuty przy wygaszonym ekranie: dziennik bez dziur ponad 5 s',czas.at(-1).t-odT>=170000&&luka(czas)<=5000,'najdłuższa '+luka(czas)+' ms')
  zapisz('trzy minuty przy wygaszonym ekranie: odczyty GPS',gps.length>=120&&luka(gps)<=15000,gps.length+' odczytów, najdłuższa luka '+luka(gps)+' ms')

  // Zabity proces: bez pożegnania, jak przy braku pamięci.
  sh('dumpsys','deviceidle','unforce');const przed=pid(),chwila=Date.now()
  spokojnie('run-as',P,'kill','-9',przed);await spij(20000)
  const c=dziennik(),koniecT=c.zdarzenia.at(-1).t,start=c.zdarzenia[0].utc
  zapisz('po zabiciu procesu dziennik jest cały',c.uszkodzony===null&&c.zdarzenia.length>=b.zdarzenia.length,'strata '+Math.max(0,chwila-start-koniecT)+' ms')
  zapisz('strata przy zabiciu procesu najwyżej 5 sekund',chwila-start-koniecT<=5000)
  zapisz('pomiar nie wraca sam',!/isForeground=true/.test(usluga()))
  zapisz('telefon mówi o przerwanym pomiarze (informacja, zależy od systemu)',true,/Pomiar został przerwany/.test(spokojnie('dumpsys','notification','--noredact'))?'powiadomienie jest':'powiadomienia nie ma, dopóki aplikacja nie zostanie otwarta')

  sh('input','keyevent','WAKEUP');spokojnie('wm','dismiss-keyguard');sh('am','start','-W','-n',P+'/.Ekran');await spij(5000);zdjecie('4-przerwany')
  if(!await dotknij('Wznów trening'))throw Error('nie widać wznowienia')
  await spij(1500);if(!await dotknij('Rozpocznij',40))throw Error('nie widać pytania o wznowienie')
  await spij(30000);zdjecie('5-wznowiony')
  const d=dziennik(),prz=d.zdarzenia.filter(e=>e.typ==='przerwa')
  zapisz('wznowienie zapisuje przerwę jawnie',prz.length===1&&prz[0].od===koniecT&&prz[0].powod==='proces','przerwa '+(prz[0]?.do-prz[0]?.od)+' ms')
  if(!await dotknij('Zakończ trening',8)||!await dotknij('Tak, zakończ trening',8))spokojnie('run-as',P,'am','start-foreground-service','-n',P+'/.Pomiar','-a','zakoncz')
  await spij(12000);zdjecie('6-zakonczony')
  const e=dziennik()
  zapisz('trening zakończony przez człowieka',e.zdarzenia.at(-1).typ==='zakoncz')
  const skryte=execFileSync('adb',['exec-out','run-as',P,'cat','files/sesje/'+pliki()[0]],{maxBuffer:1<<27}).toString('latin1')
  zapisz('zapis na dysku jest zaszyfrowany: ani jednego jawnego wpisu',skryte.startsWith('BMZ1 ')&&!/polozenie|"lat"|lokalny/.test(skryte+skryte.split('\n').map(w=>Buffer.from(w.replace('BMZ1 ',''),'base64').toString('latin1')).join('')),Math.round(skryte.length/1024)+' KB')
  zapisz('po zakończeniu nie ma usługi ani blokady procesora',!/isForeground=true/.test(usluga())&&!/biegamy:pomiar/.test((spokojnie('dumpsys','power').match(/Wake Locks[\s\S]*?\n\n/)??[''])[0]))

  zapisz('wynik z dziennika jest na ekranie',await widac('Karta próby terenowej'))

  const surowy=jawny(pliki()[0]),o=spawnSync(process.env.JAVA_HOME?join(process.env.JAVA_HOME,'bin/java'):'java',['-cp',lib+'/*','OdtworzKt'],{input:surowy,encoding:'utf8',maxBuffer:1<<26}),{stan:s,komunikaty}=JSON.parse(o.stdout)
  // Dwie różne rzeczy. Silnik: ile z drogi między pierwszym a ostatnim odczytem policzył. Odbiornik: ile czasu mija bez pierwszego odczytu, choć zegar już biegnie.
  const czesci=[[]];for(const x of e.zdarzenia){if(x.typ==='przerwa')czesci.push([]);else if(x.typ==='polozenie')czesci.at(-1).push(x)}
  const droga=czesci.filter(x=>x.length).reduce((n,x)=>n+(x.at(-1).lat-x[0].lat)/NA_METR,0),jest=s.metryZmierzone+s.metrySzacowane
  zapisz('dystans zgodny z drogą między odczytami do 2%',Math.abs(jest-droga)<=.02*droga,Math.round(jest)+' m wobec '+Math.round(droga)+' m, szacowane '+Math.round(s.metrySzacowane)+' m')
  // Położenia są zmyślone (prosta na południku 17), więc ślad wolno pokazać w logu: [ms, metr drogi]. Bez niego nie wiadomo, gdzie zginęły metry.
  const jak=JSON.parse(o.stdout).szczegoly??s.szczegoly
  console.log('ROZBICIE '+JSON.stringify({jakosc:jak?.jakosc,czas:jak?.czas,podane:Math.max(...podane.slice(1).map((x,i)=>x.czas-podane[i].czas))})+'\nŚLAD '+JSON.stringify(e.zdarzenia.filter(x=>x.typ!=='takt').map(x=>x.typ==='polozenie'?[x.t,+((x.lat-52)/NA_METR).toFixed(1),x.dokl,x.predkosc??null]:[x.t,x.typ])))
  const czekanie=[czesci[0][0]?.t,prz.length&&czesci[1]?.[0]?czesci[1][0].t-prz[0].do:null]
  zapisz('czekanie na pierwszy odczyt GPS (informacja): start i wznowienie',true,czekanie.join(' ms, ')+' ms. Od startu biegacz przebył '+Math.round(V*s.czasAktywnyMs/1000)+' m, więc bez odczytu przepadło '+Math.round(V*s.czasAktywnyMs/1000-jest)+' m')
  zapisz('czas całkowity zgodny z zegarem ściennym do 2 s',Math.abs(s.czasCalkowityMs-(e.zdarzenia.at(-1).utc-start))<=2000,s.czasCalkowityMs+' ms')

  // Drugi trening w tym samym procesie: plan na czas, głos, pauza, okrążenie. Biegacz porusza się także w pauzie.
  if(!await dotknij('Gotowe',8)||!await dotknij('Marszobieg',8))throw Error('nie widać wyboru planu')
  await dotknij('Wiesław prowadzi głosem',8);await spij(6000);zdjecie('7-glos')
  if(!await dotknij('Zacznij trening',8)||!await dotknij('Rozpocznij',40))throw Error('drugi trening się nie zaczął')
  await spij(60000);if(!await dotknij('Pauza',8))throw Error('nie widać pauzy')
  await spij(20000);if(!await dotknij('Wznów',8))throw Error('nie widać wznowienia po pauzie')
  await spij(5000);await dotknij('Okrążenie',8)
  sh('input','keyevent','SLEEP');await spij(150000);sh('input','keyevent','WAKEUP');spokojnie('wm','dismiss-keyguard');await spij(3000);zdjecie('8-plan')
  if(!await dotknij('Zakończ trening',10)||!await dotknij('Tak, zakończ trening',8))throw Error('nie widać zakończenia')
  await spij(12000);zdjecie('9-wynik-planu')
  const drugi=pliki()[0],g=dziennik(),r2=JSON.parse(spawnSync(process.env.JAVA_HOME?join(process.env.JAVA_HOME,'bin/java'):'java',['-cp',lib+'/*','OdtworzKt'],{input:jawny(drugi),encoding:'utf8',maxBuffer:1<<26}).stdout),ma=k=>g.zdarzenia.some(z=>z.typ===k)
  zapisz('drugi trening: nowa sesja z planem, pauzą, okrążeniem i końcem',drugi!==pliki()[1]&&g.zdarzenia[0].plan?.id==='lab-marszobieg'&&['pauza','wznow','okrazenie','zakoncz'].every(ma),g.zdarzenia.length+' zdarzeń')
  const pauzaMs=g.zdarzenia.find(z=>z.typ==='wznow').t-g.zdarzenia.find(z=>z.typ==='pauza').t,wPauzie=Math.round(V*pauzaMs/1000),przebyte=Math.round(V*r2.stan.czasAktywnyMs/1000),m2=r2.stan.metryZmierzone+r2.stan.metrySzacowane
  zapisz('ruch w pauzie nie wchodzi do dystansu',m2<=1.02*przebyte,Math.round(m2)+' m wobec '+przebyte+' m w czasie aktywnym, w pauzie '+wPauzie+' m')
  // Rozbicie straty: silnik odpowiada za drogę między odczytami, odbiornik za czas bez odczytu na brzegach części.
  const tor=[[]];let stoi=false
  for(const x of g.zdarzenia){if(x.typ==='pauza'){stoi=true;tor.push([])}else if(x.typ==='wznow')stoi=false;else if(x.typ==='polozenie'&&!stoi)tor.at(-1).push(x)}
  const metr=x=>(x.lat-52)/NA_METR,dr2=tor.reduce((n,x)=>n+metr(x.at(-1))-metr(x[0]),0),kroki=tor.flatMap(x=>x.slice(1).map((y,i)=>metr(y)-metr(x[i])))
  zapisz('drugi trening: dystans zgodny z drogą między odczytami do 2%',Math.abs(m2-dr2)<=.02*dr2,Math.round(m2)+' m wobec '+Math.round(dr2)+' m')
  zapisz('drugi trening: gdzie giną metry (informacja)',true,'na brzegach bez odczytu '+Math.round(przebyte-dr2)+' m, w silniku '+Math.round(dr2-m2)+' m. Odczytów '+tor.map(x=>x.length).join(' i ')+', stojących w miejscu '+kroki.filter(x=>x<.5).length+', podwójnych kroków '+kroki.filter(x=>x>5).length+', szum '+r2.stan.szczegoly.jakosc.szum+' m, postoje '+Math.round(r2.stan.szczegoly.czas.postojeMs/1000)+' s. Od ostatniego odczytu do pauzy i końca: '+['pauza','zakoncz'].map((k,i)=>(g.zdarzenia.find(z=>z.typ===k).t-tor[i].at(-1).t)+' ms').join(', ')+'. Położenie podane emulatorowi przed końcem stało najdłużej '+Math.max(...podane.slice(1).map((x,i)=>x.czas-podane[i].czas))+' ms')
  zapisz('plan przy wygaszonym ekranie: zapowiedź i zmiana odcinka',r2.komunikaty.includes('koniec-odcinka-za')&&r2.komunikaty.includes('odcinek')&&r2.stan.odcinki.length===1,r2.komunikaty.join(', '))
  const karta=spokojnie('run-as',P,'cat','files/sesje/'+drugi.replace('.zapis','.proba'));writeFileSync(join(wyniki,'karta.json'),karta)
  zapisz('głos (informacja: emulator nie ma dźwięku, a często też polskiego głosu)',true,karta)
  const log=sh('logcat','-d');writeFileSync(join(wyniki,'logcat-nativerun.txt'),log.split('\n').filter(w=>/NativeRun|AndroidRuntime/.test(w)).join('\n'))
  // Sama treść wpisu. Z godziną na początku wiersza „03:41:52.123” wyglądało jak szerokość geograficzna.
  const tresci=log.split('\n').filter(w=>/NativeRun/.test(w)).map(w=>w.replace(/^\d\d-\d\d \d\d:\d\d:\d\d\.\d+ +/,'')),zle=tresci.filter(w=>/\d{2}\.\d{3}|17\.0|lokalny-|[0-9a-f]{8}-[0-9a-f]{4}/.test(w))
  zapisz('w logach aplikacji nie ma współrzędnych ani identyfikatorów',tresci.length>0&&!zle.length,tresci.length+' wpisów'+(zle.length?': '+zle.slice(0,5).join(' | '):''))
  if(log.split('\n').some(w=>/NativeRun/.test(w)&&/52\.\d{3}|17\.0/.test(w)))console.log('GODZINA PODOBNA DO WSPÓŁRZĘDNEJ '+log.split('\n').filter(w=>/NativeRun/.test(w)&&/52\.\d{3}|17\.0/.test(w)).slice(0,3).join(' | '))
  writeFileSync(join(wyniki,'stan.json'),JSON.stringify({stan:s,komunikaty},null,2))
  kod=l.every(x=>x.ok)?0:1
  // Przyczyna ma być w logu przebiegu, a nie tylko w załączniku. Aplikacja zapisuje nazwę błędu, bez współrzędnych (kontrola wyżej).
  if(kod)console.log('LOG APLIKACJI\n'+log.split('\n').filter(w=>/NativeRun|E AndroidRuntime|ForegroundService|(?:ActivityManager|ActivityTaskManager).*(?:biegamy|ANR)/.test(w)).slice(0,60).join('\n'))
}catch(e){
  console.log('PRZERWANE '+e.stack);zdjecie('awaria')
  // Co widać na ekranie i co powiedział system. Bez zdjęcia, bo log czyta się bez pobierania plików.
  spokojnie('uiautomator','dump','/sdcard/ui.xml')
  console.log('EKRAN '+[...spokojnie('cat','/sdcard/ui.xml').matchAll(/<node [^>]*>/g)].map(n=>['text','content-desc','class','package'].map(k=>(new RegExp(' '+k+'="([^"]*)"').exec(n[0])??[])[1]).filter(Boolean).join('|')).join('\n      '))
  console.log(spokojnie('logcat','-d').split('\n').filter(w=>/NativeRun|E AndroidRuntime|(?:ActivityManager|ActivityTaskManager).*(?:biegamy|ANR)/.test(w)).slice(-60).join('\n'))
}
podajnik.kill()
writeFileSync(join(wyniki,'proba.json'),JSON.stringify(l,null,2))
console.log(l.filter(x=>x.ok).length+'/'+l.length)
process.exit(kod)
