// read() przekazuje wykaz lub niepodzieloną odpowiedź, bez analizy języka.
export function memoryView({read,canOpen,forget,onErase}) {
 const get=id=>document.getElementById(id)
 const known=get('known'),erase=get('erase')
 let generation=0,top=0
 function close(restore=true){
  generation++
  known.replaceChildren()
  erase.replaceChildren()
  get('consents').open=false
  if(get('memory').hidden)return
  get('memory').hidden=true
  get('conversation').hidden=false
  if(restore){
   window.scrollTo(0,top)
   get('remember').focus({preventScroll:true})
  }
 }
 function add(parent,tag,text){
  const node=document.createElement(tag)
  node.textContent=text
  parent.append(node)
  return node
 }
 function group(title,lines,help){
  const box=add(known,'article','')
  add(box,'h2',title)
  for(const line of lines)add(box,'p',line)
  if(help)add(box,'small',help)
 }
 function show({wykaz:w,text}){
  known.replaceChildren()
  if(w){
   const lines=items=>items.map(x=>x.opis+' · '+x.wartosc)
   group('Zapisane notatki',w.notatki.length?lines(w.notatki):['Brak notatek.'],
    w.zgodaNaPamiec===true?'Zgoda na zapis jest włączona.':'Brak aktywnej zgody na zapis.')
   group('Twoje ustawienia',w.preferencje.length?lines(w.preferencje):['Brak ustawień.'],'Usunięcie rozmowy ich nie zmienia.')
   group('Tylko w rozmowie',w.sesje.length?w.sesje.map(x=>'Liczba wypowiedzi w sesji · '+x.wypowiedzi):['Brak sesji.'],'Kontekst wygasa po 30 minutach ciszy. Nie każda wypowiedź trafia do kolejnej odpowiedzi.')
  }else{
   if(!text)throw Error()
   group('Odpowiedź Wiesława',[text])
   group('Co zostaje?', ['Zatwierdzone notatki i ustawienia pozostają po usunięciu rozmowy.'],'Zapis nie gwarantuje użycia informacji w kolejnej odpowiedzi.')
   group('Tylko w rozmowie',['Chwilowy kontekst wygasa po 30 minutach ciszy.'])
  }
  group('Co możesz usunąć?', ['Rozmowę, ustawienia lub zapisane notatki.'],forget?'Poniżej usuniesz wyłącznie rozmowę. Pozostałe zmiany zlecisz Wiesławowi w rozmowie.':'To przykład do przeglądu. Nie zmieniasz danych konta.')
 }
 function controls(){
  erase.replaceChildren()
  if(!forget)return
  const start=add(erase,'button','Usuń rozmowę')
  start.onclick=()=>{
   erase.replaceChildren()
   add(erase,'p','Usunąć rozmowę? Notatki, ustawienia i ochrona pozostaną.')
   const yes=add(erase,'button','Tak, usuń rozmowę')
   yes.dataset.confirm=''
   const no=add(erase,'button','Wróć')
   no.focus()
   no.onclick=()=>{controls();erase.firstChild.focus()}
   yes.onclick=async()=>{
    const mine=++generation
    yes.disabled=no.disabled=true
    known.textContent='Czekam na potwierdzenie…'
    onErase()
    try{
     const answer=await forget()
     if(mine!==generation||!canOpen())return
     if(!answer?.text||answer.stale||answer.held)throw Error()
     known.textContent=answer.text
    }catch{
     if(mine===generation)known.textContent='Brak potwierdzenia. Otwórz pamięć ponownie, żeby sprawdzić wynik.'
    }
    if(mine===generation){erase.replaceChildren();get('back').focus()}
   }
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
  known.textContent='Sprawdzam…'
  window.scrollTo(0,0)
  get('heading').focus({preventScroll:true})
  try{
   const answer=await read()
   if(mine!==generation||!canOpen())return
   if(answer?.held||answer?.stale)throw Error()
   show(answer)
   controls()
  }catch{
   if(mine===generation)known.textContent='Nie mogę teraz odczytać pamięci. Wróć i spróbuj ponownie.'
  }
 }
 return close
}
