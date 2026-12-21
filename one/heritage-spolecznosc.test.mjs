import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {spolecznosc} from './heritage/spolecznosc.mjs'
function proba(opcje){
  const baza=new DatabaseSync(':memory:')
  const s=spolecznosc(baza,{logi:()=>[{id:'t',wersja:1,typ:'Spokojny',metry:1000,utc:1,zrodlo:'gps',aktywna:true}],...opcje})
  let n=0
  const p=(kto,org='studio')=>({kto,org})
  const stan=(k,o)=>s.czytaj(p(k,o))
  const z=(k,typ,id,dane={})=>s.zmien(p(k),{typ,id,klucz:String(++n),...dane})
  for(const k of ['a','b','c'])z(k,'profil',null,{nazwa:k,widok:'publiczny'})
  return {z,stan}
}
test('uprawnienia na żywo, ograniczony profil, usunięcie, blokada w obie strony i izolacja',()=>{
  const {z,stan}=proba()
  const wpis=z('a','post',null,{tresc:'tylko my',widok:'znajomi'}).wpisy[0].id
  assert.equal(z('b','obserwuj','a').wpisy.length,0)
  z('b','zapros','a')
  assert.throws(()=>z('b','akceptuj','a'))
  z('a','akceptuj','b')
  const k=z('b','komentarz',wpis,{tresc:'dobrze'}).wpisy[0].komentarze[0].id
  assert.throws(()=>z('c','komentarz',wpis,{tresc:'x'}))
  assert.throws(()=>z('c','usunKomentarz',wpis,{komentarz:k}))
  assert.throws(()=>z('b','usun',wpis))
  assert.deepEqual(stan('a','obcy').wpisy,[])
  z('a','profil',null,{nazwa:'sekret',widok:'prywatny'})
  assert.ok(!JSON.stringify(stan('b')).includes('sekret'))
  assert.equal(stan('b').wpisy.length,0)
  z('b','usunKomentarz',wpis,{komentarz:k})
  z('a','profil',null,{nazwa:'a',widok:'znajomi'})
  assert.equal(stan('b').wpisy[0].komentarze.length,0)
  z('a','cofnij',wpis)
  assert.equal(stan('b').wpisy.length,0)
  z('a','blok','b')
  assert.deepEqual(stan('b').relacje,[])
  assert.throws(()=>z('b','zapros','a'))
  assert.throws(()=>z('a','obserwuj','b'))
  z('b','blok','a')
  z('a','odblokuj','b')
  assert.ok(!stan('a').osoby.some(o=>o.id==='b'))
})
test('ponowienie nie wskrzesza treści, limity liczą znaki Unicode',()=>{
  const {z}=proba()
  const q={tresc:'🏃'.repeat(280),klucz:'ten-sam',widok:'publiczny'}
  const p=z('a','post',null,q).wpisy[0]
  assert.throws(()=>z('a','post',null,{...q,tresc:'inne'}),{kod:409})
  assert.throws(()=>z('a','komentarz',p.id,{tresc:q.tresc+'x'}))
  z('a','usun',p.id)
  assert.equal(z('a','post',null,q).wpisy.length,0)
})
test('zaproszenie, wyłącznie adresat, brak wglądu osoby trzeciej, zamrożenie wyniku',()=>{
  let t=1000
  const {z,stan}=proba({zegar:()=>t,logi:(_,k)=>[{id:'x',typ:'Spokojny',metry:5000,wersja:1,
    zrodlo:k==='a'?'gps':'world',utc:1000,aktywna:true}]})
  const d=z('a','pojedynek','b',{tryb:'km',dni:3}).pojedynki[0].id
  assert.throws(()=>z('a','przyjmij',d))
  z('b','przyjmij',d)
  assert.equal(stan('c').pojedynki.length,0)
  t+=3*86400000
  assert.equal(z('a','przelicz',d).pojedynki[0].wygrana,'autor')
  assert.throws(()=>z('b','przelicz',d))
})
test('bramka kilometra, moderacja trzech kont i dzienna granica Warszawy',()=>{
  const brak=proba({logi:()=>[]})
  const q={tresc:'wpis',widok:'publiczny'}
  assert.throws(()=>brak.z('a','post',null,q),{kod:403})
  let czas=Date.parse('2026-03-29T21:59:59Z')
  const {z,stan}=proba({zegar:()=>czas})
  z('d','profil',null,{nazwa:'d',widok:'publiczny'})
  const p=z('a','post',null,q).wpisy[0]
  const k=z('b','komentarz',p.id,q).wpisy[0].komentarze[0]
  z('a','usunKomentarz',p.id,{komentarz:k.id})
  assert.deepEqual(stan('c').wpisy[0].komentarze,[])
  z('b','zglos',p.id,{powod:'spam'})
  assert.throws(()=>z('b','zglos',p.id,{powod:'inne'}),{kod:409})
  z('c','zglos',p.id,{powod:'inne'})
  assert.equal(stan('d').wpisy.length,1)
  assert.ok(!JSON.stringify(stan('a')).includes('spam'))
  z('d','zglos',p.id,{powod:'obraza'})
  assert.equal(stan('b').wpisy.length,0)
  assert.ok(stan('a').wpisy[0].ukryty)
  for(let i=1;i<10;i++)z('a','post',null,q)
  assert.throws(()=>z('a','post',null,q),{kod:429})
  czas+=1000
  assert.equal(z('a','post',null,q).wpisy.length,11)
})

test('brama One izoluje te same identyfikatory kont, odcina stare sesje i cofa zapis po zmianie praw',async()=>{
  const {bramaSpolecznosci}=await import('./heritage/polecenia.mjs')
  const db=new DatabaseSync(':memory:')
  const grupa=spolecznosc(db,{logi:()=>[{id:'t',wersja:1,typ:'Spokojny',metry:1000,utc:1,zrodlo:'gps',aktywna:true}]})
  const sesje=new Map()
  for(const org of ['a','b'])for(const konto of ['ja','ty']){
    sesje.set(org+konto,{org,konto,uzytkownik:org+konto,rewizja:1,rewizjaSesji:1,prawa:['spolecznosc']})
  }
  const wykonaj=bramaSpolecznosci(grupa,s=>sesje.get(s))
  const stan={typ:'stan'}
  for(const s of sesje.keys())wykonaj(s,{typ:'profil',klucz:'start',nazwa:s,widok:'publiczny'})
  const q={typ:'post',klucz:'post',tresc:'tylko grupa a',widok:'publiczny'}
  const id=wykonaj('aja',q).wpisy[0].id
  assert.equal(wykonaj('aja',Object.fromEntries(Object.entries(q).reverse())).wpisy.length,1)
  assert.equal(wykonaj('aty',stan).wpisy[0].id,id)
  assert.equal(wykonaj('bja',stan).wpisy.length,0)
  assert.throws(()=>wykonaj('bja',{typ:'komentarz',klucz:'k',id,tresc:'x'}),{kod:404})
  assert.throws(()=>wykonaj('bty',{typ:'zglos',klucz:'r',id,powod:'spam'}),{kod:404})
  assert.throws(()=>wykonaj('bja',{...q,org:'a'}),{kod:400})
  wykonaj('aja',{typ:'cofnij',id,klucz:'c'})
  assert.equal(wykonaj('aty',stan).wpisy.length,0)
  assert.equal(wykonaj('aja',q).wpisy[0].widok,'prywatny')
  sesje.get('aty').rewizja++
  assert.throws(()=>wykonaj('aty',stan),{kod:403})
  let n=0
  const utrata=bramaSpolecznosci(grupa,s=>++n===1?sesje.get(s):null)
  assert.throws(()=>utrata('bja',q),{kod:403})
  assert.equal(wykonaj('bja',stan).wpisy.length,0)
  assert.equal(wykonaj('bja',{...q,tresc:'grupa b'}).wpisy.length,1)
  db.close()
})
test('odrzucenie, korekta i remis na końcu trzech dób przez zmianę czasu, blokada',()=>{
  let t=Date.parse('2026-03-28T11:00Z')
  const b={id:'b',wersja:1,typ:'Spokojny',metry:1000,utc:t,zrodlo:'gps',aktywna:true}
  const dane=[b,b]
  const {z,stan}=proba({zegar:()=>t,logi:(_,k)=>k==='b'?dane:[]})
  const zapros=()=>z('a','pojedynek','b',{tryb:'km',dni:3}).pojedynki.at(-1).id
  const pierwszy=zapros()
  z('b','odrzuc',pierwszy)
  assert.throws(()=>z('b','przyjmij',pierwszy))
  const id=zapros()
  z('b','przyjmij',id)
  assert.equal(z('a','przelicz',id).pojedynki.at(-1).b,1)
  dane.push({...b,wersja:2,aktywna:false})
  t+=3*86400000
  assert.equal(z('a','przelicz',id).pojedynki.at(-1).wygrana,null)
  dane.push({...b,wersja:3})
  assert.equal(stan('b').pojedynki.at(-1).b,0)
  const ostatni=zapros()
  z('b','blok','a')
  assert.throws(()=>z('b','przyjmij',ostatni))
  assert.equal(stan('a').pojedynki.length,0)
})
