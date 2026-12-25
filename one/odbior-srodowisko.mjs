// Kontrola środowiska odbiorowego One. Uruchom przed testami i próbami Chromium:
//   node one/odbior-srodowisko.mjs
// Kod wyjścia 0 znaczy: wynik testów z tego środowiska wolno liczyć. Każdy inny znaczy: wynik jest NIEWAŻNY,
// a nie „zaliczony z wyjątkami”. Brakujący program daje porażki, które wyglądają jak błędy kodu, i pominięcia,
// które wyglądają jak sukces. Opis: SRODOWISKO-ODBIORU.md.
import {existsSync,readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {join} from 'node:path'

const tu=import.meta.dirname
const program=(nazwa,arg,wzor)=>{
  const r=spawnSync(nazwa,arg,{encoding:'utf8',timeout:20000})
  if(r.error||r.status!==0)return {ok:false,opis:'nie uruchamia się'}
  const w=(r.stdout+r.stderr).trim().split('\n')[0]
  return {ok:!wzor||wzor.test(w),opis:w.slice(0,70)}
}
const POSTGRES=['16','17','15'].map(w=>'/usr/lib/postgresql/'+w+'/bin').find(p=>existsSync(join(p,'initdb')))
const chromium=process.env.BM_CHROMIUM
export const WYMAGANIA=[
  ['Node.js 24.12.0',()=>({ok:process.version==='v24.12.0',opis:process.version}),'wszystkie testy; inna wersja zmienia zachowanie node:sqlite i node:test'],
  ['strefa Europe/Warsaw',()=>{const s=Intl.DateTimeFormat().resolvedOptions().timeZone;return {ok:s==='Europe/Warsaw',opis:s}},'kalendarz odznak, tygodnie planu, próby Chromium'],
  ['node one/instaluj.mjs',()=>{
    const brak=[['next-lokalny','Czesław Next'],['world/node_modules/three','World']].filter(([p])=>!existsSync(join(tu,p))).map(([,n])=>n)
    return {ok:!brak.length,opis:brak.length?'brak: '+brak.join(', '):'next-lokalny i world gotowe'}
  },'testy Android, Play, pakietu i serwera oraz większość prób Chromium'],
  ['rsync',()=>program('rsync',['--version'],/rsync\s+version 3\./),'kopie zapasowe i wydania (hosting-*)'],
  ['caddy 2.10.x',()=>program('caddy',['version'],/^v2\.10\./),'migracja-przejscie, próba https'],
  ['age',()=>program('age',['--version']),'szyfrowanie kopii (hosting-kopie)'],
  ['sshd',()=>{const jest=existsSync('/usr/sbin/sshd');return {ok:jest,opis:jest?'/usr/sbin/sshd':'brak /usr/sbin/sshd'}},'próba instalatora: druga lokalizacja kopii przez prawdziwy SSH na tym komputerze'],
  ['Postgres 15, 16 lub 17',()=>({ok:!!POSTGRES,opis:POSTGRES??'brak initdb w /usr/lib/postgresql/*/bin'}),'testy migracja-* i rc3-*; bez niego są pomijane'],
  ['BM_CHROMIUM',()=>!chromium||!existsSync(chromium)?{ok:false,opis:chromium?'brak pliku '+chromium:'zmienna nieustawiona'}:program(chromium,['--version']),'wszystkie próby Chromium'],
  ['python3 z Pillow',()=>program('python3',['-I','-c','import PIL;print("Pillow",PIL.__version__)']),'każde zdjęcie: serwer dekoduje JPEG przez heritage/jpeg.py. Bez Pillow każde wysłanie zdjęcia kończy się kodem 415'],
  ['python3 z playwright',()=>program('python3',['-c','import playwright.sync_api,sys;print("python",sys.version.split()[0])']),'próby Chromium pisane w Pythonie'],
]
export function sprawdz(wymagania=WYMAGANIA){
  return wymagania.map(([nazwa,test,poCo])=>{
    let w
    try{w=test()}catch(e){w={ok:false,opis:String(e.message).slice(0,70)}}
    return {nazwa,poCo,...w}
  })
}
if(process.argv[1]&&import.meta.filename===process.argv[1]){
  const w=sprawdz(),brak=w.filter(x=>!x.ok)
  for(const x of w)console.log((x.ok?'JEST  ':'BRAK  ')+x.nazwa.padEnd(24)+x.opis+(x.ok?'':'\n      potrzebne do: '+x.poCo))
  if(brak.length){
    console.error('\nŚRODOWISKO NIEKOMPLETNE ('+brak.length+'). Wyniki testów z tego środowiska są NIEWAŻNE, nie zaliczone.')
    process.exit(1)
  }
  console.log('\nŚrodowisko kompletne. Testy na tym komputerze: '+readdirSync(tu).filter(n=>n.endsWith('.test.mjs')).length+' plików w one/.')
}
