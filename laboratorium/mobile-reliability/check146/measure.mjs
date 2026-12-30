// Laboratory only. No transcript, audio or device id in diagnostics.
const S=window.SpeechRecognition||window.webkitSpeechRecognition
if(S){
 const start=S.prototype.start
 S.prototype.start=function(...args){
   const t=performance.now()
   this.addEventListener('audiostart',()=>console.info('QA audio start ms',Math.round(performance.now()-t)),{once:true})
   this.addEventListener('result',e=>{
     for(let i=e.resultIndex;i<e.results.length;i++){
       const r=e.results[i]
       if(r.isFinal)console.info('QA confidence positive',r[0].confidence>0)
     }
   })
   this.addEventListener('end',()=>console.info('QA recognition end'),{once:true})
   return start.apply(this,args)
 }
}
