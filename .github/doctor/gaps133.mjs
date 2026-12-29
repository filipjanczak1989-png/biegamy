// Czerwone próby parytetu, bez zapisu i bez próby obchodzenia zgód.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),process.argv[2]||'50cdf1ccb0f2f9414a4f47531252896050dcc9ca')
assert.equal(execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),'')
const load=x=>import(pathToFileURL(process.cwd()+'/one/'+x+'.mjs'))
const {podziel,zDawnegoTreningu}=await load('rozszerzony-trening')
const {TABELE}=await load('migracja/mapa-zrodla')
const run={metry:5000,czas:1500,utc:Date.UTC(2026,1,1)}
for(const [field,value] of [['hr',155],['kcal',350],['zalacznikId','test']])
 test('Informacja o pominięciu '+field,()=>assert.equal(podziel({...run,[field]:value}).niezapisane.length,1))
test('X01 odrzucony link ma trafić na listę niezapisanych',()=>{
 const x=podziel({...run,link:'https://example.org/run/5?view=compact'})
 assert.ok(!x.link)
 assert.ok(x.niezapisane.some(w=>w.pole==='link'),JSON.stringify(x))
})
test('X02 czas ruchu wyodrębniony w podziel',()=>{
 const x=podziel({...run,ruch:1421})
 assert.ok(x.wpis.ruch===1421||x.niezapisane.some(w=>w.pole==='ruch'),JSON.stringify(x))
})
test('Kontrola dodatnia • link bez parametrów',()=>{
 const link='https://example.org/run/5'
 assert.equal(podziel({...run,link}).link.adres,link)
 assert.equal(zDawnegoTreningu({link})[0].dane.adres,link)
})
test('X03 zakres wejściowy szkicu obejmuje tempo i odcinki',()=>{
 const fields=readFileSync('one/wpis-biegu.mjs','utf8').match(/szkic\(pole,\[([^\]]+)\]/)?.[1]
 assert.ok(fields?.includes('tempo')&&fields.includes('odcinki'),fields)
})
for(const table of ['nutrition_meals','coach_athlete_notes','zgloszenia','przepisy_ulubione','akcja_cegielki','radio'])console.log(table,TABELE[table]?.los??'poza mapą')
