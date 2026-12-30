// Mapy offline: nagłówek PMTiles, kontrola archiwum, budżet i dobór regionu. Sprawdzane na prawdziwych archiwach laboratoryjnych.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {naglowek,sprawdzArchiwum,czyZmiesci,pokrycieSladu,regionDlaSladu,dostawcaOffline,opisRozmiaru,PROTOKOL,KONTRAKT_OFFLINE} from './offline.mjs'
import {styl,STYLE} from './podklad.mjs'
const K=new URL('./offline/',import.meta.url),katalog=JSON.parse(readFileSync(new URL('katalog.json',K))),plik=r=>gunzipSync(readFileSync(new URL('regiony/'+r.plik+'.gz',K)))
const sha=b=>createHash('sha256').update(b).digest('hex'),R=katalog.regiony.find(r=>r.id==='poznan-malta-lekki')

test('katalog opisuje archiwa: rozmiar, suma, poziomy i licencje',()=>{
  assert.equal(katalog.kontrakt,KONTRAKT_OFFLINE)
  assert.equal(katalog.regiony.length,4)
  for(const r of katalog.regiony){const b=plik(r);assert.equal(b.length,r.bajty,r.id);assert.equal(sha(b),r.sha256,r.id)
    const n=naglowek(b.subarray(0,127));assert.deepEqual([n.wersja,n.rodzajKafli,n.zoom.od,n.zoom.do,n.kafli],[3,1,r.zoom.od,r.zoom.do,r.kafli],r.id)
    assert.deepEqual(n.ramka,r.ramka);assert.equal(Object.values(r.poziomy).reduce((s,x)=>s+x.kafli,0),r.kafli)}
  // Mały region to najwyżej kilkadziesiąt kafli: to nie jest masowe pobieranie.
  assert.ok(katalog.regiony.every(r=>r.kafli<=80&&r.bajty<6*1048576))
  assert.match(katalog.licencje.dane,/ODbL/);assert.match(katalog.licencje.schemat,/CC-BY/);assert.match(katalog.licencje.czcionki,/Open Font License/)
  assert.deepEqual(katalog.podpis.map(p=>p.tekst),['© OpenMapTiles','dane © OpenStreetMap'])
})
test('kontrola archiwum rozróżnia dobre, niekompletne i uszkodzone',()=>{
  const b=plik(R),k=(bajty,reszta={})=>sprawdzArchiwum({poczatek:bajty.subarray(0,127),rozmiar:bajty.length,...reszta})
  assert.equal(k(b,{oczekiwane:R,sha256:sha(b)}).stan,'dobre')
  assert.equal(k(b).stan,'dobre')
  // Urwane w połowie: z katalogiem po rozmiarze, bez katalogu po nagłówku, który wskazuje poza koniec pliku.
  const pol=b.subarray(0,b.length>>1)
  assert.deepEqual([k(pol,{oczekiwane:R}).stan,k(pol).stan],['niekompletne','niekompletne'])
  assert.match(k(pol).powod,/kończy się przed końcem części „kafle”/)
  assert.equal(k(b.subarray(0,60)).stan,'niekompletne')
  // Zepsuta treść przy całym nagłówku: widzi to tylko suma kontrolna.
  const zly=Buffer.from(b);zly.fill(0x5a,zly.length>>1,(zly.length>>1)+4096)
  assert.equal(k(zly,{oczekiwane:R}).stan,'dobre')
  assert.deepEqual([k(zly,{oczekiwane:R,sha256:sha(zly)}).stan,/Suma kontrolna/.test(k(zly,{oczekiwane:R,sha256:sha(zly)}).powod)],['uszkodzone',true])
  // Zły znacznik, zła wersja, zły rodzaj kafli, za długi plik.
  const inny=Buffer.from(b);inny.write('NIEMAPA',0);assert.equal(k(inny).stan,'uszkodzone')
  const w2=Buffer.from(b);w2[7]=2;assert.match(k(w2).powod,/wersja archiwum: 2/)
  const png=Buffer.from(b);png[99]=2;assert.match(k(png).powod,/kafli wektorowych/)
  assert.equal(k(Buffer.concat([b,Buffer.alloc(10)]),{oczekiwane:R}).stan,'uszkodzone')
  assert.equal(naglowek(new Uint8Array(10)),null)
})
test('budżet odmawia przed pobraniem i mówi, ile zostało',()=>{
  const MB=1048576
  assert.deepEqual(czyZmiesci(5*MB,{zajete:0,budzet:8*MB}),{wolno:true,powod:null})
  const o=czyZmiesci(5*MB,{zajete:4*MB,budzet:8*MB});assert.equal(o.wolno,false);assert.match(o.powod,/zostało 4,0 MB/)
  assert.match(czyZmiesci(5*MB,{zajete:0,budzet:8*MB,wolne:MB}).powod,/brakuje miejsca/)
  assert.deepEqual([opisRozmiaru(512),opisRozmiaru(2048),opisRozmiaru(5.25*MB),opisRozmiaru(null)],['512 B','2 kB','5,3 MB','—'])
})
test('ślad poza ramką regionu i wybór regionu dla śladu',()=>{
  const wewn={lat:52.40,lon:16.97},poza={lat:52.50,lon:16.97}
  assert.deepEqual([pokrycieSladu(R.ramka,[wewn,wewn,poza,{t:1}]),pokrycieSladu(R.ramka,[])],[2/3,null])
  assert.equal(regionDlaSladu(katalog.regiony,[wewn]).region.id,'poznan-malta-pelny')
  assert.equal(regionDlaSladu(katalog.regiony,[{lat:51.12,lon:17.10}]).region.id,'wroclaw-olimpijski-pelny')
  assert.equal(regionDlaSladu(katalog.regiony,[{lat:50,lon:20}]),null)
})
test('opis podkładu offline pasuje do stylów BiegaMy i nie zawiera adresu sieciowego',()=>{
  const d=dostawcaOffline(R,katalog,'127.0.0.1:4795')
  assert.equal(d.offline,true);assert.ok(d.zrodlo.startsWith(PROTOKOL+'://127.0.0.1:4795/'))
  for(const w of Object.keys(STYLE)){const s=styl(d,w);assert.equal(s.sources.podklad.url,d.zrodlo);assert.ok(s.glyphs.startsWith(PROTOKOL+'://'));assert.ok(!/https?:/.test(JSON.stringify(s)),w)}
  // Adres własnego protokołu ma host strony, więc przechodzi przez filtr żądań podkładu bez wyjątku w kodzie.
  assert.equal(new URL(d.zrodlo).host,'127.0.0.1:4795')
})
