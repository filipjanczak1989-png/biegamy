// Port 1.4.11. Tylko podstawowy wpis ręczny. Właściciel pochodzi z kluczSzkicu.
const str=new TextEncoder(),hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('')
const bytes=s=>Uint8Array.from(s.match(/../g),p=>parseInt(p,16))
const check=(ok,msg='Nie potwierdzono zapisu lokalnego')=>{if(!ok)throw Error(msg)}
export const konflikt='Dziennik się zmienił. Otwórz aktualny wpis lub zachowaj lokalną kopię do porównania. Niczego nie nadpisano.'
export async function kolejka({owner,kod,transakcjaKopii,aktywny,teraz=Date.now}){
 const [prefix,org,id,rola]=JSON.parse(owner)
 check(prefix==='one-szkic-1-'&&org&&id&&rola==='zawodnik'&&/^[a-f0-9]{32}$/.test(kod)&&aktywny()===true)
 const tag=str.encode('kolejka-v1/'+owner)
 const master=await crypto.subtle.importKey('raw',bytes(kod),'HKDF',false,['deriveKey'])
 const key=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:tag,info:str.encode('manual')},master,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 const name=prefix+hex(await crypto.subtle.digest('SHA-256',str.encode('queue1:'+owner+kod)))
 const guard=()=>check(aktywny()===true,'Sesja lub zgoda nieaktywna')
 const tx=async fn=>{guard();await transakcjaKopii(s=>{guard();check(!s.wspolne,'Urządzenie wspólne');fn(s.kopie)});guard()}
 const aad=slot=>str.encode('queue1:'+owner+':'+slot)
 async function read(){
  let entries
  await tx(k=>{entries=Object.entries(k).filter(([slot])=>slot.startsWith(name+'-'))})
  const rows=[]
  for(const [slot,raw] of entries){
   const {iv,dane,doKiedy}=JSON.parse(raw)
   const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv),additionalData:aad(slot)},key,bytes(dane))
   const data=JSON.parse(new TextDecoder().decode(plain))
   check(data.v===1&&data.row.until===doKiedy,'Nieznana wersja lub termin')
   if(doKiedy>teraz())rows.push(data.row)
  }
  guard()
  return {entries,rows}
 }
 async function write({entries,rows}){
  const next={}
  for(const row of rows){
   const slot=name+'-'+row.op.slice(0,8),iv=crypto.getRandomValues(new Uint8Array(12))
   check(!next[slot]&&row.until>teraz(),'Kolizja miejsca lub wygasła kopia')
   const dane=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(slot)},key,str.encode(JSON.stringify({v:1,row})))
   check(dane.byteLength<=11900,'Brak miejsca w kolejce')
   next[slot]=JSON.stringify({iv:hex(iv),dane:hex(dane),doKiedy:row.until})
  }
  await tx(k=>{
   check(Object.keys(k).filter(slot=>slot.startsWith(name+'-')).length===entries.length&&entries.every(([slot,v])=>k[slot]===v),'Inna karta zmieniła kolejkę. Odczytaj ją ponownie.')
   for(const [slot] of entries)delete k[slot]
   Object.assign(k,next)
  })
 }
 const get=(state,op)=>{const row=state.rows.find(r=>r.op===op);check(row,'Kopia niedostępna');return row}
 async function szkic(fields,op=crypto.randomUUID(),rev=0){
  const copy={}
  for(const [k,v] of Object.entries(fields)){
   check(['data','godzina','km','min','sek','ruch','nagrody'].includes(k),'Pole poza zakresem zgody')
   check(k==='nagrody'?typeof v==='boolean':typeof v==='string'&&/^[0-9:.,-]{0,20}$/.test(v))
   copy[k]=v
  }
  const state=await read()
  check(/^[0-9a-f-]{36}$/.test(op))
  if(!rev){check(!state.rows.some(r=>r.op===op));state.rows.push({op,until:teraz()+172800000,rev:0,status:'szkic'})}
  const r=get(state,op)
  check(r.rev===rev&&r.status==='szkic',konflikt)
  r.fields=copy;r.rev++
  await write(state);return r
 }
 async function zlec(op,rev,q){
  const body=structuredClone(q)
  check(Object.keys(body).every(k=>['utc','metry','czas','ruch','wersja','potwierdzam'].includes(k)))
  for(const k of ['utc','metry','czas','wersja'])check(Number.isSafeInteger(body[k])&&body[k]>=(k==='wersja'?0:1))
  check(body.potwierdzam===true&&(!('ruch'in body)||Number.isSafeInteger(body.ruch)&&body.ruch>=0&&body.ruch<=body.czas))
  const state=await read(),r=get(state,op)
  check(r.status==='szkic'&&rev===r.rev,konflikt)
  r.q=body;r.status='oczekuje';r.rev++
  await write(state)
 }
 async function wyslij(op,port){
  const state=await read(),r=get(state,op)
  check(r.status==='oczekuje'&&port.owner===owner,'Nieaktywna operacja lub inne konto')
  const valid=()=>{guard();check(port.owner===owner&&r.until>teraz()&&port.aktywny()===true)}
  const q=r.q
  let ack,w
  try{
   // Ostatnia kontrola kopii przed oddaniem żądania do warstwy HTTP.
   await tx(k=>check(state.entries.every(([slot,v])=>k[slot]===v),'Zmieniono kolejkę'))
   valid()
   ack=await port.zapisz(structuredClone(q),op)
   valid()
   if(!ack?.id)return {stan:'niepewny'}
   const j=await port.dziennik(ack.id)
   valid()
   const found=j.wpisy.filter(e=>e.id===ack.id&&e.dostawca==='reczny')
   if(found.length!==1)return {stan:'niepewny'}
   w=found[0]
   if(!['utc','metry','czas','ruch'].every(k=>(w[k]??null)===(q[k]??null)))return {stan:'konflikt',opis:konflikt}
  }catch(e){
   if(Number(e?.kod??e?.message)===409)return {stan:'konflikt',opis:konflikt}
   return {stan:[401,403].includes(Number(e?.kod??e?.message))?'zaloguj':'niepewny'}
  }
  state.rows=state.rows.filter(x=>x.op!==op)
  try{await write(state)}catch{return {stan:'sprawdź kolejkę'}}
  return {stan:'potwierdzony',id:w.id,metry:w.metry}
 }
 return {szkic,zlec,wyslij,wyczysc:async()=>tx(k=>{for(const slot of Object.keys(k))if(slot.startsWith(name+'-'))delete k[slot]}),lista:async()=>(await read()).rows,
  usun:async(op,rev)=>{const s=await read();check(get(s,op).rev===rev,konflikt);s.rows=s.rows.filter(x=>x.op!==op);await write(s)}}
}

// Integracja na granicy api() z panel.mjs. Wywołać na prywatnym urządzeniu po zgodzie.
export async function podlacz(api,zgoda,transakcjaKopii){
 const sesja=api.kto()
 let zamknieta=false
 const aktywny=()=>!zamknieta&&!!sesja&&sesja===api.kto()&&zgoda()===true
 const call=async(typ,q)=>{
  check(aktywny(),'Nieaktywna sesja lub zgoda')
  const result=await api(typ,q)
  check(aktywny(),'Zmieniono sesję lub zgodę')
  return result
 }
 const k=await call('kontekst'),{owner,kod}=await call('kluczSzkicu')
 check(owner===JSON.stringify(['one-szkic-1-',k.org,k.konto,k.rola]))
 const bank=await kolejka({owner,kod,aktywny,transakcjaKopii})
 const port={owner,aktywny,zapisz:q=>call('zapiszReczny',q),
  dziennik:id=>call('treningi',{id,dostawca:'reczny'})}
 return {...bank,wyslij:op=>bank.wyslij(op,port),zamknij(){zamknieta=true},
  async zapomnij(){
   // Tylko ta kolejka. Wspólne urządzenie obsługuje globalny oznaczWspolne.
   try{await bank.wyczysc()}finally{zamknieta=true}
  }}
}
