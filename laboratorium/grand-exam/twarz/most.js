const root=document.body,el=id=>document.getElementById(id)
const show=persona(root,el('lite')),lips=articulation(root)
let i=0,current,timer
// Sztuczne sygnały odtwarzacza. Bez dźwięku i dostępu do urządzeń.
const voice=ustaZeStanem({mow(text,events){
 timer=setTimeout(()=>events.naKoniec(),3500)
 events.naStart()
},cisza(){clearTimeout(timer)}},s=>{
 const z=current.z
 if(s.ruchUst){
  show({stan:'odpowiadam'},{held:z.ochrona,joke:z.zart,serious:z.powaga,correction:z.poprawka})
  if(!z.ochrona)lips.phrase(current.a)
 }else{
  lips.stop()
  show({stan:'czekam'},{stopped:s.faza==='przerwano'})
 }
})
el('play').onclick=()=>{
 voice.cisza()
 current=cards[i++%cards.length]
 el('question').textContent=current.q
 el('reply').textContent=current.a
 if(!current.z.cisza&&!current.z.ochrona)voice.mow(current.a)
 else show({stan:'czekam'},{held:current.z.ochrona})
 el('play').textContent='Następna tura'
}
el('stop').onclick=()=>{voice.cisza();lips.stop();show({stan:'czekam'},{stopped:true});el('play').textContent='Przerwano · następna tura'}
