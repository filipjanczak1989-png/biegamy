// Celowe usterki w kopii szyfrowanego zapisu, kopii z hasłem i kolejki wysyłki: czy SamokontrolaZapisu je wykrywa.
// KOTLINC=/ścieżka/kotlinc node native-run/zgodnosc/usterki-zapisu.mjs /tmp/usterki-zapisu
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync,rmSync,cpSync,mkdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const A=fileURLToPath(new URL('../android',import.meta.url)),T=process.argv[2],KOTLINC=process.env.KOTLINC
if(!T||!KOTLINC){console.error('Podaj katalog roboczy i KOTLINC.');process.exit(2)}
rmSync(T,{recursive:true,force:true});mkdirSync(T,{recursive:true})
for(const m of ['silnik','dziennik','wysylka','odtworz'])cpSync(A+'/'+m+'/src/main',T+'/'+m,{recursive:true})
const D=T+'/dziennik/kotlin/run/biegamy/bieg/dziennik/',W=T+'/wysylka/kotlin/run/biegamy/bieg/wysylka/',M=[
[D+'Szyfr.kt','skrot + ByteArray(8)','ByteArray(8)'],
[D+'Szyfr.kt','if (w == null) { zly = true; break }','if (w == null) continue'],
[D+'Szyfr.kt','val iv = losowe(12)','val iv = ByteArray(12)'],
[D+'Szyfr.kt','private val skrot = Aes.skrot(wiersz)','private val skrot = Aes.skrot(sesja.toByteArray())'],
[D+'Kopia.kt','"|$nr|$ostatni"','"|$ostatni"'],
[D+'Magazyn.kt','        if (wycofana(p.sesja)) return Przywrocony.usuniety\n',''],
[D+'Magazyn.kt','stare == null || stare.uszkodzony != null && !stare.nowsza -> Przywrocony.naprawiony','stare == null || stare.uszkodzony != null && !stare.nowsza -> return Przywrocony.inny'],
[D+'Magazyn.kt','stare.zdarzenia.size >= nowe.zdarzenia.size -> return','false -> return'],
[D+'Magazyn.kt','o.zdarzenia.isEmpty() && o.uszkodzony == null && !o.nowsza','o.zdarzenia.isEmpty()'],
[D+'Magazyn.kt','.filterNot(::wycofana)',''],
[D+'Magazyn.kt','check(!wycofana(sesja)) { "Trening usunięty." }; ',''],
[D+'Magazyn.kt','katalog.mkdirs(); dokonczWycofania()','katalog.mkdirs()'],
[D+'Magazyn.kt','= !wycofana(sesja) && plik','= plik'],
[D+'Magazyn.kt','        check(!plik(sesja).exists()) { "Telefon nie skasował zapisu treningu." }\n',''],
[D+'Podsumowanie.kt','if (zdarzenia.last().tresc !is Zakoncz) return null\n',''],
[W+'Kolejka.kt','val w = if (x.moglDojsc) x else zapisz(x.copy(moglDojsc = true))','val w = x'],
[W+'Kolejka.kt',"|| x.stan == StanWysylki.oczekuje && m[\"odcisk\"] != x.odcisk",''],
[W+'Kolejka.kt','|| m["konto"] != p.konto',''],
[W+'Kolejka.kt','if (x.stan == StanWysylki.wycofanie && nowy.stan != StanWysylki.wycofany)','if (false)'],
[W+'Kolejka.kt','if (x.konto != p.konto) { if','if (false) { if'],
[W+'Kolejka.kt','if (t.odcisk != x.odcisk)','if (false)'],
[W+'Kolejka.kt','throw BladKontraktu("wycofany")','Unit'],
[W+'Kolejka.kt','zegar() + (minOf(6.0 * H,','zegar() + (minOf(60.0 * H,'],
[W+'Http.kt','u.scheme == "https" ||','u.scheme == "https" || u.scheme == "http" ||'],
]
// Numer wpisu pod podpisem sesji i liczba treningów w ostatnim rekordzie kopii to druga linia: bez nich to samo łapią numer w dzienniku i numer rekordu.
// Zamiany ruchu 0 na brak też tu nie ma: silnik sam oddaje wtedy null.
let wykryte=0
for(const [p,a,b] of M){
  const s=readFileSync(p,'utf8');if(s.split(a).length!==2){console.log('NIE PASUJE '+a);continue}
  writeFileSync(p,s.replace(a,()=>b))
  const k=spawnSync(KOTLINC,['-nowarn','-jvm-target','17',T+'/silnik',T+'/dziennik',T+'/wysylka',T+'/odtworz','-include-runtime','-d',T+'/m.jar'],{encoding:'utf8'})
  writeFileSync(p,s)
  if(k.status!==0){console.log('NIE KOMPILUJE '+a+k.stderr.slice(-300));continue}
  const r=spawnSync('java',['-Dfile.encoding=UTF-8','-cp',T+'/m.jar','SamokontrolaZapisuKt'],{encoding:'utf8'})
  wykryte+=r.status!==0;console.log((r.status!==0?'WYKRYTA ':'PRZESZŁA ')+a.slice(0,80).replace(/\n\s*/g,' '))
}
console.log(wykryte+'/'+M.length)
process.exit(wykryte===M.length?0:1)
