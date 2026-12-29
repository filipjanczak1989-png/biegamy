// DevTools Snippet, uruchomić przed wejściem do rozmowy. Tylko metadane w RAM.
(()=>{
  globalThis.oneDiagPL?.zakoncz?.()
  const t=performance.now(),log=[],ctrl=new AbortController()
  const dodaj=d=>{
    log.push({ms:Math.round(performance.now()-t),...d})
    if(log.length>256)log.shift()
  }
  const sluchaj=(o,n,f)=>o?.addEventListener(n,f,{signal:ctrl.signal})
  const glosy=()=>{
    const pl=(window.speechSynthesis?.getVoices()??[]).filter(v=>v.localService===true&&/^pl(-|$)/i.test(v.lang))
    dodaj({etap:'tts',ile:pl.length,adam:pl.some(v=>/adam/i.test(v.name))})
  }
  sluchaj(document,'one-glos',e=>{
    if(e.detail?.wersja!==1)return
    const {silnik,faza,kod,pakiet,mikrofon,syntezaPL,tryb}=e.detail
    dodaj({etap:'adapter',silnik,faza,kod,pakiet,mikrofon,syntezaPL,tryb})
  })
  sluchaj(window.speechSynthesis,'voiceschanged',glosy)
  sluchaj(document,'visibilitychange',()=>dodaj({etap:'widocznosc',ukryty:document.hidden}))
  sluchaj(navigator.mediaDevices,'devicechange',()=>dodaj({etap:'zmiana-urzadzenia'}))
  const sprawdz=async()=>{
    if(ctrl.signal.aborted)return
    const A=window.SpeechRecognition,B=window.webkitSpeechRecognition
    const S=[A,B].find(x=>x?.available&&x.prototype&&'processLocally' in x.prototype)??A??B
    const pol=document.permissionsPolicy??document.featurePolicy
    const zasada=k=>pol?.features?.().includes(k)?pol.allowsFeature(k):null
    dodaj({etap:'okno',lokalny:['127.0.0.1','localhost'].includes(location.hostname),https:location.protocol==='https:',
      bezpieczny:isSecureContext,glowne:self===top,adapter:!!window.BM_GLOS_LOKALNY,
      standard:!!A,prefiks:!!B,lokalnie:!!S?.prototype&&'processLocally' in S.prototype,
      instalacja:typeof S?.install==='function',wejscie:!!navigator.mediaDevices?.getUserMedia,
      politykaMic:zasada('microphone'),politykaSTT:zasada('on-device-speech-recognition')})
    glosy()
    try{dodaj({etap:'zgoda',stan:(await navigator.permissions.query({name:'microphone'})).state})}
    catch{dodaj({etap:'zgoda',stan:'nieznany'})}
    let timer
    try{
      const stan=S?.available&&S.prototype&&'processLocally' in S.prototype?
        await Promise.race([S.available({langs:['pl-PL'],processLocally:true}),
          new Promise(ok=>{timer=setTimeout(()=>ok('TimeoutError'),7000)})]):'brak-lokalnego-API'
      dodaj({etap:'pl-PL',stan})
    }catch(e){dodaj({etap:'pl-PL',blad:e.name})}
    finally{clearTimeout(timer)}
    return structuredClone(log)
  }
  globalThis.oneDiagPL={sprawdz,raport:()=>structuredClone(log),zakoncz(){
    ctrl.abort();log.length=0;delete globalThis.oneDiagPL
  }}
  return sprawdz()
})()
