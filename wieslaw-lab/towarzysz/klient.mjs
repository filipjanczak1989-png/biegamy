// Klient osobnego procesu Wiesława: gniazdo lokalne (Unix, a w Windows nazwany potok), bez portu sieciowego. Każdy błąd i każda bzdura kończą się odrzuceniem obietnicy.
import {request} from 'node:http'
import {LIMITY} from './kontrakt.mjs'
export const klientUslugi=gniazdo=>({
  wyslij:(operacja,dane,{sygnal}={})=>new Promise((tak,nie)=>{
    const tresc=JSON.stringify(dane),z=request({socketPath:gniazdo,method:'POST',path:'/'+operacja,agent:false,signal:sygnal,headers:{'content-type':'application/json','content-length':Buffer.byteLength(tresc)}},o=>{
      let t='';o.setEncoding('utf8')
      o.on('data',d=>{t+=d;if(t.length>LIMITY.bajty)o.destroy(Error('za-duza'))})
      o.on('error',nie);o.on('aborted',()=>nie(Error('urwana')))
      o.on('end',()=>{if(o.statusCode!==200)return nie(Error('status '+o.statusCode));try{tak(JSON.parse(t))}catch{nie(Error('nie-json'))}})
    })
    z.on('error',nie);z.end(tresc)
  })
})
