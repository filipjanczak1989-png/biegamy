// Celowe usterki w kopii silnika Kotlin: czy porównanie ze wzorcem je wykrywa. Kompilator Kotlin podaje się w zmiennej KOTLINC, kopia idzie do katalogu z pierwszego argumentu.
// KOTLINC=/ścieżka/kotlinc node native-run/zgodnosc/usterki.mjs /tmp/usterki
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync,rmSync,cpSync,mkdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const NR=fileURLToPath(new URL('../',import.meta.url)),A=NR+'android',T=process.argv[2],KOTLINC=process.env.KOTLINC
if(!T||!KOTLINC){console.error('Podaj katalog roboczy i KOTLINC.');process.exit(2)}
;rmSync(T,{recursive:true,force:true});mkdirSync(T,{recursive:true})
for(const m of ['silnik','dziennik','odtworz'])cpSync(A+'/'+m+'/src/main',T+'/'+m,{recursive:true})
const S=T+'/silnik/kotlin/run/biegamy/bieg/silnik/',M=[
['Silnik.kt','max(0.0, wyprz - Progi.nawrotSzum * szum() - wDrodze)','max(0.0, wyprz - wDrodze)'],
['Silnik.kt','postoje -= oddaj; kotwicaA = odA1; kotwicaRuch = ruch() - oddaj\n        if','postoje -= 0.0; kotwicaA = odA1; kotwicaRuch = ruch() - oddaj\n        if'],
['Silnik.kt','if (w.daleko) ruszeniaOdrzucone++','if (w.daleko) ruszeniaOdrzucone += 2'],
['Silnik.kt','for (g in arrayOf(okrOd, etapOd))','for (g in arrayOf(okrOd))'],
['Silnik.kt','(teraz == null || strona(teraz) == k)','(true)'],
['Silnik.kt','kotwica = p; lamana','kotwica = q; lamana'],
['Silnik.kt','if (e.t == pauzaT && ostatnia != null)','if (false)'],
['Silnik.kt','if (kiedy == e.t) polozenie(p)',''],
['Silnik.kt','oknoOd = q.a',''],
['Silnik.kt','mediana(l) / .4549','mediana(l) / .4549 * 1.02'],
['Silnik.kt','max(wA(x), etapOd.a)','wA(x)'],
['Silnik.kt','&& !((ost.predkosc ?: -1.0) >= Progi.predkoscMarszu)',''],
['Progi.kt','krokSzum = 8.0','krokSzum = 7.95'],
['Progi.kt','ruszenieOsiadlMs = 20000.0','ruszenieOsiadlMs = 21000.0'],
['Prowadzenie.kt','k.kod == "w-tempie" && !mowione','false'],
]
let wykryte=0
for(const [f,a,b] of M){
  const s=readFileSync(S+f,'utf8');if(s.split(a).length!==2){console.log('NIE PASUJE '+a);continue}
  writeFileSync(S+f,s.replace(a,()=>b))
  const k=spawnSync(KOTLINC,['-nowarn','-jvm-target','17',T+'/silnik',T+'/dziennik',T+'/odtworz','-include-runtime','-d',T+'/m.jar'],{encoding:'utf8'})
  writeFileSync(S+f,s)
  if(k.status!==0){console.log('NIE KOMPILUJE '+a+k.stderr.slice(0,300));continue}
  const v=spawnSync('node',[NR+'kontrakt/sprawdz.mjs','java','-cp',T+'/m.jar','OdtworzKt'],{encoding:'utf8'}).stdout.trim().split('\n').at(-1)
  const r=spawnSync('node',[NR+'zgodnosc/porownaj.mjs','java','-Xmx2g','-cp',T+'/m.jar','OdtworzKt'],{encoding:'utf8',maxBuffer:1<<28}),l=r.stdout.split('\n').filter(x=>/^\d+\/\d+ /.test(x)).map(x=>x.split(' ')[0])
  wykryte+=r.status===1;console.log((r.status===1?'WYKRYTY ':'PRZESZEDŁ ')+a.slice(0,70).replace(/\n\s*/g,' ')+' → '+(b.slice(0,40)||'usunięte')+' · '+l.join(' ')+' · same wektory '+v)
}
console.log(wykryte+'/'+M.length)
process.exit(wykryte===M.length?0:1)
