// Adapter oryginalnego testu trasy do tych samych zasobów, które obsługuje One.
import http from 'node:http'
import {skladnik} from '../skladniki.mjs'
export function serwer(){
  return http.createServer((req,res)=>{
    if(req.headers.host!=='127.0.0.1:'+req.socket.localPort||req.method!=='GET'){
      res.writeHead(404).end()
      return
    }
    req.url='/world'+(req.url==='/'?'/index.html':req.url)
    if(!skladnik(req,res))res.writeHead(404).end()
  })
}
