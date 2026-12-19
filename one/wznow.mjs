import {fileURLToPath} from 'node:url'
import {serwer} from './serwer.mjs'
import {archiwum} from './archiwum.mjs'
const plik=fileURLToPath(new URL('./proba-lokalna.sqlite',import.meta.url))
const zapis=archiwum(plik)
const http=serwer(zapis)
http.once('close',zapis.zamknij)
http.listen(8191,'127.0.0.1',()=>console.log('http://127.0.0.1:8191 • lokalny zapis decyzji próby'))
process.once('SIGINT',()=>http.close())
