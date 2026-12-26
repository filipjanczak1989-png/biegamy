// Narzędzie zespołu. Nie wykonuje kodu z odczytanych gałęzi.
import {mkdirSync,copyFileSync,existsSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join,resolve,dirname} from 'node:path'
import {katalog,sprawdz} from './wydania.mjs'
import {pakiet} from '../pwa/pakiet.mjs'
const root=resolve('one/.odbior')
const out=join(root,'centrum-'+execFileSync('git',['rev-parse','--short=12','HEAD'],{encoding:'utf8'}).trim())
for(const [k,r] of Object.entries(katalog)){
  const rev=execFileSync('git',['rev-parse','--verify',r.sha+'^{commit}'],{encoding:'utf8'}).trim()
  if(rev!==r.sha)throw Error('Nieznany SHA')
  const dir=join(root,r.folder)
  if(!existsSync(dir)){
    mkdirSync(dir,{recursive:true})
    pakiet(join(dir,'www'),k==='live')
  }
  sprawdz(join(dir,'www'),r)
}
mkdirSync(out)
for(const f of ['delivery/BiegaMy Centrum.vbs','delivery/centrum.mjs','delivery/start-centrum.mjs','delivery/rc2.mjs','delivery/gotowosc.mjs','delivery/aktualizuj.mjs','delivery/wydania.mjs','delivery/index.html','delivery/styl.css','delivery/app.js','delivery/sygnal.mjs','pwa/serwer.mjs','pwa/odbior/live-trasa.png']){
  const cel=join(out,'one',f)
  mkdirSync(dirname(cel),{recursive:true})
  copyFileSync(join('one',f),cel)
}
copyFileSync('icon-192.png',join(out,'icon-192.png'))
for(const r of Object.values(katalog)){
  const dir=join(out,'one/.odbior',r.folder,'www')
  for(const [f,b] of sprawdz(join(root,r.folder,'www'),r)){
    const cel=join(dir,f)
    mkdirSync(dirname(cel),{recursive:true})
    writeFileSync(cel,b,{flag:'wx'})
  }
  sprawdz(dir,r)
}
console.log(out)
