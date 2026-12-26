import {gesty,napisy} from './odcinek.mjs'

import {lektor} from './glos.mjs'
export async function podcast({root,el,przycisk,lista,api,pokaz,sygnal}){
  let stan=await api('odcinek',{})
  if(sygnal.aborted)return
  root.replaceChildren()
  const gora=el(root,'div','','wiersz')
  przycisk(gora,'Wróć do studia',pokaz)
  el(gora,'strong','Podcast Studio · próba fikcyjna')
  el(root,'h1','Wiesław spotyka Wiesława')
  el(root,'p','Tylko wymyślone postacie. Bez danych osób, mikrofonu, nagrywania i publikacji.')
  const scena=el(root,'iframe')
  scena.src='/podcast.html'
  scena.title='Podgląd napisów i postaci'
  scena.width='100%'
  scena.height=String(Math.min(340,Math.round(innerWidth*.52)))
  const narzedzia=el(root,'div','','wiersz')
  const edycja=el(root,'div')
  let okno
  let pozwolenie=false
  function wyslij(w){
    for(const cel of [scena.contentWindow,okno]){
      if(cel&&!cel.closed)cel.postMessage({typ:'napis',tekst:w?.tekst??'',gest:w?.gest,usta:w?.usta,mowa:w?.mowa,pauza:w?.pauza},location.origin)
    }
  }
  sygnal.addEventListener('abort',()=>{
    wyslij()
    if(okno&&!okno.closed)okno.close()
  },{once:true})
  przycisk(narzedzia,'Otwórz okno OBS',()=>{
    if(okno&&!okno.closed)okno.focus()
    else{
      mowa.stop()
      // Okno może być otwarte zanim załaduje postać i odbiornik napisów.
      return new Promise(resolve=>{
        const koniec=tekst=>{
          clearTimeout(limit)
          window.removeEventListener('message',gotowe)
          sygnal.removeEventListener('abort',anuluj)
          resolve(tekst)
        }
        const anuluj=()=>koniec('')
        const gotowe=e=>{
          if(okno&&e.source===okno&&e.origin===location.origin&&e.data?.typ==='gotowyOBS')
            koniec('W OBS wybierz przechwytywanie okna Wiesław Studio.')
        }
        const limit=setTimeout(()=>{
          okno?.close()
          okno=null
          koniec('Okno nie potwierdziło gotowości. Otwórz je ponownie.')
        },8000)
        window.addEventListener('message',gotowe)
        sygnal.addEventListener('abort',anuluj,{once:true})
        okno=window.open('/podcast.html','_blank','popup,width=960,height=540')
        if(!okno)koniec('Przeglądarka zablokowała otwarcie okna.')
      })
    }
    return 'W OBS wybierz przechwytywanie okna Wiesław Studio.'
  })
  const mowa=lektor({api,el,lista,rodzic:narzedzia,sygnal,pokaz:wyslij})
  przycisk(narzedzia,'Zdejmij napis',mowa.stop)
  przycisk(narzedzia,'Przerwij',mowa.stop)
  const gest=lista(narzedzia,'Reakcja',Object.entries(gesty))
  przycisk(narzedzia,'Pokaż reakcję',()=>{
    mowa.stop()
    wyslij({tekst:'Wiesław spotyka Wiesława',gest:gest.value})
  })
  przycisk(narzedzia,'Następne pytanie',()=>{
    if(!pozwolenie)return 'Zatwierdź lokalny odsłuch.'
    if(!stan.zgoda||!stan.pytania[0]?.gotowe)return 'Najpierw zatwierdź próbę i pierwsze pytanie.'
    return zmien('napis',{i:0},true)
  })
  // Zapis może zakończyć się po Stop. Odwołujemy emisję, zachowujemy historię decyzji.
  async function przygotuj(operacja){
    let zatrzymano=false
    const dialog=el(document.body,'dialog','','emisja')
    const opis=el(dialog,'p','Przygotowuję emisję. Możesz zatrzymać głos i napisy.')
    opis.id='opis-emisji'
    dialog.setAttribute('aria-labelledby',opis.id)
    const stop=el(dialog,'button','Stop','glowny')
    function anuluj(){
      zatrzymano=true
      mowa.stop()
      if(dialog.open)dialog.close()
      clearTimeout(timer)
    }
    function klawisz(e){
      if(e.key==='Escape')anuluj()
    }
    stop.onclick=anuluj
    dialog.oncancel=anuluj
    const timer=setTimeout(()=>dialog.showModal(),250)
    window.addEventListener('keydown',klawisz)
    sygnal.addEventListener('abort',anuluj,{once:true})
    try{
      const wynik=await operacja()
      return {wynik,zatrzymano}
    }finally{
      clearTimeout(timer)
      window.removeEventListener('keydown',klawisz)
      sygnal.removeEventListener('abort',anuluj)
      if(dialog.open)dialog.close()
      dialog.remove()
    }
  }
  async function zmien(akcja,q,czytaj=false){
    if(czytaj&&!pozwolenie)return 'Zatwierdź lokalny odsłuch.'
    if(czytaj)akcja='mowa'
    mowa.stop()
    const operacja=()=>api('odcinek',{wersja:stan.wersja,akcja,...q})
    const emisja=akcja==='napis'||czytaj
    const {wynik,zatrzymano}=emisja?await przygotuj(operacja):{wynik:await operacja()}
    if(sygnal.aborted)return
    stan=wynik
    if(emisja&&!zatrzymano){
      const w=stan.dziennik.at(-1)
      if(czytaj)mowa.mow({...w,klasa:'sesja',wersja:stan.wersja})
      else wyslij(w)
    }
    if(!stan.zgoda){pozwolenie=false;wyslij()}
    rysuj()
    if(zatrzymano)return 'Emisja zatrzymana. Pytanie pozostało w dzienniku scenariusza.'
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
    el(edycja,'p','Odsłuch pytań zatwierdzasz osobno na czas tej próby. Sam napis trwa 6 sekund. Mów pobiera pytanie z kolejki. Zmiana tekstu wymaga ponownego zatwierdzenia.')
    if(stan.zgoda)przycisk(gora,pozwolenie?'Wyłącz odsłuch pytań':'Zatwierdź lokalny odsłuch',()=>{
      mowa.stop()
      pozwolenie=!pozwolenie
      rysuj()
    })
    el(edycja,'h2','Scenariusz')
    const edytor=el(edycja,'div')
    function formularz(i){
      edytor.replaceChildren()
      const x=stan.pytania[i]
      const pole=el(el(edytor,'label','Pytanie Wiesława'),'textarea')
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
      else if(stan.zgoda){
        if(pozwolenie)przycisk(r,'Mów',()=>zmien('napis',{i},true),'glowny')
        przycisk(r,'Pokaż napis',()=>zmien('napis',{i}))
      }
      else el(r,'span','Czeka na zgodę próbną')
    }
    if(stan.pytania.length<40)przycisk(edycja,'Dodaj pytanie',()=>formularz(stan.pytania.length))
    el(edycja,'h2','Dziennik plansz · '+stan.dziennik.length)
    for(const w of stan.dziennik)el(edycja,'p',w.tekst)
    if(stan.dziennik.length&&stan.zgoda){
      el(edycja,'p','Scenariusz, bez transkrypcji. VTT ma umowne odstępy po 6 sekund. Brak nagrania i wypowiedzi gościa.')
      przycisk(edycja,'Eksportuj tekst',()=>pobierz('scenariusz.txt',stan.dziennik.map(w=>w.tekst).join('\n')))
      przycisk(edycja,'Eksportuj VTT',()=>pobierz('scenariusz-proby.vtt',napisy(stan.dziennik)))
    }
  }
  rysuj()
}
