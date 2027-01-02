// Kody training_logs.feel i etykiety oryginalnego formularza zawodnika.
export const odczucia={great:'Świetnie',good:'Dobrze',mid:'Przeciętnie',bad:'Ciężko'}
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error(String(kod)),{kod})
}
export function sprawdzWpis(w){
  wymagaj(w&&typeof w.feel==='string'&&Object.hasOwn(odczucia,w.feel))
  wymagaj(typeof w.comment==='string'&&w.comment.length<=500&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(w.comment))
  wymagaj(typeof w.dlaTrenera==='boolean')
  wymagaj(Number.isSafeInteger(w.wersja)&&w.wersja>=0&&w.wersja<Number.MAX_SAFE_INTEGER)
  return {feel:w.feel,comment:w.comment.trim(),dlaTrenera:w.dlaTrenera,wersja:w.wersja}
}
export function zmiana(stary,q,mozna){
  const wpis=sprawdzWpis(q)
  wymagaj(!wpis.dlaTrenera||mozna,403)
  const wersja=stary?sprawdzWpis(stary).wersja:0
  if(stary&&wpis.wersja+1===wersja&&['feel','comment','dlaTrenera'].every(k=>stary[k]===wpis[k]))return null
  wymagaj(wersja===wpis.wersja,409)
  return {...wpis,wersja:wersja+1}
}
export function formularzOceny(root,w,{el,lista,przycisk,api},odswiez){
  const poprzedni=w.ocena
  const d=el(root,'details','','odczucia')
  const opis=poprzedni?'Samopoczucie · '+odczucia[poprzedni.feel]:'Jak poszło?'
  el(d,'summary',opis)
  const wybor=lista(d,'Samopoczucie',[['','Wybierz ocenę'],...Object.entries(odczucia)],poprzedni?.feel??'')
  wybor.required=true
  const pole=el(el(d,'label','Notatka po treningu (opcjonalna)'),'textarea')
  pole.value=poprzedni?.comment??''
  pole.maxLength=500
  pole.rows=3
  let zgoda
  if(w.mozna){
    const l=el(d,'label')
    zgoda=el(l,'input')
    zgoda.type='checkbox'
    zgoda.checked=poprzedni?.dlaTrenera??false
    l.append(w.gpx?' Udostępnij trenerowi ocenę, komentarz, szacowane dystanse i czas segmentów GPX bez współrzędnych':w.fit?' Udostępnij trenerowi ocenę, komentarz i bieżące okrążenia FIT z pomiarami, w tym tętnem':' Pokaż ocenę i komentarz trenerowi tej serii')
  }
  el(d,'p',w.dataPlanu?'Tylko na tym urządzeniu. Użyj danych próbnych.':'Bez udostępnienia wpis widzisz tylko Ty. Użyj danych próbnych.')
  const stan=el(d,'p')
  stan.setAttribute('role','status')
  przycisk(d,poprzedni?'Zapisz zmianę':'Zapisz ocenę',async()=>{
    if(!wybor.reportValidity())return 'Wybierz samopoczucie.'
    const id=w.dataPlanu?{tydzien:w.tydzien,dataPlanu:w.dataPlanu}:{nr:w.nr}
    try{
      await api('ocenaSerii',{...id,feel:wybor.value,comment:pole.value,wersja:poprzedni?.wersja??0,dlaTrenera:zgoda?.checked??false})
    }catch(e){
      if(!['409','503'].includes(e.message))throw e
      stan.textContent=e.message==='409'?'Wpis zmienił się. Otwórz historię ponownie przed korektą.':'Nie potwierdzono zapisu. Sprawdź historię.'
      return
    }
    await odswiez()
    return 'Samopoczucie zapisane.'
  },'glowny')
}
