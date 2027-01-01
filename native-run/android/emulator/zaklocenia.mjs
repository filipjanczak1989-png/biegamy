// Zakłócenia w trakcie biegu: rozmowa telefoniczna, słaba bateria z oszczędzaniem, wygaszony ekran i uśpienie systemu, inne aplikacje, restart Usług Google Play,
// internet, który znika i wraca, oraz wielokrotne otwieranie ekranu. Po każdym porównujemy ekran ze stanem rejestratora i sprawdzamy, czy w zapisie nie ma dziury.
// Emulator, nie telefon: rozmowa idzie przez sztuczny modem, a GPS z podajnika. Nakładki Samsunga i prawdziwej baterii to nie zastąpi.
// node native-run/android/emulator/zaklocenia.mjs <apk> <katalog lib odtwarzacza> <katalog wyników>
import {execFileSync,fork,spawnSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {odczytaj} from '../../kontrakt/zdarzenia.mjs'
import {naWierzchu,spokoj,trwaNaObrazie,zObrazu} from './spokoj.mjs'
const [apk,,wyniki]=process.argv.slice(2),P='run.biegamy.bieg.lab',spij=ms=>new Promise(r=>setTimeout(r,ms))
mkdirSync(wyniki,{recursive:true})
const adb=(...a)=>{const r=spawnSync('adb',a,{encoding:'utf8',maxBuffer:1<<27,timeout:90000});return (r.stdout??'')+(r.stderr??'')},sh=(...a)=>adb('shell',...a)
const l=[],zapisz=(nazwa,ok,szczegol='')=>{l.push({nazwa,ok:!!ok,szczegol});console.log((ok?'OK  ':'ŹLE ')+nazwa+(szczegol?' · '+szczegol:''))},uwaga=t=>{l.push({nazwa:t,informacja:true});console.log('INFORMACJA: '+t)}
const zdjecie=n=>{try{writeFileSync(join(wyniki,'z-'+n+'.png'),execFileSync('adb',['exec-out','screencap','-p'],{maxBuffer:1<<27}))}catch{}}
const podajnik=fork(fileURLToPath(new URL('./podajnik.mjs',import.meta.url)),{silent:true});podajnik.stdout.resume()
const pole=(n,k)=>new RegExp(' '+k+'="([^"]*)"').exec(n)?.[1]??''
// null: system nie oddał zrzutu. To co innego niż zrzut, w którym czegoś nie ma.
const wezly=()=>{sh('rm','-f','/sdcard/ui.xml');const r=sh('uiautomator','dump','/sdcard/ui.xml');return /dumped to/.test(r)?sh('cat','/sdcard/ui.xml').match(/<node [^>]*>/g)??[]:null}
const tekst=()=>wezly()?.flatMap(n=>[pole(n,'text'),pole(n,'content-desc')]).filter(Boolean).join('\n')??null
async function dotknij(wzor,prob=20){for(let i=0;i<prob;i++){const n=(wezly()??[]).filter(n=>wzor.test(pole(n,'text'))||wzor.test(pole(n,'content-desc'))).at(-1),b=/\[(\d+),(\d+)\]\[(\d+),(\d+)\]/.exec(n?pole(n,'bounds'):'');if(b){sh('input','tap',String((+b[1]+ +b[3])/2|0),String((+b[2]+ +b[4])/2|0));await spij(1200);return true}await spij(700)}throw Error('nie widać '+wzor)}
// Dowód przy porażce, czytelny z samego dziennika przebiegu: co widać na ekranie (mały obraz), kto ma ekran, jakie procesy żyją i co mówi WebView.
function dowod(nazwa){
  zdjecie(nazwa);const p=join(wyniki,'z-'+nazwa+'.png'),m=spawnSync('python3',['-I','-c',"import sys,io,base64;from PIL import Image;i=Image.open(sys.argv[1]).convert('L');k=len(set(i.resize((90,200)).getdata()));i=i.resize((216,480));b=io.BytesIO();i.save(b,'JPEG',quality=35);print('odcieni',k,'OBRAZ',base64.b64encode(b.getvalue()).decode())",p],{encoding:'utf8'})
  console.log('   DOWÓD '+nazwa+': '+(m.stdout||m.stderr).trim())
  console.log('   procesy: '+sh('ps','-A','-o','PID,ETIME,NAME').split('\n').filter(w=>/biegamy|webview|sandboxed/i.test(w)).map(w=>w.trim().replace(/\s+/g,' ')).join(' · '))
  console.log('   okna: '+(sh('dumpsys','activity','activities').match(/ResumedActivity.*/g)??[]).join(' · '))
  console.log('   log:\n'+adb('logcat','-d','-t','400').split('\n').filter(w=>/NativeRun|chromium|cr_|WebView|Killing.*biegamy|ANR|Displayed.*biegamy/.test(w)).slice(-25).map(w=>'     '+w.slice(0,220)).join('\n'))
}
const otworz=()=>naWierzchu(P,async()=>{for(let i=0;i<3;i++)if(/Status: ok/.test(sh('am','start','-W','-n',P+'/.Ekran')))break})
const plik=()=>sh('run-as',P,'ls','-t','files/sesje').split(/\s+/).find(x=>x.endsWith('.zapis')),dziennik=()=>odczytaj(execFileSync('adb',['exec-out','content','read','--uri','content://'+P+'.podglad/'+plik().replace('.zapis','')],{maxBuffer:1<<27}).toString()).zdarzenia
const trwa=()=>/isForeground=true/.test(sh('dumpsys','activity','services',P)),puls=()=>{for(let i=0;i<5;i++)try{return JSON.parse(sh('run-as',P,'cat','files/puls.json'))}catch{}return null}
let zObrazow=0
const sek=t=>{const m=/(?:^|\n)(?:(\d+):)?(\d{1,2}):(\d\d)\nCzas aktywny/.exec(t??'');return m?(+(m[1]??0))*3600+ +m[2]*60+ +m[3]:null}
// Ekran i rejestrator obok siebie: oba mówią, że trening trwa, a czas różni się najwyżej o kilka sekund, które zajmuje sam odczyt.
async function zgodny(opis,limitS=25){
  const od=Date.now();let t=null,bezZrzutu=0
  for(;;){t=tekst();if(t===null)bezZrzutu++;else if(/Zakończ trening/.test(t))break;if(Date.now()-od>limitS*1000)break;await spij(800)}
  let p=puls(),s=p?.stan,czasP=s?Math.round((s.czasAktywnyMs??0)/1000):null,czasE=sek(t),obraz=''
  if(czasE===null||!/Zakończ trening/.test(t??'')){
    // Drzewo nic nie mówi, więc czyta obraz: napis o zakończeniu i czas zgodny z rejestratorem.
    const o=zObrazu();p=puls();czasP=Math.round((p?.stan?.czasAktywnyMs??0)/1000)
    const czasy=[...o.matchAll(/\b(\d{1,2}):(\d\d)\b/g)].map(m=>+m[1]*60+ +m[2]);czasE=czasy.find(c=>Math.abs(c-czasP)<=6)??null
    if(trwaNaObrazie(o)&&czasE!==null){t='Zakończ trening';obraz=', drzewo niepełne, odczyt z obrazu';zObrazow++}else console.log('   obraz: '+JSON.stringify(o.slice(0,300)))
  }
  const ok=/Zakończ trening/.test(t??'')&&!/został przerwany/.test(t)&&!!p?.aktywna&&czasE!==null&&Math.abs(czasE-czasP)<=6
  if(!ok){zdjecie('niezgodny-'+l.length);console.log('   ekran: '+(t===null?'brak zrzutu':JSON.stringify(t.slice(0,300)))+' · rejestrator: '+JSON.stringify({aktywna:!!p?.aktywna,czas:czasP,blad:p?.blad}))}
  return {ok,szczegol:obraz+opis+'ekran '+(czasE??'bez zegara')+' s, rejestrator '+czasP+' s, po '+Math.round((Date.now()-od)/100)/10+' s'+(bezZrzutu?', bez zrzutu '+bezZrzutu+' razy':'')}
}
// Dziura w zapisie od podanego wpisu. Takt jest co sekundę także bez GPS, więc cisza oznacza, że stał pomiar.
const odcinek=od=>{const z=dziennik().slice(Math.max(0,od-1)),cisza=Math.max(0,...z.slice(1).map((e,i)=>e.t-z[i].t)),pol=z.filter(e=>e.typ==='polozenie');return {wpisow:z.length-1,cisza,polozen:pol.length,przerw:z.filter(e=>e.typ==='przerwa').length,ciszaGps:Math.max(0,...pol.slice(1).map((e,i)=>e.t-pol[i].t))}}
async function zaklocenie(nazwa,f,{gps=true,cisza=3500}={}){
  const od=dziennik().length;await f();const o=odcinek(od)
  zapisz(nazwa+': pomiar trwa bez dziury',trwa()&&o.przerw===0&&o.cisza<=cisza&&o.wpisow>=5,o.wpisow+' wpisów, najdłuższa cisza '+o.cisza+' ms')
  if(gps)zapisz(nazwa+': położenia dalej przychodzą',o.polozen>=3,o.polozen+' położeń, najdłuższa przerwa '+Math.round(o.ciszaGps/100)/10+' s');else uwaga(nazwa+': '+o.polozen+' położeń, najdłuższa przerwa '+Math.round(o.ciszaGps/100)/10+' s')
  sh('input','keyevent','WAKEUP');sh('wm','dismiss-keyguard');await otworz();const z=await zgodny('');zapisz(nazwa+': ekran zgadza się z rejestratorem',z.ok,z.szczegol);return o
}
let kod=1
try{
  await spokoj()
  zapisz('aplikacja instaluje się',/Success/.test(adb('install','-r',apk)));for(const z of ['ACCESS_FINE_LOCATION','ACCESS_COARSE_LOCATION','POST_NOTIFICATIONS'])sh('pm','grant',P,'android.permission.'+z)
  sh('settings','put','system','screen_off_timeout','1800000');sh('cmd','location','set-location-enabled','true')
  await otworz();await dotknij(/^Zacznij trening$/);const t0=Date.now();await dotknij(/^Rozpocznij$/i,60);uwaga('pierwszy fix GPS po '+Math.round((Date.now()-t0)/1000)+' s od pytania o start');await spij(12000)
  const a=await zgodny('');zapisz('trening trwa, ekran zgadza się z rejestratorem',a.ok,a.szczegol)

  // Czterdzieści zamknięć z listy ostatnich i otwarć. Liczymy każde, także wolne.
  const czasy=[];let widac=0;const RAZY=40;for(let i=0;i<RAZY;i++){sh('input','keyevent','HOME');await spij(i%2?1500:300);const z=/taskId=(\d+): run\.biegamy/.exec(sh('am','stack','list'))?.[1];if(z)sh('am','stack','remove',z);await spij(i%4<2?2000:100);await otworz();const w=await zgodny('');if(w.ok)widac++;else dowod('otwarcie-'+(i+1));czasy.push(w.szczegol)}
  zapisz('czterdzieści zamknięć i otwarć: ekran za każdym razem pokazuje trwający trening',widac===RAZY,widac+' z '+RAZY+', w tym z obrazu '+zObrazow+' · '+czasy.map(c=>/po ([\d.]+) s/.exec(c)?.[1]).join(', ')+' s')

  await zaklocenie('inne aplikacje na wierzchu',async()=>{sh('am','start','-a','android.settings.SETTINGS');await spij(6000);sh('am','start','-a','android.intent.action.VIEW','-d','https://example.test/');await spij(6000);sh('input','keyevent','APP_SWITCH');await spij(2500);sh('input','keyevent','HOME')})
  await zaklocenie('wygaszony ekran przez minutę',async()=>{sh('input','keyevent','SLEEP');await spij(60000)})
  await zaklocenie('uśpienie systemu (Doze)',async()=>{sh('dumpsys','battery','unplug');sh('input','keyevent','SLEEP');await spij(2000);console.log('   '+sh('dumpsys','deviceidle','force-idle').trim());await spij(40000);sh('dumpsys','deviceidle','unforce');sh('dumpsys','battery','reset')},{gps:false})
  await zaklocenie('przychodząca rozmowa odebrana i zakończona',async()=>{console.log('   '+adb('emu','gsm','call','600100200').trim());await spij(5000);const dzwoni=/ringing|RINGING|mCallState=1/.test(sh('dumpsys','telephony.registry'));sh('input','keyevent','CALL');await spij(10000);const rozmowa=/mCallState=2/.test(sh('dumpsys','telephony.registry'));zdjecie('rozmowa');adb('emu','gsm','cancel','600100200');await spij(4000);uwaga('telefon dzwonił: '+(dzwoni?'tak':'nie widać')+', rozmowa trwała: '+(rozmowa?'tak':'nie widać'))})
  await zaklocenie('bateria 4% i oszczędzanie energii przy wygaszonym ekranie',async()=>{sh('dumpsys','battery','unplug');sh('dumpsys','battery','set','level','4');sh('settings','put','global','low_power','1');await spij(2000);console.log('   '+(/mSettingBatterySaverEnabled=\w+|mFullPowerSave=\w+|mEnabled=\w+/.exec(sh('dumpsys','power'))?.[0]??'stan oszczędzania nieznany')+' · '+(/battery saver location mode.*/i.exec(sh('dumpsys','location'))?.[0]??''));sh('input','keyevent','SLEEP');await spij(40000);sh('settings','put','global','low_power','0');sh('dumpsys','battery','reset')},{gps:false})
  await zaklocenie('restart Usług Google Play',async()=>{for(let i=0;i<2;i++){sh('am','force-stop','com.google.android.gms');await spij(8000)}})
  await zaklocenie('internet znika i wraca',async()=>{for(const s of ['enable','disable','enable','disable']){sh('cmd','connectivity','airplane-mode',s);await spij(5000)}})
  await zaklocenie('sygnał GPS znika na 20 sekund',async()=>{sh('cmd','location','set-location-enabled','false');await spij(20000);sh('cmd','location','set-location-enabled','true');await spij(12000)})

  const przed=puls()?.stan;await dotknij(/^Zakończ trening$/);await dotknij(/^Tak, zakończ trening$/);await spij(3000);const d=dziennik();zdjecie('koniec')
  const po=tekst()??'';zapisz('zakończenie po wszystkich zakłóceniach: wynik na ekranie, usługi nie ma, zapis bez przerw',/Gotowe/.test(po)&&!trwa()&&d.at(-1).typ==='koniec'||/Gotowe/.test(po)&&!trwa()&&!d.some(e=>e.typ==='przerwa'),d.length+' wpisów, '+Math.round((przed?.metryZmierzone??0))+' m')
  zapisz('w dzienniku systemu nie ma położeń ani treści treningu',!adb('logcat','-d').split('\n').some(w=>/NativeRun/.test(w)&&/5[12]\.\d{3}|17\.0000/.test(w.slice(w.indexOf('NativeRun')))))
  kod=l.some(x=>x.ok===false)?1:0
}catch(e){zdjecie('blad');zapisz('próba doszła do końca',false,e.message)}
finally{
  for(const a of [['settings','put','global','low_power','0'],['dumpsys','battery','reset'],['dumpsys','deviceidle','unforce'],['cmd','connectivity','airplane-mode','disable']])sh(...a)
  podajnik.disconnect();writeFileSync(join(wyniki,'zaklocenia.json'),JSON.stringify(l,null,1));writeFileSync(join(wyniki,'logcat-zaklocenia.txt'),adb('logcat','-d').split('\n').filter(w=>/NativeRun|AndroidRuntime|Killing/.test(w)).join('\n'))
}
const ok=l.filter(x=>x.ok).length,wszystkie=l.filter(x=>'ok' in x).length;console.log('ZAKŁÓCENIA '+ok+'/'+wszystkie);process.exit(kod)
