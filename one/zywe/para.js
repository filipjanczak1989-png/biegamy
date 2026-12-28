// Strona łączenia telefonu. Nie zna haseł ani znaku urządzenia: znak siedzi w ciasteczku, którego skrypt nie widzi.
const formularz=document.querySelector('form'),pole=formularz.kod,wejscia=document.getElementById('wejscia'),stan=document.querySelector('[role=status]'),opis=document.getElementById('opis')
const id=location.hash.slice(1)
history.replaceState(null,'','/para')
// Kto trafia na tę stronę, nie jest połączony. Dawny plan i ślad logowania nie zostają na telefonie. Zaszyfrowane kopie formularzy zostają:
// bez połączenia z tym samym kontem nikt ich nie otworzy.
try{
  for(const k of ['one-konto','one-konto-wydany','one-plan-bez-internetu','one-rola-telefon'])localStorage.removeItem(k)
  for(const k of ['one-konto','one-wejscie','one-tozsamosc','one-rola'])sessionStorage.removeItem(k)
}catch{}
function wejdz(w){
  try{
    localStorage.setItem('one-konto','telefon')
    localStorage.setItem('one-rola-telefon',JSON.stringify({org:w.org,rola:w.rola}))
    sessionStorage.setItem('one-rola',JSON.stringify({org:w.org,rola:w.rola}))
    location.replace('/genesis#one')
  }catch{stan.textContent='Ta przeglądarka nie pozwala niczego zapisać. Wyłącz tryb prywatny i połącz telefon jeszcze raz.'}
}
formularz.addEventListener('submit',async e=>{
  e.preventDefault()
  const przycisk=formularz.querySelector('button')
  przycisk.disabled=true
  stan.textContent='Łączę…'
  try{
    const r=await fetch('/para',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({kod:pole.value.trim(),...(id==='filip'||id==='kasia'?{id}:{})})})
    pole.value=''
    if(r.status===403)throw Error('Ten kod nie działa: jest błędny, zużyty albo minęły dwie minuty. Poproś komputer o nowy.')
    if(!r.ok)throw Error('Komputer nie odpowiada tak, jak powinien. Spróbuj za chwilę.')
    const w=await r.json()
    formularz.hidden=true
    stan.textContent=''
    document.querySelector('h1').textContent='Cześć, '+w.nazwa+'!'
    opis.textContent=w.wejscia.length>1?'Telefon jest połączony z Twoim kontem. Jak dziś wchodzisz? Rolę zmienisz potem w „Moje konto”.':'Telefon jest połączony z Twoim kontem.'
    wejscia.hidden=false
    for(const x of w.wejscia){
      const b=document.createElement('button')
      b.type='button'
      b.textContent=w.wejscia.length>1?x.nazwa[0].toUpperCase()+x.nazwa.slice(1):'Wejdź'
      b.addEventListener('click',()=>wejdz(x))
      wejscia.append(b)
    }
    wejscia.querySelector('button').focus()
  }catch(blad){
    stan.textContent=blad instanceof TypeError?'Nie widzę komputera. Sprawdź, czy telefon jest w tym samym Wi-Fi, a BiegaMy na komputerze jest włączone.':blad.message
    pole.focus()
  }finally{przycisk.disabled=false}
})
