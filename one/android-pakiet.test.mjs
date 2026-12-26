import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {przygotuj} from './android/pakiet.mjs'
import {lokalnie} from './lokalnie.mjs'

test('pakiet bez serwera ma pełny graf importów statycznych i odrzuca obce pliki',t=>{
  const dir=mkdtempSync(join(tmpdir(),'one-apk-'))
  t.after(()=>rmSync(dir,{recursive:true}))
  const pliki=przygotuj(dir)
  assert.match(readFileSync(join(dir,'index.html'),'utf8'),/data-lokalnie/)
  for(const f of pliki){
    assert.match(f,/^([a-z0-9_-]+\/)*[a-z0-9_-]+[.][a-z]+$/)
    if(f.endsWith('.css')){
      const css=readFileSync(join(dir,f),'utf8')
      for(const [,adres] of css.matchAll(/@import\s+(?:url\(\s*)?['"]?([^'")\s;]+)/gi)){
        const u=new URL(adres,'https://one.invalid/'+f)
        assert.equal(u.origin,'https://one.invalid')
        assert.ok(pliki.includes(u.pathname.slice(1)),f+' '+adres)
      }
    }
    if(!f.endsWith('js'))continue
    const tekst=readFileSync(join(dir,f),'utf8')
    for(const [,adres] of tekst.matchAll(/^import\s+(?:.*?from\s*)?['"]([^'"]+)/gm)){
      const u=new URL(adres,'https://one.invalid/'+f)
      assert.equal(u.host,'one.invalid')
      assert.ok(pliki.includes(u.pathname.slice(1)),f+' '+adres)
    }
  }
  assert.deepEqual(przygotuj(dir),pliki)
  writeFileSync(join(dir,'obcy.js'),'')
  assert.throws(()=>przygotuj(dir),/Obcy zasób/)
})

test('lokalny plan zwraca kopię i wyklucza operacje klubowe',async()=>{
  const a=await lokalnie('wlasne')
  a.plan[1]='Zmiana'
  assert.equal((await lokalnie('wlasne')).plan[1],'Mobilność')
  for(const t of ['demo','medale','zgoda','plan','skrzynka','zmien']){
    await assert.rejects(lokalnie(t),{message:'403'})
  }
})

test('Android • wersja interfejsu odpowiada manifestowi, kodu nie podaje klient',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'one-rc-'))
  t.after(()=>rmSync(dir,{recursive:true}))
  przygotuj(dir)
  const wersja=readFileSync(new URL('./android/app/build.gradle.kts',import.meta.url),'utf8').match(/versionName = "([^"]+)"/)[1]
  assert.ok(readFileSync(join(dir,'index.html'),'utf8').includes('data-wersja="'+wersja+'"'))
  for(const q of [null,{},'kod',0,false])await assert.rejects(lokalnie('probaZapisu',q),{message:'400'})
})
