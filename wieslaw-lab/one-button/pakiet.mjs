// Składa pakiet Windows „One Button Conversation”: tylko moduły faktycznie ładowane przez serwer oraz jawny wykaz plików strony i instrukcji.
//   node wieslaw-lab/one-button/pakiet.mjs <nowy-katalog>
import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
import {resolve,dirname,relative,join} from 'node:path'
import {copyFileSync,mkdirSync,existsSync} from 'node:fs'
const root=fileURLToPath(new URL('../../',import.meta.url)),dest=resolve(process.argv[2]??'')
if(!process.argv[2]||existsSync(dest))throw Error('Podaj nowy katalog docelowy')
const files=new Set()
registerHooks({resolve(name,context,next){
  const r=next(name,context)
  if(r.url.startsWith('file:'))files.add(fileURLToPath(r.url))
  return r
}})
await import('./serwer.mjs')
for(const x of ['../../one/mowa.mjs','../../one/glos.mjs','../../one/wymowa.mjs','rozmowa.html','rozmowa.mjs','widok.css','sterownik.mjs','ucho-chrome.mjs','usta-chrome.mjs','atrapy.mjs','proba.mjs',
  'Start.cmd','Haiku.ps1','README.md','INSTRUKCJE.md','sterownik.test.mjs','proba-przegladarka.mjs','czytnik.test.mjs','../zamrozone-1.4.5/ZRODLO.json','../zamrozone-1.4.5/zamrozone.test.mjs',
  '../lets-talk/index.html','../lets-talk/ui.mjs','../lets-talk/lab.css','../lets-talk/Privacy.md','../lets-talk/Personality.md','../lets-talk/lab.test.mjs','../lets-talk/reader.mjs'])
  files.add(fileURLToPath(new URL(x,import.meta.url)))
for(const f of files){
  const rel=relative(root,f)
  if(rel.startsWith('..'))throw Error('Poza projektem')
  const to=join(dest,rel)
  mkdirSync(dirname(to),{recursive:true})
  copyFileSync(f,to)
}
copyFileSync(join(dest,'wieslaw-lab/one-button/README.md'),join(dest,'README.md'))
console.log(files.size,'plików')
