// Wyłącznie lokalny test połączenia. Bez zapisu do drzewa One lub Convergence.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync,copyFileSync,mkdirSync,constants} from 'node:fs'
import {dirname,join} from 'node:path'
import {tmpdir} from 'node:os'
import {kopiujZaleznosci} from './kopiuj-zaleznosci.mjs'
import {produkcja} from './przypiecia.mjs'
import assert from 'node:assert/strict'
const baza='518171eabe4c1d05ff9cc68d16f654b2f47b6cc2'
const git=(...args)=>execFileSync('git',args,{maxBuffer:24*1024*1024,windowsHide:true})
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
const archiwum=git('archive',baza,'one/heritage','one/port-heritage.mjs','one/wznow.mjs','one/serwer.mjs')
execFileSync('tar',['-xf','-'],{cwd:dir,input:archiwum,windowsHide:true})
const odbior='heritage/odbior.mjs'
assert.equal(czytaj(odbior),oryginal(odbior))
let router=czytaj('serwer.mjs')
router=wstaw(router,'uslugi.korekty,uslugi.wyniki)','uslugi.korekty,uslugi.wyniki,uslugi.importy.odczyt)')
router=wstaw(router,'{pojedynek:(s,d,t)=>','{import:uslugi.importy.port(p),pojedynek:(s,d,t)=>')
writeFileSync(sciezka('serwer.mjs'),router)
// Oryginalny dostawca pojedynków zależy od wspólnej funkcji obrazImportu.
const ref=oryginal('platforma.mjs')
const funkcja=ref.slice(ref.indexOf('  function wynikiPojedynku('),ref.indexOf('  function wykonaj('))
assert.ok(funkcja.startsWith('  function wynikiPojedynku('))
let kod=wstaw(czytaj('platforma.mjs'),'  function wykonaj(',funkcja+'  function wykonaj(')
kod=wstaw(kod,'return {odcinekWKarcie,','return {wynikiPojedynku,odcinekWKarcie,')
writeFileSync(sciezka('platforma.mjs'),kod)
execFileSync(process.execPath,['one/'+odbior,'--wymagaj-zatwierdzenia'],{cwd:dir,stdio:'inherit',windowsHide:true,timeout:120000})
