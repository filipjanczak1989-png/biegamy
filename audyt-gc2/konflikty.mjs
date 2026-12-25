const send=global.fetch
global.fetch=async (u,o)=>{
 if(new URL(u).hostname!=='127.0.0.1')throw Error('tylko lokalnie')
 const r=await send(u,o)
 if(r.status===409){
 const {typ,q}=JSON.parse(o.body),j=await r.clone().json()
 console.log('ODMOWA',new Date().toISOString(),typ,q.typ,q.zajecia,q.konto,j.opis)
 }
 return r
}
