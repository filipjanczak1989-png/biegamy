// Wyłącznie lokalny test połączenia. Bez zapisu do drzewa One lub Convergence.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync,copyFileSync,mkdirSync,constants} from 'node:fs'
import {dirname,join} from 'node:path'
import {tmpdir} from 'node:os'
import {kopiujZaleznosci} from './kopiuj-zaleznosci.mjs'
import {produkcja} from './przypiecia.mjs'
import assert from 'node:assert/strict'
const baza='07570dd2449af953639c83d5b114b058ad5a172e'
const git=(...args)=>execFileSync('git',args,{maxBuffer:24*1024*1024,windowsHide:true})
if(git('status','--porcelain').length)throw Error('Wymagany czysty SHA One.')
const dir=mkdtempSync(join(tmpdir(),'one-port-'))
console.log('Katalog próby',dir,'One',git('rev-parse','HEAD').toString().trim(),'Convergence',baza)
const oryginal=f=>git('show',baza+':one/'+f).toString()
const sciezka=f=>join(dir,'one',f)
const czytaj=f=>readFileSync(sciezka(f),'utf8')
function wstaw(kod,od,doTekstu){
  assert.equal(kod.split(od).length,2,od)
  return kod.replace(od,()=>doTekstu)
}
// Kopiujemy tylko kod, zasoby i przypięte zależności, bez lokalnych baz.
const pliki=git('ls-files','one','js','supabase/functions/_shared').toString().trim().split('\n')
for(const f of new Set(['one/.node-version','supabase/migrations/20261007_is_run_type_jedna_lista_w_bazie.sql','supabase/migrations/20261102_akcja_typy.sql',...produkcja,...pliki.filter(f=>/^[a-zA-Z0-9._\/-]+\.(?:mjs|js|json|html|css|png)$/.test(f))])){
  mkdirSync(dirname(join(dir,f)),{recursive:true})
  copyFileSync(f,join(dir,f),constants.COPYFILE_EXCL)
}
kopiujZaleznosci(process.cwd(),dir)
const archiwum=git('archive',baza,'one/heritage','one/genesis','one/convergence','one/port-heritage.mjs','one/convergence-fit.test.mjs')
execFileSync('tar',['-xf','-'],{cwd:dir,input:archiwum,windowsHide:true})
// Jedynie w tymczasowej kopii. Dwie jawne zmiany integracyjne dla właścicieli hosta i adaptera.
const host='convergence/srodowisko.mjs',adapter='heritage/one.mjs'
for(const f of [host,adapter])assert.equal(czytaj(f),oryginal(f))
writeFileSync(sciezka(host),"import {decyzjaImportu} from '../genesis/most-fit.mjs'\n"+
  wstaw(czytaj(host),"klub(join(dir,'klub.sqlite'))","klub(join(dir,'klub.sqlite'),{dopuszczona:k=>decyzjaImportu(g,k).ok})"))
writeFileSync(sciezka(adapter),wstaw(czytaj(adapter),"typ:'Spokojny',utc:","typ:z.typTreningu??'Spokojny',utc:"))
// Node wykonuje t.after FIFO. Windows wymaga zamknięcia SQLite przed usunięciem katalogu próby.
const sprzatanie="  t.after(()=>rmSync(dir,{recursive:true,force:true}))"
const zamkniecie="  t.after(()=>http?.listening&&stop())"
writeFileSync(sciezka(host),wstaw(wstaw(czytaj(host),sprzatanie,''),zamkniecie,zamkniecie+'\n'+sprzatanie))
const bazowy=czytaj('convergence-fit.test.mjs')
const poczatek=bazowy.indexOf("test('pełny przepływ")
assert.ok(poczatek>0)
const setup=bazowy.slice(0,poczatek)
assert.ok(setup.includes('async function swiat('))
writeFileSync(sciezka('proba-rc2.test.mjs'),setup+readFileSync('one/scenariusz-rc2.mjs','utf8'))
const node=(...args)=>execFileSync(process.execPath,args,{cwd:dir,stdio:'inherit',windowsHide:true,timeout:180000})
console.log('Poza zakresem dwa historyczne opisy blokad B6 i B7. Ich nowy kontrakt sprawdza scenariusz-rc2.')
node('--test','--test-concurrency=1','--test-skip-pattern=bramka FIT: tylko organizacje|znane ograniczenie B7:','one/convergence-fit.test.mjs','one/proba-rc2.test.mjs')

// Zachowaj też wcześniejszą bramkę Heritage, w jawnie syntetycznym hoście bez Genesis.
const start=oryginal('wznow.mjs')
writeFileSync(sciezka('wznow.mjs'),"import {laboratoriumFit} from './dane.mjs'\n"+
  wstaw(start,"klub(join(katalog,'klub-lokalny.sqlite'))","klub(join(katalog,'klub-lokalny.sqlite'),laboratoriumFit)"))
node('one/heritage/odbior.mjs','--wymagaj-zatwierdzenia')
