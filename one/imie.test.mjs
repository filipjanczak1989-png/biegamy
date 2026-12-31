import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import {DAWNE,WYJATKI,doZmiany,zDawnym,zamien,zapisz} from './convergence/imie.mjs'
import {adresySkladnikow} from './skladniki.mjs'
import {serwer} from './serwer.mjs'
import {swiat,utc} from './convergence/swiat-fit.mjs'

test('dawne imię trenera nie wraca do kodu, stron ani dokumentów, a każdy wyjątek jest potrzebny',()=>{
  assert.deepEqual(doZmiany(),[],'uruchom node one/convergence/imie.mjs --zapisz')
  const stoi=new Set(zDawnym())
  assert.deepEqual(Object.keys(WYJATKI).filter(f=>!stoi.has(f)),[],'wyjątek bez dawnego imienia')
  assert.ok(Object.values(WYJATKI).every(p=>typeof p==='string'&&p.length>10))
})

test('odmiana zostaje, nazwy techniczne też, a powtórzenie niczego nie zmienia',t=>{
  assert.equal(zamien('Czesław, Czesława, Czesławowi, Czesławem, Czesławie; CZESŁAW; „czesław”'),'Wiesław, Wiesława, Wiesławowi, Wiesławem, Wiesławie; WIESŁAW; „wiesław”')
  for(const n of ['czeslawStart','czeslaw_rozmowy','data-czeslaw','czeslaw:world','one/czeslaw/silnik.mjs','/media/czeslaw.webp','czeslaw-next'])assert.equal(zamien(n),n)
  const k=mkdtempSync(join(tmpdir(),'imie-'))
  t.after(()=>rmSync(k,{recursive:true,force:true}))
  mkdirSync(join(k,'world'))
  mkdirSync(join(k,'next-lokalny'))
  const suma=x=>createHash('sha256').update(x).digest('hex')
  writeFileSync(join(k,'world/a.mjs'),"napis('Czesław')")
  writeFileSync(join(k,'next-lokalny/b.mjs'),"napis('Czesław')")
  writeFileSync(join(k,'wersje.json'),JSON.stringify({'world/a.mjs':suma("napis('Czesław')"),'next-lokalny/b.mjs':suma("napis('Czesław')")},null,1))
  assert.deepEqual(zapisz(k),['world/a.mjs'])
  assert.equal(readFileSync(join(k,'world/a.mjs'),'utf8'),"napis('Wiesław')")
  assert.deepEqual(JSON.parse(readFileSync(join(k,'wersje.json'))),{'world/a.mjs':suma("napis('Wiesław')"),'next-lokalny/b.mjs':suma("napis('Czesław')")},'suma pliku World idzie za treścią, a przypięty Next zostaje nietknięty')
  assert.deepEqual(zapisz(k),[])
})

test('przypięte składniki wychodzą z serwera z obecnym imieniem, a Next działa dalej pod własną polityką skryptów',async t=>{
  const s=serwer(undefined,undefined,undefined,undefined,undefined,null,null,null,null,{wieslaw:true}).listen(0,'127.0.0.1')
  await new Promise(r=>s.once('listening',r))
  t.after(()=>s.close())
  const adres='http://127.0.0.1:'+s.address().port
  let next
  for(const a of adresySkladnikow()){
    const r=await fetch(adres+a),tresc=await r.text()
    assert.equal(r.status,200,a)
    assert.doesNotMatch(tresc,DAWNE,a)
    if(a==='/next.html')next=tresc
  }
  assert.match(next,/Wiesław/)
  const polityka=next.match(/Content-Security-Policy" content="([^"]+)"/)[1]
  for(const [,znacznik,tresc] of next.matchAll(/<(script|style)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g))
    assert.ok(polityka.includes("'sha256-"+createHash('sha256').update(tresc).digest('base64')+"'"),znacznik)
  const dawna=await fetch(adres+'/czeslaw',{redirect:'manual'})
  assert.deepEqual([dawna.status,dawna.headers.get('location'),(await fetch(adres+'/wieslaw')).status],[301,'/wieslaw',200])
})

test('rozmowa: obecne imię, dawne i zdrobnienia dają tę samą odpowiedź, a dawna rozmowa zostaje słowo w słowo',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  await s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:8000,czas:2700,wersja:0,potwierdzam:true},ania)
  // 503 to umówione „spróbuj za chwilę”, gdy komputer nie zdążył z odczytem (czeslaw-most.mjs). Człowiek pyta wtedy drugi raz. Dwa z rzędu to usterka.
  const tresc=async(tekst,sesja,miejsce='ogolne')=>{
    const q={tekst,miejsce}
    const r=await s.post('czeslaw',q,sesja)
    if(r.s===503){
      t.diagnostic('503, pytam drugi raz: '+tekst)
      return (await s.ok('czeslaw',q,sesja)).tresc
    }
    assert.equal(r.s,200,tekst+' → '+r.s)
    return r.j.tresc
  }
  for(const [sesja,pytania] of [[ania,['co mam dziś w planie?','ile kilometrów w tym tygodniu?','jak wyglądał ostatni trening?','kiedy mam start?']],[piotr,['kto wymaga uwagi?','kto czeka na odpowiedź?']]])for(const p of pytania){
    const wzor=await tresc(p,sesja)
    for(const imie of ['Wiesław, ','Wiesławie, ','Wiesiek, ','Wiesiu, ','Panie Wiesławie, ','Czesław, ','Hej Wiesław! '])assert.equal(await tresc(imie+p,sesja),wzor,imie+p)
  }
  assert.match(await tresc('Jak masz na imię?',ania),/^Jestem Wiesław\./)
  await tresc('Czesław, kiedy mam start?',ania)
  const {wpisy}=await s.ok('czeslawHistoria',{},ania)
  assert.ok(wpisy.some(w=>w.kto==='czlowiek'&&w.tekst==='Czesław, kiedy mam start?'),'słów człowieka nie poprawiamy')
  assert.ok(wpisy.filter(w=>w.kto!=='czlowiek').every(w=>!DAWNE.test(w.tekst)))
})
