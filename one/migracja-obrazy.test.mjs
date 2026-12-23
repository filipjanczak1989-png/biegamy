import test,{after,before} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,readdirSync,statSync,symlinkSync,writeFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {jestPostgres} from './supabase-test/postgres.mjs'
import {plikiW} from './hosting/kopie.mjs'
import {KUBELKI,otworzObrazy,spakujObrazy} from './migracja/obrazy.mjs'
import {uid} from './migracja/stara-probna.mjs'
import {ath,scena} from './migracja/swiat-probny.mjs'

const pomin=jestPostgres?false:'brak Postgresa na tym komputerze',JPEG=readFileSync(new URL('./widoki/konta.jpg',import.meta.url))
let s,A,zdjecie
before(()=>{if(!pomin){s=scena();A=s.eksportuj();zdjecie=A.paczka.dane.wpisy.find(w=>w.zdjecie_sciezka)}},{timeout:120000})
after(()=>s?.zamknij())
let nr=0
function pobrane(pliki){
  const kat=s.sciezka('pobrane-'+(++nr))
  for(const k of Object.values(KUBELKI))mkdirSync(join(kat,k),{recursive:true})
  for(const [k,p,b] of pliki){const f=join(kat,k,p);mkdirSync(dirname(f),{recursive:true});typeof b==='string'&&b.startsWith('->')?symlinkSync(b.slice(2),f):writeFileSync(f,b)}
  return kat
}
const awatar=kto=>'avatars/'+ath(kto)+'.jpg',spakuj=(paczka,kat)=>{const cel=s.sciezka('obrazy-'+nr);return {cel,w:spakujObrazy({paczka,pobrane:kat,cel})}}
const polecenie=(...a)=>spawnSync(process.execPath,['--no-warnings',join(import.meta.dirname,'migracja/polecenie.mjs'),...a],{encoding:'utf8',env:{...process.env,TZ:'Europe/Warsaw'}})

test('paczka zdjęć: tylko zatwierdzone i tylko osób, które przechodzą. Nazwy z dysku nikt nie słucha',{skip:pomin},()=>{
  const {cel,w}=spakuj(A.paczka,pobrane([[KUBELKI.zdjecia,zdjecie.zdjecie_sciezka,JPEG],[KUBELKI.zdjecia,ath('ala')+'/'+uid(78)+'.jpg',JPEG],[KUBELKI.awatary,awatar('ala'),JPEG],
    [KUBELKI.awatary,awatar('darek'),JPEG],[KUBELKI.awatary,awatar('bartek'),'to nie jest zdjęcie'],[KUBELKI.awatary,awatar('celina'),Buffer.concat([JPEG,Buffer.alloc(1048576)])]]))
  assert.deepEqual(w,{zdjecia:1,awatary:1,brakZdjec:0,odrzucone:2})
  const skrot=createHash('sha256').update(JPEG).digest('hex')
  assert.deepEqual(readdirSync(cel).sort(),[skrot,'spis.json'].sort())
  assert.deepEqual(JSON.parse(readFileSync(join(cel,'spis.json'),'utf8')).map(x=>x.sciezka),[zdjecie.zdjecie_sciezka,awatar('ala')])
  assert.deepEqual([cel,join(cel,'spis.json')].map(p=>(statSync(p).mode&0o777).toString(8)),['700','600'])
  assert.throws(()=>spakujObrazy({paczka:A.paczka,pobrane:cel,cel}),/już istnieje/)
  const z=zmiana=>({...A.paczka,dane:{...A.paczka.dane,wpisy:A.paczka.dane.wpisy.map(x=>x.id===zdjecie.id?{...x,...zmiana}:x)}}),pliki=[[KUBELKI.zdjecia,zdjecie.zdjecie_sciezka,JPEG]]
  for(const zmiana of [{zdjecie_status:'odrzucone'},{ukryty_at:'2026-12-01T10:00:00Z'},{zdjecie_sciezka:ath('ala')+'/'+uid(77)+'.jpg'},{zdjecie_sciezka:'../../etc/passwd'}])
    assert.deepEqual(spakuj(z(zmiana),pobrane(pliki)).w,{zdjecia:0,awatary:0,brakZdjec:0,odrzucone:0},JSON.stringify(zmiana))
  const darka=ath('darek')+'/'+uid(76)+'.jpg'
  assert.equal(spakuj(z({athlete_id:ath('darek'),zdjecie_sciezka:darka}),pobrane([[KUBELKI.zdjecia,darka,JPEG]])).w.zdjecia,0,'autor wpisu nie przechodzi do One')
})

test('paczka zdjęć: brak pliku widać od razu, a dowiązania i podmieniony plik zatrzymują pracę',{skip:pomin},async()=>{
  assert.equal(spakuj(A.paczka,pobrane([])).w.brakZdjec,1)
  const obcy=s.sciezka('obcy.jpg')
  writeFileSync(obcy,JPEG)
  assert.throws(()=>spakuj(A.paczka,pobrane([[KUBELKI.awatary,awatar('ala'),'->'+obcy]])),e=>e.code==='ELOOP')
  const {cel}=spakuj(A.paczka,pobrane([[KUBELKI.awatary,awatar('ala'),JPEG]])),czytaj=otworzObrazy(cel),opis={org:'biegamy',autor:ath('ala'),magazyn:KUBELKI.awatary,sciezka:awatar('ala')}
  assert.ok((await czytaj(opis)).equals(JPEG))
  assert.equal(await czytaj({...opis,autor:ath('bartek')}),null)
  writeFileSync(join(cel,readdirSync(cel).find(n=>n!=='spis.json')),Buffer.concat([JPEG,Buffer.from('x')]))
  await assert.rejects(czytaj(opis),/Niezgodny skrót/)
})

test('te same zdjęcia z wiersza poleceń: spakowanie, wczytanie, powtórka i niepełny zestaw',{skip:pomin,timeout:120000},()=>{
  const bazy=s.nowy(),kopie=bazy+'-kopie',cel=s.sciezka('obrazy-cli'),kat=pobrane([[KUBELKI.zdjecia,zdjecie.zdjecie_sciezka,JPEG],[KUBELKI.awatary,awatar('ala'),JPEG]])
  assert.match(polecenie('obrazy',A.katalog,s.sciezka('nie-ma'),cel).stderr,/Brak katalogu wpisy-zdjecia/)
  const niepelny=polecenie('obrazy',A.katalog,pobrane([]),s.sciezka('obrazy-puste'))
  assert.deepEqual([niepelny.status,/Brakuje plików zatwierdzonych zdjęć: 1/.test(niepelny.stdout)],[1,true])
  assert.match(polecenie('obrazy',A.katalog,kat,cel).stdout,/^Zdjęcia przy wpisach 1, awatary 1\n$/)
  const wczytaj=(...a)=>polecenie('wczytaj',A.katalog,bazy,kopie,'--wlasciciel',ath('trener'),...a)
  assert.match(wczytaj('--obrazy',s.sciezka('nie-ma')).stderr,/ENOENT/)
  const w=wczytaj('--obrazy',cel)
  assert.equal(w.status,0,w.stderr)
  assert.match(w.stdout,/Zdjęcia przy wpisach 1, awatary do oceny moderatora 1\n[\s\S]*ROZLICZENIE: ZGODNE/)
  const stan=()=>{const db=new DatabaseSync(plikiW(bazy).heritage,{readOnly:true});try{return db.prepare('SELECT wpis,stan FROM hv_media ORDER BY stan').all().map(m=>[m.wpis.split(':')[0],m.stan])}finally{db.close()}}
  assert.deepEqual(stan(),[['awatar','oczekuje'],[zdjecie.id,'zatwierdzone']])
  assert.match(wczytaj('--obrazy',cel).stdout,/Zdjęcia przy wpisach 0, awatary do oceny moderatora 0\n/)
  assert.match(wczytaj().stdout,/^(?!.*Zdjęcia)[\s\S]*ROZLICZENIE: ZGODNE/)
  assert.equal(stan().length,2)
})
