import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {skladnik} from '../skladniki.mjs'

export function nextRun(){
  const rev='1b1c0a4079d4b92b1abc78d9d117b0dd17b3a47c'
  return execFileSync('git',['show',rev+':czeslaw-next/run/bieg.mjs'],{windowsHide:true})
}
export function livePakiet({dir,dodaj,html,czytaj,hash}){
  const run=nextRun()
  if(hash(run)!=='5a49a08044c357c7dbc4239e15e4a5bc2fd6b74c80273bae4d382bd1218158b2')throw Error('Sprawdź wersję RUN')
  dodaj('bieg.mjs',run)
  dodaj('glos.mjs',czytaj('../glos.mjs'))
  for(const f of ['live.mjs','czujniki.mjs','ruch.mjs','live.css'])dodaj(f,czytaj(f))
  dodaj('dzien.html',html.replace('</header>','</header><center><a href="/">Wróć do Czesława Live</a></center>'))
  const start=html.replace('BiegaMy One • Demo','BiegaMy • Czesław Live')
    .replace('/panel.mjs','/live.mjs').replace('</template>',()=>'</template><link rel="stylesheet" href="/live.css">')
    .replace(/<main>.*?<\/main>/s,()=>czytaj('live.html').toString())
  writeFileSync(join(dir,'index.html'),start)
  mkdirSync(join(dir,'world'))
  const licencja=czytaj('../world/node_modules/three/LICENSE')
  if(hash(licencja)!=='bfe119ea4fd413f5f7ca3fcd63adb0c4a073ed39daa2fe7d3e6b769e21272601')throw Error('Sprawdź licencję Three')
  dodaj('world/license.txt',licencja)
  for(const f of ['index.html','start.mjs','styl.css','logo.png','postac.css','alive.css','alive.js','three.module.js','three.core.js','gra.mjs','swiat.mjs','postac.mjs']){
    let plik
    skladnik({method:'GET',url:'/world/'+f,socket:{},headers:{}},{setHeader(){},writeHead(){throw Error('Sprawdź World '+f)},end(x){plik=x}})
    if(f==='index.html')plik=plik.replace('<body>','<body><a class="powrot" href="/">← Live</a>').replace(' selected>Medium','>Medium').replace('>Low<',' selected>Low<')
    if(f==='styl.css')plik+='\n.powrot{position:fixed;right:8px;bottom:6px;z-index:20;background:#111;color:white;padding:10px;border-radius:12px}'
    dodaj('world/'+f,plik)
  }
}
