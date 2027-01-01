// Wygląd: jeden arkusz Design System 3.0 (design3/) na każdym dokumencie One, komplet jego plików z serwera i numer wydania, który je widzi.
// To, jak ekrany wyglądają w obu motywach, sprawdza w Chromium convergence/proba-wygladu.py.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs,{readFileSync,readdirSync} from 'node:fs'
import {syncBuiltinESMExports} from 'node:module'
import {fileURLToPath} from 'node:url'
import {srodowisko} from './convergence/srodowisko.mjs'
import {dokumenty} from './convergence/dokumenty.mjs'
import {publiczne} from './publiczne.mjs'

const BETA='Zamknięta Beta',ARKUSZ='<link rel="stylesheet" href="/design3/one.css">',TU=fileURLToPath(new URL('.',import.meta.url))
// Dokumenty z własnym wyglądem, każdy z powodem. Nowy dokument bez wspólnego arkusza zatrzyma tę próbę.
const WLASNE={
  'zywe/para.html':'parowanie przed zalogowaniem, samodzielny formularz telefonu z wbudowanym stylem',
  'prywatne/centrum.html':'Centrum trybu prywatnego: działa także wtedy, gdy One nie wstaje, więc ma własny mały arkusz i własny serwer',
  'centrum.html':'Centrum odbioru na komputerze Dyrektora, nie ekran produktu',
  'convergence/bez-internetu.html':'strona zapasowa działa bez żadnego dodatkowego pliku',
  'heritage/index.html':'samodzielna gablota Heritage, poza One',
  'odsluch-wymowy.html':'narzędzie do odsłuchu dla zespołu, otwierane z dysku i nieoddawane przez serwer',
  'heritage/panel-ulicy.html':'samodzielny panel ulicy Heritage, poza One',
  'zywe/para.html':'strona łączenia telefonu: oddaje ją brama, zanim telefon ma dostęp do jakiegokolwiek pliku One',
  'mirror/index.html':'lokalne stanowisko z własnym serwerem i arkuszem do odczytu z kilku metrów, poza hostem One',
  'world/index.html':'gra we własnej ramce, jej menu dostaje design3/world.css ze składania (skladniki.mjs)'
}

test('każdy dokument HTML w One ma wspólny arkusz albo zapisany powód, dla którego ma własny wygląd',()=>{
  const strony=[]
  const idz=k=>{
    for(const f of readdirSync(TU+k,{withFileTypes:true})){
      if(f.isDirectory()){if(!/^\.|^node_modules$|^next-lokalny$|^android$|^galeria$/.test(f.name))idz(k+f.name+'/')}
      else if(f.name.endsWith('.html'))strony.push(k+f.name)
    }
  }
  idz('')
  assert.ok(strony.length>=9)
  const para=readFileSync(TU+'zywe/para.html','utf8')
  assert.match(para,/<style>[^<]+<\/style>/)
  assert.match(para,/viewport-fit=cover/)
  assert.match(para,/src="\/para.js"/)
  assert.deepEqual(strony.filter(f=>!readFileSync(TU+f,'utf8').includes(ARKUSZ)).sort(),Object.keys(WLASNE).sort())
  assert.ok(readFileSync(TU+'mirror/index.html','utf8').includes('<link rel="stylesheet" href="/styl.css">'))
  assert.ok(readFileSync(TU+'mirror/serwer.mjs','utf8').includes("'/styl.css':'styl.css'"))
  assert.ok(readFileSync(TU+'mirror/styl.css','utf8').trim())
  assert.match(readFileSync(TU+'skladniki.mjs','utf8'),/czytaj\('design3\/world\.css'\)/)
})

test('serwer oddaje arkusz na każdej stronie, po starszych, i komplet plików, do których on prowadzi',async t=>{
  const s=srodowisko(t,{beta:BETA,dokumenty:dokumenty()})
  await s.start()
  const strony=['/','/genesis','/zegarek','/stanowisko','/ograniczenia','/regulamin','/prywatnosc','/witaj','/dla-trenerow','/trenerzy/filip','/miasto-dobra','/zacznij']
  for(const a of strony){
    const r=await fetch(s.adres()+a),h=await r.text()
    assert.equal(r.status,200,a)
    assert.equal(h.split(ARKUSZ).length-1,1,a)
    for(const m of h.matchAll(/<link rel="stylesheet" href="([^"]+)">/g))assert.ok(m[1]==='/pwa.css'||m.index<=h.indexOf(ARKUSZ),a+': '+m[1]+' stoi po wspólnym arkuszu')
    assert.match(h,/<input type="checkbox" id="ds-jasny" aria-label="Jasny motyw">/,a)
  }
  const byly=new Map(),kolejka=['/design3/one.css','/design3/motyw.mjs','/design3/share.mjs']
  for(const a of kolejka){
    if(byly.has(a))continue
    const r=await fetch(s.adres()+a),tresc=Buffer.from(await r.arrayBuffer())
    assert.equal(r.status,200,a)
    byly.set(a,[r.headers.get('content-type'),r.headers.get('cache-control')])
    if(!a.endsWith('.css'))continue
    assert.doesNotMatch(tresc.toString(),/https?:|\/\/[a-z]/i,a+' nie sięga poza One')
    for(const [,u] of tresc.toString().matchAll(/url\(["']?([^"')]+)["']?\)/g))kolejka.push(new URL(u,'http://one'+a).pathname)
  }
  const uzywane=readdirSync(TU+'design3',{recursive:true}).map(f=>f.replaceAll('\\','/')).filter(f=>/\.(css|mjs|webp|ttf)$/.test(f)&&f!=='world.css'&&!f.endsWith('.test.mjs'))
  assert.deepEqual([...byly.keys()].filter(a=>a.startsWith('/design3/')).sort(),uzywane.map(f=>'/design3/'+f).sort(),'nie ma pliku, do którego nic nie prowadzi, ani odnośnika bez pliku')
  // Arkusz sprzed aktualizacji nie może zostać w przeglądarce na dobę przy ekranach z nowego wydania. Obraz może.
  const rodzaj={css:'text/css;charset=utf-8',mjs:'text/javascript;charset=utf-8',webp:'image/webp',ttf:'font/ttf'}
  for(const [a,[typ,pamiec]] of byly){
    if(!a.startsWith('/design3/'))continue
    const k=a.split('.').at(-1)
    assert.deepEqual([typ,pamiec],[rodzaj[k],['css','mjs'].includes(k)?'no-store':'public, max-age=86400'],a)
  }
  assert.equal((await fetch(s.adres()+'/publiczne.css')).headers.get('cache-control'),'no-store')
  for(const a of ['/design3/','/design3/README.md','/design3/world.css','/design3/../serwer.mjs','/design3/media/OFL.txt'])assert.notEqual((await fetch(s.adres()+a)).status,200,a)
})

test('zmiana samego wyglądu zmienia numer wydania',async t=>{
  const numer=async()=>{
    const s=srodowisko(t,{beta:BETA})
    await s.start()
    return (await (await fetch(s.adres()+'/wydanie')).json()).wydanie
  }
  const przed=await numer(),zwykly=fs.readFileSync
  assert.equal(await numer(),przed)
  assert.ok(publiczne().arkusze().length>=6)
  t.after(()=>{fs.readFileSync=zwykly;syncBuiltinESMExports()})
  for(const plik of ['design3/sport.css','design3/motyw.mjs','publiczne.css']){
    fs.readFileSync=(p,...a)=>String(p).replaceAll('\\','/').endsWith('/'+plik)?Buffer.concat([Buffer.from(zwykly(p)),Buffer.from('/* nowe */')]):zwykly(p,...a)
    syncBuiltinESMExports()
    assert.notEqual(await numer(),przed,plik)
  }
})

test('motyw pamięta karta przeglądarki i tylko jego nazwę',async()=>{
  const zapis=new Map(),pole={checked:false,addEventListener(_,f){this.zmiana=f}},dawne=['document','sessionStorage'].map(n=>[n,Object.getOwnPropertyDescriptor(globalThis,n)])
  const podstaw=(n,value)=>Object.defineProperty(globalThis,n,{configurable:true,value})
  try{
    podstaw('document',{querySelector:s=>s==='#ds-jasny'?pole:null})
    podstaw('sessionStorage',{getItem:k=>zapis.get(k)??null,setItem:(k,v)=>void zapis.set(k,v)})
    await import('./design3/motyw.mjs?1')
    assert.equal(pole.checked,false)
    pole.checked=true
    pole.zmiana()
    assert.deepEqual([...zapis],[['one.design.motyw','jasny']])
    pole.checked=false
    await import('./design3/motyw.mjs?2')
    assert.equal(pole.checked,true,'następny ekran w tej samej karcie')
    // Zablokowana pamięć karty nie może zepsuć przełącznika.
    podstaw('sessionStorage',{getItem(){throw Error()},setItem(){throw Error()}})
    await import('./design3/motyw.mjs?3')
    pole.zmiana()
  }finally{for(const [n,o] of dawne)if(o)Object.defineProperty(globalThis,n,o);else delete globalThis[n]}
})
