import {randomBytes} from 'node:crypto'
import {AsyncLocalStorage} from 'node:async_hooks'

// Tylko dla zaufanego wejścia lokalnego. Transport HTTPS i weryfikacja Origin
// po stronie bramy są dodatkowo wymagane przed użyciem przez LAN.
export function parowanie(teraz=Date.now){
 const kontekst=new AsyncLocalStorage(),kody=new Map(),sesje=new Map()
 const los=()=>randomBytes(32).toString('base64url')
 const aktywne=(mapa,klucz)=>{
  const x=mapa.get(klucz)
  if(x&&x.do>teraz())return x
  mapa.delete(klucz)
 }
 function wyloguj(id){
  for(const mapa of [sesje,kody])for(const [k,v] of mapa)if(v.id===id)mapa.delete(k)
 }
 function zapros(id){
  if(!['filip','kasia'].includes(id))throw Error('Profil poza próbą')
  for(const [k,v] of kody)if(v.id===id)kody.delete(k)
  const kod=los()
  kody.set(kod,{id,do:teraz()+120000})
  return kod
 }
 function potwierdz(kod,id){
  const wpis=aktywne(kody,kod)
  kody.delete(kod)
  if(!wpis||wpis.id!==id)throw Error('Odmowa parowania')
  wyloguj(id)
  const token=los()
  sesje.set(token,{id,do:teraz()+3600000})
  return token
 }
 function wniosek(token,fn){
  if(!aktywne(sesje,token))throw Error('Brak sesji')
  return kontekst.run(token,fn)
 }
 function osoby(konta){
  const id=aktywne(sesje,kontekst.getStore())?.id
  return id?konta.filter(k=>k.konto===id):[]
 }
 const lista=()=>[...sesje.keys()].map(k=>aktywneSesje(k)).filter(Boolean)
 const aktywneSesje=k=>aktywne(sesje,k)?.id
 function doOne(){
  const token=kontekst.getStore()
  if(!aktywne(sesje,token))throw Error('Brak sesji')
  return token
 }
 return {doOne,lista,zapros,potwierdz,wyloguj,wniosek,osoby}
}