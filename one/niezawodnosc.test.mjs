// Krótka wersja próby niezawodności (hosting/proba-niezawodnosci.mjs): pięć przerw w pracy serwera przy ruchu dwojga trenerów, recepcji i zawodników.
// Pełna, z dziesięcioma, idzie w bramce kandydata.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

test('zabity serwer, urwane połączenia i praca na kilku urządzeniach: nic się nie gubi i nic nie liczy się dwa razy',()=>{
  const p=spawnSync(process.execPath,['--no-warnings',fileURLToPath(new URL('hosting/proba-niezawodnosci.mjs',import.meta.url)),'--smierci-5','--ziarno-3'],{encoding:'utf8',timeout:240000,windowsHide:true})
  assert.equal(p.status,0,(p.stdout+p.stderr).slice(-3000))
  const kroki=[...p.stdout.matchAll(/^ok  (.+?)(?: · |$)/gm)].map(m=>m[1])
  assert.deepEqual(kroki,['studio gotowe','ruch z awariami','każda potwierdzona rzecz jest zapisana dokładnie raz','miejsca wydane raz','punkty i odznaki jak na serwerze bez awarii','kopia po ruchu odtwarza ten sam stan'])
  const n=/Niezawodność: (\d+) czynności, (\d+) przerw, (\d+) urwanych połączeń/.exec(p.stdout).slice(1).map(Number)
  assert.ok(n[0]>=200&&n[1]===5&&n[2]>=20,'próba była zbyt spokojna: '+n)
})
