import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const skrypt=fileURLToPath(new URL('./akcje.mjs',import.meta.url))
for(const rodzaj of ['trzy','decyzje','zmiana','usunięcie','zamknięta']){
 const r=spawnSync(process.execPath,['--no-warnings',skrypt,process.argv[2]??'',rodzaj],{encoding:'utf8'})
 process.stdout.write(r.stdout||'')
 if(r.stderr)process.stderr.write(r.stderr)
 if(r.error||!r.stdout?.includes('"koniec":true'))process.exitCode=2
 else if(r.status!==0)process.exitCode||=1
}
