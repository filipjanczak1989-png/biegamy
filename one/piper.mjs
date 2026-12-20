// Usługa lokalna włączana wyłącznie po przygotowaniu zatwierdzonych wag.
export const modele=['pl_PL-darkman-medium','pl_PL-mc_speech-medium']
export const publiczne=[
  'Tu Czesław. Sprawdzamy głos. Gwizdek ma dziś wolne.',
  'Zacznijmy spokojnie. Zrób miejsce na ruch i rozgrzej się.',
  'Pierwsza seria za nami. Odpocznij przed kolejną.',
  'Obie serie za nami! Dobra robota.',
  'Ruszamy. Własne tempo, bez pośpiechu.',
  'Druga seria. Liczymy tylko potwierdzone ruchy.'
]
export function adapter(oznaczenia='',pobierz=fetch){
  const lista=modele.filter(v=>oznaczenia.split(',').includes(v))
  let zajety=false
  return async(q,odczyt)=>{
    if(!q||typeof q!=='object')throw Error()
    if(Object.keys(q).length===0)return lista
    const {model,tekst,wersja}=q
    if(!lista.includes(model)||typeof tekst!=='string'||tekst.length>220||!tekst.trim())throw Error()
    function zgoda(){
      if(publiczne.includes(tekst))return
      const stan=odczyt()
      if(!stan.zgoda||!stan.dziennik.at(-1)?.mowa||stan.wersja!==wersja||stan.dziennik.at(-1)?.tekst!==tekst)
        throw Object.assign(Error(),{kod:403})
    }
    zgoda()
    if(zajety)return null
    zajety=true
    try{
      const odpowiedz=await pobierz('http://127.0.0.1:5000/synthesize',{
        method:'POST',redirect:'error',signal:AbortSignal.timeout(3500),
        headers:{'Content-Type':'application/json'},body:JSON.stringify({voice:model,text:tekst})
      })
      if(!odpowiedz.ok)return null
      const bloki=[]
      let bajty=0
      for await(const b of odpowiedz.body){
        bajty+=b.length
        if(bajty>2_000_000)return null
        bloki.push(b)
      }
      const wav=Buffer.concat(bloki)
      if(wav.length<44||wav.toString('ascii',0,4)!=='RIFF'||wav.toString('ascii',8,12)!=='WAVE')return null
      return wav.toString('base64')
    }catch{return null}
    finally{
      zajety=false
      zgoda()
    }
  }
}
