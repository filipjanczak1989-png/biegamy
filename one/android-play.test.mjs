import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import {konfiguracja,projekt} from './android/play-internal.mjs'

test('Play • odrębna tożsamość bez kluczy i bez zmiany hosta debug',()=>{
  const cfg=konfiguracja(2,1)
  assert.match(cfg,/applicationId = "run\.biegamy\.one\.internal"/)
  assert.match(cfg,/namespace = "run\.biegamy\.one\.lab"/)
  assert.match(cfg,/compileSdk = 36/)
  assert.match(cfg,/targetSdk = 36/)
  assert.match(cfg,/versionCode = 2\b/)
  assert.match(cfg,/isDebuggable = false; signingConfig = null/)
  assert.match(cfg,/withBuildType\("debug"\).*enable = false/)
  assert.doesNotMatch(cfg,/pakiet-v11|storeFile|signingConfigs/)
  assert.match(readFileSync(new URL('./android/app/build.gradle.kts',import.meta.url),'utf8'),/withBuildType\("release"\).*enable = false/)
})
test('Play • odmowa cofnięcia lub powtórzenia numeru i błędnej konfiguracji',()=>{
  for(const para of [[0,0],[1,1],[1,2],[2,-1],[2.5,1],[2100000001,2],['3',1],[2,NaN]])
    assert.throws(()=>konfiguracja(...para),/versionCode/)
})
test('Play • kopia wyłącznie lokalnego hosta, spójność label, wersji i manifestu sum',()=>{
  const dir=mkdtempSync(join(tmpdir(),'one-play-test-'))
  const n=projekt(dir,1,0)
  const tekst=f=>readFileSync(join(dir,f),'utf8')
  assert.match(tekst('app/src/main/AndroidManifest.xml'),/BiegaMy One • RC/)
  assert.match(tekst('app/src/main/assets/index.html'),/data-lokalnie data-wersja="RC1.1"/)
  const raport=tekst('assets.sha256').trim().split('\n')
  assert.equal(raport.length,n)
  for(const w of raport){
    const [sha,f]=w.split('  ')
    assert.ok(f.startsWith('base/assets/'))
    assert.equal(createHash('sha256').update(readFileSync(join(dir,'app/src/main',f.slice(5)))).digest('hex'),sha)
  }
  assert.ok(!existsSync(join(dir,'local.properties')))
  assert.throws(()=>projekt(dir,1,0),{code:'EEXIST'})
})
