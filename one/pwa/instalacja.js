(()=>{
  const el=id=>document.getElementById(id)
  const status=el('gotowosc'),info=el('aktualizacja'),btn=el('instaluj'),sprawdz=el('sprawdz')
  el('wydanie').textContent=document.documentElement.dataset.wersja
  function powiedz(t){info.textContent=t;info.hidden=false}
  addEventListener('beforeinstallprompt',e=>{
    e.preventDefault()
    btn.hidden=false
    btn.onclick=async()=>{
      btn.hidden=true
      try{await e.prompt()}catch{powiedz('Aby zainstalować aplikację, użyj menu przeglądarki.')}
    }
  })
  function zainstalowana(){
    btn.hidden=true
    el('pomoc').textContent='Otwieraj BiegaMy One z ikony aplikacji.'
  }
  if(matchMedia('(display-mode: standalone)').matches)zainstalowana()
  addEventListener('appinstalled',zainstalowana)
  if(!('serviceWorker' in navigator)){
    status.textContent='Tryb offline niedostępny'
    sprawdz.hidden=true
    return
  }
  navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(reg=>{
    const stan=()=>{status.textContent=reg.active?'Dostępna offline':'Przygotowuję tryb offline…'}
    function nowa(){powiedz('Nowa wersja jest gotowa. Zakończ trening, zamknij wszystkie okna BiegaMy One i otwórz aplikację ponownie.')}
    function obserwuj(){
      const w=reg.installing
      if(!w)return
      w.addEventListener('statechange',()=>{
        if(w.state==='installed'&&reg.active)nowa()
        if(w.state==='redundant'){
          if(!reg.active)status.textContent='Tryb offline niedostępny'
          powiedz('Nie udało się pobrać kompletnej wersji. Spróbuj ponownie później.')
        }
      })
    }
    reg.onupdatefound=obserwuj
    obserwuj()
    if(reg.waiting)nowa()
    navigator.serviceWorker.ready.then(stan)
    sprawdz.onclick=async()=>{
      if(reg.waiting)return nowa()
      sprawdz.disabled=true
      try{
        await reg.update()
        if(reg.waiting)nowa()
        else if(!reg.installing)powiedz('Korzystasz z aktualnej wersji.')
      }catch{powiedz('Nie udało się sprawdzić wersji. Sprawdź połączenie lub uruchom skrót na komputerze.')}
      finally{sprawdz.disabled=false}
    }
  }).catch(()=>{status.textContent='Tryb offline niedostępny';sprawdz.onclick=()=>location.reload()})
})()
