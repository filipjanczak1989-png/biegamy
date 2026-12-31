import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {rejestr,PRZELACZNIKI,wlaczone,tabela} from './laboratorium.mjs'
const ONE=new URL('../',import.meta.url),czytaj=n=>readFileSync(new URL(n,ONE),'utf8')

test('każda zależność ma licencję, rozmiar, opiekuna i sposób wycofania, a wyłączona także przełącznik',()=>{
  for(const p of rejestr.pozycje){
    for(const pole of ['id','nazwa','stan','opiekun','licencja','rozmiar','miejsce','siec','utrzymanie','wycofanie'])assert.ok(p[pole]?.length>2,p.id+': '+pole)
    assert.ok(['w-produkcie','laboratorium','wstrzymane'].includes(p.stan),p.id)
    assert.equal(p.stan==='w-produkcie',!p.przelacznik,p.id)
  }
  assert.equal(new Set(rejestr.pozycje.map(p=>p.id)).size,rejestr.pozycje.length)
  assert.equal(czytaj('koordynacja/ZEWNETRZNE.md'),tabela(),'uruchom node one/koordynacja/laboratorium.mjs')
})

test('przełącznik działa tylko w laboratorium, na danych zmyślonych i po jawnej jedynce',()=>{
  const lab={laboratorium:true,daneOsob:false}
  for(const n of PRZELACZNIKI){
    assert.equal(wlaczone(n,{...lab,env:{}}),false,n)
    assert.equal(wlaczone(n,{env:{[n]:'1'}}),false,n+': bez laboratorium')
    assert.equal(wlaczone(n,{...lab,daneOsob:true,env:{[n]:'1'}}),false,n+': dane osób')
    assert.equal(wlaczone(n,{...lab,env:{[n]:'tak'}}),false,n)
  }
  assert.equal(wlaczone('BM_LAB_MAPY',{...lab,env:{BM_LAB_MAPY:'1'}}),true)
  assert.equal(wlaczone('BM_LAB_LEKTOR',{...lab,env:{BM_LAB_LEKTOR:'1'}}),false,'wstrzymane nie włącza się także w laboratorium')
  assert.throws(()=>wlaczone('BM_LAB_NIEMA',lab),/Nieznany/)
})

test('pakiety One są w rejestrze, a technologie z laboratorium nie weszły do kodu bokiem',()=>{
  const pakiety=['skan/package.json','world/package.json'].flatMap(n=>Object.keys(JSON.parse(czytaj(n)).dependencies))
  for(const n of pakiety)assert.ok(rejestr.pozycje.some(p=>p.stan==='w-produkcie'&&n.replace(/^@/,'').startsWith(p.id)),n)
  const pliki=execFileSync('git',['ls-files','*.mjs','*.js','*.py','*.json'],{cwd:fileURLToPath(ONE),encoding:'utf8'}).split('\n').filter(n=>n&&!n.startsWith('koordynacja/')&&!n.startsWith('slady/'))
  for(const n of pliki){
    let t;try{t=czytaj(n)}catch{continue}
    assert.doesNotMatch(t,/(?:from|import|require)\W{1,3}['"]?(?:pmtiles|maplibre-gl|sherpa[-_]onnx|sqlite[-_]vec|piper_tts)/,n)
  }
})
