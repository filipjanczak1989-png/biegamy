// Jedyny start pakietu odbiorowego. Bez klucza, bazy plikowej i dostępu do modelu.
import {serve} from './wieslaw-lab/lets-talk/server.mjs'
import {lab} from './wieslaw-lab/lets-talk/lab.mjs'
import {simulator} from './wieslaw-lab/lets-talk/model.mjs'
import {widok} from './wieslaw-lab/one-button/serwer.mjs'
if(process.argv.length!==2)throw Error('Tylko tryb lokalny')
globalThis.fetch=async()=>{throw Error('Brak zewnętrznego API')}
const app=lab({engine:simulator,path:':memory:'})
const extra=widok()
const {readFileSync}=await import('node:fs')
extra.set('/ucho-chrome.mjs',Buffer.concat([readFileSync(new URL('./measure.mjs',import.meta.url)),extra.get('/ucho-chrome.mjs')]))
const server=serve(app,{extra,index:'/rozmowa.html'})
server.listen(18146,'127.0.0.1',()=>console.log('http://127.0.0.1:18146  |  TEST, 0 USD, tylko dane syntetyczne'))
