// Observe the local simulator at the final adapter boundary, never call a provider.
import {pathToFileURL} from 'node:url'
import {appendFileSync} from 'node:fs'
globalThis.fetch=async()=>{throw Error('Network disabled for model')}
const {symulator3}=await import(pathToFileURL(process.cwd()+'/core/wieslaw-lab/dusza/model.mjs'))
if(symulator3.live!==false)throw Error('Requires local simulator')
const ask=symulator3.ask.bind(symulator3)
symulator3.ask=async(body,...rest)=>{
 appendFileSync(process.env.QA_TRACE,JSON.stringify(body.messages)+'\n',{mode:0o600})
 if(process.env.QA_HOLD==='yes')await new Promise(resolve=>setTimeout(resolve,2400))
 return ask(body,...rest)
}
