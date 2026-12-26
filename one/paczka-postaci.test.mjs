// Paczka z wyglądem Wiesława: co wpuszcza One, co odrzuca i co wtedy zostaje na ekranie. Paczki w tej próbie są zmyślone: kolorowe prostokąty.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {paczkaPostaci,wymiaryWebp,BUDZET} from './paczka-postaci.mjs'
import {kadrObrazu} from './widok-paczki.mjs'
import {STANY,najblizszy} from './czeslaw/stany.mjs'
import {swiat} from './convergence/swiat-fit.mjs'

const suma=b=>createHash('sha256').update(b).digest('hex')
// Nagłówek WebP o podanych wymiarach. Do sprawdzenia manifestu treść obrazu nie jest potrzebna, a prawdziwe obrazy ma próba w Chromium.
const webp=(w,h,ile=200)=>{const b=Buffer.alloc(30+ile);b.write('RIFF',0,'latin1');b.writeUInt32LE(22+ile,4);b.write('WEBPVP8X',8,'latin1');b.writeUInt32LE(10,16);b.writeUIntLE(w-1,24,3);b.writeUIntLE(h-1,27,3);return b}
const MODUL='export async function zbuduj(){return {stan(){},usta(){},mow(){},pauza(){},zwolnij(){}}}\n'
function paczka(t,zmien=m=>m,pliki={}){
  const kat=mkdtempSync(join(tmpdir(),'one-postac-'))
  t.after(()=>rmSync(kat,{recursive:true,force:true}))
  const tresc={'portrety/spoczynek.webp':webp(640,800),'portrety/radosc.webp':webp(640,800,300),'lite/lite.mjs':Buffer.from(MODUL),'lite/glowa.webp':webp(400,400),...pliki}
  for(const [n,b] of Object.entries(tresc)){mkdirSync(dirname(join(kat,n)),{recursive:true});writeFileSync(join(kat,n),b)}
  const portret=n=>({plik:'portrety/'+n+'.webp',szer:640,wys:800,twarz:[.25,.1,.5,.4],sha256:suma(tresc['portrety/'+n+'.webp'])})
  const m=zmien({format:'czeslaw-alive',wersja:1,wydanie:'2026-12-26.1',referencja:{plik:'referencja.webp',zatwierdzili:'Filip i Kasia',dnia:'2026-12-26'},portrety:{spoczynek:portret('spoczynek'),radosc:portret('radosc')},
    lite:{modul:'lite/lite.mjs',pliki:['lite/glowa.webp'],sha256:{'lite/lite.mjs':suma(tresc['lite/lite.mjs']),'lite/glowa.webp':suma(tresc['lite/glowa.webp'])}}})
  writeFileSync(join(kat,'manifest.json'),typeof m==='string'?m:JSON.stringify(m))
  return kat
}

test('w tym wydaniu paczki nie ma, bo nikt jeszcze nie wybrał wyglądu: zostaje dotychczasowy rysunek',()=>{
  const p=paczkaPostaci()
  assert.deepEqual([p.jest,p.wydanie,p.plik('manifest.json')],[false,null,null])
  assert.match(p.powody[0],/Zostaje dotychczasowy rysunek/)
})

test('dobra paczka: portrety, zastępstwa i Lite, a przeglądarka dostaje tylko to, co jest na liście',t=>{
  const p=paczkaPostaci(paczka(t))
  assert.deepEqual([p.jest,p.wydanie,p.powody],[true,'2026-12-26.1',[]])
  assert.deepEqual(JSON.parse(p.plik('manifest.json').dane),{wydanie:'2026-12-26.1',portrety:{spoczynek:{plik:'portrety/spoczynek.webp',szer:640,wys:800,twarz:[.25,.1,.5,.4]},radosc:{plik:'portrety/radosc.webp',szer:640,wys:800,twarz:[.25,.1,.5,.4]}},lite:{modul:'lite/lite.mjs'}})
  assert.equal(p.plik('portrety/radosc.webp').typ,'image/webp')
  assert.match(p.plik('lite/lite.mjs').typ,/^text\/javascript/)
  for(const zla of ['referencja.webp','../serwer.mjs','portrety/../../serwer.mjs','','constructor','portrety/troska.webp'])assert.equal(p.plik(zla),null,zla)
  // Dwa portrety wystarczą na wszystkie dwanaście stanów.
  for(const s of STANY)assert.ok(['spoczynek','radosc'].includes(najblizszy(s,x=>Object.hasOwn(p.opis.portrety,x))),s)
})

test('bez zgody Filipa i Kasi wygląd nie wchodzi, a podgląd wchodzi tylko z jawnie podanego katalogu',t=>{
  const bez=[m=>({...m,referencja:undefined}),m=>({...m,referencja:{...m.referencja,zatwierdzili:'Klaudiusz V'}}),m=>({...m,referencja:{...m.referencja,dnia:'wczoraj'}})]
  for(const z of bez)assert.match(paczkaPostaci(paczka(t,z)).powody[0],/nie ma zgody Filipa i Kasi/)
  const probna=paczka(t,m=>({...m,referencja:{zatwierdzili:'próba',dnia:'2026-12-26'}}))
  assert.equal(paczkaPostaci(probna).jest,false)
  const p=paczkaPostaci(probna,{proba:true})
  assert.deepEqual([p.jest,p.opis.proba],[true,true])
})

test('zła część wypada sama, a bez dobrego spoczynku wypada całość',t=>{
  const jedna=(z,pliki)=>paczkaPostaci(paczka(t,z,pliki)),duzy=Buffer.concat([webp(640,800),Buffer.alloc(BUDZET.portret)])
  const portret=(n,z)=>m=>({...m,portrety:{...m.portrety,[n]:{...m.portrety[n],...z}}})
  for(const [z,powod] of [[portret('radosc',{sha256:'0'.repeat(64)}),/suma pliku .* się nie zgadza/],[portret('radosc',{szer:641}),/wymiary/],[portret('radosc',{twarz:[.8,.1,.5,.4]}),/prostokąt twarzy/],[portret('radosc',{plik:'../serwer.mjs'}),/zła nazwa pliku/],
    [portret('radosc',{plik:'portrety/nie-ma.webp'}),/brak pliku/],[m=>({...m,portrety:{...m.portrety,zlosc:m.portrety.radosc}}),/nie ma takiego stanu/]]){
    const p=jedna(z)
    assert.equal(p.jest,true)
    assert.match(p.powody.join(' '),powod)
  }
  assert.match(jedna(m=>m,{'portrety/radosc.webp':duzy}).powody[0],/budżet to 60 kB/)
  for(const z of [portret('spoczynek',{sha256:'0'.repeat(64)}),m=>({...m,portrety:{radosc:m.portrety.radosc}}),m=>({...m,portrety:null}),m=>({...m,wersja:2}),m=>({...m,format:'inny'}),m=>({...m,wydanie:'<b>'}),()=>'{',()=>'null'])assert.equal(jedna(z).jest,false)
  // Lite w całości albo wcale.
  for(const z of [m=>({...m,lite:{...m.lite,sha256:{'lite/lite.mjs':m.lite.sha256['lite/lite.mjs']}}}),m=>({...m,lite:{...m.lite,modul:undefined}}),m=>({...m,lite:'x'})]){
    const p=jedna(z)
    assert.deepEqual([p.jest,p.opis.lite,p.plik('lite/lite.mjs')],[true,undefined,null])
    assert.match(p.powody[0],/Wariant „lite”/)
  }
  assert.match(jedna(m=>m,{'lite/glowa.webp':Buffer.concat([webp(400,400),Buffer.alloc(BUDZET.lite-100)])}).powody.join(' '),/budżet to 500 kB/)
})

test('dowiązanie poza katalog paczki nie wynosi z serwera żadnego pliku',t=>{
  const kat=paczka(t),obcy=join(mkdtempSync(join(tmpdir(),'one-obcy-')),'tajne.webp')
  t.after(()=>rmSync(dirname(obcy),{recursive:true,force:true}))
  writeFileSync(obcy,webp(640,800))
  rmSync(join(kat,'portrety/radosc.webp'))
  symlinkSync(obcy,join(kat,'portrety/radosc.webp'))
  const p=paczkaPostaci(kat)
  assert.equal(p.plik('portrety/radosc.webp'),null)
  assert.match(p.powody[0],/plik spoza paczki/)
})

test('kadr: twarz w kole, popiersie i cała postać z jednego obrazu, zawsze wewnątrz niego',()=>{
  const p={szer:640,wys:800,twarz:[.25,.1,.5,.4]}
  assert.deepEqual(kadrObrazu(p,'postac'),{x:0,y:0,w:640,h:800})
  const k=kadrObrazu(p,'portret')
  assert.deepEqual([k.w,k.h],[400,400])
  assert.ok(k.x<=160&&k.x+k.w>=480&&k.y<=80&&k.y+k.h>=400,'cała twarz jest w kole')
  for(const twarz of [[0,0,.2,.2],[.8,.8,.2,.2],[0,0,1,1],[.4,.02,.3,.3]])for(const kadr of ['portret','popiersie'])for(const s of [1,1.15,.5]){
    const x=kadrObrazu({...p,twarz},kadr,s)
    assert.ok(x.x>=0&&x.y>=0&&x.x+x.w<=640.001&&x.y+x.h<=800.001,JSON.stringify([twarz,kadr,s,x]))
  }
  assert.deepEqual([wymiaryWebp(webp(640,800)),wymiaryWebp(Buffer.from('GIF89a')),wymiaryWebp(Buffer.from('UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==','base64'))],[[640,800],null,[1,1]])
})

test('serwer bez paczki: żadnego śladu na stronie i 404 pod jej adresem',async t=>{
  const {s}=await swiat(t),get=a=>fetch(s.adres()+a),bajty=async a=>Buffer.from(await(await get(a)).arrayBuffer())
  assert.doesNotMatch(await(await get('/')).text(),/data-postac/)
  assert.equal((await get('/czeslaw/alive/manifest.json')).status,404)
  assert.equal((await get('/widok-paczki.mjs')).status,200)
  const dawny=await bajty('/media/czeslaw.webp')
  assert.equal(wymiaryWebp(dawny)!==null,true)
})

test('podgląd w laboratorium: strona zna wydanie, pliki mają trwały adres, a stały obrazek to ten sam portret',async t=>{
  process.env.BM_POSTAC=paczka(t,m=>({...m,referencja:{zatwierdzili:'próba',dnia:'2026-12-26'}}))
  t.after(()=>{delete process.env.BM_POSTAC})
  const {s}=await swiat(t),get=(a,o)=>fetch(s.adres()+a,o),bajty=async a=>Buffer.from(await(await get(a)).arrayBuffer())
  assert.match(await(await get('/')).text(),/<html lang="pl"[^>]* data-postac="2026-12-26\.1"(?! data-postac-pelna)/)
  const m=await(await get('/czeslaw/alive/manifest.json')).json()
  assert.deepEqual([m.wydanie,m.proba,Object.keys(m.portrety)],['2026-12-26.1',true,['spoczynek','radosc']])
  const p=await get('/czeslaw/alive/portrety/radosc.webp?v=2026-12-26.1')
  assert.deepEqual([p.status,p.headers.get('content-type'),p.headers.get('cache-control')],[200,'image/webp','public, max-age=31536000, immutable'])
  assert.equal((await get('/czeslaw/alive/portrety/radosc.webp')).headers.get('cache-control'),'no-store','bez numeru wydania nic nie zostaje na lata')
  for(const zly of ['/czeslaw/alive/','/czeslaw/alive/referencja.webp','/czeslaw/alive/..%2f..%2fserwer.mjs','/czeslaw/alive/lite'])assert.equal((await get(zly)).status,404,zly)
  const spoczynek=await bajty('/czeslaw/alive/portrety/spoczynek.webp')
  for(const a of ['/media/czeslaw.webp','/world/wieslaw.webp'])assert.ok(spoczynek.equals(await bajty(a)),a)
  assert.equal((await get('/world/wieslaw.webp',{headers:{origin:'null'}})).headers.get('access-control-allow-origin'),'null','ramka World nie ma własnego adresu')
})

test('narzędzie dla Klaudiusza V mówi, co jest nie tak, i kończy się błędem tylko przy złej paczce',t=>{
  const uruchom=kat=>{try{return [0,execFileSync(process.execPath,[fileURLToPath(new URL('paczka-postaci.mjs',import.meta.url)),kat],{encoding:'utf8',stdio:'pipe'})]}catch(e){return [e.status,e.stdout]}}
  const [dobra,opis]=uruchom(paczka(t))
  assert.equal(dobra,0,opis)
  assert.match(opis,/Portrety: 2 z 12 .*Lite: 1 kB\. Full: nie ma\./)
  const [zla,powod]=uruchom(paczka(t,m=>({...m,portrety:{...m.portrety,radosc:{...m.portrety.radosc,sha256:'0'.repeat(64)}}})))
  assert.equal(zla,1)
  assert.match(powod,/Portret „radosc”: suma pliku/)
  assert.equal(uruchom(mkdtempSync(join(tmpdir(),'one-pusty-')))[0],0)
})
