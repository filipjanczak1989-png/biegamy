// Zasoby ekranu dla APK: jeden płaski katalog, bez adresów z zewnątrz. Styl bierzemy z NR-03, krój i zdjęcie z One.
// node native-run/aplikacja/zloz.mjs <katalog docelowy>
import {copyFileSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
const tu=fileURLToPath(new URL('./',import.meta.url)),media=join(tu,'../../one/design3/media')
export function zloz(cel){
  rmSync(cel,{recursive:true,force:true});mkdirSync(cel,{recursive:true})
  for(const n of ['index.html','aplikacja.css','plany.mjs','trening.mjs'])copyFileSync(join(tu,n),join(cel,n))
  for(const [z,n] of [['stride.ttf','stride.ttf'],['tor.webp','tor.webp'],['OFL.txt','ofl-licencja-kroju.txt']])copyFileSync(join(media,z),join(cel,n))
  const css=readFileSync(join(tu,'../ekran/run.css'),'utf8').replaceAll('../../one/design3/media/','')
  if(/url\((?!stride\.ttf|tor\.webp)/.test(css))throw Error('Styl odwołuje się do pliku, którego nie ma w aplikacji.')
  writeFileSync(join(cel,'run.css'),css)
}
if(process.argv[1]===fileURLToPath(import.meta.url)){zloz(process.argv[2]);console.log('Zasoby ekranu: '+process.argv[2])}
