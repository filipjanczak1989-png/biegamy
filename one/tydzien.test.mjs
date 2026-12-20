import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

test('Adapter kalendarza łączy mobilność z dwoma biegami i nie przyjmuje innego nadawcy',()=>{
  const origin='http://127.0.0.1'
  const parent={postMessage(){}}
  const trainings={}
  let odbierz,renderowano=0
  runInNewContext(readFileSync(new URL('./tydzien.js',import.meta.url),'utf8'),{
    parent,location:{origin},window:{addEventListener:(typ,fn)=>{odbierz=fn}},
    document:{querySelectorAll:()=>[]},addDays:(_,i)=>i,trainings,render:()=>renderowano++
  })
  const bieg={typ:'Rytmy',metry:7125}
  const data={typ:'plan',tydzien:'2026-01-05',serie:[0,16,0,0,0,0,0],
    plan:['Odpoczynek','Mobilność','Bieg ciągły','Mobilność','Rytmy','Długi bieg','Odpoczynek'],
    biegi:[[bieg],[bieg,{typ:'Spokojny bieg',metry:4000}],[],[],[],[],[]]}
  odbierz({origin,source:{},data})
  odbierz({origin:'null',source:parent,data})
  odbierz({origin,source:parent,data:{...data,biegi:[[{...bieg,metry:-1}],[],[],[],[],[],[]]}})
  for(const zmiana of [{plan:[]},{tydzien:'nie data'},{serie:[0,0,0,0,0,0,17]}]){
    odbierz({origin,source:parent,data:{...data,...zmiana}})
  }
  assert.equal(renderowano,0)
  odbierz({origin,source:parent,data})
  assert.equal(renderowano,1)
  assert.equal(trainings[0].length,1)
  assert.equal(trainings[0][0].dist,7.125)
  assert.deepEqual(Array.from(trainings[1],t=>[t.type,t.status,t.dist]),[
    ['Mobilność','done',undefined],['Rytmy','planned',7.125],['Spokojny bieg','planned',4]])
  assert.equal(trainings[2][0].type,'Bieg ciągły')
  assert.equal(trainings[2][0].dist,undefined)
  data.biegi[1]=[]
  odbierz({origin,source:parent,data})
  assert.equal(trainings[1].length,1)
  data.biegi[0]=[{typ:'Fartlek',metry:null,sekundy:330}]
  odbierz({origin,source:parent,data})
  assert.equal(trainings[0][0].dist,undefined)
  assert.equal(trainings[0][0].type,'Fartlek · 330 s')
  data.biegi[0][0].sekundy=0
  odbierz({origin,source:parent,data})
  assert.equal(renderowano,3)
})
