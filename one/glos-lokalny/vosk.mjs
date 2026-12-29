// Port przekazuje wyłącznie lokalny gospodarz. Żadnego automatycznego wyboru ani URL.
// Każde open() musi tworzyć osobną sesję. cancel() odrzuca także pracę w toku.
export function lokalnyVosk(port){
  if(port?.zakres!=='lokalny-proces'||typeof port.open!=='function')throw TypeError('Wymagany lokalny port PCM')
  return class VoskPL {
    static async available({langs,processLocally}){
      return processLocally===true&&langs?.length===1&&langs[0]==='pl-PL'&&await port.ready()===true?'available':'unavailable'
    }
    get processLocally(){return true}
    set processLocally(v){if(v!==true)throw TypeError('Tylko lokalnie')}
    #koniec=false
    #sesja
    #audio
    #wezel
    #zrodlo
    #kolejka=Promise.resolve()
    #czeka=0
    #zamykam=false
    start(track){
      if(this.#koniec||this.#audio||this.lang!=='pl-PL'||track.kind!=='audio'||track.readyState!=='live')throw new DOMException('Wejście','InvalidStateError')
      const audio=this.#audio=new AudioContext({sampleRate:16000})
      if(audio.sampleRate!==16000)throw new DOMException('PCM','NotSupportedError')
      const zrodlo=this.#zrodlo=audio.createMediaStreamSource(new MediaStream([track]))
      // Procesor przekazuje wyłącznie wejście. Wyjście pozostaje zerowe.
      const wezel=this.#wezel=audio.createScriptProcessor(4096,1,1)
      this.#sesja=port.open()
      this.#dodaj(async()=>{
        await this.#sesja.start()
        if(this.#koniec)return
        await audio.resume()
        if(this.#koniec)return
        this.onstart?.()
        wezel.onaudioprocess=e=>{
          if(this.#koniec||this.#zamykam)return
          if(this.#czeka>=12)return this.#blad()
          const pcm=Int16Array.from(e.inputBuffer.getChannelData(0),v=>Math.max(-32768,Math.min(32767,Math.round(v*32768))))
          this.#dodaj(async()=>this.#wynik(await this.#sesja.accept(pcm)))
        }
        zrodlo.connect(wezel)
        wezel.connect(audio.destination)
        this.onaudiostart?.()
      })
    }
    #dodaj(fn){
      this.#czeka++
      this.#kolejka=this.#kolejka.then(()=>this.#koniec?undefined:fn()).catch(()=>this.#blad()).finally(()=>this.#czeka--)
    }
    #wynik(r){
      if(this.#koniec)return
      if(typeof r?.text!=='string'||typeof r.final!=='boolean')return this.#blad()
      if(r.text)this.onresult?.({results:[Object.assign([{transcript:r.text}],{isFinal:r.final})]})
      if(r.final){this.abort();this.onend?.()}
    }
    #blad(){
      if(this.#koniec)return
      this.abort()
      this.onerror?.({error:'local-engine'})
    }
    stop(){
      if(this.#koniec||this.#zamykam)return
      this.#zamykam=true
      this.#dodaj(async()=>this.#wynik(await this.#sesja.end()))
    }
    abort(){
      if(this.#koniec)return
      this.#koniec=true
      if(this.#wezel)this.#wezel.onaudioprocess=null
      this.#zrodlo?.disconnect()
      this.#wezel?.disconnect()
      this.#audio?.close().catch(()=>{})
      try{Promise.resolve(this.#sesja?.cancel()).catch(()=>{})}catch{}
    }
  }
}
