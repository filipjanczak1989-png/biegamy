// Laboratoryjny odtwarzacz. Wyłącznie dwa publiczne komunikaty w tym samym origin.
const hashes=['4f5a040a747b3040740f497611ae9d73c7bee70e01af22aca90d5a36cc9f94d5',
              '3e771c07b1b73637d6b45f77d44c0d4d874dda75974b0aa008183ae6d782b73c']
async function load(id) {
  if (![0,1].includes(id)) throw Error('unknown clip')
  const url=new URL('./clips/zonos'+id+'.wav',import.meta.url).href
  const cache=await caches.open('lab-fixed-pl-1').catch(()=>null)
  const stored=await cache?.match(url).catch(()=>null)
  const response=stored || await fetch(url,{credentials:'omit',mode:'same-origin',redirect:'error'})
  if (!response.ok) throw Error('no audio')
  const bytes=await response.arrayBuffer()
  const digest=await crypto.subtle.digest('SHA-256',bytes)
  if (Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==hashes[id]){
    await cache?.delete(url)
    throw Error('bad clip')
  }
  const blob=new Blob([bytes],{type:'audio/wav'})
  if (!stored) await cache?.put(url,new Response(blob)).catch(()=>{})
  return {blob,hit:!!stored}
}
export function player(stopCapture) {
  let epoch=0, cancel, busy=false, until=0
  function stop(){
    ++epoch
    cancel?.()
    busy=false
    until=performance.now()+400
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  addEventListener('pagehide',stop)
  return {
    stop,
    ticket:()=>epoch,
    accepts:t=>!document.hidden && t===epoch && !busy && performance.now()>=until,
    async play(id){
      if (busy || document.hidden) return 'blocked'
      busy=true
      const token=++epoch
      const start=performance.now()
      let url,audio
      try {
        await stopCapture()
        if(token!==epoch)return 'cancelled'
        const {blob,hit}=await load(id)
        if(token!==epoch)return 'cancelled'
        url=URL.createObjectURL(blob)
        audio=new Audio(url)
        return await new Promise((resolve,reject)=>{
          let ms=null
          cancel=()=>{audio.pause();resolve('cancelled')}
          audio.onplaying=()=>{ms=performance.now()-start}
          audio.onended=()=>resolve({hit,ms})
          audio.onerror=()=>reject(Error('playback'))
          audio.play().catch(reject)
        })
      } finally {
        if (url) URL.revokeObjectURL(url)
        if (token===epoch) {cancel=null;stop()}
      }
    }
  }
}
