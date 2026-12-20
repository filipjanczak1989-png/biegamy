import {gesty,napisy} from './odcinek.mjs'

export async function podcast({root,el,przycisk,lista,api,pokaz,sygnal}){
  let stan=await api('odcinek',{})
  if(sygnal.aborted)return
  root.replaceChildren()
  const gora=el(root,'div','','wiersz')
  przycisk(gora,'Wróć do studia',pokaz)
  el(gora,'strong','Podcast Studio · próba fikcyjna')
  el(root,'h1','Czesław spotyka Czesława')
  el(root,'p','Tylko wymyślone postacie. Bez danych osób, mikrofonu, nagrywania i publikacji.')
  const scena=el(root,'iframe')
  scena.src='/podcast.html'
  scena.title='Podgląd napisów i postaci'
  scena.width='100%'
  scena.height=String(Math.min(340,Math.round(innerWidth*.52)))
  const narzedzia=el(root,'div','','wiersz')
  const edycja=el(root,'div')
  let okno
  function wyslij(w){
    for(const cel of [scena.contentWindow,okno]){
      if(cel&&!cel.closed)cel.postMessage({typ:'napis',tekst:w?.tekst??'',gest:w?.gest},location.origin)
    }
  }
  sygnal.addEventListener('abort',()=>{
    wyslij()
    if(okno&&!okno.closed)okno.close()
  },{once:true})
  przycisk(narzedzia,'Otwórz okno OBS',()=>{
    if(okno&&!okno.closed)okno.focus()
    else okno=window.open('/podcast.html','_blank','popup,width=960,height=540')
    return okno?'W OBS wybierz przechwytywanie okna Czesław Studio.':'Przeglądarka zablokowała otwarcie okna.'
  })
  przycisk(narzedzia,'Zdejmij napis',()=>wyslij())
  async function zmien(akcja,q){
    const wynik=await api('odcinek',{wersja:stan.wersja,akcja,...q})
    if(sygnal.aborted)return
    stan=wynik
    if(akcja==='napis')wyslij(stan.dziennik.at(-1))
    if(!stan.zgoda)wyslij()
    rysuj()
  }
  function pobierz(nazwa,tekst){
    const a=el(edycja,'a')
    a.download=nazwa
    a.href=URL.createObjectURL(new Blob([tekst],{type:'text/plain;charset=utf-8'}))
    a.click()
    a.remove()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  function rysuj(){
    edycja.replaceChildren()
    const gora=el(edycja,'div','','wiersz')
    const profil=lista(gora,'Postać gościa',['Fikcyjny trener z klubu','Fikcyjny debiutant','Fikcyjny ultramaratończyk'].map(x=>[x,x]),stan.profil)
    przycisk(gora,'Zmień gościa i wycofaj zgodę',()=>zmien('profil',{profil:profil.value}))
    przycisk(gora,stan.zgoda?'Cofnij zgodę próbną':'Zatwierdź próbę napisów',()=>zmien('zgoda',{tak:!stan.zgoda}))
    el(edycja,'p','Zgoda dotyczy tylko próby napisów. Jedna plansza trwa 6 sekund. Zmiana tekstu wymaga ponownego zatwierdzenia.')
    el(edycja,'h2','Scenariusz')
    const edytor=el(edycja,'div')
    function formularz(i){
      edytor.replaceChildren()
      const x=stan.pytania[i]
      const pole=el(el(edytor,'label','Pytanie Czesława'),'textarea')
      pole.maxLength=220
      pole.rows=3
      pole.value=x?.tekst??''
      const gest=lista(edytor,'Reakcja',Object.entries(gesty),x?.gest??'mowi')
      przycisk(edytor,'Zapisz pytanie',()=>pole.value.trim()?zmien('pytanie',{i,tekst:pole.value.trim(),gest:gest.value}):'Wpisz pytanie.')
      przycisk(edytor,'Anuluj',()=>edytor.replaceChildren())
      requestAnimationFrame(()=>pole.focus())
    }
    for(const [i,w] of stan.pytania.entries()){
      const r=el(edycja,'div','','linia')
      el(r,'b',(i+1)+'. '+w.tekst)
      el(r,'span',gesty[w.gest])
      przycisk(r,'Edytuj',()=>formularz(i))
      if(i)przycisk(r,'W górę',()=>zmien('wyzej',{i}))
      if(!w.gotowe)przycisk(r,'Zatwierdź pytanie',()=>zmien('zatwierdz',{i}))
      else if(stan.zgoda)przycisk(r,'Pokaż napis',()=>zmien('napis',{i}),'glowny')
      else el(r,'span','Czeka na zgodę próbną')
    }
    if(stan.pytania.length<40)przycisk(edycja,'Dodaj pytanie',()=>formularz(stan.pytania.length))
    el(edycja,'h2','Dziennik plansz · '+stan.dziennik.length)
    for(const w of stan.dziennik)el(edycja,'p',w.tekst)
    if(stan.dziennik.length&&stan.zgoda){
      el(edycja,'p','Eksport scenariusza plansz po 6 sekund. Nie zawiera wypowiedzi gościa ani czasów transmisji.')
      przycisk(edycja,'Eksportuj tekst',()=>pobierz('scenariusz.txt',stan.dziennik.map(w=>w.tekst).join('\n')))
      przycisk(edycja,'Eksportuj VTT',()=>pobierz('plansze.vtt',napisy(stan.dziennik)))
    }
  }
  rysuj()
}
