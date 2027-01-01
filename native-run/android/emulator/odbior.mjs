// Odbiór laboratoryjny oczami użytkownika: pierwsze uruchomienie, odmowa i cofnięcie lokalizacji, czekanie na GPS, utrata sygnału, pauza z powiadomienia,
// zamknięcie aplikacji, odzyskanie treningu, plik do BiegaMy One, usunięcie, zatrzymany pierwszy pomiar (NR-EMU) i ponowna instalacja. Cały czas bez internetu.
// Emulator, nie telefon: nie potwierdza GPS w kieszeni ani nakładki producenta.
// node native-run/android/emulator/odbior.mjs <apk> <katalog lib odtwarzacza> <katalog wyników>
import {execFileSync,fork,spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {odczytaj} from '../../kontrakt/zdarzenia.mjs'
import {naWierzchu,spokoj,trwaNaObrazie,zObrazu} from './spokoj.mjs'
const [apk,,wyniki]=process.argv.slice(2),P='run.biegamy.bieg.lab',spij=ms=>new Promise(r=>setTimeout(r,ms))
mkdirSync(wyniki,{recursive:true})
const adb=(...a)=>{const r=spawnSync('adb',a,{encoding:'utf8',maxBuffer:1<<27,timeout:90000});return (r.stdout??'')+(r.stderr??'')},sh=(...a)=>adb('shell',...a)
const l=[],zapisz=(nazwa,ok,szczegol)=>{l.push({nazwa,ok:!!ok,szczegol});console.log((ok?'OK  ':'ŹLE ')+nazwa+(szczegol?' · '+szczegol:''))}
const zdjecie=n=>{try{writeFileSync(join(wyniki,'o-'+n+'.png'),execFileSync('adb',['exec-out','screencap','-p'],{maxBuffer:1<<27}))}catch{}}
const podajnik=fork(fileURLToPath(new URL('./podajnik.mjs',import.meta.url)),{silent:true});podajnik.stdout.resume()
const pole=(n,k)=>new RegExp(' '+k+'="([^"]*)"').exec(n)?.[1]??'',wezly=()=>{sh('rm','-f','/sdcard/ui.xml');const r=sh('uiautomator','dump','/sdcard/ui.xml');if(!/dumped to/.test(r))console.log('   bez zrzutu ekranu: '+r.trim().split('\n').at(-1).slice(0,160));return [...sh('cat','/sdcard/ui.xml').matchAll(/<node [^>]*>/g)].map(n=>n[0])}
const tekst=()=>wezly().flatMap(n=>[pole(n,'text'),pole(n,'content-desc')]).filter(Boolean).join('\n')
async function znajdz(wzor,prob=20){for(let i=0;i<prob;i++){const n=wezly().filter(n=>wzor.test(pole(n,'text'))||wzor.test(pole(n,'content-desc'))).at(-1),b=/\[(\d+),(\d+)\]\[(\d+),(\d+)\]/.exec(n?pole(n,'bounds'):'');if(b)return [(+b[1]+ +b[3])>>1,(+b[2]+ +b[4])>>1];await spij(1000)}return null}
async function dotknij(wzor,prob){const x=await znajdz(wzor,prob);if(!x)throw Error('nie widać '+wzor);sh('input','tap',...x.map(String));await spij(1200)}
const czekaj=async(wzor,s=40)=>{for(const koniec=Date.now()+s*1000;;){const t=tekst();if(wzor.test(t))return t;if(Date.now()>koniec)return '';await spij(1000)}},znika=async(wzor,s=40)=>{for(const koniec=Date.now()+s*1000;;){const t=tekst();if(t&&!wzor.test(t))return true;if(Date.now()>koniec)return false;await spij(1000)}}
const widacTrening=async()=>{const t=await czekaj(/Zakończ trening/,20);if(t)return t;const o=zObrazu();if(trwaNaObrazie(o)){console.log('INFORMACJA: drzewo ekranu niepełne, trening widać na obrazie');return 'Zakończ trening'}return ''}
const otworz=o=>naWierzchu(P,async()=>{for(let i=0;i<3;i++){const w=sh('am','start','-W','-n',P+'/.Ekran');if(/Status: ok/.test(w))break;console.log('   start ekranu bez potwierdzenia systemu: '+w.trim().replace(/\s+/g,' ').slice(0,200));await spij(5000)};await spij(5000)},o),gps=async tak=>{sh('settings','put','secure','location_mode',tak?'3':'0');await spij(1500)}
const pliki=()=>sh('run-as',P,'ls','-t','files/sesje').split(/\s+/).filter(x=>x.endsWith('.zapis')),wpisow=p=>+sh('run-as',P,'wc','-l','files/sesje/'+p).trim().split(/\s+/)[0]
const dziennik=()=>odczytaj(execFileSync('adb',['exec-out','content','read','--uri','content://'+P+'.podglad/'+pliki()[0].replace('.zapis','')],{maxBuffer:1<<27}).toString()),ile=typ=>dziennik().zdarzenia.filter(e=>e.typ===typ).length
const trwa=()=>/isForeground=true/.test(sh('dumpsys','activity','services',P)),powiadomienia=()=>sh('dumpsys','notification','--noredact')
const NIE=/^Don.t allow$/i,stany={}
let kod=1
try{
  await spokoj()
  zapisz('aplikacja instaluje się',/Success/.test(adb('install','-r',apk)))
  sh('settings','put','system','screen_off_timeout','1800000');sh('settings','put','global','window_animation_scale','0');sh('settings','put','global','transition_animation_scale','0')
  await gps(true);sh('cmd','connectivity','airplane-mode','enable');sh('logcat','-c');await otworz({pilnuj:12});zdjecie('01-pierwsze-uruchomienie')
  zapisz('pierwsze uruchomienie: jest przycisk startu, niczego nie zapisuje, telefon jest bez internetu',await znajdz(/^Zacznij trening$/)&&!pliki().length&&!trwa()&&/enabled/.test(sh('cmd','connectivity','airplane-mode')))

  // Zgody prosi system, dopiero po dotknięciu startu.
  await dotknij(/^Zacznij trening$/);zdjecie('02-zgoda');await dotknij(NIE,15);if(await znajdz(NIE,4))await dotknij(NIE,2)
  const odmowa=await czekaj(/Bez dokładnej lokalizacji/,15);zdjecie('03-odmowa');zapisz('odmowa lokalizacji: aplikacja mówi, czego nie zrobi, i nie zaczyna pomiaru',odmowa&&!pliki().length&&!trwa())
  await dotknij(/^Rozumiem$/i);await dotknij(/^Zacznij trening$/);await dotknij(/^While using the app$/i,15);if(await znajdz(/^Allow$/i,5))await dotknij(/^Allow$/i,2)
  zapisz('zgoda po namyśle: od razu pytanie o start',await czekaj(/Rozpocząć pomiar\?/,15)&&!pliki().length);zdjecie('04-pytanie');await dotknij(/^Nie teraz$/i)
  zapisz('„Nie teraz” niczego nie zaczyna',!pliki().length&&!trwa())
  await gps(false);await dotknij(/^Zacznij trening$/);zapisz('lokalizacja wyłączona w telefonie: jasny komunikat',await czekaj(/Lokalizacja w telefonie jest wyłączona/,15)&&!pliki().length);zdjecie('05-gps-wylaczony');await dotknij(/^Rozumiem$/i)

  // Start bez sygnału: odbiornik gaśnie przy otwartym pytaniu.
  await gps(true);await dotknij(/^Zacznij trening$/);await czekaj(/Rozpocząć pomiar\?/,15);await gps(false);await dotknij(/^(Zacznij bez GPS|Rozpocznij)$/i)
  stany.czekanie=await czekaj(/Szukam GPS\. Czas już biegnie/,30);zdjecie('06-czeka-na-gps');zapisz('czekanie na GPS: ekran mówi, że czas już biegnie',stany.czekanie&&trwa()&&ile('polozenie')===0)
  zapisz('czekanie na GPS to nie zawieszony pomiar: zapis rośnie, a ekran mówi, że lokalizacja jest wyłączona',ile('takt')>3&&/Lokalizacja w telefonie jest wyłączona/.test(stany.czekanie)&&!/nie odpowiada/.test(stany.czekanie),ile('takt')+' taktów bez ani jednego odczytu')
  await gps(true);const ruszyl=await znika(/Szukam GPS/,60);await spij(15000);stany.nagrywanie=tekst();zdjecie('07-nagrywa')
  zapisz('sygnał wraca: dystans rośnie, ostrzeżenie znika',ruszyl&&ile('polozenie')>8&&/Zakończ trening/.test(stany.nagrywanie)&&!/GPS/.test(stany.nagrywanie.replace(/Odczyty GPS/g,'')),ile('polozenie')+' odczytów')
  await gps(false);stany.utrata=await czekaj(/Bez sygnału GPS\. Czas biegnie/,45);zdjecie('08-bez-sygnalu');const przed=wpisow(pliki()[0]);await spij(5000)
  zapisz('utrata sygnału: ekran to mówi, zegar i zapis idą dalej',stany.utrata&&trwa()&&wpisow(pliki()[0])>przed,'wpisów '+przed+' → '+wpisow(pliki()[0]));await gps(true);zapisz('po powrocie sygnału ostrzeżenie znika',await znika(/Bez sygnału GPS/,60));await spij(5000)

  // Pauza i powrót z powiadomienia, bez otwierania aplikacji.
  const zPowiadomienia=async wzor=>{sh('input','keyevent','HOME');await spij(1500);sh('cmd','statusbar','expand-notifications');await spij(2000);if(!await znajdz(wzor,3)){const w=wezly(),y=n=>+/\[\d+,(\d+)\]/.exec(pole(n,'bounds'))?.[1],nasze=y(w.find(n=>/Trwa pomiar biegu/.test(pole(n,'text')))??''),r=w.filter(n=>/^Expand$/i.test(pole(n,'content-desc'))).sort((a,b)=>Math.abs(y(a)-nasze)-Math.abs(y(b)-nasze))[0],b=/\[(\d+),(\d+)\]\[(\d+),(\d+)\]/.exec(r?pole(r,'bounds'):'');if(b){sh('input','tap',String((+b[1]+ +b[3])>>1),String((+b[2]+ +b[4])>>1));await spij(1000)}}zdjecie('09-powiadomienie');await dotknij(wzor,5);sh('cmd','statusbar','collapse')}
  await zPowiadomienia(/^Pauza$/i);await otworz();stany.pauza=await czekaj(/^Pauza$/m,15);zdjecie('10-pauza');zapisz('pauza z powiadomienia: zapisana i widoczna na ekranie',ile('pauza')===1&&stany.pauza&&/Wznów/.test(stany.pauza)&&trwa())
  await zPowiadomienia(/^Wznów$/i);await otworz();zapisz('wznowienie z powiadomienia',ile('wznow')===1&&await czekaj(/Zakończ trening/,15))

  // Zamknięcie aplikacji z listy ostatnich. Pomiar żyje w usłudze.
  const n0=ile('takt');sh('input','keyevent','HOME');await spij(1500);const zadanie=/taskId=(\d+): run\.biegamy/.exec(sh('am','stack','list'))?.[1];if(zadanie)sh('am','stack','remove',zadanie);await spij(8000)
  const zamkniety=!new RegExp('ActivityRecord\\{[^}]*'+P).test(sh('dumpsys','activity','activities'));zapisz('aplikacja zamknięta z listy ostatnich: pomiar trwa, powiadomienie zostaje',zamkniety&&trwa()&&ile('takt')>n0&&/Trwa pomiar biegu/.test(powiadomienia()),'ekran '+(zamkniety?'zamknięty':'NADAL OTWARTY')+', taktów '+n0+' → '+ile('takt'))
  await otworz();const po=await widacTrening();zdjecie('11-otwarta-ponownie');zapisz('ponowne otwarcie pokazuje trwający trening, a nie przerwany',po&&!/został przerwany/.test(po)&&ile('przerwa')===0,po?'':'na ekranie: '+tekst().replace(/\s+/g,' ').slice(0,200))
  // Ten krok raz na pięć przebiegów nie pokazał treningu w 20 s (1.01.2027, 53144382844). Otwieramy więc ekran jeszcze trzy razy i liczymy.
  let widac=0;for(let i=0;i<3;i++){sh('input','keyevent','HOME');await spij(1500);const z=/taskId=(\d+): run\.biegamy/.exec(sh('am','stack','list'))?.[1];if(z)sh('am','stack','remove',z);await spij(2000);await otworz();const t=await widacTrening();if(t)widac++;else console.log('   otwarcie '+(i+2)+', na ekranie: '+tekst().replace(/\s+/g,' ').slice(0,200))}
  zapisz('trzy kolejne zamknięcia i otwarcia: za każdym razem trwający trening',widac===3,widac+' z 3')

  // System zamyka proces z ekranem: tak robi przy aktualizacji WebView i Usług Google Play. 1.01.2027 zabił tak aplikację w chwili startu.
  const ekranPid=()=>sh('pidof',P+':ekran').trim()||sh('pidof',P).trim(),n1=dziennik().zdarzenia.length;sh('run-as',P,'kill','-9',ekranPid());await spij(9000)
  // Takt zapisuje się tylko wtedy, gdy przez sekundę nie było innego wpisu, więc liczymy wszystkie wpisy i najdłuższą ciszę między nimi.
  const po2=trwa()?dziennik().zdarzenia.slice(n1-1):[],n2=po2.length-1,ciszaMs=Math.max(0,...po2.slice(1).map((e,i)=>e.t-po2[i].t))
  zapisz('system zabija proces ekranu: pomiar biegnie dalej bez przerwy',trwa()&&n2>=7&&ciszaMs<=3000&&ile('przerwa')===0,'nowych wpisów '+n2+' w 9 s, najdłuższa cisza '+ciszaMs+' ms'+(trwa()?'':', usługa STOI'));await otworz();zapisz('po tym ekran wraca do trwającego treningu',await czekaj(/Zakończ trening/,20));zdjecie('11a-po-zabiciu-ekranu')
  if(!trwa()){await dotknij(/^Wznów trening$/,5);await dotknij(/^(Rozpocznij|Zacznij bez GPS)$/i,40);await spij(5000)}

  // Cofnięcie zgody w trakcie: system zabija aplikację.
  const przedCofnieciem=ile('polozenie');sh('pm','revoke',P,'android.permission.ACCESS_FINE_LOCATION');sh('pm','revoke',P,'android.permission.ACCESS_COARSE_LOCATION');await spij(6000)
  zapisz('cofnięta lokalizacja zatrzymuje pomiar, nic nie nagrywa po cichu',!trwa());await otworz();stany.odzyskanie=await czekaj(/Trening został przerwany/,20);zdjecie('12-przerwany')
  zapisz('po cofnięciu zgody trening czeka na decyzję i niczego nie stracił',stany.odzyskanie&&dziennik().uszkodzony===null&&ile('polozenie')>=przedCofnieciem,przedCofnieciem+' → '+ile('polozenie')+' odczytów')
  await dotknij(/^Wznów trening$/);await dotknij(NIE,15);zapisz('wznowienie bez zgody: wyjaśnienie, trening dalej czeka',await czekaj(/Bez dokładnej lokalizacji/,15)&&!trwa());await dotknij(/^Rozumiem$/i)
  for(const z of ['ACCESS_FINE_LOCATION','ACCESS_COARSE_LOCATION'])sh('pm','grant',P,'android.permission.'+z)
  await otworz();await dotknij(/^Wznów trening$/);await dotknij(/^Rozpocznij$/i,40);await spij(15000);zapisz('odzyskany trening biegnie dalej, przerwa jest zapisana jawnie',trwa()&&ile('przerwa')>=1&&/Przerwa w pomiarze/.test(tekst()));zdjecie('13-wznowiony')
  await dotknij(/^Zakończ trening$/);await dotknij(/^Tak, zakończ trening$/);stany.zakonczony=await czekaj(/Gotowe/,30);zdjecie('14-zapisany');zapisz('zakończenie: wynik na ekranie, usługi nie ma',stany.zakonczony&&dziennik().zdarzenia.at(-1).typ==='zakoncz'&&!trwa())
  // Każdy stan ma własne zdanie. Zdanie z jednego nie pojawia się w drugim.
  const ZNAK={czekanie:/Szukam GPS\./,utrata:/Bez sygnału GPS\./,pauza:/^Pauza$[\s\S]*Wznów/m,odzyskanie:/Trening został przerwany/,zakonczony:/^Gotowe$/m},pomylki=Object.entries(ZNAK).flatMap(([k,w])=>Object.entries(stany).filter(([n,t])=>w.test(t)!==(n===k)).map(([n])=>k+'/'+n))
  zapisz('sześć stanów odróżnia się po samym tekście',Object.keys(stany).length===6&&Object.values(stany).every(Boolean)&&!pomylki.length,pomylki.join()||'nagrywanie poznać po tym, że nie ma żadnego z pięciu zdań');writeFileSync(join(wyniki,'stany.json'),JSON.stringify(stany,null,2))

  // Plik dla BiegaMy One i droga przez prawdziwe One.
  const przewin=()=>sh('input','swipe','500','1500','500','500','300')
  const doPliku=async jak=>{przewin();await spij(1200);await dotknij(/^(Podsumowanie|Zapisz) do pliku$/);const pytanie=await czekaj(/Zapisać/,10);zdjecie('15-pytanie');await dotknij(jak);await spij(2000);await dotknij(/^SAVE$|^Zapisz$/i);return pytanie&&await czekaj(/(Podsumowanie zapisane|Trening zapisany w pliku)/,20)&&pytanie}
  const ok=await doPliku(/^(Bez trasy|Wybierz miejsce)$/i);await dotknij(/^Dobrze$/i);const json=sh('ls','/sdcard/Download').split('\n').map(x=>x.trim()).find(x=>x.endsWith('.json')),plik=join(wyniki,'bieg.json');writeFileSync(plik,sh('cat','/sdcard/Download/'+json))
  const one=spawnSync(process.execPath,['--no-warnings','--test',fileURLToPath(new URL('../../zgodnosc/plik-one.test.mjs',import.meta.url))],{encoding:'utf8',env:{...process.env,PLIK:plik,TZ:'Europe/Warsaw'}})
  zapisz('plik z telefonu w One: zapis, analiza, plan, ponowienie, poprawka, usunięcie i przywrócenie',ok&&one.status===0,one.status===0?json:one.stdout.slice(0,1500))
  // Ten sam plik z trasą, tylko po wyborze. Ostatnia próbka ma dystans z podsumowania, a droga po położeniach zgadza się z nim w granicach odbiornika.
  if(/Z trasą/.test(ok)){
    const pytanie=await doPliku(/^Z trasą$/i);await dotknij(/^Dobrze$/i);const nazwy=sh('ls','-t','/sdcard/Download').split('\n').map(x=>x.trim()).filter(x=>x.endsWith('.json')),o=JSON.parse(sh('cat',"'/sdcard/Download/"+nazwy[0]+"'")),pr=o.slad?.probki??[],zl=pr.filter(x=>x[2]!=null)
    const droga=zl.slice(1).reduce((n,x,i)=>n+(x[2]-zl[i][2])*6371008.8*Math.PI/180,0)
    zapisz('trening z trasą w jednym pliku: ostrzeżenie, zgodny dystans, bez właściciela i planu',[...Object.entries({ostrzezenie:/skąd wychodzisz/.test(pytanie),polozenia:zl.length>20,dystans:Math.abs(pr.at(-1)[1]-o.trening.metry)<=1,bezWlasciciela:!/lokalny|plan/.test(JSON.stringify(o))})].every(([k,x])=>x||(console.log('   nie zgadza się: '+k+' · ostatnia próbka '+JSON.stringify(pr.at(-1))+', podsumowanie '+o.trening.metry+', pytanie '+JSON.stringify(pytanie.slice(-300))),false))&&o.typ==='biegamy-trening',zl.length+' położeń, '+o.trening.metry+' m w podsumowaniu, '+Math.round(droga)+' m po śladzie razem z przerwami, pliki '+nazwy.length)
    writeFileSync(join(wyniki,'bieg-z-trasa.json'),JSON.stringify(o))
  }
  przewin();await spij(1200);await dotknij(/^Usuń trening$/);await dotknij(/^Tak, usuń$/);await spij(2000);const zostalo=pliki().length?dziennik().zdarzenia.filter(e=>e.typ==='polozenie').length:0;zapisz('usunięcie w telefonie zabiera trasę',zostalo===0)

  // NR-EMU: pierwszy pomiar z 31.12 miał jeden wpis i stanął. Układ kluczy odmawia zaraz po założeniu zapisu.
  console.log('   czyszczenie danych: '+sh('pm','clear',P).trim());await spij(6000);for(const z of ['ACCESS_FINE_LOCATION','ACCESS_COARSE_LOCATION','POST_NOTIFICATIONS'])sh('pm','grant',P,'android.permission.'+z)
  await otworz();await dotknij(/^Zacznij trening$/);await znajdz(/^Rozpocznij$/i,40);const uzbrojone=sh('content','delete','--uri','content://'+P+'.podglad/klucz');await dotknij(/^Rozpocznij$/i,5);await spij(20000);zdjecie('16-klucz')
  const log=adb('logcat','-d').split('\n').filter(w=>/NativeRun/.test(w)),odebrany=log.some(w=>/klucz odebrany/.test(w)),[p]=pliki(),w1=p?wpisow(p):0;await spij(6000);const w2=p?wpisow(p):0
  zapisz('NR-EMU: odmowa układu kluczy zaraz po starcie nie zatrzymuje pomiaru',odebrany&&trwa()&&w2>w1&&w1>15,'klucz '+(odebrany?'odebrany':'NIE ODEBRANY '+uzbrojone.trim())+', wierszy '+w1+' → '+w2+', usługa '+(trwa()?'trwa':'stoi')+', log: '+log.filter(w=>/zatrzymany/.test(w)).map(w=>w.split('NativeRun').at(-1).trim()).join(' | '))
  writeFileSync(join(wyniki,'nr-emu.txt'),[...log,tekst()].join('\n'))

  // Ponowna instalacja: telefon zaczyna od zera i znowu pyta o zgodę.
  adb('uninstall',P);zapisz('ponowna instalacja',/Success/.test(adb('install',apk)));await otworz();await dotknij(/^Zacznij trening$/);zapisz('po ponownej instalacji nie ma treningów i system znowu pyta o lokalizację',await znajdz(NIE,15)&&!pliki().length);zdjecie('17-od-nowa')
  kod=l.every(x=>x.ok)?0:1
}catch(e){console.log('PRZERWANE '+e.stack);zdjecie('awaria');console.log('EKRAN\n'+tekst())}
if(kod)console.log('OKNA '+sh('dumpsys','window','displays').split('\n').filter(w=>/mCurrentFocus|mFocusedApp/.test(w)).join(' ')+'\nOSTATNI LOG SYSTEMU\n'+adb('logcat','-d').split('\n').slice(-40).map(w=>w.slice(0,200)).join('\n'));
if(kod)console.log('LOG APLIKACJI\n'+adb('logcat','-d').split('\n').filter(w=>/NativeRun|E AndroidRuntime|(?:ActivityManager|ActivityTaskManager).*(?:biegamy|ANR)/.test(w)).slice(-60).join('\n'))
podajnik.kill();writeFileSync(join(wyniki,'odbior.json'),JSON.stringify(l,null,2));console.log(l.filter(x=>x.ok).length+'/'+l.length);process.exit(kod)
