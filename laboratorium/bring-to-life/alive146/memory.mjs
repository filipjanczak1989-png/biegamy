// Tekst pochodzi wprost z intencji pamiec-pokaz. Nie rozkładamy zdania na pola.
export function memoryView({read,canOpen}) {
 const get=id=>document.getElementById(id)
 let generation=0, top=0
 function close(restore=true){
  generation++
  get('known').textContent=''
  if(get('memory').hidden)return
  get('memory').hidden=true
  get('conversation').hidden=false
  if(restore){
   window.scrollTo(0,top)
   get('remember').focus({preventScroll:true})
  }
 }
 get('back').onclick=()=>close()
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!get('memory').hidden)close()
 })
 get('remember').onclick=async()=>{
  if(!canOpen())return
  const mine=++generation
  top=window.scrollY
  get('conversation').hidden=true
  get('memory').hidden=false
  get('known').textContent='Sprawdzam…'
  window.scrollTo(0,0)
  get('heading').focus({preventScroll:true})
  try{
   const answer=await read()
   if(!answer?.text||answer.held)throw Error()
   if(mine===generation&&canOpen())get('known').textContent=answer.text
  }catch{
   if(mine===generation)get('known').textContent='Nie mogę teraz odczytać pamięci. Wróć i spróbuj ponownie.'
  }
 }
 return close
}
