const pole=id=>document.getElementById(id)
function dodaj(rodzic,tag,tekst=''){
  const element=document.createElement(tag)
  element.textContent=tekst
  rodzic.append(element)
  return element
}
const formularz=document.querySelector('form')
async function pokaz(){
  const odp=await fetch('/odbior.json')
  if(!odp.ok)throw Error()
  const {moduly,galeria,wersja}=await odp.json()
  pole('wersja').textContent='Alpha • '+wersja
  for(const m of moduly){
    const szczegoly=dodaj(pole('moduly'),'details')
    const t=dodaj(szczegoly,'summary',m.nazwa+' · '+m.testy+' z '+m.liczba)
    dodaj(t,'strong',m.procent+'%')
    for(const p of m.pozycje){
      dodaj(szczegoly,'h3',p.id+' · '+p.nazwa)
      dodaj(szczegoly,'p',p.opis)
      dodaj(szczegoly,'p','Do sprawdzenia lub uzupełnienia: '+p.brak)
    }
  }
  dodaj(pole('ekran'),'option','Inny ekran')
  for(const nazwa of galeria){
    const opis=nazwa.slice(0,-4).replaceAll('-',' ').replace('mobile ','telefon • ')
    const link=dodaj(pole('obrazy'),'a')
    link.href='/odbior/'+nazwa
    link.target='_blank'
    link.rel='noopener'
    const obraz=dodaj(link,'img')
    obraz.alt=''
    obraz.loading='lazy'
    obraz.src=link.href
    dodaj(link,'span',opis)
    dodaj(pole('ekran'),'option',opis)
  }
  formularz.onsubmit=e=>{
    e.preventDefault()
    const tekst=[wersja,...['ekran','kroki','wynik'].map(id=>pole(id).value.trim())]
    const wynik=formularz.querySelector('p')
    if(tekst.includes('')){
      wynik.textContent='Opisz kroki i wynik próby.'
      return
    }
    const plik=new Blob([tekst.join('\n\n')],{type:'text/plain;charset=utf-8'})
    const link=document.createElement('a')
    link.href=URL.createObjectURL(plik)
    link.download='uwaga-biegamy.txt'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),10000)
    wynik.textContent='Sprawdź pobrane pliki. Zgłoszenie nie zostało wysłane.'
  }
  formularz.querySelector('button').disabled=false
}
pokaz().catch(()=>pole('wersja').textContent='Nie udało się odczytać rejestru. Sprawdź kopię i odśwież stronę.')
