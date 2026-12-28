import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {freemem} from 'node:os'

function podlacz(origin,binding,odbior){
  if(window!==top||location.origin!==origin||location.hostname!=='127.0.0.1'||typeof window[binding]!=='function'||window[odbior])return
  const S=window.SpeechRecognition||window.webkitSpeechRecognition
  if(!S)return
  let aktywny
  const wyslij=(id,op,data)=>window[binding](JSON.stringify({id,op,data}))
  const lokalnie=async function(track){
    const r=this,id=crypto.randomUUID()
    if(aktywny||!r.processLocally||r.lang!=='pl-PL'||r.continuous||track?.kind!=='audio'||!document.querySelector('.cz-pisz button[data-stop]')){
      r.onerror?.({error:'service-not-allowed'});return
    }
    let ctx,src,node,mowa=false
    const zamknij=()=>{
      if(aktywny?.id!==id)return
      aktywny=null
      if(node){node.onaudioprocess=null;node.disconnect()}
      src?.disconnect()
      ctx?.close().catch(()=>{})
      wyslij(id,'stop')
    }
    const blad=()=>{if(aktywny?.id===id){zamknij();r.onerror?.({error:'audio-capture'})}}
    r.abort=zamknij
    r.stop=zamknij
    aktywny={id,odbierz:async m=>{
      if(m.error||document.hidden||track.readyState!=='live')return blad()
      if(m.started){
        try{
          ctx=new AudioContext({sampleRate:16000})
          await ctx.resume()
          if(aktywny?.id!==id)return
          src=ctx.createMediaStreamSource(new MediaStream([track]))
          node=ctx.createScriptProcessor(4096,1,1)
          let pierwszy=true
          node.onaudioprocess=e=>{
            if(aktywny?.id!==id)return
            if(document.hidden||track.readyState!=='live')return blad()
            if(pierwszy){pierwszy=false;r.onaudiostart?.()}
            const pcm=Int16Array.from(e.inputBuffer.getChannelData(0),x=>Math.round(Math.max(-1,Math.min(x,1))*32767))
            wyslij(id,'pcm',btoa(String.fromCharCode(...new Uint8Array(pcm.buffer))))
          }
          src.connect(node);node.connect(ctx.destination)
          r.onstart?.()
        }catch{blad()}
      }else if(m.text){
        if(!mowa){mowa=true;r.onspeechstart?.()}
        r.onresult?.({results:[Object.assign([{transcript:m.text}],{isFinal:m.final})]})
        if(m.final){zamknij();r.onspeechend?.();r.onend?.()}
      }
    }}
    wyslij(id,'start')
  }
  window[odbior]=m=>{if(aktywny&&m.id===aktywny.id)void aktywny.odbierz(m)}
  lokalnie.bmVosk=true
  S.prototype.start=lokalnie
}

export async function lokalnyVosk(w,origin){
  for(let i=0;i<10&&freemem()<330*1024*1024;i++)await new Promise(r=>setTimeout(r,500))
  if(freemem()<330*1024*1024)throw Error('Za mało pamięci dla Vosk')
  const cwd=fileURLToPath(new URL('../../../vosk-pl/',import.meta.url))
  const p=spawn(join(cwd,'Scripts/python.exe'),['-I','-B',fileURLToPath(new URL('./vosk-one.py',import.meta.url))],{
    cwd,windowsHide:true,stdio:['pipe','pipe','ignore'],env:{BM_METRYKI:process.env.BM_SAPI_TEST==='1'?'1':'0',SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,OPENBLAS_NUM_THREADS:'1',OMP_NUM_THREADS:'1'}
  })
  const binding='pcm'+randomBytes(16).toString('hex'),odbior='pl'+randomBytes(16).toString('hex')
  let id,czas=0,timer
  const koniec=()=>{clearTimeout(timer);id=null;p.stdin.end();if(p.exitCode===null)p.kill()}
  w.chrome.once('close',koniec)
  p.stdin.on('error',()=>{})
  const komunikat=m=>w.cdp('Runtime.evaluate',{expression:'if(location.origin==='+JSON.stringify(origin)+')window.'+odbior+'?.('+JSON.stringify(m)+')'}).catch(()=>{})
  try{
    await new Promise((ok,fail)=>{
      const timer=setTimeout(()=>fail(Error('Limit startu Vosk')),35000)
      timer.unref()
      p.once('error',fail)
      p.once('close',()=>{clearTimeout(timer);if(id)komunikat({id,error:true});fail(Error('Sprawdź izolowaną instalację Vosk'))})
      createInterface({input:p.stdout}).on('line',line=>{
        try{
          const m=JSON.parse(line)
          if(process.env.BM_SAPI_TEST==='1'&&Number.isInteger(m.cpuMs))console.log('Vosk CPU ms / peak MiB / RSS MiB',m.cpuMs,m.peakMiB,m.rssMiB)
          if(m.ready){clearTimeout(timer);ok()}
          else if(id&&m.id===id)komunikat(m)
        }catch{koniec()}
      })
    })
    w.naDzwiek(e=>{
      if(e.name!==binding||e.payload.length>12500)return
      let m
      try{m=JSON.parse(e.payload)}catch{return}
      if(!m||!/^[a-f0-9-]{36}$/.test(m.id))return
      if(m.op==='start'){
        id=m.id;czas=Date.now();clearTimeout(timer)
        timer=setTimeout(()=>{if(id===m.id&&p.stdin.writable){p.stdin.write(JSON.stringify({id,op:'stop'})+'\n');id=null}},31000)
      }
      else if(m.id!==id||!['pcm','stop'].includes(m.op))return
      if(m.op==='pcm'&&(Date.now()-czas>31000||typeof m.data!=='string'||!/^[A-Za-z0-9+/]{10923}=$/.test(m.data)||p.stdin.writableLength>262144)){komunikat({id,error:true});return}
      if(m.op==='stop'){clearTimeout(timer);id=null}
      if(p.exitCode!==null||!p.stdin.writable)return komunikat({id:m.id,error:true})
      p.stdin.write(JSON.stringify({id:m.id,op:m.op,data:m.op==='pcm'?m.data:undefined})+'\n')
    })
    await w.cdp('Runtime.enable')
    await w.cdp('Runtime.addBinding',{name:binding})
    return '('+podlacz.toString()+')('+[origin,binding,odbior].map(x=>JSON.stringify(x)).join(',')+')'
  }catch(e){koniec();throw e}
}
