// Bramka izolacji poleceń. Każde polecenie serwera One, tożsamości i Heritage musi być w rejestrze convergence/izolacja-rejestr.json.
// Nowe polecenie bez wpisu zatrzymuje tę próbę: autor wskazuje, czy próby odbioru mają dla niego podłożone dane (zeZnacznikiem),
// czy nie (bezZnacznika). Lista odczytów bez podłożonych danych nie może rosnąć po cichu.
// Rejestr sprawdzany statycznie, dodatkowa próba Alpha na serwerze. Prawdziwość wpisów zeZnacznikiem sprawdzają odbiór 12 i pełny odbiór 5 na prawdziwym serwerze.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {nazwyPolecen,POMIN} from './convergence/przeglad-odbioru.mjs'

const rejestr=()=>JSON.parse(readFileSync(new URL('convergence/izolacja-rejestr.json',import.meta.url),'utf8'))
const wszystkie=n=>[...n.one.map(x=>'one:'+x),...n.genesis.map(x=>'genesis:'+x),...n.heritage.map(x=>'heritage:'+x)]
// Dług na 24.12.2026: tyle odczytów jest w przeglądzie bez podłożonych danych. Liczbę wolno tylko zmniejszać.
// 107 po złożeniu 41bf2d25. Podniesione do 109 przy scaleniu 13e85d93: licznik nowych zgłoszeń bólu i odczyt porównywarki zawodników
// są w przeglądzie niepowołanych sesji, ale bez podłożonych danych. Treść zgłoszeń bólu ma własną próbę ze znacznikiem (odbiór 14b).
// 25.12.2026 obniżone do 106: trzy wpisy były wiadomościami z ramki modułu, a nie poleceniami serwera.
const LIMIT_BEZ_ZNACZNIKA=106
const SWIATY=['beta','pelny','bol','alpha','prywatny'],POWODY=['zmienia','bez-znacznika']

export function sprawdz(nazwy,r){
  const bledy=[],ze=Object.keys(r.zeZnacznikiem),bez=Object.keys(r.bezZnacznika),znane=new Set([...ze,...bez])
  for(const n of nazwy)if(!znane.has(n))bledy.push('nowe polecenie bez wpisu w rejestrze izolacji: '+n)
  for(const n of znane)if(!nazwy.includes(n))bledy.push('wpis rejestru dla polecenia, którego nie ma: '+n)
  for(const n of ze)if(bez.includes(n))bledy.push('polecenie w obu listach: '+n)
  for(const [n,gdzie] of Object.entries(r.zeZnacznikiem))if(!Array.isArray(gdzie)||!gdzie.length||gdzie.some(g=>!SWIATY.includes(g)))bledy.push('zeZnacznikiem bez wskazania próby: '+n)
  for(const [n,powod] of Object.entries(r.bezZnacznika))if(!POWODY.includes(powod))bledy.push('bezZnacznika z nieznanym powodem: '+n)
  const dlug=Object.values(r.bezZnacznika).filter(p=>p==='bez-znacznika').length
  if(dlug>LIMIT_BEZ_ZNACZNIKA)bledy.push('odczytów bez podłożonych danych jest '+dlug+', a limit to '+LIMIT_BEZ_ZNACZNIKA+': podłóż dane w próbie odbioru albo świadomie podnieś limit')
  return bledy
}

test('izolacja poleceń: każde polecenie serwera jest w rejestrze, żadne nie doszło po cichu',()=>{
  const bledy=sprawdz(wszystkie(nazwyPolecen()),rejestr())
  assert.deepEqual(bledy,[],'Polecenia poza rejestrem izolacji. Dopisz je do one/convergence/izolacja-rejestr.json: do zeZnacznikiem, jeśli próby odbioru mają dla nich podłożone dane (wtedy odbiór 12 albo pełny odbiór 5 to potwierdzi), albo do bezZnacznika z powodem.')
})

test('izolacja poleceń: polecenia pominięte w przeglądzie to krótka, jawna lista, a nie sposób na obejście bramki',()=>{
  assert.deepEqual([...POMIN].sort(),['demo','genesis','heritage','kontekst','obserwuj','odwolaj','opusc','usunKonto','wejscie','wyjdz','wyloguj','zamknijOrganizacje','zmien'])
})

test('izolacja poleceń, samokontrola: bramka łapie nowe polecenie, martwy wpis, polecenie w obu listach, zły wpis i rosnący dług',()=>{
  const nazwy=wszystkie(nazwyPolecen()),r=rejestr()
  assert.deepEqual(sprawdz(nazwy,r),[])
  const zmien=f=>{const k=structuredClone(r);f(k);return sprawdz(nazwy,k)}
  assert.match(sprawdz([...nazwy,'one:noweTajnePolecenie'],r).join(),/nowe polecenie bez wpisu.*one:noweTajnePolecenie/)
  assert.match(zmien(k=>{k.bezZnacznika['one:dawnoUsuniete']='zmienia'}).join(),/którego nie ma: one:dawnoUsuniete/)
  assert.match(zmien(k=>{k.bezZnacznika['one:treningi']='zmienia'}).join(),/w obu listach: one:treningi/)
  assert.match(zmien(k=>{k.zeZnacznikiem['one:treningi']=[]}).join(),/bez wskazania próby: one:treningi/)
  assert.match(zmien(k=>{k.zeZnacznikiem['one:treningi']=['gdzies']}).join(),/bez wskazania próby/)
  assert.match(zmien(k=>{k.bezZnacznika[Object.keys(k.bezZnacznika)[0]]='bo tak'}).join(),/nieznanym powodem/)
  assert.match(zmien(k=>{const [n]=Object.keys(k.zeZnacznikiem);delete k.zeZnacznikiem[n];k.bezZnacznika[n]='bez-znacznika'}).join(),/limit to 106/)
  // Wykrywanie poleceń widzi każdy sposób, w jaki One je dziś rejestruje: listy ról, moduły klubu, tożsamość i Heritage.
  for(const n of ['one:treningi','one:notatkiTrenera','one:studio','one:napisz','one:zapiszZawody','one:warsztat','genesis:zgody','genesis:udzielZdrowie','heritage:pokazFoto','heritage:strona'])assert.ok(nazwy.includes(n),n)
})

test('Alpha • prywatny szkic ma znacznik wyłącznie właściwego zawodnika',async t=>{
  const {swiat}=await import('./convergence/swiat-fit.mjs')
  const {createHmac,randomBytes}=await import('node:crypto')
  const {fileURLToPath}=await import('node:url')
  const {mkdtempSync,writeFileSync,rmSync}=await import('node:fs')
  const {tmpdir}=await import('node:os')
  const {join}=await import('node:path')
  const tmp=mkdtempSync(join(tmpdir(),'one-alpha-'))
  const sekret=randomBytes(32),plik=join(tmp,'sekret')
  writeFileSync(plik,sekret,{mode:0o600})
  const env={BM_ALPHA_DRAFT_SECRET:plik,BM_ONE_ALPHA:fileURLToPath(new URL('alpha/mobile/przyklad.json',import.meta.url))}
  for(const [k,v] of Object.entries(env)){
    const stary=process.env[k]
    t.after(()=>{if(stary===undefined)delete process.env[k];else process.env[k]=stary})
    process.env[k]=v
  }
  t.after(()=>rmSync(tmp,{recursive:true}))
  const x=await swiat(t,{srodowisko:{director:true,beta:'Laboratorium'}})
  const polecenie='kluczSzkicu',ania=await x.wejdz('ania')
  const owner=JSON.stringify(['one-szkic-1-','bm','ania','zawodnik'])
  const znacznik=createHmac('sha256',sekret).update(owner).digest('hex').slice(0,32)
  const widoczne=Object.entries(rejestr().zeZnacznikiem).filter(([,v])=>v.includes('alpha')).map(([n])=>n)
  assert.deepEqual(widoczne,['one:'+polecenie])
  const a=await x.s.post(polecenie,{},ania)
  assert.ok(a.s===200&&a.j.kod===znacznik&&a.j.owner===owner)
  const e=await x.s.post(polecenie,{konto:'ania'},await x.wejdz('ela'))
  assert.ok(e.s===200&&e.j.kod!==znacznik&&e.j.owner!==owner)
  const odmowa=r=>assert.ok([401,403,409].includes(r.s)&&!JSON.stringify(r.j).includes(znacznik))
  for(const s of [null,await x.wejdz('ewa','wlasciciel')])
    odmowa(await x.s.post(polecenie,{},s))
  // Trener dostaje wyłącznie własny klucz, nawet gdy poda numer podopiecznego.
  const tr=await x.s.post(polecenie,{konto:'ania',cel:'ania'},await x.wejdz('piotr','trener'))
  assert.ok(tr.s===200&&tr.j.kod!==znacznik&&tr.j.owner===JSON.stringify(['one-szkic-1-','bm','piotr','trener']))
  odmowa(await x.s.surowe(polecenie,{},ania,-1))
  await x.s.ok('wyjdz',{},ania)
  odmowa(await x.s.post(polecenie,{},ania))
})
test('ochrona niezapisanego biegu działa także poza kanałem Alpha: własny klucz zawodnika, odmowa dla pozostałych ról',async t=>{
  const {swiat}=await import('./convergence/swiat-fit.mjs'),x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}})
  const a=await x.s.post('kluczSzkicu',{},await x.wejdz('ania')),e=await x.s.post('kluczSzkicu',{},await x.wejdz('ela'))
  assert.deepEqual([a.s,e.s,/^[a-f0-9]{32}$/.test(a.j.kod),a.j.kod===e.j.kod],[200,200,true,false])
  for(const s of [null,await x.wejdz('ewa','wlasciciel')])assert.ok([401,403].includes((await x.s.post('kluczSzkicu',{},s)).s))
})
