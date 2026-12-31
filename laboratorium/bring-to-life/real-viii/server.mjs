import {refine} from './portrait.mjs'
import {readFileSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {spawn} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import {release} from './versions.mjs'
const here=fileURLToPath(new URL('.',import.meta.url))
const bundled=existsSync(join(here,'core','wieslaw-lab'))
const root=bundled?join(here,'core'):resolve(process.argv[2]||'.')
if(!bundled){
 const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim()
 if(git('rev-parse','HEAD')!==release||git('status','--porcelain'))throw Error('Wymagany czysty WIESŁAW VI '+release)
}
delete process.env.ANTHROPIC_API_KEY
const load=name=>import(pathToFileURL(join(root,'wieslaw-lab',name)))
const {serve}=await load('lets-talk/server.mjs')
const {lab}=await load('lets-talk/lab.mjs')
const {pamiecHttp}=await load('one-button-3/serwer.mjs')
const {portySportsBrain3:portySportsBrain}=await load('sports-brain/most3.mjs')
const {zrodloSyntetyczne}=await load('rdzen/dane.mjs')
const {LIMITY}=await load('wieslaw-4/serwer.mjs')
const {dusza}=await load('dusza/umysl.mjs')
const {symulator3}=await load('dusza/model.mjs')
const read=name=>readFileSync(join(here,name),'utf8')
const svg=bundled?read('portrait.svg'):read('../index.html').split('<template id="wieslaw">')[1].split('</template>')[0]
const extra=new Map([['/rozmowa.html',Buffer.from(read('studio.html').replace('PORTRAIT',refine(svg)).replace('LAB_TEST',process.argv.includes('--local')?'local':'yes'))]])
for(const name of ['simulation.mjs','view.mjs','pocket.mjs','persona.mjs','memory.mjs','diagnostics.mjs','style.css','expression.mjs'])
 extra.set('/'+name,Buffer.from(read(name)))
for(const name of ['sterownik.mjs','lacze.mjs','atrapy.mjs','proba.mjs','usta-chrome.mjs'])
 extra.set('/'+name,readFileSync(join(root,'wieslaw-lab','one-button',name)))
extra.set('/index.html',extra.get('/rozmowa.html'))
const source=zrodloSyntetyczne({dniWstecz:760}),{ports}=portySportsBrain(source)
const app=lab({path:':memory:',engine:symulator3,source,cap:LIMITY.naKontoUSD,total:LIMITY.lacznieUSD,ports,soul:dusza({konfiguracja:'dluga'})})
const server=serve(app,{extra,index:'/rozmowa.html',routes:new Map([['/memory',pamiecHttp()]])})
server.listen(Number(process.env.WIESLAW_PORT)||0,'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+server.address().port
 console.log(url,'| Alive VIII | symulator lokalny |',process.argv.includes('--local')?'lokalny lektor, mikrofon symulowany':'atrapy głosu')
 if(process.platform==='win32'&&process.argv.includes('--open'))spawn('explorer.exe',[url],{stdio:'ignore'})
})
