// Manifest wydania: Centrum II pokazuje go człowiekowi, więc ma mówić prawdę także wtedy, gdy coś jest nie tak.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {manifest} from './convergence/manifest.mjs'
import {MODULY} from './moduly.mjs'
import {ZRODLA} from './convergence/kandydat.mjs'

test('manifest podaje numer wydania, składniki, moduły i dostawy, bez ścieżek i nazw z komputera',()=>{
  const m=manifest()
  assert.match(m.wydanie,/^[0-9a-f]{40}$/)
  assert.equal(typeof m.czyste,'boolean')
  assert.match(m.z,/^\d{4}-\d\d-\d\dT/)
  assert.deepEqual([m.node,m.three],['24.12.0','0.180.0'])
  assert.ok(m.skladniki.razem>=30)
  assert.deepEqual([m.skladniki.brak,m.skladniki.zmienione,m.skladniki.rozbieznosci],[[],[],0])
  assert.deepEqual(m.moduly.map(x=>x.id),MODULY.map(x=>x.id))
  assert.ok(m.moduly.filter(x=>x.stan==='niedopuszczony').every(x=>x.powod?.length>20),'odmowa ma powód')
  assert.deepEqual(m.dostawy.map(x=>x.sha),ZRODLA.map(z=>z.sha))
  assert.equal(m.dostawy.find(x=>x.galaz==='codex/czeslaw-alive').celowoPominieta,true,'wygląd bez decyzji nie jest częścią wydania')
  assert.doesNotMatch(JSON.stringify(m),/\/home\/|[A-Z]:\\|@[a-z]+\.[a-z]+/)
})

test('program manifestu: --json to dokładnie ten sam manifest, a bez opcji lista do czytania',()=>{
  const plik=fileURLToPath(new URL('./convergence/manifest.mjs',import.meta.url)),puszczaj=(...a)=>execFileSync(process.execPath,['--no-warnings',plik,...a],{encoding:'utf8',cwd:'/'})
  assert.deepEqual(JSON.parse(puszczaj('--json')),JSON.parse(JSON.stringify(manifest())))
  const tekst=puszczaj()
  assert.match(tekst,/^Wydanie [0-9a-f]{40}/)
  assert.match(tekst,/Wiesław Alive.*celowo pominięta/)
})
