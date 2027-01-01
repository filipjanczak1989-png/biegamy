// Jeden pakiet dla Astry II i Astry III: rdzeń, połączenie z One, próby, dokumenty i lista skrótów. Zbiera to, co naprawdę jest importowane.
//   node obok/pakiet.mjs <nowy-katalog>        sprawdzenie:  node obok/pakiet.mjs --sprawdz <katalog>
import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
import {resolve,dirname,relative,join} from 'node:path'
import {createHash} from 'node:crypto'
import {copyFileSync,mkdirSync,existsSync,writeFileSync,readFileSync,readdirSync,statSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const root=fileURLToPath(new URL('../../',import.meta.url)),skrot=f=>createHash('sha256').update(readFileSync(f)).digest('hex')
if(process.argv[2]==='--sprawdz'){const k=resolve(process.argv[3]),m=JSON.parse(readFileSync(join(k,'MANIFEST.json'),'utf8')),zle=Object.entries(m.pliki).filter(([f,h])=>!existsSync(join(k,f))||skrot(join(k,f))!==h).map(x=>x[0]);console.log(zle.length?'NIEZGODNE: '+zle.join(', '):'Zgodne: '+Object.keys(m.pliki).length+' plików, rdzeń '+m.rdzen);process.exit(zle.length?1:0)}
const dest=resolve(process.argv[2]??'');if(!process.argv[2]||existsSync(dest))throw Error('Podaj nowy katalog docelowy')
const git=(...a)=>execFileSync('git',['-C',root,...a]).toString().trim();if(git('status','--porcelain','--','wieslaw-lab'))throw Error('Rdzeń ma niezapisane zmiany, więc nie ma numeru')
const files=new Set();registerHooks({resolve(n,c,d){const r=d(n,c);if(r.url.startsWith('file:'))files.add(fileURLToPath(r.url));return r}})
const {strony}=await import('./uruchom.mjs');await import('./swiat.mjs');await import('./ekonomia.mjs');await import('../pomocnik/glos.mjs');await import('../one-button/atrapy.mjs');await import('../one-button/sterownik.mjs');await import('../towarzysz/kontrakt.mjs')
const dodaj=x=>files.add(fileURLToPath(new URL(x,import.meta.url))),obok=fileURLToPath(new URL('./',import.meta.url));for(const n of readdirSync(obok,{recursive:true}))if(statSync(join(obok,n)).isFile())files.add(join(obok,n))
const alive=fileURLToPath(new URL('../alive-iii/',import.meta.url));for(const n of readdirSync(alive,{recursive:true}))if(statSync(join(alive,n)).isFile())files.add(join(alive,n))
for(const x of ['../../one/mowa.mjs','../../one/glos.mjs','../../one/wymowa.mjs','../towarzysz/KONTRAKT.md'])dodaj(x)
for(const k of ['../one-button/','../one-button-3/','../ochrona-9/','../lets-talk/','../wieslaw-4/'])for(const n of readdirSync(new URL(k,import.meta.url)))if(/\.(html|css|mjs)$/.test(n)&&!/test|pakiet|proba-|egzamin|koszty/.test(n))dodaj(k+n)
for(const d of new Set([...files].map(dirname)))for(const n of readdirSync(d))if(n.endsWith('.json'))files.add(join(d,n))
for(const n of readdirSync(new URL('../',import.meta.url)))if(existsSync(new URL('../'+n+'/MANIFEST.json',import.meta.url)))dodaj('../'+n+'/MANIFEST.json')
strony({osoby:['ania'],bezSprzetu:true})
const pliki={};for(const f of [...files].sort()){const rel=relative(root,f).replaceAll('\\','/');if(rel.startsWith('..'))throw Error('Poza projektem: '+f);const to=join(dest,rel);mkdirSync(dirname(to),{recursive:true});copyFileSync(f,to);pliki[rel]=skrot(to)}
writeFileSync(join(dest,'MANIFEST.json'),JSON.stringify({rdzen:git('rev-parse','HEAD'),one:'4a26efa24c374c6832dfd71c248f0777e93240ae',kontrakt:'wieslaw-obok-v1',plikow:Object.keys(pliki).length,pliki},null,1));console.log(Object.keys(pliki).length,'plików, rdzeń',git('rev-parse','HEAD'))
