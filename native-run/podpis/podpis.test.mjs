// Podpis na sztucznej paczce ZIP. Zgodność z Androidem sprawdza budowa: apksigner i instalacja na emulatorze. Klucze powstają na czas testu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync,existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {X509Certificate} from 'node:crypto'
import {nowyKlucz,odciskCertyfikatu,podpisz,sprawdz} from './apk.mjs'
import {otworz,pozaRepozytorium,zamknij} from './podpis.mjs'
// ZIP bez kompresji, jeden plik, tylko to, co czyta podpis. Trzy porcje po 1 MB.
function paczka(n=2.5*2**20|0,komentarz=''){
  const nazwa=Buffer.from('classes.dex'),d=Buffer.alloc(n,7),l=Buffer.alloc(30),c=Buffer.alloc(46),k=Buffer.alloc(22)
  l.writeUInt32LE(0x04034b50);l.writeUInt32LE(n,18);l.writeUInt32LE(n,22);l.writeUInt16LE(nazwa.length,26)
  c.writeUInt32LE(0x02014b50);c.writeUInt32LE(n,20);c.writeUInt32LE(n,24);c.writeUInt16LE(nazwa.length,28)
  k.writeUInt32LE(0x06054b50);k.writeUInt16LE(1,8);k.writeUInt16LE(1,10);k.writeUInt32LE(46+nazwa.length,12);k.writeUInt32LE(30+nazwa.length+n,16);k.writeUInt16LE(komentarz.length,20)
  return Buffer.concat([l,nazwa,d,c,nazwa,k,Buffer.from(komentarz)])
}
const K=nowyKlucz('Test'),apk=paczka(),dobry=podpisz(apk,K.klucz,K.certyfikat),SZYBKO={N:1<<12,r:8,p:1}
test('podpis: odcisk certyfikatu, długa ważność, dwie wersje mają ten sam podpis',()=>{
  assert.equal(sprawdz(dobry),odciskCertyfikatu(K.certyfikat))
  assert.equal(sprawdz(podpisz(paczka(1000,'komentarz'),K.klucz,K.certyfikat)),sprawdz(dobry))
  const c=new X509Certificate(K.certyfikat);assert.ok(new Date(c.validTo).getUTCFullYear()>=2070);assert.equal(c.subject,'CN=Test')
})
test('zmiana dowolnego miejsca paczki unieważnia podpis',()=>{
  for(let i=0;i<dobry.length;i+=i<100||i>apk.length-200?1:99991){const z=Buffer.from(dobry);z[i]^=1;assert.throws(()=>sprawdz(z),undefined,'bajt '+i)}
  assert.throws(()=>sprawdz(dobry.subarray(0,-1)));assert.throws(()=>sprawdz(Buffer.concat([dobry,Buffer.from('x')])));assert.throws(()=>sprawdz(apk),/nie ma podpisu/)
})
test('nie podpisuje już podpisanej, nie-paczki ani obcym certyfikatem',()=>{
  assert.throws(()=>podpisz(dobry,K.klucz,K.certyfikat),/już podpisana/);assert.throws(()=>podpisz(Buffer.alloc(5000),K.klucz,K.certyfikat),/nie jest plik APK/)
  assert.throws(()=>podpisz(apk,K.klucz,nowyKlucz('Obcy').certyfikat),/nie pasuje/)
})
test('plik klucza: otwiera go tylko dobre hasło i nietknięty plik',()=>{
  const p=zamknij(K,'zażółć gęślą jaźń 1',SZYBKO)
  assert.ok(otworz(p,'zażółć gęślą jaźń 1').klucz.equals(K.klucz));assert.throws(()=>otworz(p,'zażółć gęślą jaźń 2'),/Hasło/)
  assert.ok(!p.includes(K.klucz.toString('base64').slice(40,80)))
  assert.throws(()=>otworz(p.replace('"nazwa": "BiegaMy','"nazwa": "Inny'),'zażółć gęślą jaźń 1'));assert.throws(()=>otworz('{}','x'),/nie jest plik klucza/)
})
test('klucz nie powstaje w repozytorium, a podpis wymaga sumy z logu i człowieka przy klawiaturze',()=>{
  const k=mkdtempSync(join(tmpdir(),'podpis-')),cli=fileURLToPath(new URL('./podpis.mjs',import.meta.url)),run=(...a)=>spawnSync(process.execPath,[cli,...a],{encoding:'utf8',input:'haslo haslo haslo\n'})
  try{
    mkdirSync(join(k,'repo/.git'),{recursive:true});mkdirSync(join(k,'repo/a'));assert.throws(()=>pozaRepozytorium(join(k,'repo/a/klucz')),/repozytorium/);assert.equal(pozaRepozytorium(join(k,'klucz')),join(k,'klucz'))
    assert.match(run('klucz',join(k,'repo/klucz')).stderr,/repozytorium/);assert.match(run('klucz',join(k,'klucz')).stderr,/ręcznie/);assert.ok(!existsSync(join(k,'klucz')))
    writeFileSync(join(k,'x-niepodpisany.apk'),apk);writeFileSync(join(k,'klucz'),zamknij(K,'haslo haslo haslo',SZYBKO))
    assert.match(run('podpisz',join(k,'x-niepodpisany.apk'),join(k,'klucz')).stderr,/z logu budowy/);assert.match(run('podpisz',join(k,'x-niepodpisany.apk'),join(k,'klucz'),'0'.repeat(64)).stderr,/inna niż w logu/)
    writeFileSync(join(k,'y.apk'),dobry);assert.match(run('sprawdz',join(k,'y.apk')).stdout,new RegExp(odciskCertyfikatu(K.certyfikat)))
  }finally{rmSync(k,{recursive:true})}
})
test('w folderze podpisu leżą tylko narzędzia, instrukcja i jawny odcisk',()=>{
  const l=spawnSync('git',['ls-files','--cached','--others','--exclude-standard','.'],{cwd:fileURLToPath(new URL('.',import.meta.url)),encoding:'utf8'}).stdout.trim().split('\n').filter(Boolean)
  assert.deepEqual(l.filter(x=>!['apk.mjs','podpis.mjs','podpis.test.mjs','PODPIS.md','odcisk.json'].includes(x)),[])
})
