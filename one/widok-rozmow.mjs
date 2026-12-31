import {zmniejsz} from './heritage/aparat.mjs'
import {pusty} from './signature.mjs'
const klucz=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
const kiedy=t=>new Date(t).toLocaleString('pl-PL',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Warsaw'})
const src=jpeg=>'data:image/jpeg;base64,'+jpeg
const POWODY=[['spam','Spam'],['obraza','Obraźliwa treść'],['nieodpowiednie','Nieodpowiednia treść'],['prywatnosc','Narusza prywatność'],['inne','Inny powód']]
const ODMOWY={'415':'Tego pliku nie da się wysłać. Wybierz zdjęcie JPEG.','413':'Zdjęcie jest za duże.','429':'Osiągnięto dzienny limit. Spróbuj jutro.','423':'Ta wiadomość czeka na decyzję moderatora.','503':'Serwer jest zajęty zdjęciami. Spróbuj za chwilę.'}
async function zOdmowa(f){
  try{return await f()}catch(e){
    if(ODMOWY[e.message])return {odmowa:ODMOWY[e.message]}
    throw e
  }
}

// Zdjęcie w rozmowie. Miniatura od razu, całość po kliknięciu, a prawo do obejrzenia serwer sprawdza za każdym razem.
export async function pokazZdjecie(d,w,cel,{el,przycisk,api},dalej){
  if(!w.zdjecie)return
  if(w.zdjecie.usuniete){el(d,'p','Zdjęcie usunięte przez nadawcę.','sub');return}
  const zakres={id:w.zdjecie.id,...(cel?{cel}:{})},img=el(d,'img','','foto-hv')
  img.alt=w.wlasna?'Zdjęcie wysłane przez Ciebie':'Zdjęcie od rozmówcy'
  const pokaz=async mini=>{
    try{
      img.src=src((await api('zdjecieRozmowy',{...zakres,mini})).jpeg)
      img.classList.toggle('pelne',!mini)
    }catch(e){
      if(['401','409'].includes(e.message))throw e
      img.removeAttribute('src')
      img.alt='Zdjęcie niedostępne'
    }
  }
  await pokaz(true)
  const b=przycisk(d,'Powiększ zdjęcie',async()=>{
    await pokaz(img.classList.contains('pelne'))
    b.textContent=img.classList.contains('pelne')?'Pokaż miniaturę':'Powiększ zdjęcie'
  })
  if(w.wlasna)przycisk(d,'Usuń zdjęcie',async()=>{
    const r=await zOdmowa(()=>api('usunZdjecieRozmowy',zakres))
    if(r.odmowa)return r.odmowa
    await dalej()
    return 'Zdjęcie usunięte.'
  })
}
// Wybór zdjęcia do wysłania. Przeglądarka zmniejsza je na telefonie, więc oryginał nie wychodzi.
export function poleZdjecia(r,{el}){
  const plik=Object.assign(el(el(r,'label','Zdjęcie (opcjonalnie)'),'input'),{type:'file',accept:'image/*'}),info=el(r,'p','','sub'),img=el(r,'img','','foto-hv')
  img.hidden=true
  img.alt='Podgląd zdjęcia do wysłania'
  let jpeg=null,trwa=null
  plik.onchange=()=>{
    const f=plik.files[0]
    jpeg=null
    img.hidden=true
    info.textContent=f?'Przygotowuję zdjęcie…':''
    trwa=f&&zmniejsz(f).then(g=>{
      if(f!==plik.files[0])return
      jpeg=g.jpeg.slice('data:image/jpeg;base64,'.length)
      img.src=g.jpeg
      img.hidden=false
      info.textContent='Bez danych o miejscu i aparacie · '+g.szerokosc+' × '+g.wysokosc
    },e=>{if(f===plik.files[0])info.textContent=e.powod??'Nie udało się przygotować zdjęcia.'})
  }
  return {wybrane:()=>!!plik.files[0],jpeg:async()=>{await trwa;return jpeg}}
}
// Pole wiadomości wspólne dla obu rodzajów rozmów. adres: {do} zawodnika, {cel} dla trenera albo nic, gdy zawodnik pisze do trenera.
export function wyslijZeZdjeciem(r,adres,pole,{el,api}){
  const foto=poleZdjecia(r,{el})
  let podpis,token
  return {foto,async wyslij(typTekstu){
    const tekst=pole.value.trim(),jpeg=foto.wybrane()?await foto.jpeg():null
    if(foto.wybrane()&&!jpeg)return {odmowa:'Wybierz inne zdjęcie albo wyczyść pole zdjęcia.'}
    if(!tekst&&!jpeg)return {odmowa:'Wpisz wiadomość albo wybierz zdjęcie.'}
    const p=JSON.stringify([tekst,jpeg])
    if(p!==podpis){podpis=p;token=klucz()}
    return zOdmowa(()=>jpeg?api('wyslijZdjecie',{...adres,klucz:token,tekst,jpeg}):api(typTekstu,{...adres,klucz:token,tekst}))
  }}
}

const dzienWiadomosci=d=>new Date(d+'T12:00Z').toLocaleDateString('pl-PL',{day:'numeric',month:'long',timeZone:'UTC'})
const skrot=o=>!o.ostatnia?'Bez wiadomości':(o.ostatnia.wlasna?'Ty: ':'')+(o.ostatnia.tekst||'Wiadomość usunięta')
export function listaZawodnikow(root,dane,{el,przycisk},otworz){
  const s=el(root,'section')
  s.dataset.rozmowy='zawodnicy'
  el(s,'h2','Zawodnicy')
  if(!dane.zawodnicy.length)el(s,'p','Pisać możesz ze znajomymi. Zaprosisz ich w „Profil”, w części „Osoby w organizacji”.')
  for(const o of dane.zawodnicy){
    const a=el(s,'div','','wiersz sig-wiersz'),opis=el(a,'div')
    el(opis,'strong',o.nazwa+(o.nowe?' · nowe: '+o.nowe:''))
    el(opis,'p',skrot(o),'sub')
    przycisk(a,'Rozmowa · '+o.nazwa,()=>otworz({z:o.id}))
  }
}
export async function widokRozmowy({z,przed},{root,el,przycisk,lista,api,sygnal},otworz){
  const zakres={z,...(przed?{przed}:{})}
  let w
  try{w=await api('rozmowa',zakres)}catch(e){
    if(e.message!=='403')throw e
    el(root,'p','Ta rozmowa jest zamknięta. Pisać możecie tylko jako znajomi, którzy widzą swoje profile.','uwaga')
    przycisk(root,'Wszystkie rozmowy',()=>otworz(null))
    return
  }
  przycisk(root,'Wszystkie rozmowy',()=>otworz(null))
  el(root,'h2',w.nazwa)
  el(root,'p','Rozmowę widzicie tylko Wy. Zgłoszoną wiadomość zobaczy moderator.','sub')
  const r=el(root,'div','','wiersz'),pole=el(el(r,'label','Wiadomość (do 1000 znaków)'),'textarea')
  pole.maxLength=1000
  pole.rows=3
  const nadaj=wyslijZeZdjeciem(r,{do:z},pole,{el,api})
  przycisk(r,'Wyślij',async()=>{
    const o=await nadaj.wyslij('napisz')
    if(o.odmowa)return o.odmowa
    await otworz({z})
    return 'Wiadomość wysłana.'
  },'glowny')
  const miejsce=el(root,'section')
  miejsce.dataset.rozmowa=z
  async function rysuj(w){
    miejsce.replaceChildren()
    if(!w.wiadomosci.length)el(miejsce,'p','W tej rozmowie nie ma jeszcze wiadomości.')
    for(const m of w.wiadomosci){
      const d=el(miejsce,'section','','uwaga')
      el(d,'small',kiedy(m.czas)+' · '+(m.wlasna?'Ty · '+(m.przeczytana?'przeczytana':'nieprzeczytana'):w.nazwa+(m.nowa?' · nowa':'')))
      if(m.stan!=='jest'){el(d,'p',m.stan==='wycofana'?'Wiadomość wycofana.':'Wiadomość ukryta przez moderatora.','sub');continue}
      el(d,'p',m.tekst,'wiadomosc-tekst')
      await pokazZdjecie(d,m,null,{el,przycisk,api},()=>otworz({z,przed}))
      if(m.wlasna)przycisk(d,'Wycofaj wiadomość',async()=>{
        const o=await zOdmowa(()=>api('wycofajWiadomosc',{z,nr:m.nr}))
        if(o.odmowa)return o.odmowa
        await otworz({z,przed})
        return 'Wiadomość wycofana u Was obojga.'
      })
      else if(m.zgloszona)el(d,'small','Zgłoszona do moderatora')
      else{
        const f=el(d,'details')
        el(f,'summary','Zgłoś wiadomość')
        const powod=lista(f,'Powód',POWODY)
        przycisk(f,'Wyślij zgłoszenie',async()=>{
          await api('zglosWiadomosc',{z,nr:m.nr,powod:powod.value})
          await otworz({z,przed})
          return 'Zgłoszono do moderatora.'
        })
      }
    }
  }
  await rysuj(w)
  const odczytaj=async w=>{
    const nowa=w.wiadomosci.find(m=>m.nowa)
    if(nowa)await api('odczytRozmowy',{z,nr:nowa.nr})
  }
  await odczytaj(w)
  if(przed)przycisk(root,'Najnowsze wiadomości',()=>otworz({z}))
  if(w.przed)przycisk(root,'Starsze wiadomości',()=>otworz({z,przed:w.przed}))
  // Nowe wiadomości przychodzą same, gdy rozmowa jest na ekranie. Pisany tekst i otwarte pola zostają.
  if(przed)return
  const obraz=w=>JSON.stringify(w.wiadomosci.map(({nr,stan,przeczytana,wlasna,zdjecie,zgloszona})=>[nr,stan,wlasna&&przeczytana,zdjecie,zgloszona]))
  let ostatni=obraz(w)
  const aktywny=()=>miejsce.isConnected&&!sygnal?.aborted
  const sprawdz=async()=>{
    if(!aktywny())return
    if(!document.hidden&&!miejsce.contains(document.activeElement))try{
      const teraz=await api('rozmowa',{z})
      if(aktywny()&&obraz(teraz)!==ostatni){ostatni=obraz(teraz);await rysuj(teraz);await odczytaj(teraz)}
    }catch(e){if(['401','403'].includes(e.message)){miejsce.replaceChildren();el(miejsce,'p','Rozmowa jest już niedostępna. Odśwież widok.');return}}
    if(aktywny())setTimeout(sprawdz,5000)
  }
  setTimeout(sprawdz,5000)
}

// Lista rozmów trenera: najpierw te, które czekają na odpowiedź.
export async function widokRozmowTrenera({root,el,przycisk,api},otworz){
  const {podopieczni}=await api('rozmowy',{})
  if(!podopieczni.length)el(root,'p','Nie masz jeszcze podopiecznych ze zgodą na plan i treningi.')
  if(podopieczni.length>1)await doWielu(root,podopieczni,{el,przycisk,api},()=>otworz('Rozmowy',null))
  const wiersze=[]
  if(podopieczni.length>5){
    const s=Object.assign(el(el(root,'label','Szukaj osoby'),'input'),{type:'search',maxLength:60}),nic=el(root,'p','Nikt nie pasuje do tego wyboru.')
    nic.hidden=true
    s.oninput=()=>{
      for(const [w,o] of wiersze)w.hidden=!o.nazwa.toLocaleLowerCase('pl').includes(s.value.trim().toLocaleLowerCase('pl'))
      nic.hidden=wiersze.some(([w])=>!w.hidden)
    }
  }
  for(const o of podopieczni){
    const a=el(root,'div','','wiersz sig-wiersz'),opis=el(a,'div')
    opis.dataset.rozmowca=o.nazwa
    wiersze.push([a,o])
    el(opis,'strong',o.nazwa+(o.nowe?' · nowe: '+o.nowe:''))
    el(opis,'p',skrot(o)+(o.ostatnia?' · '+dzienWiadomosci(o.ostatnia.dzien):''),'sub')
    przycisk(a,'Rozmowa · '+o.nazwa,()=>otworz('Wiadomości',o.id))
  }
  await ustawienia(root,{el,przycisk,api},()=>otworz('Rozmowy',null))
}

// Ta sama wiadomość do kilku osób. Każda dostaje ją we własnej rozmowie z trenerem i nie widzi, kto jeszcze ją dostał.
async function doWielu(root,osoby,{el,przycisk,api},dalej){
  const d=el(root,'details','','reczny'),numery=new Map
  d.dataset.blok='do-wielu'
  el(d,'summary','Napisz do kilku osób')
  const {grupy,wszyscy}=await api('panelTrenera',{lista:true}),wGrupie=new Map(wszyscy.map(o=>[o.id,o.grupy])),pola=osoby.map(o=>[o,Object.assign(el(el(d,'label',o.nazwa),'input'),{type:'checkbox'})]),r=el(d,'div','','wiersz')
  const szybko=(nazwa,kto)=>{const b=el(r,'button',nazwa);b.type='button';b.onclick=()=>{const l=pola.filter(([o])=>kto(o)),pelne=l.every(([,p])=>p.checked);for(const [,p] of l)p.checked=!pelne}}
  szybko('Wszyscy',()=>true)
  for(const g of grupy)szybko(g,o=>wGrupie.get(o.id)?.includes(g))
  const pole=el(el(d,'label','Treść dla wybranych osób (do 1000 znaków)'),'textarea')
  Object.assign(pole,{maxLength:1000,rows:3})
  let tresc
  przycisk(d,'Wyślij do wybranych',async()=>{
    const tekst=pole.value.trim(),l=pola.filter(([,p])=>p.checked).map(([o])=>o),nie=[]
    if(!l.length||!tekst)return 'Wybierz osoby i wpisz wiadomość.'
    // Numer należy do osoby i treści, więc ponowienie po utracie sieci nie wyśle nikomu drugi raz.
    if(tresc!==tekst){tresc=tekst;numery.clear()}
    for(const o of l){
      if(!numery.has(o.id))numery.set(o.id,klucz())
      try{await api('wiadomosc',{cel:o.id,tekst,klucz:numery.get(o.id)})}catch(e){if(!['403','409','429'].includes(e.message))throw e;nie.push(o.nazwa)}
    }
    if(nie.length)return 'Wysłano · '+(l.length-nie.length)+'. Nie wysłano, bo zmieniła się zgoda albo minął limit · '+nie.join(', ')+'.'
    await dalej()
    return 'Wysłano · '+l.length+'.'
  },'glowny')
}

async function ustawienia(root,{el,przycisk,api},dalej){
  const u=await api('ustawieniaPowiadomien',{}),d=el(root,'details'),pola=[]
  el(d,'summary','Ustawienia powiadomień')
  el(d,'p','Wyciszenie usuwa licznik. Wiadomości i zdarzenia zostają na swoim miejscu, a druga strona o tym nie wie.','sub')
  for(const k of u.kategorie){
    const p=el(el(d,'label',k.nazwa+(k.stala?' · zawsze włączone':'')),'input')
    p.type='checkbox'
    p.checked=!u.wyciszone.includes(k.id)
    p.disabled=k.stala
    pola.push([k.id,p])
  }
  przycisk(d,'Zapisz ustawienia',async()=>{
    try{await api('ustawieniaPowiadomien',{wersja:u.wersja,wyciszone:pola.filter(([,p])=>!p.checked).map(([id])=>id)})}
    catch(e){
      if(e.message!=='409')throw e
      await dalej()
      return 'Ustawienia zmieniły się na innym urządzeniu. Sprawdź je i zapisz jeszcze raz.'
    }
    await dalej()
    return 'Zapisano ustawienia.'
  },'glowny')
  if(document.documentElement.hasAttribute('data-beta')){
    const c=(await api('teczka',{rodzaj:'cisza'})).wpisy[0],pole=(n,v)=>Object.assign(el(el(d,'label',n),'input'),{type:'time',required:true,value:v})
    el(d,'h3','Godziny ciszy')
    const od=pole('Cisza od',c?.od??'22:00'),koniec=pole('Cisza do',c?.do??'07:00')
    el(d,'p',(c?'Włączone. ':'Wyłączone. ')+'W tych godzinach telefon milczy. Nowości czekają w One, a sprawy konta i bezpieczeństwa przychodzą zawsze.','sub')
    const zapisz=async dane=>{try{await api('zapiszTeczke',{rodzaj:'cisza',id:'doba',wersja:c?.wersja??0,dane})}catch(e){if(e.message!=='409')throw e}await dalej();return dane?'Zapisano godziny ciszy.':'Wyłączono godziny ciszy.'}
    przycisk(d,'Zapisz godziny ciszy',()=>od.reportValidity()&&koniec.reportValidity()&&od.value!==koniec.value?zapisz({od:od.value,do:koniec.value}):'Podaj dwie różne godziny.')
    if(c)przycisk(d,'Wyłącz godziny ciszy',()=>zapisz(null))
  }
  const t=await api('telefon',{})
  el(d,'h3','Powiadomienia na telefon')
  if(!t.dostepne){el(d,'p','Nie są jeszcze dostępne. Nowości zobaczysz po otwarciu One.');return u}
  el(d,'p','Na ekranie blokady pojawi się tylko rodzaj nowości, bez nazwiska i bez treści.')
  for(const x of t.urzadzenia)przycisk(d,'Wyłącz na telefonie dodanym '+kiedy(x.od),async()=>{await api('usunTelefon',{id:x.id});await dalej();return 'Wyłączono.'})
  przycisk(d,'Włącz na tym telefonie',async()=>{
    const o=await wlaczTelefon(t.klucz,api)
    if(o.odmowa)return o.odmowa
    await dalej()
    return 'Włączono powiadomienia na tym telefonie.'
  })
  return u
}
// Przeglądarka pyta o zgodę sama. Bez niej niczego nie wysyłamy na serwer.
// Tam, gdzie One jest aplikacją na telefon, powiadomienia obsługuje jej pracownik: jeden adres może mieć tylko jednego (convergence/PWA.md).
const PRACOWNIK=globalThis.document?.querySelector('meta[name="one-wydanie"]')?'/one-sw.js':'/powiadomienia-sw.js'
export async function wlaczTelefon(kluczSerwera,api,{nawigator=navigator,powiadomienia=globalThis.Notification,pracownik=PRACOWNIK}={}){
  if(!nawigator.serviceWorker||!powiadomienia)return {odmowa:'Ta przeglądarka nie obsługuje powiadomień. Na iPhonie dodaj One do ekranu początkowego.'}
  if(await powiadomienia.requestPermission()!=='granted')return {odmowa:'Przeglądarka nie pozwoliła na powiadomienia. Zmienisz to w jej ustawieniach.'}
  const r=await nawigator.serviceWorker.register(pracownik),b=atob(kluczSerwera.replaceAll('-','+').replaceAll('_','/'))
  const s=(await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(b,c=>c.charCodeAt(0))})).toJSON()
  return api('dodajTelefon',{adres:s.endpoint,p256dh:s.keys.p256dh,auth:s.keys.auth})
}

// Centrum powiadomień zawodnika: wszystko, co nowe, w jednym miejscu, z przejściem tam, gdzie się to załatwia.
// Zdarzenia tego samego rodzaju stoją w jednym wierszu. Kto wraca po tygodniu, nie przewija czterdziestu razy tego samego zdania.
export const WIELE={'Zdobyta odznaka':'Zdobyte odznaki','Komentarz':'Komentarze','Przyjęte zaproszenie':'Przyjęte zaproszenia','Zaproszenie do znajomych':'Zaproszenia do znajomych','Nowy obserwujący':'Nowi obserwujący','Osiągnięty cel':'Osiągnięte cele','Ukończone wyzwanie':'Ukończone wyzwania','Zaproszenie do pojedynku':'Zaproszenia do pojedynku','Rozstrzygnięcie pojedynku':'Rozstrzygnięte pojedynki'}
export function noweZdarzenia(p,zdarzenia,{el,przycisk,przeczytaj,dalej,odznaki}){
  for(const [typ,l] of Object.entries(Object.groupBy(zdarzenia.filter(z=>z.nowa),z=>z.typ))){
    const a=el(p,'div','','wiersz sig-wiersz'),ost=l.map(z=>z.czas).filter(Boolean).sort().at(-1)
    el(a,'p',(l.length>1?(WIELE[typ]??typ)+' · '+l.length:typ)+(ost?' · '+kiedy(ost):''))
    const odzyskane=l.flatMap(z=>z.odznaki??[])
    if(odzyskane.length){
      const d=el(a,'details')
      el(d,'summary','Odznaki z dawnych treningów · '+odzyskane.length)
      const ul=el(d,'ul')
      for(const o of odzyskane)el(ul,'li',o.nazwa+' · '+o.dzien.split('-').reverse().join('.'))
    }
    if((typ==='Zdobyta odznaka'||odzyskane.length)&&odznaki)przycisk(a,'Zobacz odznaki',odznaki)
    przycisk(a,'Przeczytano · '+typ,async()=>{for(const z of l)await przeczytaj(z.nr);await dalej()})
  }
}
export async function widokPowiadomien(n,otworz,dalej){
  const {root,el,przycisk,api}=n,info=await api('powiadomienia'),{zdarzenia,wstrzymane}=await api('zdarzenia',{}),nowe=zdarzenia.filter(z=>z.nowa)
  if(wstrzymane)el(root,'p','Zdarzenia oczekują na decyzję o imporcie.','uwaga')
  const s=el(root,'section')
  s.dataset.centrum='nowe'
  el(s,'h2','Co nowego?')
  const wpisy=[[info.nowe,'Wiadomości od trenera','Wiadomości'],[info.znajomi,'Wiadomości od zawodników','Wiadomości'],[info.odpowiedzi,'Odpowiedzi trenera na oceny biegów','Wiadomości'],
    [info.podTreningami,'Odpowiedzi trenera pod treningami','Dziennik treningów'],[info.biegi?.nieprzeczytane,'Zmiany w planie od trenera','Historia']].filter(w=>w[0])
  for(const [ile,nazwa,ekran] of wpisy){
    const a=el(s,'div','','wiersz sig-wiersz')
    el(a,'p',nazwa+' · '+ile)
    przycisk(a,'Otwórz · '+nazwa,()=>otworz(ekran))
  }
  // Projekcja pierwszej strony tablicy, bez drugiej skrzynki ani flag przeczytania.
  let saReakcje=false
  if(n.reakcje){
    let strona
    try{strona=await api('heritage',{typ:'strona',lista:'wpisy',szukaj:'',po:null})}
    catch(e){
      if(['401','403'].includes(e.message))throw e
      el(s,'p','Nie udało się sprawdzić reakcji. Odśwież widok lub zajrzyj do społeczności.')
    }
    const moje=strona?.wpisy.filter(w=>w.autor===strona.kto&&!w.ukryty&&w.brawa>0)??[]
    if(moje.length){
      saReakcje=true
      el(s,'h3','Brawa pod Twoimi wpisami z pierwszej strony tablicy')
      for(const w of moje){
        const r=el(s,'div','','wiersz')
        el(r,'p',w.tresc.slice(0,90)+' · Brawa · '+w.brawa)
        przycisk(r,'Otwórz wpis',()=>otworz('Społeczność',w.id))
      }
    }
  }
  if(root.pf){
    const cele={'Zaproszenie do znajomych':'Profil','Przyjęte zaproszenie':'Profil','Nowy obserwujący':'Profil','Zaproszenie do pojedynku':'Pojedynki','Rozstrzygnięcie pojedynku':'Pojedynki','Osiągnięty cel':'Cele','Ukończone wyzwanie':'Wyzwania'}
    for(const cel of new Set(nowe.map(z=>cele[z.typ]).filter(Boolean)))przycisk(s,cel==='Profil'?'Zobacz znajomych':'Zobacz · '+cel,()=>otworz(cel))
    const komentarze=[...new Set(nowe.filter(z=>z.typ==='Komentarz'&&z.wpis).map(z=>z.wpis))]
    for(const [i,id] of komentarze.entries())przycisk(s,'Wpis z komentarzem'+(komentarze.length>1?' · '+(i+1):''),()=>otworz('Społeczność',id))
  }
  noweZdarzenia(s,nowe,{el,przycisk,przeczytaj:nr=>api('zdarzenia',{nr}),dalej,odznaki:()=>otworz('Odznaki')})
  if(nowe.length>1)przycisk(s,'Oznacz zdarzenia jako przeczytane · '+nowe.length,async()=>{
    for(const z of nowe)await api('zdarzenia',{nr:z.nr})
    await dalej()
    return 'Oznaczono jako przeczytane.'
  })
  if(!saReakcje&&!wpisy.length&&!nowe.length)pusty(s,{znak:'wiadomosc',tytul:'Nie ma nic nowego.'})
  const stare=zdarzenia.filter(z=>!z.nowa)
  if(stare.length){
    const d=el(root,'details')
    el(d,'summary','Wcześniejsze zdarzenia · '+stare.length)
    for(const z of stare.slice(0,50)){
      const w=el(d,'p',z.typ+(z.czas?' · '+kiedy(z.czas):''))
      if(root.pf&&z.typ==='Komentarz'&&z.wpis)przycisk(w,'Otwórz wpis',()=>otworz('Społeczność',z.wpis))
    }
  }
  await ustawienia(root,n,dalej)
}

// Zgłoszone wiadomości w ekranie „Moderacja”.
export async function zgloszoneWiadomosci({root,el,przycisk,api},dalej){
  let dane
  try{dane=await api('zgloszoneWiadomosci',{})}catch(e){if(e.message==='403')return;throw e}
  const s=el(root,'section')
  s.dataset.zgloszone='wiadomosci'
  el(s,'h2','Zgłoszone wiadomości')
  if(!dane.lista.length)el(s,'p','Brak zgłoszonych wiadomości.')
  for(const z of dane.lista){
    const a=el(s,'article')
    if(z.wylaczony){el(a,'p','Ta sprawa dotyczy Twojej rozmowy. Rozstrzygnie ją inny moderator.');continue}
    el(a,'small',kiedy(z.czas)+' · '+(POWODY.find(p=>p[0]===z.powod)?.[1]??z.powod))
    el(a,'p',z.tekst,'wiadomosc-tekst')
    if(z.zdjecie){
      const b=przycisk(a,'Pokaż zgłoszone zdjęcie',async()=>{
        const img=el(a,'img','','foto-hv')
        img.alt='Zgłoszone zdjęcie'
        img.src=src((await api('zdjecieZgloszone',{nr:z.nr})).jpeg)
        b.remove()
      })
    }
    const powod=el(el(a,'label','Uzasadnienie decyzji'),'input')
    powod.maxLength=280
    for(const ukryj of [true,false])przycisk(a,ukryj?'Ukryj wiadomość':'Zostaw wiadomość',async()=>{
      if(!powod.value.trim()){powod.focus();return 'Podaj uzasadnienie decyzji.'}
      await api('rozstrzygnijZgloszenie',{nr:z.nr,ukryj,powod:powod.value.trim()})
      await dalej()
      return 'Zapisano decyzję.'
    })
  }
}
