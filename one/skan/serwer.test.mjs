import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gotowy,tresci,zasob,zgodny,znacznik} from './serwer.mjs'

const wyslij=(url,method='GET')=>{
  const w={naglowki:{}}
  zasob({url,method},{setHeader:(k,v)=>{w.naglowki[k]=v},writeHead(kod,n={}){w.kod=kod;Object.assign(w.naglowki,n);return this},end(d){w.dane=d}})
  return w
}
test('podmieniony silnik nie wychodzi do przeglądarki, a bez silnika skaner znika i zostaje import plików',()=>{
  assert.equal(zgodny('worker.js',Buffer.from('podmieniony')),false)
  assert.equal(gotowy(()=>Buffer.from('podmieniony')),false,'pierwszy odczyt rozstrzyga do końca pracy serwera')
  assert.equal(znacznik('<title>One</title>'),'<meta name="one-ocr-lab" content=""><title>One</title>')
  for(const n of ['worker.js','ocr.js','core.js','panel.mjs'])assert.equal(wyslij('/ocr-lab/'+n).kod,503,n)
  assert.equal(wyslij('/ocr-lab/../serwer.mjs').kod,404)
  assert.equal(wyslij('/ocr-lab/panel.mjs','POST').kod,404,'nie ma gdzie wysłać obrazu')
  assert.equal(tresci().length,7)
})
test('przypięte wersje: paczki instalują się z sumami kontrolnymi i bez skryptów',()=>{
  const {packages}=JSON.parse(readFileSync(new URL('./package-lock.json',import.meta.url),'utf8'))
  for(const [n,p] of Object.entries(packages))if(n)assert.match(p.integrity??'',/^sha512-/,n)
  assert.match(readFileSync(new URL('../instaluj.mjs',import.meta.url),'utf8'),/'--ignore-scripts'/)
})
