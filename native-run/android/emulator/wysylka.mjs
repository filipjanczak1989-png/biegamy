// Bieg z telefonu do BiegaMy na prywatnym serwerze: połączenie z odnośnika, wysłanie przez człowieka, brak internetu, powrót, powtórka i usunięcie.
// Serwer to prawdziwe One z tego samego repozytorium, na komputerze emulatora. Przed nim stoi przekaźnik, który robi to, co Tailscale Serve. Osoba jest zmyślona.
// node native-run/android/emulator/wysylka.mjs <podglad.apk> <katalog lib> <katalog wyników>
import {execFileSync,fork,spawnSync} from 'node:child_process'
import http from 'node:http'
import {mkdirSync,mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {naWierzchu,spokoj} from './spokoj.mjs'
import {serwerPrywatny} from '../../../one/prywatne/serwer.mjs'
import {osoba} from '../../../one/prywatne/swiat-domu.mjs'
const [apk,,wyniki]=process.argv.slice(2),P='run.biegamy.bieg.lab',spij=ms=>new Promise(r=>setTimeout(r,ms)),PORT=48090,HOST='one.test.ts.net'
mkdirSync(wyniki,{recursive:true})
const adb=(...a)=>{const r=spawnSync('adb',a,{encoding:'utf8',maxBuffer:1<<27,timeout:90000});return (r.stdout??'')+(r.stderr??'')},sh=(...a)=>adb('shell',...a)
const l=[],zapisz=(nazwa,ok,szczegol)=>{l.push({nazwa,ok:!!ok,szczegol});console.log((ok?'OK  ':'ŹLE ')+nazwa+(szczegol?' · '+szczegol:''))}
const zdjecie=n=>{try{writeFileSync(join(wyniki,'w-'+n+'.png'),execFileSync('adb',['exec-out','screencap','-p'],{maxBuffer:1<<27}))}catch{}}
const podajnik=fork(fileURLToPath(new URL('./podajnik.mjs',import.meta.url)),{silent:true});podajnik.stdout.resume()
const pole=(n,k)=>new RegExp(' '+k+'="([^"]*)"').exec(n)?.[1]??'',wezly=()=>{sh('rm','-f','/sdcard/ui.xml');sh('uiautomator','dump','/sdcard/ui.xml');return sh('cat','/sdcard/ui.xml').match(/<node [^>]*>/g)??[]}
const tekst=()=>wezly().flatMap(n=>[pole(n,'text'),pole(n,'content-desc')]).filter(Boolean).join('\n')
async function dotknij(wzor,prob=20){
  for(let i=0;i<prob;i++){
    const n=wezly().filter(n=>wzor.test(pole(n,'text'))||wzor.test(pole(n,'content-desc'))).at(-1),b=/\[(\d+),(\d+)\]\[(\d+),(\d+)\]/.exec(n?pole(n,'bounds'):'')
    if(b){sh('input','tap',String((+b[1]+ +b[3])>>1),String((+b[2]+ +b[4])>>1));await spij(1200);return}
    await spij(1000)
  }
  throw Error('nie widać '+wzor+'\n'+tekst().slice(0,900))
}
const czekaj=async(wzor,s=40)=>{for(const koniec=Date.now()+s*1000;;){const t=tekst();if(wzor.test(t))return t;if(Date.now()>koniec)return '';await spij(1000)}}
const siec=async tak=>{sh('cmd','connectivity','airplane-mode',tak?'disable':'enable');await spij(tak?8000:3000)}
const otworz=()=>naWierzchu(P,async()=>{sh('am','start','-W','-n',P+'/.Ekran');await spij(2500)},{pilnuj:8})
// Przekaźnik: wpisuje tożsamość i nazwę, jak Tailscale Serve, i liczy, co przyszło z telefonu.
let przyszlo=[],gubOdpowiedz=false
const s=await serwerPrywatny(mkdtempSync(join(tmpdir(),'wysylka-')),{host:HOST,osoby:['filip@test'],port:0}),Z=s.port
const wejscie=http.createServer((req,res)=>{
  const c=[];req.on('data',x=>c.push(x)).on('end',()=>{
    const b=Buffer.concat(c);przyszlo.push({sciezka:req.url,tresc:b.toString()})
    const q=http.request({host:'127.0.0.1',port:Z,path:req.url,method:req.method,headers:{...req.headers,host:HOST,'tailscale-user-login':'filip@test'}},r=>{if(gubOdpowiedz){gubOdpowiedz=false;r.resume();return res.destroy()}res.writeHead(r.statusCode,r.headers);r.pipe(res)})
    q.on('error',()=>res.destroy());q.end(b)
  })
}).listen(PORT,'127.0.0.1')
const filip=osoba({adres:s.adres,adresLogowania:s.adresLogowania,zegar:Date.now},s.wydawca),dziennik=async()=>(await filip.ok('treningi')).wpisy
async function bieg(sekund){
  await dotknij(/^Zacznij trening$/);await czekaj(/Rozpocząć pomiar\?/,20);await dotknij(/^Rozpocznij$/i,40);await spij(sekund*1000)
  await dotknij(/^Zakończ trening$/);await dotknij(/^Tak, zakończ trening$/);await czekaj(/Jakość pomiaru/,20)
}
let kod=1
try{
  await spokoj();await filip.zaloz('Filip','sosnowy las 77')
  adb('install','-r',apk);for(const z of ['ACCESS_FINE_LOCATION','ACCESS_COARSE_LOCATION','POST_NOTIFICATIONS'])sh('pm','grant',P,'android.permission.'+z)
  sh('settings','put','secure','location_mode','3');sh('settings','put','system','screen_off_timeout','1800000');await siec(true)
  // Ekran BiegaMy tworzy kod i odnośnik. Tu robi to ta sama usługa, którą woła przycisk.
  const k=await filip.ok('telefonBiegu',{typ:'kod',ujawnienie:(await filip.ok('telefonBiegu',{typ:'stan'})).ujawnienie.wersja})
  await otworz();zapisz('przed połączeniem telefon niczego nie wysyła',przyszlo.length===0)
  await naWierzchu(P,async()=>{sh('am','start','-W','-a','android.intent.action.VIEW','-c','android.intent.category.BROWSABLE','-d',"'biegamy-bieg://polacz?adres=http%3A%2F%2F10.0.2.2%3A"+PORT+'&kod='+encodeURIComponent(k.kod)+"'");await spij(3000)},{pilnuj:5})
  zapisz('odnośnik z BiegaMy otwiera pytanie, a nie łączy sam',await czekaj(/Połączyć z BiegaMy\?/,20)&&przyszlo.length===0);zdjecie('1-pytanie')
  await dotknij(/^Połącz$/i);zapisz('po zgodzie telefon jest połączony',await czekaj(/Połączono/,30)&&(await filip.ok('telefonBiegu',{typ:'stan'})).telefony.length===1);zdjecie('2-polaczono');await dotknij(/^Dobrze$/i)
  sh('am','start','-a','android.intent.action.VIEW','-d',"'biegamy-bieg://polacz?adres=https%3A%2F%2Fzly.example%2Fx&kod=AAAA'");await spij(3000);zapisz('odnośnik z obcym kształtem adresu niczego nie otwiera',!/Połączyć z BiegaMy/.test(tekst()));await otworz()

  await bieg(45);const przed=przyszlo.length;await spij(4000);zapisz('zakończenie biegu niczego nie wysyła',przyszlo.length===przed&&!(await dziennik()).length);zdjecie('3-wynik')
  await dotknij(/^Wyślij do BiegaMy$/);await czekaj(/Wysłać do BiegaMy\?/,15);zdjecie('4-zgoda');gubOdpowiedz=true;await dotknij(/^Wyślij$/i)
  zapisz('bieg dochodzi mimo zgubionej odpowiedzi',await czekaj(/Bieg jest w BiegaMy/,150));zdjecie('5-wyslany');const d1=await dziennik()
  zapisz('w dzienniku jest jeden wpis, choć telefon wysłał go dwa razy',d1.length===1&&przyszlo.filter(x=>/"typ":"wyslij"/.test(x.tresc)).length>=2,d1.length+' wpis, '+d1[0]?.metry+' m')
  zapisz('trasa nie wychodzi z telefonu',!przyszlo.some(x=>/"lat|"lon|probki|slad|polozenie/.test(x.tresc)))
  await dotknij(/^Gotowe$/)

  // Bez internetu: pomiar działa, wysłanie czeka i wychodzi samo, także po zamknięciu aplikacji.
  await siec(false);await bieg(45);await dotknij(/^Wyślij do BiegaMy$/);await dotknij(/^Wyślij$/i);zapisz('bez internetu: bieg czeka i ekran to mówi',await czekaj(/Czeka na internet/,40)&&(await dziennik()).length===1);zdjecie('6-czeka')
  sh('input','keyevent','HOME');await siec(true);let d=[];for(let i=0;i<50&&d.length<2;i++){await spij(4000);d=await dziennik()}
  zapisz('internet wraca: bieg dochodzi bez otwierania aplikacji',d.length===2,d.length+' wpisy');await otworz();zapisz('telefon wie, że doszedł',await czekaj(/Bieg jest w BiegaMy/,60));zdjecie('7-doszedl')
  // Usunięcie w telefonie nie rusza dziennika.
  await dotknij(/^Usuń trening$/);await dotknij(/^Tak, usuń$/);await spij(5000);zapisz('usunięcie w telefonie zostawia bieg w dzienniku BiegaMy',(await dziennik()).length===2)
  // Odłączenie po stronie BiegaMy.
  const t=(await filip.ok('telefonBiegu',{typ:'stan'})).telefony[0];await filip.ok('telefonBiegu',{typ:'odlacz',id:t.id});await bieg(30);await dotknij(/^Wyślij do BiegaMy$/);await dotknij(/^Wyślij$/i)
  zapisz('telefon odłączony w BiegaMy: bieg zostaje w telefonie, ekran prosi o ponowne połączenie',await czekaj(/Połącz go jeszcze raz/,60)&&(await dziennik()).length===2);zdjecie('8-odlaczony')
  zapisz('w dzienniku telefonu nie ma adresu, kodu ani klucza',!new RegExp('10\\.0\\.2\\.2|'+k.kod+'|Bearer').test(sh('logcat','-d').split('\n').filter(x=>/NativeRun|run\.biegamy/.test(x)&&!/ActivityTaskManager|ActivityManager|am_|START u0/.test(x)).join('\n')))
  kod=l.every(x=>x.ok)?0:1
}catch(e){console.log('ŹLE przerwane: '+e.message);zdjecie('blad')}
finally{podajnik.kill();wejscie.close();wejscie.closeAllConnections();await s.stop();writeFileSync(join(wyniki,'wysylka.json'),JSON.stringify(l,null,1));console.log(l.filter(x=>x.ok).length+'/'+l.length);process.exit(kod)}
