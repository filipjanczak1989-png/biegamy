import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import {klub} from './klub.mjs'

// Proces próbny kończy się bez COMMIT i bez zamykania połączenia.
// Wstrzyknięcie dotyczy tylko licznika operacji na odizolowanej bazie testu.
const kod=`
import {DatabaseSync} from 'node:sqlite'
import {dziennikMedali} from './los-medalu.mjs'
const db=new DatabaseSync(process.argv[1])
db.exec('PRAGMA busy_timeout=5000')
const zapis=db.prepare('INSERT INTO zdarzenia(org,konto,rodzaj,data,autor,klucz,wartosc) VALUES(?,?,?,?,?,?,?) ON CONFLICT(org,konto,autor,klucz) DO NOTHING')
let licznik=0
const medal=dziennikMedali(db,{run(...args){
  const wynik=zapis.run(...args)
  if(++licznik===Number(process.argv[2]))process.exit(77)
  return wynik
}})
const nowe=medal.zapisz(['bm','b2'],'import',1,'2026-01-01',['pierwsza_5tka','pierwszy_krok'])
db.close()
console.log(nowe.length)
`
async function proces(plik,po){
  const p=spawn(process.execPath,['--input-type=module','-e',kod,plik,String(po)],{
    cwd:new URL('./',import.meta.url),windowsHide:true,stdio:['ignore','pipe','inherit'],timeout:15000
  })
  let tekst=''
  p.stdout.setEncoding('utf8')
  p.stdout.on('data',d=>{tekst+=d})
  const [kodWyjscia]=await once(p,'close')
  assert.equal(kodWyjscia,po?77:0)
  return tekst.trim()
}
test('przerwanie każdego z pięciu zapisów pozostawia pustą próbę, dwa procesy przyznają raz',async()=>{
  const plik=join(mkdtempSync(join(tmpdir(),'one-przerwanie-')),'klub.db')
  klub(plik).zamknij()
  function sprawdz(ile){
    const db=new DatabaseSync(plik)
    try{
      assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
      assert.equal(db.prepare('SELECT count(*) n FROM zdarzenia').get().n,ile)
    }finally{db.close()}
  }
  for(let i=1;i<=5;i++){
    await proces(plik,i)
    sprawdz(0)
  }
  const wyniki=await Promise.all([proces(plik,0),proces(plik,0)])
  assert.deepEqual(wyniki.sort(),['0','2'])
  sprawdz(5)
  assert.equal(await proces(plik,0),'0')
  sprawdz(5)
})
