// Panel mówi, czy komputer uruchomi BiegaMy One, zanim ktoś kliknie. Zielony napis przy brakującym pliku byłby gorszy niż brak napisu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gotowosc,manifest,NODE} from './gotowosc.mjs'
import {centrum} from './centrum.mjs'
import {laboratorium,poprzednieFolder,poprzednieSha,wspolneFolder,wspolneSha,wydanieOne} from './rc2.mjs'

const nowy=()=>mkdtempSync(join(tmpdir(),'bm-gotowosc-')),plik=(dir,n,t='')=>{mkdirSync(join(dir,n,'..'),{recursive:true});writeFileSync(join(dir,n),t)}
function wydanie(){
  const dir=nowy()
  for(const n of ['one/zywe/start.mjs','one/next-lokalny/czeslaw-next.html','one/world/node_modules/three/package.json'])plik(dir,n)
  return dir
}
function program(){
  const dir=nowy()
  plik(dir,'chrome.exe');mkdirSync(join(dir,'99.0.1.2'));mkdirSync(join(dir,'159.0.8154.112'))
  return join(dir,'chrome.exe')
}
const opis=(dir,extra={})=>({kopia:{dir,folder:'wspolne-abcdef12',sha:'abcdef12'.padEnd(40,'0'),sprawdz:async()=>{}},portWolny:true,node:NODE,chrome:program(),
  wykonaj:async p=>p==='git'?'git version 2.51.0':'12.0.0',miejsce:()=>({bavail:50,bsize:1e9}),...extra})
const po=(g,nazwa)=>g.wiersze.find(w=>w.nazwa===nazwa)

test('komplet: gotowe, z wersją Chrome z folderu obok programu i historią, która dopiero powstanie',async()=>{
  const g=await gotowosc(opis(wydanie()))
  assert.equal(g.gotowe,true)
  assert.ok(g.wiersze.every(w=>w.ok&&!w.rada),JSON.stringify(g.wiersze.filter(w=>!w.ok)))
  assert.equal(po(g,'Google Chrome').opis,'159.0.8154.112','najnowszy folder, a nie pierwszy alfabetycznie')
  assert.match(po(g,'Historia studia').opis,/pierwszym uruchomieniu/)
})

test('czego brakuje, to widać: inny Node, brak Chrome, brak folderu, zmienione pliki, składniki i miejsce. Każdy brak ma radę',async()=>{
  const dir=wydanie(),pusty=nowy(),bez=wydanie()
  plik(dir,'one/zywe-lokalne/stan.json',JSON.stringify({do:Date.parse('2026-12-25T20:00:00Z')}))
  assert.match(po(await gotowosc(opis(dir)),'Historia studia').opis,/do dnia 25 grudnia/)
  for(const [nazwa,zmiana] of [['Node.js',{node:'v22.0.0'}],['Google Chrome',{chrome:join(pusty,'chrome.exe')}],['Git',{wykonaj:async p=>{if(p==='git')throw Error();return '12'}}],
    ['Pliki wydania',{kopia:{dir:join(pusty,'nie-ma'),folder:'wspolne-abcdef12',sha:'a'.repeat(40),sprawdz:async()=>{}}}],['Pliki wydania',{kopia:{...opis(dir).kopia,sprawdz:async()=>{throw Error('Zmieniona kopia')}}}],
    ['Miejsce na dysku',{miejsce:()=>({bavail:1,bsize:1e9})}]]){
    const g=await gotowosc(opis(dir,zmiana)),w=po(g,nazwa)
    assert.deepEqual([g.gotowe,w.ok,w.konieczne],[false,false,true],nazwa)
    assert.ok(w.rada.length>15,nazwa)
  }
  const skladniki=await gotowosc(opis(bez.replace(/$/,''),{kopia:{...opis(bez).kopia,dir:(()=>{const d=nowy();plik(d,'one/zywe/start.mjs');return d})()}}))
  assert.deepEqual([skladniki.gotowe,po(skladniki,'Składniki').ok],[false,false])
})

test('rzeczy dodatkowe nie zatrzymują startu: zajęty port, brak Pillow i brak poprzedniego wydania',async()=>{
  const g=await gotowosc(opis(wydanie(),{portWolny:false,wykonaj:async p=>{if(p==='git')return 'git version 2.51.0';throw Error()},poprzednia:{dir:nowy(),sha:poprzednieSha}}))
  assert.equal(g.gotowe,true)
  assert.deepEqual(g.wiersze.filter(w=>!w.ok).map(w=>w.nazwa),['Próbny zegarek','Zdjęcia (Pillow)','Powrót'])
  assert.equal(po(await gotowosc(opis(wydanie(),{portWolny:false,portNasz:true})),'Próbny zegarek').ok,true,'własny port to nie konflikt')
  assert.doesNotMatch(JSON.stringify(g),/\/tmp\/|\/home\/|[A-Z]:\\\\/,'żadnych ścieżek w odpowiedzi panelu')
})

test('manifest: czyta go samo wydanie, a starsze bez manifestu to nie błąd',async()=>{
  const dir=wydanie()
  assert.equal(await manifest(dir),null)
  plik(dir,'one/convergence/manifest.mjs','')
  assert.deepEqual(await manifest(dir,async()=>'{"wydanie":"x"}'),{wydanie:'x'})
  assert.equal(await manifest(dir,async()=>'nie json'),null)
})

test('panel: stan komputera liczony raz i na żądanie, a trzy starty One mają osobne foldery i blokady',async t=>{
  let ile=0
  const stoi={dziala:()=>false,zegarek:()=>false,otworz:async()=>{throw Error('próba')}},c=await centrum({profil:nowy(),refs:async()=>[],wspolne:stoi,poprzednie:stoi,flagship:stoi,komputer:async()=>({gotowosc:{gotowe:true,wiersze:[]},sklad:null,nr:++ile})})
  t.after(()=>c.zamknij())
  const token=(await (await fetch(c.adres)).text()).match(/name="sesja" content="(.*?)"/)[1]
  const post=id=>fetch(c.adres+'/'+id,{method:'POST',headers:{Origin:c.adres,'X-Centrum':token,'X-Rev':'0'}})
  assert.equal((await (await post('stan')).json()).nr,1)
  assert.equal((await (await post('stan')).json()).nr,1,'odczyt co minutę nie sprawdza plików od nowa')
  assert.equal((await (await post('diagnostyka')).json()).nr,2)
  for(const id of ['wspolne','poprzednie','flagship'])assert.equal((await post(id)).status,422,id)
  for(const id of ['wspolne','poprzednie','flagship'])assert.equal((await post(id)).status,423,'drugi klik po błędzie czeka na diagnostykę')
  assert.notEqual(wspolneFolder,poprzednieFolder)
  assert.deepEqual([wydanieOne().sha,wydanieOne('poprzednie').sha],[wspolneSha,poprzednieSha])
  await assert.rejects(laboratorium(nowy(),true,'flagship').otworz('lustro'),/Nieznany cel/)
})

test('strona panelu: jeden główny przycisk, a starsze wydania są zwinięte',async t=>{
  const c=await centrum({profil:nowy(),refs:async()=>[],komputer:async()=>({gotowosc:null,sklad:null})})
  t.after(()=>c.zamknij())
  const html=await (await fetch(c.adres)).text()
  assert.equal(html.match(/class="glowny/g).length,1)
  assert.match(html,/<button hidden class="glowny wielki" id="produkt">URUCHOM BIEGAMY<\/button>/)
  assert.match(html,/<button class="drugorzedny" id="wspolne">Poprzednie wydanie One/)
  assert.match(html,/<details class="karta" id="starsze">/)
  assert.match(html,/<details class="karta" id="zaawansowane">/)
  assert.match(html,/<button id="pakiet-one" hidden>/)
  assert.doesNotMatch(html,/Czesław/)
  const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
  assert.equal(new Set(ids).size,ids.length,'żaden identyfikator się nie powtarza')
  const skrypt=await (await fetch(c.adres+'/app.js')).text()
  for(const id of new Set([...skrypt.matchAll(/\$\('([^']+)'\)/g)].map(m=>m[1])))assert.ok(ids.includes(id),'brak elementu '+id)
})
