// Okno Centrum. Jeden duży przycisk, a reszta złożona pod spodem. Żadnych ścieżek, numerów portów ani nazw plików.
const ZETON=document.querySelector('meta[name=centrum]').content,glowne=document.getElementById('glowne'),okno=document.getElementById('pytanie')
const el=(r,t,tekst='',k='')=>{const e=document.createElement(t);if(tekst)e.textContent=tekst;if(k)e.className=k;r.append(e);return e}
const kiedy=ms=>new Date(ms).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})
const temu=ms=>{const d=Math.floor((Date.now()-ms)/86400000);return d<1?'dziś':d===1?'wczoraj':d+' dni temu'}
let s=null,wiadomosc=null,zajete=false,otwarte=new Set(),dodatki={},znikl=false
async function wyslij(sciezka,tresc){
  const r=await fetch(sciezka,{method:'POST',headers:{'x-centrum':ZETON,...(tresc instanceof Blob?{}:{'content-type':'application/json'})},body:tresc instanceof Blob?tresc:JSON.stringify(tresc)}).catch(()=>{throw Object.assign(Error('Centrum nie odpowiada. Zamknij to okno i otwórz BiegaMy jeszcze raz ikoną w folderze.'),{powod:'nie-ma'})})
  const j=await r.json().catch(()=>({}))
  if(!r.ok)throw Object.assign(Error(j.blad??'Nie udało się. Spróbuj jeszcze raz.'),{powod:j.powod,mimo:j.mimo})
  return j.wynik
}
const zrob=(co,q={})=>wyslij('/polecenie',{co,...q})
// Każdy przycisk mówi, co się dzieje, i nie pozwala kliknąć dwa razy. Odpowiedź albo błąd zostaje na ekranie, dopóki człowiek nie zrobi czegoś innego.
function guzik(r,nazwa,fn,k=''){
  const b=el(r,'button',nazwa,k);b.type='button';b.disabled=zajete
  b.onclick=()=>wykonaj(fn,b.textContent)
  return b
}
async function wykonaj(fn,nazwa){
  if(zajete)return
  zajete=nazwa;wiadomosc=null;rysuj()
  const co=setInterval(()=>void odswiez(),1000)
  try{const t=await fn();if(typeof t==='string')wiadomosc={tekst:t}}
  catch(e){wiadomosc={blad:true,tekst:e.message,powod:e.powod,mimo:e.mimo?nazwa:null}}
  clearInterval(co);zajete=false
  await odswiez()
}
function pytanie(tytul,tekst,tak,grozny=false){
  return new Promise(ok=>{
    okno.replaceChildren();el(okno,'h2',tytul)
    for(const t of [tekst].flat())el(okno,'p',t)
    const r=el(okno,'div','','akcje'),b=el(r,'button',tak,grozny?'grozny':''),n=el(r,'button','Nie')
    b.onclick=()=>{okno.close();ok(true)};n.onclick=()=>okno.close();okno.onclose=()=>ok(false)
    okno.showModal();n.focus()
  })
}
const PRYWATNA=()=>s.rodzaj==='prywatna'
// W oszczędnym starcie BiegaMy otwiera się w tej samej karcie, więc Centrum nie zajmuje pamięci.
async function uruchom(mimo=false){if(PRYWATNA()&&s.oszczednie){const w=await zrob('uruchom',{mimo,tuOtworze:true});location.href=w.adres;return 'Otwieram BiegaMy.'}await zrob(PRYWATNA()?'uruchom':'laboratorium',{mimo});return 'BiegaMy jest otwarte w przeglądarce.'}
function start(r){
  const d=el(r,'section','','start'),p=PRYWATNA()?s.prywatne:s.laboratorium,dziala=p.stan==='dziala'
  el(d,'h1',PRYWATNA()?'BiegaMy w domu':'Demonstracja BiegaMy')
  const t=el(d,'p','','stan')
  if(zajete||s.praca){t.textContent=(s.praca?.opis?s.praca.opis[0].toUpperCase()+s.praca.opis.slice(1):zajete)+'. To może potrwać do minuty.';el(d,'progress')}
  else if(dziala){t.append('Stan: ');el(t,'b','działa');t.append('. Okno przeglądarki możesz zamknąć, dane są zapisane.')}
  else t.textContent=p.stan==='padlo'?'Stan: zatrzymało się niespodziewanie.':p.stan==='blad'?'Stan: nie uruchomiło się.':PRYWATNA()&&!p.konta?'Stan: gotowe do pierwszego uruchomienia. Konta i hasła założycie sami.':'Stan: zatrzymane.'
  if(wiadomosc){
    const w=el(d,'div','',wiadomosc.blad?'blad':'uwaga');w.setAttribute('role',wiadomosc.blad?'alert':'status');el(w,'p',wiadomosc.tekst)
    if(wiadomosc.mimo)guzik(w,'Uruchom mimo to',()=>uruchom(true))
    if(wiadomosc.powod==='port')guzik(w,'Użyj zapasowego miejsca',async()=>{await zrob('zapasowyNumer',{tak:!s.zapasowyNumer});await uruchom();return 'BiegaMy działa. Trasy zachowane wcześniej w przeglądarce będą widoczne dopiero po powrocie do zwykłego miejsca.'})
    if(['dane','konta'].includes(wiadomosc.powod))guzik(w,'Pokaż kopie',async()=>{otwarte.add('kopie');dodatki.kopie=await zrob('kopie')})
  }else if(p.powod&&!zajete){const w=el(d,'div','','blad');el(w,'p',p.powod.tekst)}
  const a=el(d,'div','','akcje')
  const g=guzik(a,dziala?'Otwórz BiegaMy':PRYWATNA()?'Uruchom BiegaMy':'Uruchom demonstrację',()=>uruchom(),'glowny');if(!zajete&&document.activeElement===document.body)g.focus()
  if(dziala)guzik(a,'Zatrzymaj bezpiecznie',async()=>{await zrob('zatrzymaj');return 'Zatrzymane. Wszystko jest zapisane.'})
  const f=el(d,'dl','','fakty'),fakt=(n,w)=>{const x=el(f,'div');el(x,'dt',n);el(x,'dd',w)}
  fakt('Wersja',s.wersja?s.wersja+(s.stanWydania==='kandydat'?' · do odbioru':''):'brak plików programu')
  if(PRYWATNA()){
    fakt('Ostatnia dobra kopia',s.kopia?temu(s.kopia.czas)+', '+kiedy(s.kopia.czas)+' · '+(s.kopia.nosnik??'tylko ten komputer'):'jeszcze jej nie ma')
    fakt('Aktualizacja','tylko z pliku, bez internetu')
  }
}
function dzial(r,id,nazwa,rysuj,wczytaj){
  const d=el(r,'details','','dzial');d.dataset.dzial=id;d.open=otwarte.has(id);el(d,'summary',nazwa)
  const w=el(d,'div')
  d.ontoggle=async()=>{if(d.open===otwarte.has(id))return;if(d.open){otwarte.add(id);if(wczytaj){try{dodatki[id]=await wczytaj()}catch(e){wiadomosc={blad:true,tekst:e.message}}}rysujWszystko()}else otwarte.delete(id)}
  if(d.open)rysuj(w,dodatki[id])
}
const wczytajKopie=async()=>({kopie:await zrob('kopie'),nosniki:await zrob('nosniki')})
function kopie(r,d){
  const n=d?.nosniki??[],l=Array.isArray(d)?d:d?.kopie??[]
  el(r,'p','Kopia zawiera konta, treningi, plany, wiadomości, zgody i odznaki obu osób. Nie zawiera tras zachowanych w przeglądarce. Każdą kopię od razu czytamy jeszcze raz i porównujemy.','cichy')
  const a=el(r,'div','','akcje')
  const gotowe=(w,co)=>'Kopia gotowa i sprawdzona · '+kiedy(w.czas)+co
  guzik(a,'Zrób kopię na tym komputerze',async()=>{const w=await zrob('kopia');dodatki.kopie=await wczytajKopie();return gotowe(w,'. Chroni przed pomyłką, ale nie przed awarią dysku. Zrób też kopię na pendrivie.')})
  for(const x of n)guzik(a,'Zrób kopię · '+x.nazwa+' (wolne '+(x.wolneMB>2000?Math.round(x.wolneMB/1000)+' GB':x.wolneMB+' MB')+')',async()=>{const w=await zrob('kopia',{nosnik:x.sciezka});dodatki.kopie=await wczytajKopie();return gotowe(w,'. Wysuń nośnik bezpiecznie i trzymaj go w innym miejscu niż komputer.')})
  if(!n.length)el(r,'p','Nie widzę drugiego nośnika. Podłącz pendrive i wybierz „Odśwież listę”.','cichy')
  guzik(a,'Odśwież listę',async()=>{dodatki.kopie=await wczytajKopie()})
  if(!l.length)return el(r,'p','Nie ma jeszcze żadnej kopii.')
  for(const k of l){
    const w=el(r,'div','','wiersz');el(w,'span',kiedy(k.czas)+' · '+k.gdzie);const b=el(w,'div','','akcje')
    guzik(b,'Sprawdź',async()=>{const x=await zrob('sprawdzKopie',{id:k.id});return 'Ta kopia jest dobra: '+kiedy(x.czas)+', kont: '+x.osob+'.'})
    guzik(b,'Przywróć',async()=>{
      if(!await pytanie('Przywrócić dane z '+kiedy(k.czas)+'?',['Obecne dane nie znikną. Zostaną odłożone obok, na tym komputerze.','Treningi i wiadomości zapisane później wrócą same tylko wtedy, gdy ten komputer je pamięta.'],'Tak, przywróć'))return
      const w2=await zrob('przywroc',{id:k.id});dodatki.kopie=await wczytajKopie();return opisPrzywrocenia(w2)
    })
  }
}
const opisPrzywrocenia=w=>w.pewne?'Dane przywrócone z '+kiedy(w.kopiaZ)+'. Cofnięte później zgody i nowsze hasła zostały.':'Dane przywrócone z '+kiedy(w.kopiaZ)+'. Nie da się sprawdzić, czy to najnowsza kopia, dlatego zgody dla trenera są wyłączone'+(w.zgod?' ('+w.zgod+')':'')+'. Każdy udzieli ich od nowa w „Moje konto”. Przed pierwszym treningiem BiegaMy zapyta też, czy nic nie dolega.'
function aktualizacja(r){
  el(r,'p','Nową wersję najpierw sprawdzamy na kopii Waszych danych. Gdy coś pójdzie źle, zostaje obecna.')
  const l=el(r,'label','','cichy'),p=el(l,'input');p.type='file';p.accept='.zip';p.hidden=true
  const b=el(r,'button','Wczytaj aktualizację z pliku');b.type='button';b.disabled=zajete;b.onclick=()=>p.click()
  p.onchange=()=>{const f=p.files[0];if(f)void wykonaj(async()=>{const w=await wyslij('/aktualizacja',f);return 'Zainstalowano wersję '+w.numer+'. Poprzednia została i możesz do niej wrócić.'},'Instaluję aktualizację')}
  if(s.poprzednia){
    const nowsza=s.poprzednia.split('.').map(Number).reduce((w,x,i)=>w||x-Number(s.wersja.split('.')[i]),0)>0
    el(r,'p',nowsza?'Cofnięta wersja '+s.poprzednia+' nadal jest na dysku.':'Poprzednia wersja, '+s.poprzednia+', nadal jest na dysku.','cichy')
    guzik(r,nowsza?'Włącz ponownie '+s.poprzednia:'Cofnij aktualizację',async()=>{if(!await pytanie((nowsza?'Włączyć wersję ':'Wrócić do wersji ')+s.poprzednia+'?','Dane zostają. Najpierw robimy kopię i sprawdzamy, czy ta wersja je otwiera.',nowsza?'Tak, włącz':'Tak, wróć'))return;const w=await zrob('wroc',{numer:s.poprzednia});return 'Działa wersja '+w.numer+'.'})
  }
}
function laboratorium(r){
  el(r,'p','Dane zmyślone, w osobnym miejscu. Możesz klikać bez obaw: Waszych kont to nie dotyczy.')
  const a=el(r,'div','','akcje'),x=s.laboratorium
  guzik(a,x.stan==='dziala'?'Otwórz demonstrację':'Uruchom demonstrację',async()=>{await zrob('laboratorium',{mimo:true});return 'Demonstracja jest otwarta w przeglądarce.'})
  if(x.stan==='dziala')el(a,'span','działa','znak')
}
function archiwum(r){
  el(r,'p','Stare wersje zostają na dysku. Same z siebie nigdy się nie uruchamiają, a wycofanych nie da się włączyć na Waszych danych.','cichy')
  for(const w of s.wersje){
    const x=el(r,'div','','wiersz'),n=el(x,'span','Wersja '+w.numer+(w.data?' · '+w.data:''))
    el(n,'span',w.czynna?'używana':!w.wolno?'wycofana':w.stan==='kandydat'?'do odbioru':w.stan,'znak')
    if(!w.czynna&&w.wolno)guzik(x,'Włącz tę wersję',async()=>{if(!await pytanie('Włączyć wersję '+w.numer+'?','Najpierw robimy kopię i sprawdzamy, czy ta wersja otwiera obecne dane.','Tak, włącz'))return;await zrob('wroc',{numer:w.numer});return 'Działa wersja '+w.numer+'.'})
  }
}
function diagnostyka(r,d){
  const k=el(r,'div','','wiersz');el(k,'span','Wolna pamięć: '+s.pamiecMB+' MB · wolne miejsce na dysku: '+(s.dyskMB>2000?Math.round(s.dyskMB/1000)+' GB':s.dyskMB+' MB'))
  guzik(k,'Pobierz diagnostykę',async()=>{
    const t=await zrob('diagnostyka'),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(t,null,1)],{type:'application/json'}));a.download='BiegaMy-diagnostyka.json';a.click()
    return 'Plik jest w pobranych. Nie ma w nim imion, treningów, wiadomości ani haseł.'
  })
  if(s.zapasowyNumer){const z=el(r,'div','','wiersz');el(z,'span','BiegaMy działa w zapasowym miejscu.');guzik(z,'Wróć do zwykłego',async()=>{await zrob('zapasowyNumer',{tak:false});return 'Od następnego uruchomienia BiegaMy wróci do zwykłego miejsca.'})}
  const o=el(r,'div','','wiersz');el(o,'span','Nie pamiętam hasła i nie mam kodu')
  const b=el(o,'div','','akcje')
  for(const x of d??[])guzik(b,x.nazwa,async()=>{
    if(!await pytanie('Nowy kod dla konta '+x.nazwa+'?',['Kod zacznie działać dopiero za dobę. Jeżeli właściciel konta w tym czasie wejdzie swoim hasłem, kod przepadnie.','Właściciel zobaczy w historii konta, że kod wydano tutaj.'],'Wydaj kod'))return
    const w=await zrob('nowyKod',{id:x.id});okno.replaceChildren();el(okno,'h2','Kod dla konta '+x.nazwa);el(okno,'output',w.kod,'kod');el(okno,'p','Przepisz go teraz. Zacznie działać '+kiedy(w.od)+'. Użyjesz go na ekranie hasła: „Nie pamiętam hasła”.');const g=el(okno,'button','Kod jest zapisany');g.onclick=()=>okno.close();okno.showModal()
  })
  if(PRYWATNA()){const e=el(r,'div','','wiersz');el(e,'span',s.oszczednie?'Oszczędny start jest włączony: ikona otwiera od razu BiegaMy, w jednej karcie. Centrum otworzysz drugim kliknięciem ikony.':'Mało pamięci? Oszczędny start otwiera BiegaMy w jednej karcie, bez okna Centrum.');guzik(e,s.oszczednie?'Wyłącz oszczędny start':'Włącz oszczędny start',async()=>{await zrob('oszczednie',{tak:!s.oszczednie});return s.oszczednie?'Od następnego uruchomienia ikona znowu otwiera Centrum.':'Od następnego uruchomienia ikona otworzy od razu BiegaMy.'})}
  const z=el(r,'div','','wiersz');el(z,'span','Zamyka BiegaMy i Centrum, zwalnia pamięć.')
  guzik(z,'Zamknij wszystko',async()=>{await zrob('zamknij');znikl=true;document.body.replaceChildren();const m=el(document.body,'main');el(m,'h1','BiegaMy jest zamknięte');el(m,'p','To okno też możesz zamknąć. Otworzysz je znowu ikoną BiegaMy w folderze.')},'grozny')
}
function rysujWszystko(){
  if(!s||znikl)return
  const r=document.createDocumentFragment(),x=document.createElement('div');r.append(x)
  const fokus=document.activeElement?.closest?.('#glowne')?document.activeElement.textContent:null
  if(!s.wersja)el(x,'div','','blad').append(Object.assign(document.createElement('p'),{textContent:'Brakuje plików programu. Rozpakuj paczkę BiegaMy jeszcze raz. Dane są bezpieczne.'}))
  start(x)
  if(PRYWATNA()){
    if(s.przywrocono&&!s.przywrocono.pewne&&!wiadomosc){const u=el(x,'div','','uwaga');el(u,'p',opisPrzywrocenia(s.przywrocono));guzik(u,'Rozumiem',async()=>{await zrob('widzialem')})}
    if(s.prywatne.konta&&(!s.kopia||s.kopia.stara||!s.kopiaNaNosniku)&&!zajete){const u=el(x,'div','','uwaga');el(u,'p',!s.kopia?'Nie ma jeszcze żadnej kopii. Gdy dysk się zepsuje, dane przepadną.':s.kopia.stara?'Ostatnia kopia ma ponad tydzień.':'Kopia jest tylko na tym komputerze. Zrób drugą na pendrivie.');guzik(u,'Przejdź do kopii',async()=>{otwarte.add('kopie');dodatki.kopie=await wczytajKopie();setTimeout(()=>document.querySelector('[data-dzial=kopie]')?.scrollIntoView({block:'start'}))})}
    dzial(x,'kopie','Kopia i przywracanie',kopie,wczytajKopie)
    dzial(x,'aktualizacja','Aktualizacja',aktualizacja)
    dzial(x,'laboratorium','Laboratorium: dane przykładowe',laboratorium)
  }
  dzial(x,'archiwum','Archiwum wersji',archiwum)
  dzial(x,'diagnostyka','Diagnostyka techniczna',diagnostyka,()=>zrob('konta'))
  glowne.replaceChildren(r)
  if(fokus)[...glowne.querySelectorAll('button,summary')].find(b=>b.textContent===fokus)?.focus({preventScroll:true})
}
let odcisk=''
const rysuj=()=>{odcisk='';rysujWszystko()}
async function odswiez(){
  if(znikl)return
  try{s=await zrob('stan')}catch(e){if(e.powod==='nie-ma'&&!znikl){glowne.replaceChildren();const b=el(glowne,'div','','blad');b.setAttribute('role','alert');el(b,'p',e.message)};odcisk='';return}
  const o=JSON.stringify([s.prywatne,s.laboratorium,s.praca?.opis,s.wersja,s.kopia,s.kopiaNaNosniku,s.przywrocono,s.wersje,s.oszczednie,wiadomosc,zajete])
  if(o!==odcisk){odcisk=o;rysujWszystko()}
}
await odswiez()
setInterval(()=>{if(!okno.open)void odswiez()},3000)
