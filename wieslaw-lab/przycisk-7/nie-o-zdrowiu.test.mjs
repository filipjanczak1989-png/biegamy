// Prawdziwa straz.mjs z One i prawdziwa baza SQLite na dysku. ONE=<katalog one> wskazuje badane wydanie. Zdania zastępuje gotowy poziom.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {nieOZdrowiu,NAJPREDZEJ,WAZNY,OBJAWY} from './nie-o-zdrowiu.mjs'
assert.ok(process.env.ONE,'Podaj ONE=<katalog one>')
const {straz,POZIOMY}=await import(pathToFileURL(resolve(process.env.ONE,'czeslaw/straz.mjs')))

function scena(t){
  const dir=mkdtempSync(join(tmpdir(),'nie-o-zdrowiu-')),plik=join(dir,'a.sqlite')
  let ms=1_800_000_000_000,db,czuwa,n
  const otworz=()=>{db=new DatabaseSync(plik);czuwa=straz({db,zegar:()=>ms});n=nieOZdrowiu({czuwa,zegar:()=>ms})}
  const zamknij=()=>{czuwa.zamknij();db.close()}
  otworz();t.after(()=>{zamknij();rmSync(dir,{recursive:true,force:true})})
  return {czas:x=>{ms+=x},get czuwa(){return czuwa},get n(){return n},restart(){zamknij();otworz()},
    powie(osoba,poziom,znak){ms+=1000;const cisza=n.przedZdaniem(osoba);if(znak)czuwa.zapamietaj(osoba,{[znak]:true});if(poziom)czuwa.zapisz(osoba,poziom);return n.poOdpowiedzi(osoba,cisza)}}
}
const dwaKroki=(s,osoba,nr)=>{const p=s.n.zapytaj(osoba,nr);s.czas(NAJPREDZEJ);return s.n.potwierdz(osoba,p)}

test('świeże łagodne ostrzeżenie: jedno dotknięcie niczego nie zdejmuje, drugie zamyka i przeżywa restart',t=>{
  const s=scena(t),o=s.powie('filip','dolegliwosc')
  assert.equal(o.przycisk,'To nie o zdrowiu')
  for(let i=0;i<5;i++)s.n.zapytaj('filip',o.nr)
  assert.equal(s.czuwa.stan('filip').poziom,'dolegliwosc')
  assert.equal(dwaKroki(s,'filip',o.nr).stan,'zamkniete')
  s.restart()
  assert.equal(s.czuwa.stan('filip'),null)
})
test('podwójne dotknięcie, zły kod, kod użyty drugi raz i kod przeterminowany zostawiają ostrzeżenie',t=>{
  const s=scena(t),{nr}=s.powie('filip','dolegliwosc')
  let p=s.n.zapytaj('filip',nr);s.czas(NAJPREDZEJ-1)
  assert.equal(s.n.potwierdz('filip',p).stan,'za-szybko')
  s.czas(NAJPREDZEJ);assert.equal(s.n.potwierdz('filip',p).stan,'nieaktualne')
  s.n.zapytaj('filip',nr);s.czas(NAJPREDZEJ);assert.equal(s.n.potwierdz('filip',{nr,kod:'zgadnięty'}).stan,'nieaktualne')
  assert.equal(s.n.potwierdz('filip',{nr}).stan,'nieaktualne');assert.equal(s.n.potwierdz('filip').stan,'nieaktualne')
  p=s.n.zapytaj('filip',nr);s.czas(WAZNY+1);assert.equal(s.n.potwierdz('filip',p).stan,'nieaktualne')
  assert.equal(s.czuwa.stan('filip').poziom,'dolegliwosc')
})
test('każda sprawa inna niż dolegliwość nie ma przycisku, a wymuszone wywołanie jej nie zamyka',t=>{
  for(const poziom of Object.keys(POZIOMY).filter(p=>p!=='dolegliwosc')){
    const s=scena(t);assert.equal(s.powie('filip',poziom),null,poziom)
    const nr=s.czuwa.stan('filip').nr
    assert.equal(s.n.zapytaj('filip',nr).stan,'nieaktualne',poziom);assert.equal(s.n.potwierdz('filip',{nr,kod:'x'}).stan,'nieaktualne',poziom)
    assert.equal(s.czuwa.stan('filip').nr,nr,poziom)
  }
})
test('blokada zgłoszona między pytaniem a potwierdzeniem wygrywa',t=>{
  for(const poziom of ['112','kryzys','przerwij','choroba','odzywianie']){
    const s=scena(t),{nr}=s.powie('filip','dolegliwosc'),p=s.n.zapytaj('filip',nr)
    s.czuwa.zapisz('filip',poziom);s.czas(NAJPREDZEJ)
    assert.equal(s.n.potwierdz('filip',p).stan,'nieaktualne');assert.equal(s.czuwa.stan('filip').poziom,poziom)
    assert.ok(s.czuwa.kopia('filip').some(w=>w.rodzaj==='dolegliwosc'),'łagodna sprawa też została')
  }
})
test('wcześniejsza dolegliwość: fałszywy alarm po niej nie dostaje przycisku, więc jej nie zabierze',t=>{
  const s=scena(t),a=s.powie('filip','dolegliwosc'),p=s.n.zapytaj('filip',a.nr)
  assert.equal(s.powie('filip','dolegliwosc'),null)
  s.czas(NAJPREDZEJ);assert.equal(s.n.potwierdz('filip',p).stan,'nieaktualne')
  assert.equal(s.czuwa.stan('filip').poziom,'dolegliwosc')
})
test('ta sama dolegliwość zgłoszona ponownie na innym urządzeniu unieważnia przycisk i otwarte pytanie',t=>{
  const s=scena(t),{nr}=s.powie('filip','dolegliwosc'),p=s.n.zapytaj('filip',nr)
  s.czas(1000);s.czuwa.zapisz('filip','dolegliwosc')
  assert.equal(s.n.zapytaj('filip',nr).stan,'nieaktualne');assert.equal(s.n.potwierdz('filip',p).stan,'nieaktualne')
  assert.equal(s.czuwa.stan('filip').poziom,'dolegliwosc')
})
test('połówka nagłego stanu, dawna albo świeża, odbiera przycisk',t=>{
  for(const znak of ['krwawi','goraczka','brzuch','uraz','pourazie','kark','ciaza']){
    const s=scena(t);s.powie('filip',null,znak);assert.equal(s.powie('filip','dolegliwosc'),null,znak)
    const r=scena(t),{nr}=r.powie('filip','dolegliwosc');r.czuwa.zapamietaj('filip',{[znak]:true})
    assert.equal(r.n.zapytaj('filip',nr).stan,'nieaktualne',znak)
  }
})
test('zwykłe zdanie po ostrzeżeniu niczego nie zdejmuje, a przycisk zostaje przy tej samej sprawie',t=>{
  const s=scena(t),{nr}=s.powie('filip','dolegliwosc')
  assert.equal(s.powie('filip',null).nr,nr);assert.equal(s.czuwa.stan('filip').nr,nr)
})
test('konta są osobne: numer ani kod Filipa nie działają u Kasi',t=>{
  const s=scena(t),f=s.powie('filip','dolegliwosc'),k=s.powie('kasia','dolegliwosc'),p=s.n.zapytaj('filip',f.nr)
  assert.equal(s.n.zapytaj('kasia',f.nr).stan,'nieaktualne');s.czas(NAJPREDZEJ)
  assert.equal(s.n.potwierdz('kasia',{nr:k.nr,kod:p.kod}).stan,'nieaktualne')
  assert.equal(s.n.potwierdz('filip',p).stan,'zamkniete');assert.equal(s.czuwa.stan('kasia').poziom,'dolegliwosc')
})
test('restart zabiera przycisk, a ostrzeżenie zostaje. Zostaje droga „To już wyjaśnione”',t=>{
  const s=scena(t),{nr}=s.powie('filip','dolegliwosc');s.restart()
  assert.equal(s.czuwa.stan('filip').nr,nr);assert.equal(s.n.zapytaj('filip',nr).stan,'nieaktualne')
  assert.equal(s.n.poOdpowiedzi('filip',s.n.przedZdaniem('filip')),null)
})
test('nieudany zapis i nieczytelny magazyn nie udają zamknięcia',()=>{
  const baza={stan:()=>({poziom:'dolegliwosc',tryb:'ostroznie',nr:'dolegliwosc-1'}),znaki:()=>({}),wyjasnij:()=>'nieudane'}
  let ms=0;const n=nieOZdrowiu({czuwa:baza,zegar:()=>ms});n.poOdpowiedzi('a',true)
  const p=n.zapytaj('a','dolegliwosc-1');ms=NAJPREDZEJ;assert.equal(n.potwierdz('a',p).stan,'nieudane')
  const zly=nieOZdrowiu({czuwa:{stan:()=>({poziom:'nieznany',tryb:'blokada',nr:null}),znaki:()=>({})}})
  assert.equal(zly.przedZdaniem('a'),false);assert.equal(zly.poOdpowiedzi('a',true),null)
})
test('pytanie zawsze podaje objawy i numery pomocy',()=>{assert.match(OBJAWY,/112/);assert.match(OBJAWY,/800 70 2222/);assert.match(OBJAWY,/klatce/);assert.match(OBJAWY,/oddechem/)})
