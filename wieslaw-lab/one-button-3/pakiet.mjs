// Składa pakiet Windows „One Button Conversation III”: moduły ładowane przez serwer III i egzamin, strony, instrukcje i testy.
// Poprzedni demonstrator (II) jest w pakiecie w całości i uruchamia się osobno.
//   node wieslaw-lab/one-button-3/pakiet.mjs <nowy-katalog>
import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
import {resolve,dirname,relative,join} from 'node:path'
import {copyFileSync,mkdirSync,existsSync,writeFileSync} from 'node:fs'
const root=fileURLToPath(new URL('../../',import.meta.url)),dest=resolve(process.argv[2]??'')
if(!process.argv[2]||existsSync(dest))throw Error('Podaj nowy katalog docelowy')
const files=new Set()
registerHooks({resolve(name,context,next){
  const r=next(name,context)
  if(r.url.startsWith('file:'))files.add(fileURLToPath(r.url))
  return r
}})
await import('./serwer.mjs');await import('./egzamin-osobowosci.mjs');await import('../one-button/serwer.mjs')
for(const x of ['../../one/mowa.mjs','../../one/glos.mjs','../../one/wymowa.mjs',
  'rozmowa.html','rozmowa3.mjs','widok3.css','pamiec.html','pamiec.mjs','Start.cmd','Haiku.ps1','Egzamin.ps1','README.md','INSTRUKCJE.md','WIESLAW-DNA.md','KONTRAKT-INTEGRACJI.md','PRZED-PO.md','proba-przegladarka.mjs',
  '../dusza/dusza.test.mjs','../regresja-rc/rc22-test.mjs','../regresja-rc/rc22-http.mjs','../regresja-rc/rc21-pamiec.mjs',
  '../one-button/rozmowa.html','../one-button/rozmowa.mjs','../one-button/widok.css','../one-button/sterownik.mjs','../one-button/lacze.mjs','../one-button/lacze.test.mjs','../one-button/ucho-chrome.mjs','../one-button/usta-chrome.mjs','../one-button/atrapy.mjs','../one-button/proba.mjs',
  '../one-button/Start.cmd','../one-button/Haiku.ps1','../one-button/README.md','../one-button/INSTRUKCJE.md','../one-button/sterownik.test.mjs','../one-button/czytnik.test.mjs',
  '../zamrozone-1.4.5/ZRODLO.json','../zamrozone-1.4.5/zamrozone.test.mjs',
  '../lets-talk/index.html','../lets-talk/ui.mjs','../lets-talk/lab.css','../lets-talk/Privacy.md','../lets-talk/Personality.md','../lets-talk/lab.test.mjs','../lets-talk/reader.mjs'])
  files.add(fileURLToPath(new URL(x,import.meta.url)))
for(const f of files){
  const rel=relative(root,f)
  if(rel.startsWith('..'))throw Error('Poza projektem')
  const to=join(dest,rel)
  mkdirSync(dirname(to),{recursive:true})
  copyFileSync(f,to)
}
copyFileSync(join(dest,'wieslaw-lab/one-button-3/README.md'),join(dest,'README.md'))
writeFileSync(join(dest,'Start-III.cmd'),'@echo off\r\ncd /d "%~dp0wieslaw-lab\\one-button-3"\r\nnode serwer.mjs --open\r\npause\r\n')
console.log(files.size,'plików')
