import test from 'node:test'
import assert from 'node:assert/strict'
import {cpSync,mkdtempSync,mkdirSync,readFileSync,rmSync,utimesSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {publiczne,sprawdz,STRONY} from './publiczne.mjs'
import {dokumenty} from './convergence/dokumenty.mjs'
import {WYBORY} from './wybor-startu.mjs'

const TRESCI=fileURLToPath(new URL('./tresci',import.meta.url)),ADRES='https://przyklad.test'
const adres=n=>'/'+(n==='start'?'witaj':n),czytaj=n=>JSON.parse(readFileSync(join(TRESCI,n+'.json'),'utf8'))
function katalog(t){
  const k=mkdtempSync(join(tmpdir(),'tresci-'))
  t.after(()=>rmSync(k,{recursive:true,force:true}))
  cpSync(TRESCI,k,{recursive:true})
  let czas=1e9
  return {k,zapisz(n,s){const p=join(k,n+'.json');writeFileSync(p,typeof s==='string'?s:JSON.stringify(s));utimesSync(p,++czas,czas)}}
}

test('każda strona ma jeden h1, własny tytuł i opis, a każdy odnośnik i obraz prowadzi do czegoś, co istnieje',()=>{
  const p=publiczne({podglad:false,adres:ADRES,indeksuj:true,zasady:dokumenty()}),tytuly=new Set(),poza=['/genesis','/ograniczenia','/fonty/bebas-neue.ttf']
  const wszystkie=[...p.plik('/sitemap.xml').tresc.matchAll(/<loc>https:\/\/przyklad\.test([^<]+)</g)].map(m=>m[1])
  assert.ok(wszystkie.length>STRONY.length)
  for(const a of wszystkie){
    const h=p.plik(a).tresc
    assert.equal(h.match(/<h1>/g).length,1,a)
    const tytul=/<title>([^<]+)/.exec(h)[1]
    assert.ok(!tytuly.has(tytul),a+' ma cudzy tytuł')
    tytuly.add(tytul)
    assert.match(h,/<meta name="description" content="[^"]{30,}/,a)
    assert.ok(h.includes('<link rel="canonical" href="'+ADRES+a+'">')&&h.includes('content="'+ADRES+'/media/udostepnianie.jpg"'),a)
    for(const [,j] of h.matchAll(/ld\+json">(.+?)<\/script>/g))assert.ok(JSON.parse(j).length)
    for(const [,cel] of h.matchAll(/(?:href|src)="(\/[^"#]*)[^"]*"/g))assert.ok(poza.includes(cel)||p.plik(cel),a+' → '+cel)
    for(const [i] of h.matchAll(/<img[^>]*>/g))assert.match(i,/ width="\d+" height="\d+"[^>]* alt="|alt="[^"]*"[^>]* width="\d+"/,a)
    assert.doesNotMatch(h,/ on[a-z]+="| style="|<script(?! type="application\/ld)/,a)
  }
})

test('stopka obiecuje regulamin i politykę prywatności tylko tam, gdzie da się je otworzyć',()=>{
  const z=publiczne({zasady:dokumenty()}),bez=publiczne()
  for(const a of ['/regulamin','/prywatnosc']){
    assert.ok(z.plik('/witaj').tresc.includes('href="'+a+'"'))
    assert.match(z.plik(a).tresc,/<main class="dokument">[\s\S]*PROJEKT/)
    assert.ok(!bez.plik('/witaj').tresc.includes(a),a)
    assert.equal(bez.plik(a),null)
  }
})

test('wybór na stronie „Zacznij” i to, co rozumie konto, to ta sama lista',()=>{
  const z=['zacznij','powitanie'].map(n=>publiczne().plik('/'+n).tresc).join(''),adresy=new Set([...z.matchAll(/#start=([a-z0-9/-]+)/g)].map(m=>m[1]))
  assert.deepEqual([...adresy].sort(),Object.keys(WYBORY).sort())
})

test('bez decyzji o otwarciu strony nie wpuszczają wyszukiwarek, a miejsca na materiały widać tylko w podglądzie',()=>{
  const zamkniete=publiczne({podglad:false})
  assert.match(zamkniete.plik('/robots.txt').tresc,/Disallow: \/\n/)
  assert.equal(zamkniete.plik('/sitemap.xml'),null)
  for(const n of STRONY){
    const h=zamkniete.plik(adres(n)).tresc
    assert.match(h,/content="noindex,nofollow"/)
    assert.ok(!h.includes('Miejsce na materiał'),n)
  }
  assert.ok(publiczne({podglad:true}).plik('/kontakt').tresc.includes('Miejsce na materiał'))
  assert.throws(()=>publiczne({adres:'http://bez-szyfru.test'}))
  assert.throws(()=>publiczne({adres:ADRES+'/"><script>'}))
})

test('treść redaktora nie wstrzyknie kodu ani niebezpiecznego adresu',t=>{
  const {k,zapisz}=katalog(t),s=czytaj('kontakt'),atak='<img src=x onerror=alert(1)>"\'</script><script>'
  zapisz('kontakt',{...s,tytul:atak,opis:atak,naglowek:atak,wstep:atak+' [zły](javascript:alert(1)) [obcy](//zly.test) [dobry](/pomoc)',bloki:[{blok:'pytania',tytul:atak,pytania:[{pytanie:atak,odpowiedz:atak}]}]})
  const h=publiczne({katalog:k,adres:ADRES}).plik('/kontakt').tresc
  assert.ok(!h.includes('<img src=x')&&!h.includes('</script><script>'))
  assert.ok(!/href="(javascript:|\/\/)/.test(h)&&h.includes('<a href="/pomoc">dobry</a>'))
  for(const zly of ['javascript:alert(1)','//zly.test','http://zly.test','data:text/html,x','/a" onclick="x'])
    assert.throws(()=>sprawdz({...s,akcje:[{tekst:'Dalej',adres:zly}]}),/adresu/,zly)
})

test('zmiana pliku działa od razu, a zepsuty plik zostawia ostatnią dobrą wersję',t=>{
  const {k,zapisz}=katalog(t),s=czytaj('o-biegamy'),cicho=console.error,powody=[]
  const p=publiczne({katalog:k})
  t.after(()=>{console.error=cicho})
  console.error=x=>powody.push(x)
  zapisz('o-biegamy',{...s,naglowek:'Nowy nagłówek'})
  assert.match(p.plik('/o-biegamy').tresc,/<h1>Nowy nagłówek<\/h1>/)
  for(const zly of ['{',{...s,naglowek:''},{...s,obcePole:1},{...s,bloki:[{blok:'nieznany'}]},{...s,opis:'x'.repeat(171)}]){
    zapisz('o-biegamy',zly)
    assert.match(p.plik('/o-biegamy').tresc,/<h1>Nowy nagłówek<\/h1>/)
  }
  assert.equal(powody.length,5)
  zapisz('o-biegamy',s)
  assert.ok(!p.plik('/o-biegamy').tresc.includes('Nowy nagłówek'))
})

test('wizytówka: dopisany plik daje stronę i miejsce na liście, usunięty znika, a zepsuty nie psuje reszty',t=>{
  const {k,zapisz}=katalog(t),p=publiczne({katalog:k}),cicho=console.error
  t.after(()=>{console.error=cicho})
  zapisz('profile/klub-probny',{rodzaj:'klub',tytul:'Klub Próbny',opis:'Klub do próby.',naglowek:'Klub Próbny',wstep:'Biegamy we wtorki.',bloki:[]})
  assert.match(p.plik('/trenerzy').tresc,/<h2>Kluby<\/h2>.*Klub Próbny/)
  assert.match(p.plik('/trenerzy/klub-probny').tresc,/<h1>Klub Próbny<\/h1>/)
  console.error=()=>{}
  zapisz('profile/zepsuty','{')
  assert.equal(p.plik('/trenerzy/zepsuty'),null)
  assert.match(p.plik('/trenerzy').tresc,/Klub Próbny/)
  rmSync(join(k,'profile/filip.json'))
  assert.equal(p.plik('/trenerzy/filip'),null)
  assert.ok(!p.plik('/trenerzy').tresc.includes('/trenerzy/filip'))
  for(const zly of ['/trenerzy/','/trenerzy/../kontakt','/trenerzy/..%2fkontakt','/trenerzy/nie-ma'])assert.equal(p.plik(zly),null)
  rmSync(join(k,'profile'),{recursive:true})
  mkdirSync(join(k,'profile'))
  assert.match(p.plik('/trenerzy').tresc,/Pierwsze wizytówki pojawią się tu wkrótce/)
})
