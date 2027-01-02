;(()=>{
 let zmiany=new Set(), czas=0
 const sygnal=()=>{
  for(const pole of zmiany)if(!pole.isConnected)zmiany.delete(pole)
  if(!zmiany.size||Date.now()-czas<5000)return
  czas=Date.now()
  fetch('/edycja-live',{method:'POST',keepalive:true,cache:'no-store'}).catch(()=>{})
 }
 const edycja=e=>{
  if(e.target.matches?.('input,textarea,select,[contenteditable]')){
   zmiany.add(e.target)
   sygnal()
  }
 }
 for(const typ of ['input','change'])document.addEventListener(typ,edycja,true)
 setInterval(sygnal,20000)
 document.addEventListener('visibilitychange',sygnal)
})()
