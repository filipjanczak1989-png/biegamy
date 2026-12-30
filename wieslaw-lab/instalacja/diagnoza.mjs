// Diagnoza instalacji APK na telefonie. Zbiera dowody i nie zgaduje: każde ustalenie ma stan „potwierdzone”, „wykluczone” albo „nieznane”.
// node wieslaw-lab/instalacja/diagnoza.mjs --apk <plik.apk>              sam plik i, jeśli jest adb, sam telefon (tylko odczyt)
// node wieslaw-lab/instalacja/diagnoza.mjs --apk <plik.apk> --instaluj   dodatkowo próba instalacji z limitem czasu i wycinkiem dziennika systemu
// Nie wypisuje numeru seryjnego, kont ani listy innych aplikacji. Sam z siebie niczego nie odinstalowuje.
import {createHash} from 'node:crypto'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const SCHEMATY={0x7109871a:'v2',0xf05368c0:'v3',0x1b93ad61:'v3.1'}
const KODY=Object.freeze({
  INSTALL_FAILED_UPDATE_INCOMPATIBLE:'W telefonie jest już ta aplikacja z innym podpisem. Nowa paczka jej nie zastąpi, dopóki podpis się nie zgadza.',
  INSTALL_FAILED_VERSION_DOWNGRADE:'W telefonie jest nowszy numer wersji niż w paczce.',
  INSTALL_FAILED_OLDER_SDK:'Paczka wymaga nowszego Androida, niż ma telefon.',
  INSTALL_FAILED_NO_MATCHING_ABIS:'Paczka zawiera kod maszynowy tylko dla innej architektury procesora.',
  INSTALL_FAILED_INSUFFICIENT_STORAGE:'Za mało wolnego miejsca w telefonie.',
  INSTALL_FAILED_TEST_ONLY:'Paczka jest oznaczona jako testowa i system jej nie przyjmuje zwykłą drogą.',
  INSTALL_PARSE_FAILED_NO_CERTIFICATES:'Paczka nie ma podpisu, który ten Android rozumie.',
  INSTALL_FAILED_INVALID_APK:'Plik jest uszkodzony albo niepełny.',
  INSTALL_FAILED_USER_RESTRICTED:'Telefon odrzucił instalację przez USB (ustawienie albo niepotwierdzone pytanie na ekranie).',
  INSTALL_FAILED_VERIFICATION_FAILURE:'Instalację zatrzymała weryfikacja aplikacji w telefonie.',
  INSTALL_FAILED_ABORTED:'Instalacja została przerwana w telefonie.'
})
const sha256=b=>createHash('sha256').update(b).digest('hex')

// Czyta paczkę bez Android SDK: listę plików, architektury kodu maszynowego, schematy podpisu i odcisk certyfikatu.
export function czytajApk(b){
  let k=-1
  for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(b.readUInt32LE(i)===0x06054b50){k=i;break}
  if(k<0)return {blad:'to nie jest archiwum ZIP'}
  const ile=b.readUInt16LE(k+10),katalog=b.readUInt32LE(k+16),pliki=[]
  for(let p=katalog,n=0;n<ile&&p+46<=b.length&&b.readUInt32LE(p)===0x02014b50;n++){
    const dl=b.readUInt16LE(p+28)
    pliki.push(b.toString('utf8',p+46,p+46+dl))
    p+=46+dl+b.readUInt16LE(p+30)+b.readUInt16LE(p+32)
  }
  if(pliki.length!==ile)return {blad:'uszkodzony spis plików'}
  const abi=[...new Set(pliki.map(x=>/^lib\/([^/]+)\/[^/]+\.so$/.exec(x)?.[1]).filter(Boolean))].sort()
  const wynik={pliki:pliki.length,manifest:pliki.includes('AndroidManifest.xml'),dex:pliki.filter(x=>/^classes\d*\.dex$/.test(x)).length,abi,
    podpisy:pliki.some(x=>/^META-INF\/[^/]+\.(RSA|DSA|EC)$/.test(x))?['v1']:[],odcisk:null,sha256:sha256(b)}
  if(katalog>=32&&b.toString('latin1',katalog-16,katalog)==='APK Sig Block 42'){
    const rozmiar=Number(b.readBigUInt64LE(katalog-24)),start=katalog-rozmiar-8
    for(let p=start+8;start>=0&&p+12<=katalog-24;){
      const dl=Number(b.readBigUInt64LE(p)),id=b.readUInt32LE(p+8)
      if(dl<4||p+8+dl>katalog-24)break
      if(SCHEMATY[id]){
        wynik.podpisy.push(SCHEMATY[id])
        try{wynik.odcisk??=odciskZBloku(b.subarray(p+12,p+8+dl))}catch{}
      }
      p+=8+dl
    }
  }
  return wynik
}
// Blok v2 i v3: podpisujący → dane podpisane → skróty, certyfikaty. Każdy poziom ma czterobajtową długość.
function odciskZBloku(v){
  const pole=(x,p)=>{const dl=x.readUInt32LE(p);if(p+4+dl>x.length)throw Error('zakres');return [x.subarray(p+4,p+4+dl),p+4+dl]}
  const [podpisujacy]=pole(v,0),[pierwszy]=pole(podpisujacy,0),[dane]=pole(pierwszy,0),[,poSkrotach]=pole(dane,0),[certyfikaty]=pole(dane,poSkrotach),[cert]=pole(certyfikaty,0)
  return sha256(cert)
}

// Ocena dowodów. Brak dowodu daje „nieznane”, nigdy domysł.
export function ocen({apk,telefon,zainstalowana,proba}={}){
  const u=[],dodaj=(kod,stan,dowod,dalej)=>u.push({kod,stan,dowod,...(dalej?{dalej}:{})})
  if(!apk||apk.blad)dodaj('plik','potwierdzone','Plik nie jest poprawną paczką'+(apk?.blad?': '+apk.blad:'')+'.','Pobierz paczkę ponownie i porównaj sumę SHA-256 z raportem integratora. Załącznik z GitHuba jest archiwum ZIP: instaluje się plik .apk ze środka.')
  else{
    dodaj('plik',apk.manifest&&apk.dex>0?'wykluczone':'potwierdzone','Archiwum czytelne, '+apk.pliki+' plików, manifest '+(apk.manifest?'jest':'brak')+', kod '+(apk.dex?'jest':'brak')+'.')
    if(apk.oczekiwanaSuma)dodaj('suma',apk.oczekiwanaSuma===apk.sha256?'wykluczone':'potwierdzone','Suma pliku '+apk.sha256+(apk.oczekiwanaSuma===apk.sha256?' zgadza się z opisem.':' różni się od opisu '+apk.oczekiwanaSuma+'.'),apk.oczekiwanaSuma===apk.sha256?undefined:'To nie jest paczka z raportu. Nie instaluj jej.')
    const nowe=apk.podpisy.filter(x=>x!=='v1')
    dodaj('podpis-format',nowe.length?'wykluczone':'potwierdzone','Schematy podpisu w paczce: '+(apk.podpisy.join(', ')||'brak')+'.',nowe.length?undefined:'Android 11 i nowsze wymagają schematu v2 albo nowszego przy paczkach dla API 30+.')
    if(telefon?.abi?.length)dodaj('architektura',!apk.abi.length||apk.abi.some(x=>telefon.abi.includes(x))?'wykluczone':'potwierdzone',apk.abi.length?'Paczka ma kod maszynowy dla: '+apk.abi.join(', ')+'. Telefon obsługuje: '+telefon.abi.join(', ')+'.':'Paczka nie zawiera kodu maszynowego, więc działa na każdej architekturze. Telefon: '+telefon.abi.join(', ')+'.')
    else dodaj('architektura',apk.abi.length?'nieznane':'wykluczone',apk.abi.length?'Paczka ma kod maszynowy dla: '+apk.abi.join(', ')+'. Architektura telefonu nieodczytana.':'Paczka nie zawiera kodu maszynowego, więc architektura telefonu nie ma znaczenia.')
    if(Number.isInteger(apk.minSdk)&&Number.isInteger(telefon?.sdk))dodaj('android',telefon.sdk>=apk.minSdk?'wykluczone':'potwierdzone','Paczka wymaga API '+apk.minSdk+', telefon ma API '+telefon.sdk+'.')
    else dodaj('android','nieznane','Wymagane API paczki: '+(apk.minSdk??'nieodczytane (potrzebne aapt z Android SDK)')+'. API telefonu: '+(telefon?.sdk??'nieodczytane')+'.')
    if(zainstalowana===null)dodaj('podpis-zgodnosc','wykluczone','W telefonie nie ma wcześniejszej wersji tej aplikacji, więc nie ma konfliktu podpisu ani numeru wersji.')
    else if(zainstalowana?.odcisk&&apk.odcisk){
      const zgodny=zainstalowana.odcisk===apk.odcisk
      dodaj('podpis-zgodnosc',zgodny?'wykluczone':'potwierdzone','Odcisk podpisu w telefonie '+zainstalowana.odcisk.slice(0,16)+'…, w paczce '+apk.odcisk.slice(0,16)+'…: '+(zgodny?'ten sam.':'różne.'),zgodny?undefined:'Android nie zastąpi aplikacji paczką o innym podpisie. Trzeba odinstalować starą (znikają zapisane w niej treningi) albo podpisywać wydania stałym kluczem.')
    }else dodaj('podpis-zgodnosc','nieznane','Nie udało się porównać podpisu paczki z aplikacją w telefonie.')
  }
  if(Number.isFinite(telefon?.wolneMB))dodaj('miejsce',telefon.wolneMB>=200?'wykluczone':'potwierdzone','Wolne miejsce na dane: '+Math.round(telefon.wolneMB)+' MB.')
  if(telefon?.stanAdb&&telefon.stanAdb!=='device')dodaj('polaczenie','potwierdzone','Stan połączenia adb: '+telefon.stanAdb+'.',telefon.stanAdb==='unauthorized'?'Na ekranie telefonu czeka pytanie o zgodę na debugowanie z tego komputera.':'Sprawdź kabel, tryb USB i czy debugowanie jest włączone.')
  if(proba){
    const kod=/INSTALL_[A-Z_]+|DELETE_FAILED_[A-Z_]+/.exec(proba.wyjscie??'')?.[0]
    if(proba.przerwana)dodaj('instalacja','potwierdzone','Polecenie instalacji nie skończyło się w '+Math.round(proba.ms/1000)+' s i zostało przerwane.','Powtórz z odblokowanym ekranem i patrz na telefon: adb czeka, gdy telefon wyświetla pytanie (na przykład o skanowanie aplikacji). Zapisz dosłowną treść pytania.')
    else if(/^Success\s*$/m.test(proba.wyjscie??''))dodaj('instalacja','wykluczone','adb zwrócił Success po '+Math.round(proba.ms/1000)+' s.'+(proba.widocznaPo?' Aplikacja jest na liście pakietów.':' Aplikacji nie ma jednak na liście pakietów.'),'Ikona trafia do szuflady aplikacji, nie na ekran główny.')
    else dodaj('instalacja','potwierdzone','Instalacja odrzucona: '+(kod??'bez kodu')+'.'+(kod&&KODY[kod]?' '+KODY[kod]:''),kod?undefined:'Zachowaj pełne wyjście polecenia.')
    if(proba.dziennik?.length)dodaj('dziennik-systemu','nieznane','Wiersze dziennika systemu o instalacji: '+proba.dziennik.length+'. Do przeczytania przez człowieka, nie do automatycznego werdyktu.')
  }
  return u
}

function adb(args,opcje={}){
  const r=spawnSync('adb',args,{encoding:'utf8',timeout:opcje.limit??20000,maxBuffer:1<<26,windowsHide:true})
  return {ok:r.status===0,wyjscie:(r.stdout??'')+(r.stderr??''),przerwana:r.error?.code==='ETIMEDOUT',brak:r.error?.code==='ENOENT'}
}
function zbierz(plik,{instaluj,pakiet}){
  const apk=czytajApk(readFileSync(plik)),stan=adb(['get-state'])
  if(stan.brak)return {apk,uwaga:'Nie znaleziono adb. Zbadano sam plik.'}
  const stanAdb=stan.ok?stan.wyjscie.trim():/unauthorized|offline|no devices/.exec(stan.wyjscie)?.[0]??'brak urządzenia'
  if(stanAdb!=='device')return {apk,telefon:{stanAdb}}
  const prop=x=>adb(['shell','getprop',x]).wyjscie.trim(),df=adb(['shell','df','/data']).wyjscie.trim().split('\n').at(-1)?.split(/\s+/)
  const telefon={stanAdb,model:prop('ro.product.model'),android:prop('ro.build.version.release'),sdk:Number(prop('ro.build.version.sdk')),abi:prop('ro.product.cpu.abilist').split(',').filter(Boolean),wolneMB:df?.[3]?Number(df[3])/1024:undefined}
  let zainstalowana
  if(pakiet){
    const sciezka=/package:(\S+base\.apk)/.exec(adb(['shell','pm','path',pakiet]).wyjscie)?.[1]
    if(!sciezka)zainstalowana=null
    else{
      const katalog=mkdtempSync(join(tmpdir(),'diagnoza-')),lokalny=join(katalog,'zainstalowana.apk')
      try{zainstalowana=adb(['pull',sciezka,lokalny],{limit:60000}).ok?{odcisk:czytajApk(readFileSync(lokalny)).odcisk}:{}}finally{rmSync(katalog,{recursive:true,force:true})}
    }
  }
  let proba
  if(instaluj){
    adb(['logcat','-c'])
    const t=Date.now(),r=adb(['install','-r',plik],{limit:180000})
    proba={ms:Date.now()-t,wyjscie:r.wyjscie.trim(),przerwana:r.przerwana,widocznaPo:pakiet?adb(['shell','pm','path',pakiet]).wyjscie.includes('package:'):undefined,
      dziennik:adb(['logcat','-d','-v','brief','-t','2000']).wyjscie.split('\n').filter(x=>/INSTALL_|PackageInstaller|PackageManager|installd|Finsky|VerifyApps|PlayProtect/i.test(x)&&(!pakiet||x.includes(pakiet)||/INSTALL_|Verif|Protect/i.test(x))).slice(-60)}
  }
  return {apk,telefon,zainstalowana,proba}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const a=process.argv.slice(2),wartosc=n=>a.includes(n)?a[a.indexOf(n)+1]:undefined,plik=wartosc('--apk')
  if(!plik){console.error('Użycie: node diagnoza.mjs --apk <plik.apk> [--pakiet run.biegamy.bieg.lab] [--suma <sha256 z raportu>] [--min-sdk 28] [--instaluj]');process.exit(2)}
  const d=zbierz(plik,{instaluj:a.includes('--instaluj'),pakiet:wartosc('--pakiet')??'run.biegamy.bieg.lab'})
  if(!d.apk.blad){d.apk.oczekiwanaSuma=wartosc('--suma');if(wartosc('--min-sdk'))d.apk.minSdk=Number(wartosc('--min-sdk'))}
  const ustalenia=ocen(d)
  console.log(JSON.stringify({telefon:d.telefon&&{model:d.telefon.model,android:d.telefon.android,sdk:d.telefon.sdk,abi:d.telefon.abi},paczka:d.apk.blad?d.apk:{sha256:d.apk.sha256,odcisk:d.apk.odcisk,podpisy:d.apk.podpisy,abi:d.apk.abi},uwaga:d.uwaga,ustalenia,wyjscieInstalacji:d.proba?.wyjscie,dziennik:d.proba?.dziennik},null,1))
  process.exitCode=ustalenia.some(x=>x.stan==='potwierdzone')?1:0
}
