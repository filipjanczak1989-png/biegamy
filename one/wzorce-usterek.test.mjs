// GC-01 z niezależnego odbioru: zestaw usterek zatrzymał się na wzorcu, który po zmianie kodu trafiał w trzy miejsca. Tutaj każdy wzorzec
// każdego zestawu jest sprawdzany przy zwykłej regresji, w kilka sekund, a nowy zestaw nie może zostać poza bramką wydania.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {MUTACJE} from './convergence/kandydat.mjs'
import {sterowniki} from './wzorce-usterek.mjs'

const TU=new URL('./',import.meta.url)
test('każdy wzorzec każdej celowej usterki trafia w dzisiejszym kodzie dokładnie raz',{skip:process.platform!=='linux'&&'zestawy usterek działają tylko na Linuksie'},()=>{
  let razem=0
  for(const f of sterowniki()){
    const r=spawnSync(process.execPath,['--no-warnings',fileURLToPath(new URL(f,TU)),'--wzorce'],{encoding:'utf8',timeout:60000}),n=/^Wzorców: (\d+), niejednoznacznych: 0$/m.exec(r.stdout)
    assert.equal(r.status,0,f+'\n'+r.stdout+r.stderr)
    assert.ok(Number(n?.[1])>0,f+' nie sprawdza swoich wzorców')
    razem+=Number(n[1])
  }
  assert.ok(razem>1900,'usterek: '+razem)
})
test('żaden zestaw usterek nie zostaje poza bramką wydania',()=>{
  const wBramce=MUTACJE.map(m=>m.polecenie.join(' ')),poza=sterowniki().filter(f=>!wBramce.some(p=>p.includes('one/'+f)))
  assert.deepEqual(poza,[])
  assert.ok(sterowniki().every(f=>/samWzorce\(/.test(readFileSync(new URL(f,TU),'utf8'))))
})
