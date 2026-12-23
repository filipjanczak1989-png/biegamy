import {execFileSync,spawnSync} from 'node:child_process'
import {chownSync,existsSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

// Pusty Postgres na tym komputerze, bez portu sieciowego. Potrzebny tylko do prób plików SQL.
const PG=['16','17','15'].map(w=>'/usr/lib/postgresql/'+w+'/bin').find(p=>existsSync(join(p,'initdb')))??null
export const jestPostgres=PG!==null
export function postgres(){
  const dir=mkdtempSync(join(tmpdir(),'pg-')),root=process.geteuid()===0
  const jako=(p,a,o={})=>spawnSync(root?'runuser':p,root?['-u','postgres','--',p,...a]:a,{encoding:'utf8',cwd:'/',...o})
  if(root)chownSync(dir,Number(execFileSync('id',['-u','postgres'])),Number(execFileSync('id',['-g','postgres'])))
  const musi=(p,a)=>{const w=jako(join(PG,p),a);if(w.status)throw Error(w.stdout+w.stderr)}
  musi('initdb',['-D',join(dir,'d'),'-U','postgres','--auth=trust','--locale=C.UTF-8','-E','UTF8'])
  musi('pg_ctl',['-D',join(dir,'d'),'-o',"-c listen_addresses='' -c unix_socket_directories='"+dir+"' -c fsync=off",'-l',join(dir,'log'),'-w','start'])
  return {
    // Zmienne połączenia dla psql uruchamianego przez narzędzia przejścia.
    polaczenie:{PGHOST:dir,PGUSER:'postgres',PGDATABASE:'postgres'},
    // Wynik ostatniego zapytania jako lista obiektów, tak jak oddaje go Management API.
    zapytaj(sql){
      const czyste=sql.trim().replace(/;$/,''),jedno=/^\s*select\b/i.test(czyste)&&!czyste.includes(';')
      const w=jako(join(PG,'psql'),['-h',dir,'-U','postgres','-d','postgres','-X','-q','-A','-t','-v','ON_ERROR_STOP=1','-f','-'],{input:jedno?"select coalesce(json_agg(w),'[]') from ("+czyste+') w':sql})
      if(w.status)throw Error(w.stderr.trim())
      return jedno?JSON.parse(w.stdout):[]
    },
    zamknij(){
      jako(join(PG,'pg_ctl'),['-D',join(dir,'d'),'-m','immediate','stop'])
      rmSync(dir,{recursive:true,force:true})
    }
  }
}
