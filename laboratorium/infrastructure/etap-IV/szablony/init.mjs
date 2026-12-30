import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
const root='/var/lib/biegamy-one/test'
const [b,k]=['bazy','kopie'].map(x=>join(root,x))
if([b,k].some(p=>readdirSync(p).length))throw Error('STOP wymagane puste katalogi')
const key=readFileSync('/etc/biegamy-one/test/klucz-kopii','utf8').trim()
if(!/^[a-f0-9]{64}$/.test(key))throw Error('STOP format konfiguracji kopii')
process.env.BIEGAMY_ONE_KLUCZ_KOPII=key
process.argv=[process.execPath,join(process.cwd(),'one/hosting/polecenie.mjs'),'przygotuj',b,k]
await import(process.argv[1])
