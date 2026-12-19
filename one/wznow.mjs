import {seriaSQLite} from './seria-sqlite.mjs'
import {fileURLToPath} from 'node:url'
import {serwer} from './serwer.mjs'
import {archiwum} from './archiwum.mjs'
const plik=fileURLToPath(new URL('./proba-lokalna.sqlite',import.meta.url))
const zapis=archiwum(plik)
const serie=seriaSQLite(fileURLToPath(new URL('./serie-lokalne.sqlite',import.meta.url)))
const http=serwer(zapis,serie)
http.once('close',serie.zamknij)
http.once('close',zapis.zamknij)
http.listen(8191,'127.0.0.1',()=>console.log('http://127.0.0.1:8191 • lokalny zapis decyzji i postępu serii'))
process.once('SIGINT',()=>http.close())
