import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const cwd=resolve(process.argv[2])
const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim()
if(git('rev-parse','HEAD')!=='43db1d1b955964c495945271ef8777aa05f1949a'||git('status','--porcelain'))throw Error('Potrzebna czysta baza ONE BUTTON')
const source=file=>import(pathToFileURL(resolve(cwd,'wieslaw-lab',file)))
const {widok,portyKalkulatora}=await source('one-button/serwer.mjs')
const {lab}=await source('lets-talk/lab.mjs')
const {serve}=await source('lets-talk/server.mjs')
const {simulator}=await source('lets-talk/model.mjs')
const extra=widok({proba:true})
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const svg=read('../index.html').split('<template id="wieslaw">')[1].split('</template>')[0]
extra.set('/rozmowa.html',Buffer.from(read('studio.html').replace('PORTRAIT',svg)))
for(const file of ['persona.mjs','memory.mjs','diagnostics.mjs'])extra.set('/'+file,Buffer.from(read(file)))
extra.set('/widok.css',Buffer.from(read('style.css')))
extra.set('/rozmowa.mjs',Buffer.from(read('view.mjs')))
const {ports}=await portyKalkulatora()
serve(lab({path:':memory:',engine:simulator,ports}),{extra,index:'/rozmowa.html'}).listen(Number(process.env.UX_PORT)||8620,'127.0.0.1')
