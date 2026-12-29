import Tesseract from './ocr.js'
import {odczyt} from './odczyt.mjs'

// Jeden Worker na partię. Obrazy oraz rozpoznany tekst nie trafiają do pamięci trwałej.
export async function skanuj(obrazy,sygnal,postep=()=>{}){
 let worker,timer,przerwij,zakonczono=false
 const stop=new Promise((_,fail)=>{przerwij=()=>fail(Error('Przerwano odczyt.'))})
 sygnal.addEventListener('abort',przerwij)
 try{
  timer=setTimeout(przerwij,120000)
  const tworz=Tesseract.createWorker('pol+eng',1,{
   workerPath:'/ocr-lab/worker.js',workerBlobURL:false,corePath:'/ocr-lab/core.js',
   langPath:'/ocr-lab',cacheMethod:'none',errorHandler:przerwij
  })
  tworz.then(w=>{if(zakonczono||sygnal.aborted)w.terminate()},przerwij)
  worker=await Promise.race([tworz,stop])
  await Promise.race([worker.setParameters({tessedit_pageseg_mode:'6'}),stop])
  const wyniki=[]
  for(const [i,obraz] of obrazy.entries()){
   postep(i+1)
   const start=performance.now()
   const {data}=await Promise.race([worker.recognize(typeof obraz==='function'?obraz():obraz),stop])
   const w=odczyt(data.text)
   if(data.confidence<80){
    w.uwagi.push('Słaba czytelność. Sprawdź każdy odczyt.')
    for(const x of Object.values(w.dane))x.stan='niepewne'
   }
   wyniki.push({...w,tekst:data.text,ms:Math.round(performance.now()-start)})
  }
  return wyniki
 }finally{
  zakonczono=true
  clearTimeout(timer)
  sygnal.removeEventListener('abort',przerwij)
  await worker?.terminate()
 }
}
