// Pakiet Windows: usługa pomocnika, adapter i łatka One, pokaz trzech wariantów rozmowy, testy i dokumenty. Zbiera wyłącznie to, co naprawdę jest importowane.
//   node pomocnik/pakiet.mjs <nowy-katalog>
import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
import {resolve,dirname,relative,join} from 'node:path'
import {createHash} from 'node:crypto'
import {copyFileSync,mkdirSync,existsSync,writeFileSync,readFileSync,readdirSync,statSync} from 'node:fs'
const root=fileURLToPath(new URL('../../',import.meta.url)),dest=resolve(process.argv[2]??'')
if(!process.argv[2]||existsSync(dest))throw Error('Podaj nowy katalog docelowy')
const files=new Set()
registerHooks({resolve(n,c,d){const r=d(n,c);if(r.url.startsWith('file:'))files.add(fileURLToPath(r.url));return r}})
await import('./usluga.mjs');await import('./one.mjs');await import('./glos.mjs');const {pokaz}=await import('./pokaz.mjs')
const dodaj=x=>files.add(fileURLToPath(new URL(x,import.meta.url)))
const katalog=x=>{const d=fileURLToPath(new URL(x,import.meta.url));for(const n of readdirSync(d,{recursive:true})){const f=join(d,n);if(statSync(f).isFile())files.add(f)}}
katalog('./');katalog('../sports-brain-8/');katalog('../alive-iii/')
for(const x of ['../../one/mowa.mjs','../../one/glos.mjs','../../one/wymowa.mjs','../towarzysz/KONTRAKT.md','../towarzysz/towarzysz.test.mjs','../towarzysz/atrapa-one.mjs','../sports-brain/most8-regresja.test.mjs'])dodaj(x)
// Pliki widoku czyta serwer z dysku, a nie przez import.
for(const k of ['../one-button/','../one-button-3/','../ochrona-9/','../lets-talk/'])for(const n of readdirSync(new URL(k,import.meta.url)))if(/\.(html|css|mjs)$/.test(n)&&!/test|pakiet|proba-|egzamin|koszty/.test(n))dodaj(k+n)
// Dane JSON czytane z dysku obok zaimportowanych plików (manifesty, wagi doboru narzędzi).
for(const d of new Set([...files].map(dirname)))for(const n of readdirSync(d))if(n.endsWith('.json'))files.add(join(d,n))
for(const n of readdirSync(new URL('../',import.meta.url)))if(existsSync(new URL('../'+n+'/MANIFEST.json',import.meta.url)))dodaj('../'+n+'/MANIFEST.json')
dodaj('../one-button/proba.mjs')
pokaz({argv:['--bez-sprzetu']}).zamknij()
const manifest={}
for(const f of [...files].sort()){
  const rel=relative(root,f).replaceAll('\\','/');if(rel.startsWith('..'))throw Error('Poza projektem: '+f)
  const to=join(dest,rel);mkdirSync(dirname(to),{recursive:true});copyFileSync(f,to);manifest[rel]=createHash('sha256').update(readFileSync(to)).digest('hex')
}
const start=n=>'@echo off\r\ncd /d "%~dp0wieslaw-lab\\pomocnik"\r\ncall '+n+' %*\r\n'
writeFileSync(join(dest,'Start-Wieslaw.cmd'),start('Start.cmd'));writeFileSync(join(dest,'Usluga-dla-One.cmd'),start('Usluga.cmd'))
copyFileSync(join(dest,'wieslaw-lab/pomocnik/README.md'),join(dest,'README.md'))
writeFileSync(join(dest,'MANIFEST.json'),JSON.stringify({plikow:files.size,pliki:manifest},null,1))
console.log(files.size,'plików')
