import {refine} from './portrait.mjs'
import {readFileSync,mkdirSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {homedir} from 'node:os'
import {spawn} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import {nominated,release} from './versions.mjs'
const here=fileURLToPath(new URL('.',import.meta.url))
const bundled=existsSync(join(here,'core','wieslaw-lab'))
const root=bundled?join(here,'core'):resolve(process.argv[2]||'.')
if(!bundled){
 const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim()
 if(![nominated,release].includes(git('rev-parse','HEAD'))||git('status','--porcelain'))throw Error('Wymagany czysty ONE BUTTON IV '+release)
}
delete process.env.ANTHROPIC_API_KEY
const load=name=>import(pathToFileURL(join(root,'wieslaw-lab',name)))
const {serve}=await load('lets-talk/server.mjs')
const {lab}=await load('lets-talk/lab.mjs')
const {pamiecHttp}=await load('one-button-3/serwer.mjs')
const {portySportsBrain}=await load('sports-brain/most.mjs')
const {zrodloSyntetyczne}=await load('rdzen/dane.mjs')
const {LIMITY}=await load('wieslaw-4/serwer.mjs')
const {dusza}=await load('dusza/umysl.mjs')
const {symulator3}=await load('dusza/model.mjs')
const test=process.argv.includes('--proba')
const read=name=>readFileSync(join(here,name),'utf8')
const svg=bundled?read('portrait.svg'):read('../index.html').split('<template id="wieslaw">')[1].split('</template>')[0]
const extra=new Map([['/rozmowa.html',Buffer.from(read('studio.html').replace('PORTRAIT',refine(svg)).replace('LAB_TEST',test?'yes':'no'))]])
for(const name of ['view.mjs','pocket.mjs','persona.mjs','memory.mjs','diagnostics.mjs','style.css','expression.mjs'])
 extra.set('/'+name,Buffer.from(read(name)))
for(const name of ['sterownik.mjs','lacze.mjs',...(test?['atrapy.mjs','proba.mjs']:['ucho-chrome.mjs','usta-chrome.mjs'])])
 extra.set('/'+name,readFileSync(join(root,'wieslaw-lab','one-button',name)))
extra.set('/index.html',extra.get('/rozmowa.html'))
const dir=join(process.env.LOCALAPPDATA||homedir(),'.BiegaMy-PocketIV')
mkdirSync(dir,{recursive:true})
const source=zrodloSyntetyczne(),{ports}=portySportsBrain(source)
const app=lab({path:join(dir,test?'test.db':'synthetic.db'),engine:symulator3,source,cap:LIMITY.naKontoUSD,total:LIMITY.lacznieUSD,ports,soul:dusza({konfiguracja:'dluga'})})
const server=serve(app,{extra,index:'/rozmowa.html',routes:new Map([['/memory',pamiecHttp()]])})
server.listen(Number(process.env.WIESLAW_PORT)||0,'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+server.address().port
 console.log(url,'| Pocket II · ONE BUTTON IV | symulator lokalny |',test?'atrapy głosu':'głos lokalny')
 if(process.platform==='win32'&&process.argv.includes('--open'))spawn('explorer.exe',[url],{stdio:'ignore'})
})
