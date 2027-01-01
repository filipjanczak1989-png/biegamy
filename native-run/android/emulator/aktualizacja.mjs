// Aktualizacja bez utraty treningów, kopia z hasłem i plik podsumowania, na paczce takiej jak do instalacji (bez podglądu dziennika i bez debugowania).
// Trening zapisany w wydawanej wersji, drugi przerwany w pół, wgrana następna z tym samym podpisem, potem odinstalowanie i powrót z kopii.
// To emulator, nie telefon. Android 13 jest ostatnim systemem Galaxy M12, ale nakładki Samsunga tu nie ma.
// node native-run/android/emulator/aktualizacja.mjs <katalog prób> <katalog lib odtwarzacza> <katalog wyników>
import {execFileSync,fork,spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mkdirSync,mkdtempSync,readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {odczytaj} from '../../kontrakt/zdarzenia.mjs'
import {naWierzchu,spokoj} from './spokoj.mjs'
import {sprawdzTrening} from '../../../one/convergence/bieg-z-telefonu.mjs'
const [paczki,lib,wyniki]=process.argv.slice(2),P='run.biegamy.bieg.lab',HASLO='ProbneHaslo2026',spij=ms=>new Promise(r=>setTimeout(r,ms))
mkdirSync(wyniki,{recursive:true})
const WYDANIE=+/KOD=(\d+)/.exec(readFileSync(new URL('../buduj.mjs',import.meta.url),'utf8'))[1],NASTEPNA=WYDANIE+1
const adb=(...a)=>{const r=spawnSync('adb',a,{encoding:'utf8',maxBuffer:1<<27,timeout:90000});return (r.stdout??'')+(r.stderr??'')},sh=(...a)=>adb('shell',...a)
const l=[],zapisz=(nazwa,ok,szczegol)=>{l.push({nazwa,ok,szczegol});console.log((ok?'OK  ':'ŹLE ')+nazwa+(szczegol?' · '+szczegol:''))}
const zdjecie=n=>{try{writeFileSync(join(wyniki,'a-'+n+'.png'),execFileSync('adb',['exec-out','screencap','-p'],{maxBuffer:1<<27}))}catch{}}
const podajnik=fork(fileURLToPath(new URL('./podajnik.mjs',import.meta.url)),{silent:true})
podajnik.stdout.resume()
const wezly=()=>{sh('rm','-f','/sdcard/ui.xml');const r=sh('uiautomator','dump','/sdcard/ui.xml');if(!/dumped to/.test(r))console.log('   bez zrzutu ekranu: '+r.trim().split('\n').at(-1).slice(0,160));return [...sh('cat','/sdcard/ui.xml').matchAll(/<node [^>]*>/g)].map(n=>n[0])},pole=(n,k)=>new RegExp(' '+k+'="([^"]*)"').exec(n)?.[1]??''
async function znajdz(wzor,prob=20){for(let i=0;i<prob;i++){const n=wezly().filter(n=>wzor.test(pole(n,'text'))||wzor.test(pole(n,'content-desc'))).at(-1),b=/\[(\d+),(\d+)\]\[(\d+),(\d+)\]/.exec(n?pole(n,'bounds'):'');if(b)return [(+b[1]+ +b[3])>>1,(+b[2]+ +b[4])>>1];await spij(1000)}return null}
async function dotknij(wzor,prob){const x=await znajdz(wzor,prob);if(!x)throw Error('nie widać '+wzor);sh('input','tap',...x.map(String));await spij(1200)}
const przewin=()=>sh('input','swipe','500','1500','500','500','300')
const wersja=()=>+(/versionCode=(\d+)/.exec(sh('dumpsys','package',P))?.[1]??0)
const skroty=()=>sh('sh','-c',"'sha256sum /data/data/"+P+"/files/sesje/*'").split('\n').filter(w=>/^[0-9a-f]{64}/.test(w)).sort()
const otworz=o=>naWierzchu(P,async()=>{sh('am','start','-W','-n',P+'/.Ekran');await spij(5000)},o)
async function trening(s){
  await dotknij(/^Zacznij trening$/);await dotknij(/^Rozpocznij$/i,40);await spij(s*1000)
}
const lista=async()=>{await dotknij(/^Zapisane treningi$/);const t=wezly().map(n=>pole(n,'text')+' '+pole(n,'content-desc')).join(' ');return {t,km:[...t.matchAll(/(\d+,\d\d)\s*km/g)].map(x=>x[1])}}
const pliki=()=>sh('ls','/sdcard/Download').split('\n').map(x=>x.trim()).filter(Boolean)
const tekstOkna=async()=>{for(let i=0;i<40;i++){const t=wezly().map(n=>pole(n,'text')).join('\n');if(!/Nie zamykaj aplikacji/.test(t)&&/Dobrze|OK/i.test(t))return t;await spij(1000)}return ''}
async function haslo(dwaRazy){
  await dotknij(/^Hasło/);await spij(500);sh('input','text',HASLO)
  if(dwaRazy){await dotknij(/^Powtórz hasło$/);sh('input','text',HASLO)}
  await dotknij(/^Dalej$/i)
}
let kod=1
try{
  await spokoj()
  adb('root');await spij(4000);adb('wait-for-device')
  zapisz('wydawana wersja instaluje się',/Success/.test(adb('install',join(paczki,'wydanie.apk')))&&wersja()===WYDANIE)
  const zgody=()=>{for(const z of ['ACCESS_FINE_LOCATION','ACCESS_COARSE_LOCATION','POST_NOTIFICATIONS'])sh('pm','grant',P,'android.permission.'+z)}
  zgody();sh('settings','put','secure','location_mode','3');sh('settings','put','system','screen_off_timeout','1800000');sh('settings','put','global','window_animation_scale','0');sh('settings','put','global','transition_animation_scale','0')
  zapisz('paczka do instalacji nie daje się debugować',/not debuggable|run-as/.test(sh('run-as',P,'ls')))
  sh('logcat','-c');await otworz({pilnuj:12});zdjecie('1-start')
  await trening(45);await dotknij(/^Zakończ trening$/);await dotknij(/^Tak, zakończ trening$/);await spij(3000);await dotknij(/^Gotowe$/)
  const przedKm=(await lista()).km;zapisz('pierwszy trening jest na liście',przedKm.length===1,przedKm.join());await dotknij(/^Wróć do startu$/)
  await trening(30)
  const pid=sh('pidof',P).trim();sh('kill','-9',pid);await spij(4000)
  sh('am','force-stop',P);const przed=skroty()
  zapisz('drugi trening przerwany w pół, pliki na dysku',przed.filter(x=>x.endsWith('.zapis')).length===2,przed.length+' plików')
  // Aktualizacja.
  zapisz('obcy podpis: telefon odmawia',/INSTALL_FAILED_UPDATE_INCOMPATIBLE|signatures do not match/.test(adb('install','-r',join(paczki,'obca.apk')))&&wersja()===WYDANIE)
  zapisz('następna wersja z tym samym podpisem wchodzi bez odinstalowania',/Success/.test(adb('install','-r',join(paczki,'nastepna.apk')))&&wersja()===NASTEPNA)
  zapisz('wszystkie pliki treningów są bajt w bajt te same',skroty().join()===przed.join())
  zapisz('starsza wersja nie zastąpi nowszej',/VERSION_DOWNGRADE/.test(adb('install','-r',join(paczki,'wydanie.apk')))&&wersja()===NASTEPNA)
  await otworz();zdjecie('2-po-aktualizacji')
  zapisz('po aktualizacji przerwany trening czeka na decyzję',!!await znajdz(/^Trening został przerwany$/))
  await dotknij(/^Zakończ i zapisz$/);await spij(2000);await dotknij(/^Gotowe$/)
  const poKm=await lista();zdjecie('3-lista');zapisz('po aktualizacji oba treningi czytają się, pierwszy ma ten sam dystans',poKm.km.length===2&&poKm.km.includes(przedKm[0]),poKm.km.join(' i '))
  // Kopia z hasłem przez okno plików systemu.
  if(!await znajdz(/^Zapisz kopię$/,2))przewin()
  await dotknij(/^Zapisz kopię$/);await haslo(true);await spij(2000);zdjecie('4-pliki');await dotknij(/^SAVE$|^Zapisz$/i)
  const kopiaOkno=await tekstOkna();zdjecie('5-kopia');zapisz('kopia zapisana i odczytana z powrotem',/Kopia zapisana/.test(kopiaOkno)&&/w kopii: 2/.test(kopiaOkno),kopiaOkno.split('\n').filter(Boolean).slice(-3,-1).join(' '));await dotknij(/^Dobrze$/i)
  const k=mkdtempSync(join(tmpdir(),'kopia-')),nazwa=pliki().find(x=>x.endsWith('.biegamy'));adb('pull','/sdcard/Download/'+nazwa,join(k,'k.biegamy'))
  const java=process.env.JAVA_HOME?join(process.env.JAVA_HOME,'bin/java'):'java',rozloz=h=>spawnSync(java,['-cp',lib+'/*','KopieKt','rozloz',join(k,'k.biegamy'),join(k,'r')],{encoding:'utf8',env:{...process.env,BIEGAMY_HASLO:h}})
  zapisz('złe hasło niczego nie oddaje',rozloz('ProbneHaslo2027').status!==0)
  const r=rozloz(HASLO),dz=r.status===0?readdirSync(join(k,'r')).map(f=>odczytaj(readFileSync(join(k,'r',f),'utf8'))):[]
  zapisz('kopia na komputerze: dwa całe dzienniki',dz.length===2&&dz.every(d=>d.uszkodzony===null&&d.zdarzenia.at(-1).typ==='zakoncz'),r.stderr.split('\n').at(-2))
  zapisz('w pliku kopii nie widać trasy',!/polozenie|lokalny/.test(readFileSync(join(k,'k.biegamy'),'latin1')))
  // Odinstalowanie zabiera klucz i pliki. Wraca to, co było w kopii.
  adb('uninstall',P);adb('install',join(paczki,'nastepna.apk'));zgody();await otworz();const pusta=await lista();zapisz('po odinstalowaniu telefon nie ma treningów',pusta.km.length===0)
  const przywroc=async()=>{if(!await znajdz(/^Przywróć z kopii$/,2))przewin();await dotknij(/^Przywróć z kopii$/);await spij(3000);zdjecie('6-wybor');if(!await znajdz(/\.biegamy$/,4)){await dotknij(/Show roots/i,3);await dotknij(/^Downloads$/,5)};await dotknij(/\.biegamy$/);await spij(2000);await haslo(false);const t=await tekstOkna();await dotknij(/^Dobrze$/i);return t}
  const w1=await przywroc();zdjecie('7-przywrocone');await dotknij(/^Wróć do startu$/);const wrocily=await lista()
  zapisz('po przywróceniu są oba treningi z tymi samymi dystansami',/Przywrócone treningi: 2/.test(w1)&&[...wrocily.km].sort().join()===[...poKm.km].sort().join(),wrocily.km.join(' i '))
  await dotknij(/\d,\d\d km/,5);await spij(1000);if(!await znajdz(/^Zapisz do pliku$/,2))przewin()
  await dotknij(/^Zapisz do pliku$/);await dotknij(/^Bez trasy$/i);await spij(2000);await dotknij(/^SAVE$|^Zapisz$/i)
  const podsum=await tekstOkna();await dotknij(/^Dobrze$/i);const json=pliki().find(x=>x.endsWith('.json')),o=JSON.parse(sh('cat','/sdcard/Download/'+json))
  let przyjete=false;try{sprawdzTrening(o.trening);przyjete=true}catch{}
  zapisz('plik podsumowania: One go przyjmuje, trasy w nim nie ma',/Trening zapisany w pliku/.test(podsum)&&przyjete&&!/lat|52[.]/.test(JSON.stringify(o)),JSON.stringify(o.trening))
  if(!await znajdz(/^Usuń trening$/,2))przewin();await dotknij(/^Usuń trening$/);await dotknij(/^Tak, usuń$/);await spij(1500);await lista();const w2=await przywroc()
  zapisz('usunięty trening nie wraca z kopii',/nie wróciły: 1/.test(w2)&&/Były już w telefonie: 1/.test(w2),w2.split('\n').filter(x=>/\d/.test(x)).join(' '))
  // Dwa osobne pytania. Awarię narzędzia próby (uiautomator) też widać w dzienniku systemu, a nie jest to awaria aplikacji.
  const log=adb('logcat','-d').split('\n'),wyciek=log.filter(w=>/NativeRun/.test(w)&&/\d{2}\.\d{3}|Probne|[0-9a-f]{8}-[0-9a-f]{4}/.test(w.replace(/^\d\d-\d\d \d\d:\d\d:\d\d\.\d+ +/,''))),awarie=log.filter((w,i)=>/FATAL EXCEPTION/.test(w)&&log.slice(i,i+4).some(x=>x.includes('Process: '+P)))
  zapisz('w logach aplikacji nie ma współrzędnych, hasła ani identyfikatorów',!wyciek.length,wyciek.length?'wierszy '+wyciek.length+', znaczniki: '+[...new Set(wyciek.map(w=>w.split('NativeRun').at(-1).replace(/[\d.]+/g,'#').slice(0,60)))].join(' | '):'')
  const inne=log.filter(w=>/FATAL EXCEPTION/.test(w)).length-awarie.length
  zapisz('aplikacja ani razu się nie zawiesiła',!awarie.length,inne?'awarie innych programów w dzienniku systemu: '+inne:'')
  kod=l.every(x=>x.ok)?0:1
}catch(e){
  console.log('PRZERWANE '+e.stack);zdjecie('awaria')
  console.log('EKRAN '+wezly().map(n=>['text','content-desc','class'].map(k=>pole(n,k)).filter(Boolean).join('|')).join('\n      '))
  console.log(adb('logcat','-d').split('\n').filter(w=>/NativeRun|AndroidRuntime/.test(w)).slice(-40).join('\n'))
}
podajnik.kill()
writeFileSync(join(wyniki,'aktualizacja.json'),JSON.stringify(l,null,2))
console.log(l.filter(x=>x.ok).length+'/'+l.length)
process.exit(kod)
