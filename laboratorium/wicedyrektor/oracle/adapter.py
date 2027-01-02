def adapt(n,b):
    if n=='one/pierwsze.mjs':
        old="const nazwy=[DOM,'Trening',...(trasy.includes(CHAT)?[CHAT]:[]),LUDZIE,'Ja']"
        new="""const wl=k.rola==='zawodnik'&&document.documentElement.hasAttribute('data-dom')
 const otworzWiecha=async wybrany=>{
   try{
     const mod=await import('/wiechu/wiechu.mjs')
     if(!signal.aborted)mod.rozmowa({api,k,signal,wybrany})
   }catch{if(!signal.aborted)alert('Wiesław jest chwilowo niedostępny. Dziennik działa dalej.')}
 }
 if(wl)document.addEventListener('one-wiechu',e=>otworzWiecha(e.detail),{signal})
 const nazwy=[DOM,'Trening',...(wl||trasy.includes(CHAT)?[CHAT]:[]),LUDZIE,'Ja']"""
        b=replace(b,old,new)
        b=replace(b,"const b=btn(nav,'',()=>idz(n==='Trening'?PLAN:n))","const b=btn(nav,'',()=>wl&&n===CHAT?otworzWiecha():idz(n==='Trening'?PLAN:n))")
    if n=='one/sport-science/panel-biegu.mjs':
        old="const gotowe=otwarty?zapytaj(PYTANIE):null"
        new="""if(zDziennika&&api&&!zakres.cel&&w.grupa==='bieg'&&document.documentElement.hasAttribute('data-dom'))przycisk(naglowek,'Zapytaj Wiesława o ten bieg',async()=>{
    document.dispatchEvent(new CustomEvent('one-wiechu',{detail:{wpis,pokaz,odtworz,plik:async()=>typeof przebieg==='function'?await przebieg():przebieg??await trzymanyPrzebieg(api,wpis)}}))
  })
  """+old
        b=replace(b,old,new)
    return b
def replace(b,old,new):
    if b.count(old.encode())!=1: raise ValueError('Niezgodne wejście modułu Wiesław')
    return b.replace(old.encode(),new.encode())
