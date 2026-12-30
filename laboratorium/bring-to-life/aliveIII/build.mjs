// Bundle unchanged runtime dependencies of the pinned checkout only.
import {registerHooks} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve,relative,dirname,join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
const root=resolve(process.argv[2]),out=resolve(process.argv[3])
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim()
if(git('rev-parse','HEAD')!=='5a907db40aaf6aa55e4ce9df214033a46cc40292'||git('status','--porcelain'))throw Error('Nieprawidłowa baza')
mkdirSync(out)
const files=new Set()
registerHooks({resolve(n,c,next){const r=next(n,c);if(r.url.startsWith('file:'))files.add(fileURLToPath(r.url));return r}})
await import(pathToFileURL(join(root,'wieslaw-lab/one-button-3/serwer.mjs')))
for(const name of ['index.html','ui.mjs','lab.css'])files.add(join(root,'wieslaw-lab/lets-talk',name))
for(const name of ['sterownik','atrapy','proba','usta-chrome','ucho-chrome'])files.add(join(root,'wieslaw-lab/one-button',name+'.mjs'))
for(const name of ['mowa','glos','wymowa'])files.add(join(root,'one',name+'.mjs'))
for(const file of files){
 const rel=relative(root,file)
 if(rel.startsWith('..'))throw Error(rel)
 const dest=join(out,'core',rel)
 mkdirSync(dirname(dest),{recursive:true});copyFileSync(file,dest)
}
for(const name of ['Start.cmd','server.mjs','style.css','studio.html','persona.mjs','view.mjs','pocket.mjs','memory.mjs','expression.mjs','portrait.mjs','diagnostics.mjs','POCKET.md','README.md','ONE-BUTTON-IV.md'])
 copyFileSync(new URL(name,import.meta.url),join(out,name))
writeFileSync(join(out,'portrait.svg'),readFileSync(new URL('../index.html',import.meta.url),'utf8').split('<template id="wieslaw">')[1].split('</template>')[0])
