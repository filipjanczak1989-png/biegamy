import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {srodowisko} from './convergence/srodowisko.mjs'
import {braki,dokumenty,html} from './convergence/dokumenty.mjs'
import {genesis,SYSTEM} from './genesis/genesis.mjs'

const kod=k=>e=>e.kod===k
// Zgody na dane o zdrowiu bierzemy z repozytorium. Ich własne próby są w convergence-zdrowie.test.mjs.
const teksty=(t,regulamin='# Regulamin\n\nObowiązuje od 2.01.2027.\n',polityka='# Polityka prywatności\n\nTreść.\n')=>{
  const dir=mkdtempSync(join(tmpdir(),'dokumenty-')),zapisz=(r,p=polityka)=>{writeFileSync(join(dir,'REGULAMIN-BETY.md'),r);writeFileSync(join(dir,'POLITYKA-PRYWATNOSCI.md'),p);writeFileSync(join(dir,'ZGODY-ZDROWIE.md'),readFileSync(new URL('dokumenty/ZGODY-ZDROWIE.md',import.meta.url),'utf8').replace(/> \*\*PROJEKT.*\n\n/,''))}
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  zapisz(regulamin)
  return {zapisz,czytaj:()=>dokumenty(dir)}
}

test('dokumenty: czytelna strona bez obcego kodu, a projekt i miejsca do uzupełnienia są policzone',t=>{
  const tekst='# Tytuł & reszta\n\n> **PROJEKT z dziś.** Uwaga\n> w dwóch wierszach.\n\n## 1. Rozdział\n\nAkapit <script>alert(1)</script> z **ważnym** słowem, [linkiem](https://biegamy.run/privacy.html) i [pustym miejscem].\n\n- pierwszy\n- drugi\n\n| A | B |\n|---|---|\n| 1 | [48 godzin] |'
  assert.equal(html(tekst),['<h1>Tytuł &amp; reszta</h1>','<blockquote><strong>PROJEKT z dziś.</strong> Uwaga w dwóch wierszach.</blockquote>','<h2>1. Rozdział</h2>',
    '<p>Akapit &lt;script&gt;alert(1)&lt;/script&gt; z <strong>ważnym</strong> słowem, <a href="https://biegamy.run/privacy.html">linkiem</a> i [pustym miejscem].</p>','<ul><li>pierwszy</li><li>drugi</li></ul>',
    '<div class="tabela"><table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>[48 godzin]</td></tr></tbody></table></div>'].join('\n'))
  assert.equal(html('[zły](javascript:alert(1)) i [też zły](//obce.example)'),'<p>[zły](javascript:alert(1)) i [też zły](//obce.example)</p>')
  assert.deepEqual(braki(tekst),['oznaczenie PROJEKT','pustym miejscem','48 godzin'])
  const d=teksty(t),a=d.czytaj()
  assert.deepEqual(a.braki,[])
  assert.match(a.regulamin.wersja,/^[a-f0-9]{16}$/)
  assert.match(a.strona('/regulamin'),/<title>Regulamin<\/title>[\s\S]*<h1>Regulamin<\/h1>/)
  assert.equal(a.strona('/inne'),null)
  d.zapisz('# Regulamin\n\nObowiązuje od 3.01.2027.\n')
  const b=d.czytaj()
  assert.notEqual(b.regulamin.wersja,a.regulamin.wersja,'zmieniony tekst to nowa wersja')
  assert.equal(b.prywatnosc.wersja,a.prywatnosc.wersja)
  // Teksty w repozytorium: dopóki są projektem, Beta nie ruszy.
  const nasze=dokumenty(),projekt=['REGULAMIN-BETY.md','POLITYKA-PRYWATNOSCI.md','ZGODY-ZDROWIE.md'].some(p=>/PROJEKT/.test(readFileSync(new URL('dokumenty/'+p,import.meta.url),'utf8')))
  assert.equal(nasze.braki.length>0,projekt)
  assert.ok(!/<p>[-|]/.test(nasze.strona('/regulamin')+nasze.strona('/prywatnosc')+nasze.strona('/zdrowie')),'każda lista i tabela się rozpoznała')
})

test('regulamin przyjmuje wyłącznie sama osoba, a dziennik pamięta, którą wersję',()=>{
  const g=genesis(':memory:'),A='a'.repeat(16),B='b'.repeat(16)
  for(const id of ['ola','op'])g.utworzKonto(SYSTEM,{id,nazwa:id})
  g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'})
  assert.equal(g.przyjety('ola','regulamin'),null)
  assert.throws(()=>g.przyjmijDokument(SYSTEM,{dokument:'regulamin',wersja:A}),kod(403))
  for(const q of [{dokument:'inny',wersja:A},{dokument:'regulamin',wersja:'1'},{dokument:'regulamin'},{dokument:'regulamin',wersja:A,konto:'ola'}])assert.throws(()=>g.przyjmijDokument('op',q),kod(400))
  g.przyjmijDokument('ola',{dokument:'regulamin',wersja:A},'k')
  assert.equal(g.przyjmijDokument('ola',{dokument:'regulamin',wersja:A},'k').powtorzenie,true)
  assert.throws(()=>g.przyjmijDokument('ola',{dokument:'regulamin',wersja:A}),kod(409))
  g.przyjmijDokument('ola',{dokument:'regulamin',wersja:B})
  assert.deepEqual([g.przyjety('ola','regulamin'),g.przyjety('op','regulamin')],[B,null])
  assert.deepEqual(g.zdarzenia({podmiot:'ola'}).filter(z=>z.typ==='dokument.przyjety').map(z=>[z.autor,z.org,z.dane.wersja]),[['ola',null,A],['ola',null,B]])
  assert.deepEqual(g.eksport('ola',{konto:'ola'}).dokumenty.map(({czas,...d})=>d),[{dokument:'regulamin',wersja:B}])
  g.odtworz()
  g.usunKonto('ola',{konto:'ola',powod:'decyzja-uzytkownika'})
  assert.ok(g.sprawdz().ok)
  g.odtworz()
  g.zamknij()
})

test('bez regulaminu nie powstaje profil i nic się nie otwiera, a własne dane zostają w rękach osoby',async t=>{
  const d=teksty(t),s=srodowisko(t,{beta:'Zamknięta Beta',docelowy:true,dokumenty:()=>d.czytaj()})
  // Konto przeniesione ze starej aplikacji: powiązane z logowaniem, bez akceptacji.
  await s.start(g=>{
    g.utworzKonto(SYSTEM,{id:'przeniesiona',nazwa:'Przeniesiona'})
    g.powiazKonto(SYSTEM,{konto:'przeniesiona',dostawca:'test',podmiot:'sub-p'})
    g.utworzOrganizacje(SYSTEM,{id:'las',nazwa:'Las',wlasciciel:'przeniesiona'})
    g.nadajRole(SYSTEM,{org:'las',konto:'przeniesiona',rola:'zawodnik'})
  })
  const {regulamin}=(await s.wejscie({typ:'dostawcy'})).j,nowa=o=>s.wejscie({typ:'zarejestruj',dostawca:'test',dowod:s.dowod('sub-n'),nazwa:'Nowa',...o})
  assert.equal(regulamin,d.czytaj().regulamin.wersja)
  for(const o of [{},{regulamin:'0'.repeat(16)},{regulamin:true}])assert.equal((await nowa(o)).s,428)
  assert.equal((await s.wejscie({typ:'zaloguj',dostawca:'test',dowod:s.dowod('sub-n')})).s,401,'profil nie powstał')
  const profil=await nowa({regulamin})
  assert.deepEqual([profil.s,(await s.toz(profil.j.zeton,{typ:'ja'})).regulamin],[200,true])
  const strona=async a=>{const r=await fetch(s.adres()+a);return [r.status,r.headers.get('content-type'),r.headers.get('content-security-policy'),await r.text()]}
  for(const [adres,tytul] of [['/regulamin','Regulamin'],['/prywatnosc','Polityka prywatności']]){
    const [st,typ,csp,tresc]=await strona(adres)
    assert.deepEqual([st,typ],[200,'text/html;charset=utf-8'])
    assert.match(csp,/default-src 'self'/)
    assert.ok(tresc.includes('<h1>'+tytul+'</h1>')&&!tresc.includes('<script'))
  }
  let zeton=await s.zetonDla('sub-p')
  assert.equal((await s.toz(zeton,{typ:'ja'})).regulamin,false)
  const proby={wejdz:{org:'las',rola:'zawodnik'},zaloz:{id:'nowa-org',nazwa:'Nowa',rodzaj:'trener',klucz:'z'},odpowiedz:{org:'las',rola:'trener',tak:true,klucz:'o'},polecenie:{org:'las',rola:'zawodnik',q:{typ:'nazwa',nazwa:'Inna',klucz:'n'}}}
  for(const [typ,q] of Object.entries(proby))assert.equal((await s.wejscie({typ,zeton,...q})).s,428,typ)
  // Dane i konto należą do osoby także bez akceptacji.
  const kopia=await s.toz(zeton,{typ:'kopiaDanych',konto:'przeniesiona',dostawca:'test',dowod:s.dowod('sub-p')})
  assert.deepEqual(kopia.tozsamosc.dokumenty,[])
  assert.equal((await s.wejscie({typ:'przyjmij',zeton,regulamin:'0'.repeat(16)})).s,409,'przyjąć można tylko wersję, która obowiązuje')
  await s.toz(zeton,{typ:'przyjmij',regulamin})
  assert.equal((await s.toz(zeton,{typ:'ja'})).regulamin,true)
  const {sesja}=await s.toz(zeton,{typ:'wejdz',...proby.wejdz})
  assert.equal((await s.ok('kontekst',{},sesja)).org,'las')
  // Nowa treść: każdy przyjmuje ją jeszcze raz.
  await s.stop()
  d.zapisz('# Regulamin\n\nNowe zasady.\n')
  await s.start()
  zeton=await s.zetonDla('sub-p')
  assert.deepEqual([(await s.toz(zeton,{typ:'ja'})).regulamin,(await s.wejscie({typ:'wejdz',zeton,...proby.wejdz})).s],[false,428])
  const usuniete=await s.wejscie({typ:'usunKonto',zeton:await s.zetonDla('sub-n'),konto:profil.j.konto,dostawca:'test',dowod:s.dowod('sub-n'),potwierdzenie:'USUŃ KONTO',klucz:'u'})
  assert.deepEqual([usuniete.s,usuniete.j.usuniete],[200,true],'usunąć konto można bez przyjmowania nowych zasad')
})

test('laboratorium bez dokumentów działa jak dotąd i nie udaje, że ma regulamin',async t=>{
  const s=srodowisko(t,{docelowy:true})
  await s.start()
  assert.ok(!('regulamin' in (await s.wejscie({typ:'dostawcy'})).j))
  assert.equal((await fetch(s.adres()+'/regulamin')).status,403)
  const zeton=await s.zarejestruj('ela','Ela')
  assert.ok(!('regulamin' in await s.toz(zeton,{typ:'ja'})))
  assert.equal((await s.wejscie({typ:'przyjmij',zeton,regulamin:'0'.repeat(16)})).s,409)
})
