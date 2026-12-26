// Tymczasowe laboratorium SQL może mieć lokalnie rozpakowany pakiet systemowy.
import {spawnSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {join,isAbsolute} from 'node:path'

export function binPG(){
 const lokalny=process.env.BM_PG_BIN
 const lista=lokalny?[lokalny]:['16','17','15'].map(w=>'/usr/lib/postgresql/'+w+'/bin')
 return lista.find(p=>isAbsolute(p)&&['postgres','initdb','pg_ctl','psql'].every(n=>{
  const plik=join(p,n)
  if(!existsSync(plik))return false
  const r=spawnSync(plik,['--version'],{encoding:'utf8',timeout:5000})
  return r.status===0&&/\(PostgreSQL\) (15|16|17)\./.test(r.stdout)
 }))??null
}
