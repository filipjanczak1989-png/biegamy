import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {basename,join} from 'node:path'

// Dawny test o końcach linii ogląda każdy plik na dysku, więc jeden .pyc po próbach zatrzymywał następny odbiór w tej samej kopii.
test('skrypt, który wczytuje sąsiedni skrypt, nie zostawia po sobie katalogu __pycache__',()=>{
  const one=import.meta.dirname,pliki=readdirSync(one,{recursive:true}).filter(p=>p.endsWith('.py')&&!p.includes('node_modules')),nazwy=new Set(pliki.map(p=>basename(p,'.py')))
  const wczytuje=s=>/spec_from_file_location/.test(s)||[...s.matchAll(/^\s*(?:from|import)\s+(\w+)/gm)].some(m=>nazwy.has(m[1]))
  const sasiedzi=pliki.map(p=>[p,readFileSync(join(one,p),'utf8')]).filter(([,s])=>wczytuje(s))
  assert.ok(sasiedzi.length>=7,'wzorzec nadal znajduje takie skrypty')
  assert.deepEqual(sasiedzi.filter(([,s])=>!/^sys\.dont_write_bytecode = True$/m.test(s)).map(([p])=>p),[])
})
