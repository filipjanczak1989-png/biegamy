// Serwer demonstratora centrum analiz. Uruchomienie: node one/sport-science/demo/serwer.mjs [port]. Pliki podaje serwer demonstratora map (cały katalog one/),
// a ten plik dokłada adresy z danymi liczonymi po stronie serwera. Dane są wyłącznie syntetyczne (dane-probne.mjs).
import http from 'node:http'
import {serwer as pliki} from '../../mapy/demo/serwer.mjs'
import {zawodnik,ZAWODNICY,DZIS} from '../dane-probne.mjs'
import {centrum,okresDowolny} from '../centrum.mjs'
import {przyklady} from '../odbior/przyklady-wyjasnienia.mjs'
const DATA=/^\d{4}-\d{2}-\d{2}$/
export function serwer(){
  const reszta=pliki().listeners('request')[0],pamiec=new Map
  const dane=k=>{if(!pamiec.has(k)){const z=zawodnik(k);pamiec.set(k,{z,c:JSON.stringify(centrum(z))})}return pamiec.get(k)}
  return http.createServer((q,r)=>{
    const u=new URL(q.url,'http://127.0.0.1'),json=(kod,t)=>{r.writeHead(kod,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});r.end(t)}
    if(!u.pathname.startsWith('/sport-science/api/'))return reszta(q,r)
    if(q.method!=='GET')return json(405,'{"blad":"tylko odczyt"}')
    const k=u.searchParams.get('z')
    if(u.pathname==='/sport-science/api/zawodnicy')return json(200,JSON.stringify({dzis:DZIS,zawodnicy:ZAWODNICY.map(x=>({klucz:x,nazwa:dane(x).z.nazwa,opis:dane(x).z.opis}))}))
    if(u.pathname==='/sport-science/api/wyjasnienia')return json(200,JSON.stringify(przyklady()))
    if(!ZAWODNICY.includes(k))return json(404,'{"blad":"nie ma takiego zawodnika"}')
    if(u.pathname==='/sport-science/api/centrum')return json(200,dane(k).c)
    if(u.pathname==='/sport-science/api/okres'){
      const od=u.searchParams.get('od'),ko=u.searchParams.get('do')
      if(!DATA.test(od??'')||!DATA.test(ko??'')||od>ko||isNaN(Date.parse(od))||isNaN(Date.parse(ko)))return json(400,'{"blad":"podaj zakres dat od–do"}')
      return json(200,JSON.stringify(okresDowolny(dane(k).z,od,ko)))
    }
    json(404,'{"blad":"nie ma takiego adresu"}')
  })
}
if(import.meta.url==='file://'+process.argv[1]){
  const port=Number(process.argv[2])||8791
  serwer().listen(port,'127.0.0.1',()=>console.log('Centrum analiz: http://127.0.0.1:'+port+'/sport-science/demo/index.html'))
}
