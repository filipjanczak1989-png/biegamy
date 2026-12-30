// Kopiuj tylko moduły faktycznie załadowane przez serwer oraz jawny wykaz zasobów.
import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
import {resolve,dirname,relative,join} from 'node:path'
import {copyFileSync,mkdirSync,existsSync} from 'node:fs'
const root=fileURLToPath(new URL('../../',import.meta.url)),dest=resolve(process.argv[2])
if(existsSync(dest))throw Error('Podaj nowy katalog docelowy')
const files=new Set()
registerHooks({resolve(name,context,next){
 const r=next(name,context)
 if(r.url.startsWith('file:'))files.add(fileURLToPath(r.url))
 return r
}})
await import('./server.mjs')
for(const x of ['../../one/mowa.mjs','../../one/glos.mjs','index.html','ui.mjs','lab.css','Start.cmd','Haiku.ps1','README.md','Privacy.md','Personality.md','Exam.md','Integration.md','lab.test.mjs','smoke.py'])
 files.add(fileURLToPath(new URL(x,import.meta.url)))
for(const f of files){
 const rel=relative(root,f)
 if(rel.startsWith('..'))throw Error('Poza projektem')
 const to=join(dest,rel)
 mkdirSync(dirname(to),{recursive:true})
 copyFileSync(f,to)
}
copyFileSync(join(dest,'wieslaw-lab/lets-talk/README.md'),join(dest,'README.md'))
console.log(files.size,'plików źródłowych')
