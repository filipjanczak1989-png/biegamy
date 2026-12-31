// Składa jeden pakiet Windows „THE REAL WIESŁAW IV / ONE BUTTON IV”: serwer IV, widok Alive III (kopia Astry II z manifestem), widok techniczny,
// dusza, Sports Brain 1.4.6, poprzednie demonstratory (II i III uruchamiają się osobno), testy, regresje RC i dokumenty.
//   node wieslaw-lab/wieslaw-4/pakiet.mjs <nowy-katalog>
import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
import {resolve,dirname,relative,join} from 'node:path'
import {copyFileSync,mkdirSync,existsSync,writeFileSync,readdirSync,statSync} from 'node:fs'
const root=fileURLToPath(new URL('../../',import.meta.url)),dest=resolve(process.argv[2]??'')
if(!process.argv[2]||existsSync(dest))throw Error('Podaj nowy katalog docelowy')
const files=new Set()
registerHooks({resolve(name,context,next){
  const r=next(name,context)
  if(r.url.startsWith('file:'))files.add(fileURLToPath(r.url))
  return r
}})
await import('./serwer.mjs');await import('../one-button-3/serwer.mjs');await import('../one-button-3/egzamin-osobowosci.mjs');await import('../one-button/serwer.mjs');await import('../dusza/ekonomia.mjs');await import('../slepy-odbior/uruchom.mjs')
const dodaj=x=>files.add(fileURLToPath(new URL(x,import.meta.url)))
const katalog=x=>{const d=fileURLToPath(new URL(x,import.meta.url));for(const n of readdirSync(d,{recursive:true})){const f=join(d,n);if(statSync(f).isFile())files.add(f)}}
for(const x of ['../../one/mowa.mjs','../../one/glos.mjs','../../one/wymowa.mjs',
  'serwer.mjs','Start.cmd','Glos.cmd','Proba.cmd','Proba-Glos.cmd','Haiku.ps1','README.md','GLOS.md','INSTRUKCJE.md','PRZED-PO.md','INTEGRACJA.md','EKONOMIA.md','proba-przegladarka.mjs','proba-glos.mjs','wieslaw4.test.mjs',
  '../lets-talk/obecnosc.mjs','../one-button/tryby.test.mjs','../regresja-rc/astra3.sh',
  'WIESLAW-5.md','WIESLAW-6.md','WIESLAW-7.md','../sports-brain/most4.test.mjs','../lets-talk/obecnosc.test.mjs','../sports-brain/most3.test.mjs','../sports-brain/most2.mjs','../sports-brain/most2.test.mjs','../dusza/charakter.test.mjs','../dusza/koszty.mjs','../regresja-rc/rok-znajomosci.test.mjs',
  '../one-button-3/rozmowa.html','../one-button-3/rozmowa3.mjs','../one-button-3/widok3.css','../one-button-3/pamiec.html','../one-button-3/pamiec.mjs','../one-button-3/Start.cmd','../one-button-3/Haiku.ps1','../one-button-3/Egzamin.ps1',
  '../one-button-3/README.md','../one-button-3/INSTRUKCJE.md','../one-button-3/WIESLAW-DNA.md','../one-button-3/KONTRAKT-INTEGRACJI.md','../one-button-3/PRZED-PO.md','../one-button-3/proba-przegladarka.mjs',
  '../dusza/dusza.test.mjs','../dusza/ekonomia.test.mjs','../sports-brain/most.test.mjs',
  '../regresja-rc/rc22-test.mjs','../regresja-rc/rc22-http.mjs','../regresja-rc/rc22-styl.mjs','../regresja-rc/rc21-pamiec.mjs','../regresja-rc/rc23.mjs','../regresja-rc/rc23/http.mjs','../regresja-rc/rc23/probe.mjs','../.gitattributes','../regresja-rc/dlugie-rozmowy.test.mjs',
  '../one-button/rozmowa.html','../one-button/rozmowa.mjs','../one-button/widok.css','../one-button/sterownik.mjs','../one-button/lacze.mjs','../one-button/lacze.test.mjs','../one-button/ucho-chrome.mjs','../one-button/usta-chrome.mjs','../one-button/atrapy.mjs','../one-button/proba.mjs',
  '../one-button/Start.cmd','../one-button/Haiku.ps1','../one-button/README.md','../one-button/INSTRUKCJE.md','../one-button/sterownik.test.mjs','../one-button/czytnik.test.mjs',
  '../zamrozone-1.4.5/ZRODLO.json','../zamrozone-1.4.5/zamrozone.test.mjs',
  '../lets-talk/index.html','../lets-talk/ui.mjs','../lets-talk/lab.css','../lets-talk/Privacy.md','../lets-talk/Personality.md','../lets-talk/lab.test.mjs','../lets-talk/reader.mjs',
  '../dokumenty/ZMIANY-SPECYFIKACJI.md'])dodaj(x)
katalog('../alive-iii/');katalog('../sports-brain-1.4.6/');katalog('../sports-brain-2/');katalog('../sports-brain-3/');katalog('../sports-brain-4/');katalog('../odbior-7/');katalog('../kontrakt-alive-vi/');katalog('../rozmowy-6/');katalog('../slepy-odbior/');katalog('../wyniki/wieslaw-4/');katalog('../wyniki/wieslaw-5/');for(const x of ['astra3-vii','astra3-viii','rozmowy-6','ekonomia-6','idiomy-6'])katalog('../wyniki/'+x+'/')
for(const f of files){
  const rel=relative(root,f)
  if(rel.startsWith('..'))throw Error('Poza projektem')
  const to=join(dest,rel)
  mkdirSync(dirname(to),{recursive:true})
  copyFileSync(f,to)
}
copyFileSync(join(dest,'wieslaw-lab/wieslaw-4/README.md'),join(dest,'README.md'))
// Jeden launcher w katalogu głównym: symulator, bez klucza. Żywy model tylko przez Haiku.ps1 w katalogu wieslaw-4.
writeFileSync(join(dest,'Start-Wieslaw.cmd'),'@echo off\r\ncd /d "%~dp0wieslaw-lab\\wieslaw-4"\r\ncall Start.cmd\r\n')
// Próba głosu: widok techniczny z wyborem trybu, testem lektora i diagnostyką mowy. Też symulator, bez klucza.
writeFileSync(join(dest,'Start-Glos.cmd'),'@echo off\r\ncd /d "%~dp0wieslaw-lab\\wieslaw-4"\r\ncall Glos.cmd\r\n')
console.log(files.size,'plików')
