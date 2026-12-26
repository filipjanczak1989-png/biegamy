// Jedynie symulacja w pamięci, bez sesji, dostawców i połączeń.
import {routerInteligencji} from '../czeslaw/router.mjs'
import {sprawdz} from '../czeslaw/kontekst.mjs'
export function symulacja(tryb,awaria='brak'){
 const rodzaj=({lokalny:'model-lokalny',serwer:'model-lokalny',zewnetrzny:'chmura',reguly:'reguly',offline:'analityka'})[tryb]
 const router=routerInteligencji({
   dostawcy:{[tryb]:{rodzaj,cele:['wynik'],atrapa:true,zatwierdzony:true,koszt:rodzaj==='reguly'||rodzaj==='analityka'?0:1}},
   polityka:{chmura:true,budzetDzienny:awaria==='budzet'?0:10}
 })
 const odpowiedz=async({fakt})=>{
   if(awaria==='siec')throw Error('offline')
   if(awaria==='niedostepny')throw Error('503')
   if(awaria==='opoznienie')await new Promise(r=>setTimeout(r,45))
   if(awaria==='odpowiedz')return {...fakt,wartosc:67000}
   return {...fakt}
 }
 return {router,async pytaj(kontekst,id){
   const f=awaria==='uprawnienia'?null:await kontekst.fakt(id)
   if(!f||awaria==='narzedzie')return sprawdz(null,null)
   const [n]=router.dla('wynik',{budzetMs:20})
   if(n){
     const t=performance.now()
     let timer,ok=false
     try{
       const p=await Promise.race([odpowiedz({fakt:f}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('czas')),20)})])
       const w=sprawdz(f,p)
       if(w.ok){ok=true;return {...w,tryb:n}}
     }catch{}finally{clearTimeout(timer);router.zglos(n,{ok,ms:performance.now()-t})}
   }
   return {...sprawdz(f,f),tryb:'reguly'}
 }}
}
