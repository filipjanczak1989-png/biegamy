// Kody training_logs.feel i etykiety oryginalnego formularza zawodnika.
export const odczucia={great:'Świetnie',good:'Dobrze',mid:'Przeciętnie',bad:'Ciężko'}
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error(String(kod)),{kod})
}
// Dane o zdrowiu czekają na osobną zgodę. Decyzja zapada w Moim koncie, a serwer bez niej i tak niczego nie zapisze.
const prosby={odczucia:'Samopoczucie i notatki to dane o zdrowiu. Zapiszemy je dopiero za Twoją zgodą.',zywienie:'Posiłki to dane o zdrowiu. Zapiszemy je dopiero za Twoją zgodą.',
  tetno:'Tętna z tego pliku nie zapiszemy, bo to dane o zdrowiu, a nie ma na nie Twojej zgody. Dystans, czas i tempo zostają.',
  bol:'O ból nie pytamy, bo to dane o zdrowiu, a nie ma na nie Twojej zgody. Plan go nie uwzględni. Jeśli coś Cię boli, porozmawiaj z trenerem albo lekarzem, zanim zaczniesz.'}
export function prosbaOZgode(root,el,co){
  const p=el(root,'p',prosby[co]+' ')
  el(p,'a','Zdecyduj w Moim koncie','centrum-link').href='/genesis#zdrowie'
  return p
}
// Bieg można pokazać trenerowi także bez oceny: feel jest wtedy puste, a wcześniejsza ocena zostaje taka, jaka była.
export function sprawdzWpis(w,bezOceny=false){
  wymagaj(w&&(bezOceny&&w.feel===null&&w.comment===''||typeof w.feel==='string'&&Object.hasOwn(odczucia,w.feel)))
  wymagaj(typeof w.comment==='string'&&w.comment.length<=500&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(w.comment))
  wymagaj(typeof w.dlaTrenera==='boolean')
  wymagaj(Number.isSafeInteger(w.wersja)&&w.wersja>=0&&w.wersja<Number.MAX_SAFE_INTEGER)
  return {feel:w.feel,comment:w.comment.trim(),dlaTrenera:w.dlaTrenera,wersja:w.wersja}
}
export function zmiana(stary,q,mozna,bezOceny=false){
  const wpis=sprawdzWpis(q,bezOceny)
  if(stary&&wpis.feel===null)Object.assign(wpis,{feel:stary.feel,comment:stary.comment})
  wymagaj(!wpis.dlaTrenera||mozna,403)
  const wersja=stary?sprawdzWpis(stary,bezOceny).wersja:0
  if(stary&&wpis.wersja+1===wersja&&['feel','comment','dlaTrenera'].every(k=>stary[k]===wpis[k]))return null
  wymagaj(wersja===wpis.wersja,409)
  return {...wpis,wersja:wersja+1}
}
export function formularzOceny(root,w,{el,lista,przycisk,api},odswiez){
  const poprzedni=w.ocena,bezZgody=w.zgoda===false
  const d=el(root,'details','','odczucia')
  const opis=w.trening&&poprzedni?.feel?'Zmień wpis':poprzedni?.feel?'Samopoczucie · '+odczucia[poprzedni.feel]:bezZgody&&w.fit&&w.mozna?'Pokaż bieg trenerowi':'Jak poszło?'
  el(d,'summary',opis)
  let wybor,pole,zgoda
  if(bezZgody){
    if(poprzedni?.comment)el(d,'p',poprzedni.comment)
    prosbaOZgode(d,el,'odczucia')
    if(!w.fit||!w.mozna)return
  }else{
    wybor=lista(d,'Samopoczucie',[['','Wybierz ocenę'],...Object.entries(odczucia)],poprzedni?.feel??'')
    wybor.required=true
    pole=el(el(d,'label','Notatka po treningu (opcjonalna)'),'textarea')
    pole.value=poprzedni?.comment??''
    pole.maxLength=500
    pole.rows=3
  }
  if(w.mozna){
    const l=el(d,'label')
    zgoda=el(l,'input')
    zgoda.type='checkbox'
    zgoda.checked=poprzedni?.dlaTrenera??false
    l.append(bezZgody?' Pokaż trenerowi okrążenia z tego biegu, bez oceny':w.gpx?' Udostępnij trenerowi ocenę, komentarz, szacowane dystanse i czas segmentów GPX bez współrzędnych':w.fit?' Udostępnij trenerowi ocenę, komentarz i bieżące okrążenia FIT z pomiarami, w tym tętnem':w.trening?' Pokaż ocenę i notatkę trenerowi':' Pokaż ocenę i komentarz trenerowi tej serii')
  }
  // Ta sama zasada, którą stosuje serwer: bez zakresu Odczucia trener nie dostanie oceny ani notatki, także z zaznaczonym polem.
  if(w.mozna&&!bezZgody&&w.wglad?.odczucia===false)el(d,'p','Trener nie ma dziś Twojej zgody na odczucia, więc oceny ani notatki nie zobaczy. Włączysz ją w Moim koncie, w zakładce Zgody. Potem zapisz ten wpis jeszcze raz, żeby go zobaczył.','uwaga')
  else if(w.mozna&&!bezZgody&&poprzedni?.zakryta)el(d,'p','Trener widzi ten bieg, ale nie tę ocenę ani notatkę, bo powstały, zanim dostał zgodę na odczucia. Zapisz je jeszcze raz, żeby je zobaczył.','uwaga')
  el(d,'p',w.dataPlanu?'Tylko na tym urządzeniu. Użyj danych próbnych.':'Bez udostępnienia wpis widzisz tylko Ty.'+(document.documentElement.hasAttribute('data-beta')?'':' Użyj danych próbnych.'))
  const stan=el(d,'p')
  stan.setAttribute('role','status')
  przycisk(d,bezZgody?'Zapisz':poprzedni?'Zapisz zmianę':'Zapisz ocenę',async()=>{
    if(wybor&&!wybor.reportValidity())return 'Wybierz samopoczucie.'
    const id=w.dataPlanu?{tydzien:w.tydzien,dataPlanu:w.dataPlanu}:{nr:w.nr}
    try{
      await api('ocenaSerii',{...id,feel:wybor?wybor.value:null,comment:pole?.value??'',wersja:poprzedni?.wersja??0,dlaTrenera:zgoda?.checked??false})
    }catch(e){
      // Zapisany trening: ekran zostaje ze zdaniem, a obok jest droga do aktualnych danych (panel.mjs).
      if(!['409','503'].includes(e.message)||e.message==='409'&&w.trening)throw e
      stan.textContent=e.message==='409'?'Wpis zmienił się. Otwórz historię ponownie przed korektą.':'Nie potwierdzono zapisu. Sprawdź historię.'
      return
    }
    await odswiez()
    return bezZgody?(zgoda.checked?'Trener widzi okrążenia z tego biegu.':'Trener nie widzi okrążeń z tego biegu.'):'Samopoczucie zapisane.'
  },'glowny')
}
