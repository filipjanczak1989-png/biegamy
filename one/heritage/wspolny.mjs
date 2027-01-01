import {zapytaj} from '../pytanie.mjs'
import {odczytajGablote} from '../miasto/gablota.mjs'
import {ikona} from '../miasto/medal.mjs'
import {mobilnosc,dobro,zgodne,rejestr,czasStartu,pasuje} from './ciaglosc.mjs'
import {galeria} from './galeria.mjs'
import {zmniejsz} from './aparat.mjs'
import {pusty} from '../signature.mjs'
import {wizytowka,kartyCelow} from '../widok-osoby.mjs'

// Elementy i obsługa błędów pochodzą z bieżącego widoku One.
const kmy=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km'
const dzienWpisu=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}),dzienPelny=new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',weekday:'long',day:'numeric',month:'long'})
// Przy wpisie znajomego stoi sam dzień publikacji. Godziny nie pokazujemy.
const dzienSlowem=ms=>{const d=dzienWpisu.format(ms);return d===dzienWpisu.format(Date.now())?'dziś':d===dzienWpisu.format(Date.now()-86400000)?'wczoraj':dzienPelny.format(ms)}
const dataPl=d=>new Date(d+'T12:00:00Z').toLocaleDateString('pl-PL',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})
const WIDOCZNOSC=[['prywatny','Tylko ja'],['znajomi','Znajomi'],['publiczny','Moja organizacja']]
const zegar=s=>(s>=3600?Math.floor(s/3600)+':'+String(Math.floor(s%3600/60)).padStart(2,'0'):Math.floor(s/60))+':'+String(s%60).padStart(2,'0')
// Ulica liczona z dzienników (ulica-one.mjs): scena, suma, własny wkład i zgoda. Kto nie dołączył, widzi sumę, ale niczego do niej nie dokłada.
async function zywaUlica(m,{root,el,przycisk,api,dalej}){
  const u=m.udzial,km=(x,n=1)=>(x/1000).toLocaleString('pl-PL',{maximumFractionDigits:n})+' km',dzien=d=>new Date(d+'T12:00Z').toLocaleDateString('pl-PL',{day:'numeric',month:'long',timeZone:'UTC'})
  const {scenaUlicy,MIEJSCA}=await import('./ulica-scena.mjs'),s=el(root,'section','','um')
  s.dataset.ulica=u.id
  const g=el(s,'div','','um-naglowek')
  el(g,'h2',u.nazwa)
  el(g,'span','Dane przykładowe · od '+dzien(u.od)+' do '+dzien(u.do),'um-znak')
  if(m.ulica&&m.ulica.metry!==null){
    const {metry,celM,procent}=m.ulica,n=scenaUlicy(s,{nazwa:u.nazwa,metry,celM},{el}),l=el(s,'div','','um-liczby'),razem=el(l,'div')
    el(razem,'strong',km(metry))
    el(razem,'span','z '+km(celM,0)+' · '+Math.floor(procent)+'%')
    const kto=el(l,'div')
    el(kto,'strong',String(u.osob))
    el(kto,'span',u.osob===1?'osoba biegnie':u.osob%10>1&&u.osob%10<5&&(u.osob%100<12||u.osob%100>14)?'osoby biegną':'osób biegnie')
    const dalejMiejsce=el(l,'div')
    el(dalejMiejsce,'strong',n<MIEJSCA.length?km(celM*(n+1)/MIEJSCA.length-metry):'Gotowe')
    el(dalejMiejsce,'span',n<MIEJSCA.length?'do następnego: '+MIEJSCA[n].nazwa:'wszystkie '+MIEJSCA.length+' miejsc stoi')
    if(m.wklad){
      const moj=el(l,'div','','um-moje')
      el(moj,'strong',km(m.wklad.metry))
      el(moj,'span','Twój wkład · '+m.wklad.pozycje.length+(m.wklad.pozycje.length===1?' bieg':m.wklad.pozycje.length%10>1&&m.wklad.pozycje.length%10<5&&(m.wklad.pozycje.length%100<12||m.wklad.pozycje.length%100>14)?' biegi':' biegów'))
    }
    const pasek=el(s,'progress')
    pasek.max=celM
    pasek.value=metry
    pasek.setAttribute('aria-label','Postęp ulicy '+u.nazwa)
  }else el(s,'p',u.otwarta?'Sumę zobaczysz, gdy pobiegną co najmniej '+u.najmniej+' osoby. Dziś jest ich '+u.osob+'.':'Ta ulica nie zbiera teraz kilometrów.')
  if(m.wklad?.pozycje.length){
    const moje=el(s,'details')
    el(moje,'summary','Twoje biegi dla tej ulicy')
    for(const w of m.wklad.pozycje.slice(-12).reverse())el(moje,'p',dzien(w.dzien)+' · '+km(w.metry,2)+(w.metry<w.brutto?' z '+km(w.brutto,2)+', bo dziennie liczy się najwyżej '+km(u.limitM,0):''))
  }
  const doc=el(s,'div','','um-udzial')
  if(u.uczestnicze){
    el(doc,'p','Biegniesz dla tej ulicy. Każdy bieg z Twojego dziennika dokłada się sam. World się nie liczy, bo to gra.')
    przycisk(doc,'Wycofaj mój udział',async()=>{await api('udzialUlica',{id:u.id,op:'wyjdz'});await dalej();return 'Twoje kilometry wyszły z sumy.'})
  }else if(u.otwarta){
    const z=el(doc,'label','','um-zgoda'),pole=el(z,'input')
    pole.type='checkbox'
    el(z,'span',u.tekst)
    const b=przycisk(doc,'Biegnę dla tej ulicy',async()=>{await api('udzialUlica',{id:u.id,op:'dolacz',zgoda:pole.checked});await dalej();return 'Dołączasz. Twoje kilometry są już w sumie.'},'glowny')
    b.disabled=true
    pole.onchange=()=>{b.disabled=!pole.checked}
  }
}
export async function wspolny(typ,{tablica,wpis:szukany,root,el,przycisk,lista,api,dalej,otworz,przed,dni,odznaki,wykonaj,idz}){
  async function starsze(f){
    try{return await f()}catch(e){
      if(e.message!=='410')throw e
      el(root,'p','Archiwum jest niedostępne. Twoja historia pozostaje zapisana.','uwaga')
    }
  }
  const czytaj=typ=>api('heritage',{typ})
  // pola: bez dobrej wartości przeglądarka pokazuje, które pole poprawić, a żądanie nie wychodzi.
  function akcja(p,nazwa,typ,id,dane=()=>({}),pola=[]){
    const klucz=crypto.randomUUID()
    for(const a of pola)a.required=true
    return przycisk(p,nazwa,async()=>{
      if(!pola.every(a=>a.reportValidity()))return 'Uzupełnij zaznaczone pole.'
      const ostrzezenia={usun:'Usunąć ten wpis?',usunKomentarz:'Usunąć ten komentarz?',blok:'Zablokować tę osobę?',rozlacz:nazwa+'?',cofnij:'Cofnąć publikację tego wpisu?'}
      if(typ==='poprawWynik'&&!await zapytaj('Zastąpić widoczny wynik nowym? Odbiorcy i zakres danych pozostaną bez zmian.'))return
      if(root.pf&&ostrzezenia[typ]&&!await zapytaj(ostrzezenia[typ]))return
      await api('heritage',{typ,klucz,...(id?{id}:{}),...dane()})
      if(root.pf&&['reakcja','komentarz','usunKomentarz','edytuj','cofnij','poprawWynik','zostawWynik'].includes(typ))root.pf.wpis=id
      await dalej()
      if(root.pf&&id){
        const karta=[...root.querySelectorAll('.pf-post')].find(x=>x.wpis===id)
        if(karta)root.pf.fokus=karta
      }
      if(root.pf)return ({komentarz:'Dodano komentarz.',profil:'Zapisano profil.',zapros:'Wysłano zaproszenie.',akceptuj:'Przyjęto zaproszenie.',post:'Dodano wpis.'})[typ]
    })
  }
  function pole(p,nazwa,v=''){
    const a=el(el(p,'label',nazwa),'input')
    a.value=v
    return a
  }
  function obraz(a,tekst){
    const img=el(a,'img','','foto-hv')
    img.alt=tekst
    return img
  }
  const src=jpeg=>'data:image/jpeg;base64,'+jpeg
  function miniatura(a,o){
    if(!o?.awatar)return
    const img=obraz(a,'Awatar · '+o.nazwa)
    img.className='awatar-hv'
    img.src=src(o.awatar)
  }
  async function zdjecie(a,w,moje){
    const profil=w.id==='@awatar'
    const id=w.id
    if(w.zdjecie){
      const img=obraz(a,(profil?'Awatar · ':'Zdjęcie do wpisu · ')+w.nazwa)
      if(w.zdjecie==='oczekuje')el(a,'small','Tylko dla Ciebie · trwa moderacja zdjęcia')
      const pokaz=async mini=>{
        try{
          const r=await api('heritage',{typ:'pokazFoto',id,mini})
          img.src=src(r.jpeg)
          img.classList.toggle('pelne',!mini)
        }catch(e){
          img.removeAttribute('src')
          img.alt='Zdjęcie niedostępne'
          if(['401','403'].includes(e.message))throw e
        }
      }
      await pokaz(true)
      const b=przycisk(a,(profil?'Powiększ awatar':'Powiększ zdjęcie'),async()=>{
        await pokaz(img.classList.contains('pelne'))
        b.textContent=img.classList.contains('pelne')?'Pokaż miniaturę':(profil?'Powiększ awatar':'Powiększ zdjęcie')
      })
      if(moje)przycisk(a,(profil?'Usuń awatar':'Usuń zdjęcie'),async()=>{
        if(root.pf&&!await zapytaj(profil?'Usunąć awatar?':'Usunąć zdjęcie z wpisu?'))return
        await api('heritage',{typ:'usunFoto',id,foto:w.fotoId})
        await dalej()
      })
    }else if(moje&&w.rodzaj==='tekst'&&!w.ukryty&&stan.mozePisac){
      const d=el(a,'details')
      el(d,'summary',(profil?'Dodaj awatar':'Dodaj zdjęcie'))
      el(d,'p',profil?'Po ocenie moderatora miniatura będzie widoczna dla osób, które widzą Twój profil. Przed wysłaniem usuwamy metadane.':'Zdjęcie zmniejszy się na tym urządzeniu. Oryginał i zapisane w nim miejsce wykonania nie są wysyłane. Moderator zobaczy miniaturę. Po akceptacji zdjęcie zobaczą odbiorcy wpisu.')
      const plik=pole(d,(profil?'Wybierz awatar':'Wybierz zdjęcie'))
      plik.type='file'
      plik.accept='image/jpeg,image/png,image/webp'
      const img=obraz(d,'Podgląd przed wysłaniem')
      img.hidden=true
      const info=el(d,'p')
      info.setAttribute('role','status')
      let klucz
      const wyslij=przycisk(d,'Wyślij do moderacji',async()=>{
        try{
          await api('heritage',{typ:'dodajFoto',id,klucz,jpeg:img.src.split(',')[1]})
        }catch(e){
          if(['401','403'].includes(e.message))throw e
          info.textContent=e.message==='409'?'Wpis zmienił się. Odśwież widok.':
            e.message==='415'?'Plik nie jest poprawnym zdjęciem JPEG.':'Nie udało się wysłać zdjęcia. Spróbuj ponownie.'
          return
        }
        await dalej()
      })
      wyslij.disabled=true
      plik.onchange=async()=>{
        const f=plik.files[0]
        wyslij.disabled=true
        img.hidden=true
        img.removeAttribute('src')
        info.textContent=''
        if(!f)return
        klucz=crypto.randomUUID()
        info.textContent='Przygotowuję zdjęcie…'
        let gotowe,opis
        try{
          gotowe=await zmniejsz(f)
          opis='Tak będzie wyglądać po wysłaniu · '+gotowe.szerokosc+' × '+gotowe.wysokosc
        }catch(e){opis=e.powod??'Nie udało się przygotować zdjęcia.'}
        if(f!==plik.files[0])return
        info.textContent=opis
        if(!gotowe)return
        img.src=gotowe.jpeg
        img.hidden=false
        wyslij.disabled=false
      }
    }
  }
  if(typ==='Moderacja'){
    const po=Number.isSafeInteger(przed)?przed:0
    const {zdjecia,zgloszenia,odwolania=[]}=await api('heritage',{typ:'kolejka',po})
    if(odwolania.length)el(root,'h2','Odwołania dotyczące zdjęć')
    for(const d of odwolania){
      const a=el(root,'article')
      el(a,'p',d.powod||'Brak wcześniejszego uzasadnienia')
      el(a,'p',d.wniosek+' · Plik usunięty. Oceniasz uzasadnienie.')
      const p=pole(a,'Odpowiedź dla autora')
      p.maxLength=280
      for(const uznano of [true,false])przycisk(a,uznano?'Uwzględnij odwołanie':'Podtrzymaj decyzję',async()=>{
        if(!p.value.trim())return p.focus()
        await api('heritage',{typ:'rozpatrzFoto',id:d.id,uznano,powod:p.value})
        await dalej()
      })
    }
    el(root,'h2','Zdjęcia oczekujące')
    if(!zdjecia.length)el(root,'p','Brak zdjęć do oceny.')
    for(const z of zdjecia){
      const a=el(root,'article')
      if(z.awatar)el(a,'strong','Awatar profilu')
      obraz(a,'Miniatura do oceny').src=src(z.jpeg)
      const opis=pole(a,'Powód odrzucenia dla autora')
      opis.maxLength=280
      for(const tak of [true,false])przycisk(a,tak?'Zatwierdź zdjęcie':'Odrzuć zdjęcie',async()=>{
        if(!tak&&!opis.value.trim())return opis.focus()
        await api('heritage',{typ:'ocenFoto',id:z.id,tak,...(tak?{}:{powod:opis.value})})
        await dalej()
      })
    }
    el(root,'h2','Zgłoszenia')
    if(!zgloszenia.length)el(root,'p','Brak zgłoszeń na tej stronie.')
    for(const {id,komentarz,nr,wersja,tresc,powody,ukryty,wniosek,powod,wylaczony} of zgloszenia){
      const a=el(root,'article')
      el(a,'small',(komentarz?'Komentarz':'Wpis')+' · '+(ukryty?'ukryty':'widoczny')+' · decyzje '+nr)
      el(a,'h3',tresc)
      el(a,'p',powody)
      if(wniosek)el(a,'p','Odwołanie · '+wniosek+' · Pierwsza decyzja · '+powod)
      if(wylaczony){el(a,'p','Odwołanie wymaga innego moderatora.');continue}
      const opis=pole(a,'Uzasadnienie decyzji')
      opis.maxLength=280
      const b=przycisk(a,ukryty?'Przywróć treść':'Ukryj treść',async()=>{
        await api('heritage',{typ:'decyzja',id,komentarz,nr,wersja,ukryty:!ukryty,powod:opis.value})
        await otworz(0)
      })
      const przyciski=[b]
      if(wniosek)przyciski.push(przycisk(a,'Podtrzymaj decyzję',async()=>{
        await api('heritage',{typ:'decyzja',id,komentarz,nr,wersja,ukryty:true,powod:opis.value})
        await otworz(0)
      }))
      opis.oninput=()=>{for(const p of przyciski)p.disabled=!opis.value.trim()}
      opis.oninput()
    }
    if(po)przycisk(root,'Poprzednie zgłoszenia',()=>otworz(po-20))
    if(zgloszenia.length===20)przycisk(root,'Dalsze zgłoszenia',()=>otworz(po+20))
    return
  }
  if(typ==='Starty'){
    const r={...await czytaj('starty')}
    // W Becie własne starty i kalendarz stoją wyżej (widok-startow.mjs), także te z BiegaMy.run. Tu zostaje tylko to, co minęło, żeby jedne zawody
    // nie miały na ekranie dwóch różnych stanów.
    const beta=document.documentElement.hasAttribute('data-beta')
    if(beta){
      const dzis=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
      for(const n of ['starty','cele'])r[n]=(r[n]??[]).filter(w=>w.data<dzis)
      if(!r.dostepne||!r.starty.length&&!r.cele.length)return
    }
    el(root,'h2',beta?'Dawne zawody z BiegaMy.run':'Kalendarz zawodów')
    if(!beta)el(root,'p','Cel i zgłoszenie są osobnymi etapami. Wynik wymaga potwierdzenia.')
    if(!r.dostepne)return el(root,'p','Kalendarz zawodów nie jest jeszcze połączony z One. Plan treningów pozostaje w Moim tygodniu.','uwaga')
    if(!r.starty.length&&!r.cele.length)el(root,'p','Brak zatwierdzonych wydarzeń i celów.')
    if(r.cele.length)el(root,'h3','Cele bez powiązanego startu')
    for(const g of r.cele)el(root,'p',g.data+' · cel · '+g.nazwa)
    const szukaj=pole(root,'Nazwa zawodów lub data')
    szukaj.type='search'
    const filtr=lista(root,'Pokaż starty',[['all','Wszystkie'],['plan','Zaplanowane'],['zgloszenie','Zgłoszone'],['uczestnictwo','Uczestnictwo'],['rezygnacja','Rezygnacja'],['ukończenie','Ukończone'],['wynik','Z wynikiem'],['rekord','Rekordy życiowe'],['DNF','DNF'],['DNS','DNS']])
    const liczba=el(root,'p')
    liczba.setAttribute('role','status')
    const karty=[]
    for(const w of r.starty){
      const a=el(root,'article')
      karty.push([a,w])
      el(a,'h3',w.nazwa)
      el(a,'p',[w.data,w.plan?'cel':null,w.zgloszenie?'zgłoszenie':null,w.stan].filter(Boolean).join(' · '))
      if(!w.stan)el(a,'small','Brak potwierdzenia udziału lub wyniku')
      if(w.stan==='ukończenie'&&!w.wynikMs)el(a,'small','Ukończenie potwierdzone. Brak zatwierdzonego czasu.')
      if(w.stan==='DNF')el(a,'small','Start bez ukończenia')
      if(w.stan==='DNS')el(a,'small','Zawodnik nie wystartował')
      if(w.wynikMs)el(a,'p','Wynik · '+czasStartu(w.wynikMs)+(w.rekord?' · rekord życiowy':''))
    }
    filtr.onchange=()=>{
      let n=0
      for(const [a,w] of karty){
        a.hidden=!pasuje(w,filtr.value,szukaj.value)
        if(!a.hidden)n++
      }
      liczba.textContent=n?'Widoczne starty · '+n:'Brak startów w tej kategorii.'
    }
    szukaj.oninput=filtr.onchange
    filtr.onchange()
    return
  }
  if(typ==='Miasto Dobra'){
    const m=await czytaj('akcje')
    if(typeof document!=='undefined'&&document.documentElement.hasAttribute('data-ulice')){
      const {bulwar}=await import('../miasto/bulwar.mjs')
      await bulwar(root,api,()=>wykonaj(()=>idz('Odznaki')))
      root=el(root,'details','','um-reszta')
      el(root,'summary','Dotychczasowe widoki, zasady i historia')
    }else{
      // Sama historia akcji nie jest ulicą. Archiwum pozostaje dostępne
      // również bez przeglądarkowej makiety i bez aktywnego wydarzenia.
      const makieta=m.udzial||m.ulica?(await import('../miasto/atlas.mjs')).atlas(root,m):null
      if(m.udzial){
        const kontrola=el(root,'details')
        // Zgoda i wycofanie pozostają w zasięgu po odświeżeniu widoku.
        kontrola.open=true
        el(kontrola,'summary','Udział w inicjatywie, moje biegi i widok ulicy')
        const przejdz=el(makieta,'button','Przejdź do inicjatywy')
        przejdz.type='button'
        przejdz.onclick=()=>{
          kontrola.open=true
          kontrola.firstChild.focus()
          kontrola.scrollIntoView({block:'start'})
        }
        await zywaUlica(m,{root:kontrola,el,przycisk,api,dalej})
        // Przy żywej ulicy przykłady, historia i zasady schodzą pod jedno rozwinięcie.
        root=el(root,'details','','um-reszta')
        el(root,'summary','Historia miasta, przykłady i odznaki')
      }
    }
    el(root,'h2','Ulice Miasta Dobra')
    for(const u of m.ulice??[]){
      const link=el(el(root,'p'),'a',u.nazwa+(u.archiwum?' · archiwum wydarzenia':' · strona wydarzenia'))
      link.href='/wydarzenia/'+u.id
      link.target='_blank'
      link.rel='noopener noreferrer'
      if(m.udzialUlica&&!u.archiwum){
        const doc=el(root,'article')
        const id=u.id
        const status=await api('udzialUlica',{op:'stan',id}).catch(()=>null)
        if(!status){el(doc,'p','Zapisy niedostępne');continue}
        if(status.uczestnicze){
          el(doc,'p','Twój udział jest aktywny w laboratorium.')
          przycisk(doc,'Wycofaj udział',async()=>{await api('udzialUlica',{op:'wyjdz',id});await dalej()})
        }
        const druzyna=lista(doc,'Drużyna',[['','Indywidualnie'],...status.druzyny.map(d=>[d.id,d.nazwa])])
        const bieg=el(el(doc,'label','Biorę udział w biegu etapowym'),'input')
        bieg.type='checkbox'
        const tablica=el(el(doc,'label','Pokaż na tablicy mój losowy pseudonim (bez wyniku osobistego)'),'input')
        tablica.type='checkbox'
        const zgoda=el(el(doc,'label','Wyrażam zgodę na doliczenie zatwierdzonych aktywności do publicznych sum tej akcji i drużyny. Po usunięciu konta suma pozostanie anonimowa.'),'input')
        zgoda.type='checkbox'
        const zapisz=przycisk(doc,status.uczestnicze?'Ponów zgodę w tej sesji':'Dołącz do akcji',async()=>{
          await api('udzialUlica',{id,op:'dolacz',zgoda:zgoda.checked,bieg:bieg.checked,druzyna:druzyna.value,tablica:tablica.checked})
          await dalej()
        })
        zapisz.disabled=true
        zgoda.onchange=()=>{zapisz.disabled=!zgoda.checked}
      }
    }
    const panorama=el(root,'figure','','panorama-hv')
    const mapa=el(panorama,'img','','mapa-miasta')
    mapa.src='/assets/miasto/tlo-mapy.webp'
    mapa.alt='Miasto Dobra · mapa ulic'
    const obiekty=['brama-start-meta','szkola','domek-urodzinowy','ulica-zbudowana']
    for(const nazwa of obiekty){
      const img=el(panorama,'img','','budynek-hv')
      img.src='/assets/miasto/'+nazwa+'.webp'
      img.alt=''
    }
    const motywy=el(root,'details')
    el(motywy,'summary','Poznaj światy Miasta Dobra')
    const wybor=lista(motywy,'Motyw ulicy',m.swiaty.map(w=>[w.id,w.nazwa]))
    const motyw=el(motywy,'img','','motyw-hv')
    motyw.alt=''
    const opis=el(motywy,'p')
    opis.setAttribute('role','status')
    wybor.onchange=()=>{
      const w=m.swiaty.find(w=>w.id===wybor.value)
      motyw.src='/'+w.obraz
      opis.textContent=w.nazwa+' · '+w.opis+' · podgląd bez zmiany ulicy'
    }
    wybor.onchange()
    const archiwum=el(root,'details')
    el(archiwum,'summary','Historia wydarzeń')
    el(archiwum,'p',m.mikolajki.nazwa+' · '+m.mikolajki.dystanse+' · zapisy zamknięte')
    const uczestnik=el(root,'details')
    el(uczestnik,'summary','Moje uczestnictwo')
    el(uczestnik,'p',m.wklad?'Rozliczenie kilometrów znajdziesz w sekcji Mój wkład.':m.historiaAkcji?.some(a=>a.udzial)?'Wybierz akcję, aby sprawdzić swój historyczny wkład.':'Brak potwierdzenia udziału i indywidualnego rozliczenia.')
    el(uczestnik,'p','Zapisy i płatności są niedostępne. Wydarzenia archiwalne pozostają zamknięte.')
    if(m.historiaAkcji?.length){
      el(root,'h2','Akcje z BiegaMy.run')
      const wybor=lista(root,'Wybierz akcję',m.historiaAkcji.map((a,i)=>[String(i),a.nazwa]))
      const opis=el(root,'article')
      opis.setAttribute('aria-live','polite')
      const km=n=>n==null?'brak danych':(n/1000).toLocaleString('pl-PL')+' km'
      wybor.onchange=()=>{
        const a=m.historiaAkcji[wybor.selectedIndex]
        opis.replaceChildren()
        el(opis,'h3',a.nazwa)
        el(opis,'p',a.od+(a.do?' – '+a.do:'')+' · '+a.stan+' · stan na '+a.naDzien)
        // Trwająca akcja ma jeden licznik, na swojej stronie. Tu jest tylko stan z dnia przejścia.
        if(a.naZywo){
          const p=el(opis,'p','Aktualny licznik: ')
          Object.assign(el(p,'a','strona akcji'),{href:a.naZywo,target:'_blank',rel:'noopener'})
          p.append('. Zasila go zegarek połączony w BiegaMy.run.')
        }
        // Liczba mówi, z którego jest dnia. To, że akcja się skończyła albo nie ma już odnośnika, nie znaczy, że organizator potwierdził wynik.
        if(a.poKoncu)el(opis,'p','Akcja skończyła się '+a.do+'. Tu jest stan sprzed końca, więc ostatnich kilometrów może brakować. Wyniku potwierdzonego przez organizatora One jeszcze nie ma.')
        el(opis,'p','Stan z '+a.naDzien+' · '+km(a.metry)+' · cel '+km(a.cel))
        if(a.udzial){
          el(opis,'p','Mój historyczny wkład · '+km(a.udzial.metry))
          if(a.udzial.stawka!=null)el(opis,'p','Deklaracja · '+(a.udzial.stawka/100).toLocaleString('pl-PL')+' zł/km. Brak potwierdzenia wpłaty.')
        }
        for(const p of a.progi)el(opis,'p',km(p.metry)+' · '+new Date(p.kiedy).toLocaleDateString('pl-PL',{timeZone:'Europe/Warsaw'}))
        for(const b of a.biegi)el(opis,'p',[b.nazwa,b.od,b.do,b.stan].filter(Boolean).join(' · '))
      }
      wybor.onchange()
    }
    const u=m.ulica
    if(m.udzial);
    else if(!u)el(root,'p','Brak zatwierdzonego zestawienia ulic.','uwaga')
    else{
      const a=el(root,'article')
      el(a,'h3',u.nazwa)
      el(a,'p',u.stan+(u.poziom?' · poziom '+u.poziom:''))
      el(a,'p',u.metry===null?'Brak potwierdzonego wyniku':u.metry/1000+' / '+u.celM/1000+' km · '+u.procent+'%')
      if(u.metry!==null){
        const postep=el(a,'progress')
        postep.max=u.celM
        postep.value=u.metry
        postep.setAttribute('aria-label','Postęp ulicy '+u.nazwa)
      }
      const etykiety={uczestnicy:'Uczestnicy',druzyny:'Drużyny',sponsorzy:'Sponsorzy',deklaracje:'Deklaracje',potwierdzoneWplaty:'Potwierdzone wpłaty'}
      for(const [k,n] of Object.entries(u.liczby))el(a,'p',etykiety[k]+' · '+(n??'brak danych'))
      if(u.zrodla)el(a,'p','Przed limitami · GPS '+kmy(u.zrodla.gps)+' · sprzęt '+kmy(u.zrodla.sprzet)+' · ręcznie '+kmy(u.zrodla.recznie)+' · ponad limit '+kmy(u.zrodla.ponadLimity))
    }
    if(m.wklad&&!m.udzial){
      const moje=el(root,'details')
      el(moje,'summary','Mój wkład · '+kmy(m.wklad.metry))
      for(const w of m.wklad.pozycje)el(moje,'p',dataPl(w.dzien)+' · '+w.zrodlo+' · '+kmy(w.metry)+' z '+kmy(w.brutto)+' · rewizja '+w.wersja)
    }
    const jak=el(root,'details')
    el(jak,'summary','Skąd pochodzą kilometry i poziomy?')
    el(jak,'p','Liczy się ostatnia zatwierdzona wersja w okresie akcji. Źródła mają wspólny limit na osobę i dzień. World nie zwiększa wyniku. Po zamknięciu obowiązuje licznik organizatora.')
    for(const p of m.poziomy){
      el(jak,'h3',p.nr+' · '+p.nazwa)
      el(jak,'p',p.opis)
    }
    if(m.historiaAkcji?.length)return
    el(root,'h2','Przykłady z BiegaMy')
    el(root,'p','Te ulice nie zasilają licznika akcji.')
    const wyborUlicy=lista(root,'Pokaż przykłady',[['','Wszystkie ulice'],...m.przyklady.map(u=>[u.id,u.nazwa])])
    const grid=el(root,'div','','kolekcja')
    const karty=new Map()
    wyborUlicy.onchange=()=>{
      for(const [id,karta] of karty)karta.hidden=!!wyborUlicy.value&&wyborUlicy.value!==id
    }
    const pliki={bieg:'brama-start-meta',szkolna:'szkola',urodzinowa:'domek-urodzinowy',sloneczna:'ulica-zbudowana'}
    for(const u of m.przyklady){
      const a=el(grid,'article')
      const img=el(a,'img')
      img.alt=''
      karty.set(u.id,a)
      img.src='/assets/miasto/'+pliki[u.id]+'.webp'
      el(a,'small','Przykład · poziom '+u.poziom)
      el(a,'h3',u.nazwa)
      el(a,'p',u.forma)
      const prog=el(a,'progress')
      prog.max=u.cel
      prog.value=u.km
      prog.setAttribute('aria-label',u.nazwa)
      el(a,'p',u.km+' / '+u.cel+' km · '+(u.km>=u.cel?'cel osiągnięty':'pozostało '+Number((u.cel-u.km).toFixed(3))+' km'))
    }
    el(root,'h2','Archiwum · '+m.mikolajki.nazwa)
    el(root,'p',m.mikolajki.dystanse+' · zapisy zamknięte. Kilometry i deklaracje nie potwierdzają wpłat.')
    return starsze(async()=>dobro({root,el,przycisk,api,dalej,odznaki},await api('dzien'),m.wyzwania))
  }
  if(typ==='Odznaki'){
    const sport=await czytaj('sport')
    try{
      sport.archiwumOne=rejestr(await api('medale'),sport.historia)
    }catch(e){
      if(e.message!=='410')throw e
      el(root,'p','Odczyt prób One wygaszony. Widoczna historia Heritage.','uwaga')
    }
    const dawne=await api('dawne',{typ:'stan'})
    if(dawne.liczby?.odznaka){
      const arch=el(root,'details')
      el(arch,'summary','Odznaki archiwalne · '+dawne.liczby.odznaka)
      el(arch,'p','Oryginalne identyfikatory spoza katalogu lub bez pewnej daty. Nie są ponownie przyznawane.')
      const strona=el(arch,'div')
      async function pokaz(od,stos){
        const {lista,dalej:nastepna}=await api('dawne',{typ:'lista',rodzaj:'odznaka',od})
        strona.replaceChildren()
        for(const z of lista)el(strona,'p',z.odznaka)
        if(stos.length)przycisk(strona,'Wstecz w archiwum',()=>pokaz(stos.at(-1),stos.slice(0,-1)))
        if(nastepna!=null)przycisk(strona,'Dalej w archiwum',()=>pokaz(nastepna,[...stos,od]))
      }
      await pokaz(0,[])
    }
    await odczytajGablote(api)
    return galeria(root,sport,api)
  }
  if(typ==='Cele'||typ==='Wyzwania'){
    const {sezon,cele,post,celImportu,celOne,katalog,historia:medale}=await czytaj('sport')
    if(typ==='Cele'){
      const stan=await czytaj('stan')
      await kartyCelow(root,{api})
      if(celImportu)el(root,'p','Wkład do celu One w tygodniu importu · '+kmy(celImportu.suma)+' · '+celImportu.procent+'%')
      for(const [i,o] of cele.entries()){
        const a=el(root,'article')
        el(a,'h2',i===2?'Rok '+o.start.slice(0,4):['Tydzień','Miesiąc'][i]+' od '+dataPl(o.start))
        el(a,'p',kmy(o.metry)+' · '+(o.sekundy===null?'brak pełnego czasu':zegar(o.sekundy))+' · dni z biegiem '+o.dni+' · starty '+o.starty)
        if(o.osiagniete.length)el(a,'p','Osiągnięte cele · '+o.osiagniete.join(', '))
      }
      if(!stan.osoby.some(o=>o.id===stan.kto))return pusty(root,{znak:'ludzie',tytul:'Aby ustawić cele, uzupełnij profil.',tekst:'Wystarczy nazwa. Profil może pozostać widoczny tylko dla Ciebie.',akcje:[['Uzupełnij profil',()=>idz('Profil')]]},przycisk)
      const u=el(root,'article')
      el(u,'h2','Moje cele tygodniowe')
      if(celOne)el(u,'p','Cel dystansu w One · '+kmy(celOne))
      const pola=[['sekundy','Czas biegania w tygodniu (minuty)',60],['dni','Dni z biegiem w tygodniu',1]].map(([k,nazwa,ile])=>{
        const a=pole(u,nazwa,stan.cele?.[k]?Math.round(stan.cele[k]/ile):'')
        a.type='number'
        a.min=1
        a.max=k==='dni'?7:6000
        return [k,a,ile]
      })
      akcja(u,'Zapisz cele','cele',null,()=>Object.fromEntries(pola.map(([k,a,ile])=>[k,a.valueAsNumber*ile])),pola.map(([,a])=>a))
    }else{
      if(sezon){
        const karta=el(root,'article')
        el(karta,'small','SEZON '+sezon.rok+' · 10 XP za aktywny dzień')
        el(karta,'h2','Poziom '+sezon.poziom+' · '+sezon.xp+' XP')
        const pasek=el(karta,'progress')
        pasek.max=50;pasek.value=sezon.xp%50;pasek.setAttribute('aria-label','Do kolejnego poziomu')
        el(karta,'p','Dziś · '+(sezon.dzien?'aktywność zaliczona':'odpoczynek też jest częścią planu')+' / Tydzień · '+Math.min(3,sezon.tydzien)+' z 3 dni')
        el(karta,'p','Miesiąc · '+sezon.miesiac+'/3 aktywne tygodnie miesiąca · bez serii i kar za przerwę')
        el(karta,'p','Kolekcja · '+medale.length+' osiągnięć')
        const historia=el(karta,'details')
        el(historia,'summary','Ostatnie aktywne miesiące')
        for(const [m,n] of sezon.historia)el(historia,'p',m+' · '+n+' treningów')
        if(!sezon.historia.length)el(historia,'p','Brak zatwierdzonych treningów.')
        if(document.documentElement.hasAttribute('data-atlas')){
          const a=await api('atlas',{op:'stan'})
          el(karta,'h3','Gablotka wypraw · tylko World')
          el(karta,'p',a.trofea?.length?a.trofea.map(n=>(n*.8).toFixed(1)+' km').join(' · '):'Tu pojawią się ukończone wyprawy.')
          el(karta,'p','Odwiedzone środowiska · '+(a.odwiedzone?.length??0)+'/6')
          if(a.historia?.length)el(karta,'p','Ostatnie etapy · '+a.historia.slice(0,8).map(i=>['Polska','Iten','Góry','Wybrzeże','Miasto','Stadion'][i]).join(' ← '))
          const nazwy=[['miedz','Miedź'],['turkus','Turkus'],['zloto','Złoto']].slice(0,Math.min(3,sezon.poziom))
          const ramka=lista(karta,'Obramowanie awatara',nazwy)
          ramka.value=nazwy.find(r=>r[0]===a.ramka)?.[0]??'miedz'
          el(karta,'small','Nowe kolory na poziomach 2 i 3')
          const kod=pole(karta,'Kod drużyny World',a.klub??'')
          el(karta,'p','Wpisując kod zgadzasz się pokazać wszystkim z tym kodem w organizacji czasy tras bez nazwy. Wyczyść kod, aby wyjść.')
          przycisk(karta,'Zapisz wybór',async()=>{
            await api('atlas',{op:'klub',klub:kod.value.trim().toUpperCase(),ramka:ramka.value})
            await dalej()
          })
          if(a.klub){
            el(karta,'h3',a.klub+' · '+a.zespol+' osób')
            el(karta,'p','Cel zespołu · '+Math.min(a.cel,12)+' / 12 wariantów. Wyniki wirtualne z urządzeń graczy.')
            if(a.zespol>=2&&a.cel>=12)el(karta,'strong','Trofeum klubowe · Dwanaście wariantów')
            for(const r of a.ranking)el(karta,'p',r.miejsce+'. '+r.szlak.replaceAll('/',' · ')+' · '+r.czas.toFixed(1)+' s'+(r.moje?' · Ty':''))
          }
        }
      }
      const rok=cele.find(w=>w.okres==='rok')
      if(rok)el(root,'p','W tym roku · '+kmy(rok.metry)+' · dni z biegiem '+rok.dni)
      for(const k of ['tydzien','miesiac']){
        el(root,'h2',k==='tydzien'?'Ten tydzień':'Ten miesiąc')
        const siatka=el(root,'div','','kolekcja wyzwania-hv')
        for(const w of post[k]){
          const a=el(siatka,'article')
          const medal=katalog.find(b=>b.id===w.badge)
          const tytul=el(a,'h3')
          if(medal)ikona(tytul,medal,48)
          tytul.append(' '+w.title)
          const brak=w.target-w.wynik
          el(a,'small',brak<=0?'Cel osiągnięty w tym okresie':'Pozostało '+Number(brak.toFixed(3)).toLocaleString('pl-PL')+' '+w.unit)
          if(medale.some(b=>b.id===w.badge&&b.stan==='ważna'))el(a,'small',' · Odznaka w kolekcji')
          el(a,'p',w.desc+' · '+Number(w.wynik).toLocaleString('pl-PL',{maximumFractionDigits:2})+' / '+w.target.toLocaleString('pl-PL')+' '+w.unit)
          const p=el(a,'progress')
          p.max=100
          p.value=w.procent
          p.setAttribute('aria-label',w.title)
        }
      }
      const dzien=await starsze(()=>api('dzien'))
      const plan=dzien?.tydzien?.biegowy?.flat()??[]
      if(plan.length){
        el(root,'h2','W planie na ten tydzień')
        for(const [typ,w] of Object.entries(Object.groupBy(plan,x=>x.typ))){
          const min=w.reduce((n,x)=>n+(x.minuty||0),0)
          const m=w.reduce((n,x)=>n+(x.metry||0),0)
          el(root,'p',typ+' × '+w.length+(min?' · '+min+' min':'')+(m?' · '+kmy(m):''))
        }
      }
      const gry=await starsze(()=>api('historiaGry'))
      if(gry?.length){
        el(root,'h2','World · bieg i rower')
        el(root,'p','Ukończone pętle w ostatnich '+gry.length+' próbach · '+gry.filter(w=>w.metry===800).length+' · poza odznakami i akcjami.')
      }
      el(root,'h2','Wydarzenia specjalne')
      const info=await starsze(()=>api('wyzwania'))
      if(info&&!zgodne(post.archiwum,info.wyzwania))return el(root,'p','Rozbieżne definicje wydarzeń. Porównanie wstrzymane.','uwaga')
      if(info)el(root,'p','Dla Fabianka · cel '+info.celKm+' km · '+(info.wynik===null?'brak wyniku organizatora':'wynik '+info.wynik+' km'))
      const dawne=el(root,'div','','kolekcja wyzwania-hv')
      for(const w of post.archiwum){
        const a=el(dawne,'article')
        const nazwa=odznaki.find(o=>o.id===w.id)?.name??w.id
        el(a,'h3',nazwa+' · '+dataPl(w.od)+' – '+dataPl(w.koniec))
        if(w.km>0){
          const pasek=el(a,'progress')
          pasek.max=w.km*1000
          pasek.value=w.metry
          pasek.setAttribute('aria-label','Postęp · '+nazwa)
          const brak=Math.max(0,pasek.max-w.metry)
          el(a,'small',brak?'Do progu zabrakło '+kmy(brak):'Próg osiągnięty w dzienniku')
        }
        el(a,'p','Moje treningi · '+kmy(w.metry)+' · próg '+w.km+' km · zestawienie historyczne')
      }
    }
    return
  }
  const kategoria=typ==='Profil'?'osoby':typ==='Pojedynki'?'pojedynki':'wpisy'
  const filtr=przed??tablica??{}
  const szukaj=filtr.szukaj??''
  let po=filtr.po??null
  const strona=()=>api('heritage',{typ:'strona',lista:kategoria,szukaj,po})
  let stan=await strona()
  // Starszy własny wpis: tylko strony zwrócone bieżącemu odbiorcy.
  if(root.pf&&szukany&&kategoria==='wpisy'){
    for(let i=0;i<8&&stan.nastepna&&!stan.wpisy.some(w=>w.id===szukany);i++){
      if(!root.isConnected)return
      po=stan.nastepna
      stan=await strona()
    }
  }
  if(root.pf&&['Profil','Społeczność'].includes(typ)){
    root.filtrOsob={szukaj,po,autor:filtr.autor,osoba:filtr.osoba}
  }
  function strony(){
    const pasek=el(root,'div','','wiersz')
    if(po)przycisk(pasek,'Pierwsza strona',()=>otworz({szukaj,autor:filtr.autor}))
    if(stan.nastepna)przycisk(pasek,'Następna strona',()=>otworz({szukaj,po:stan.nastepna,autor:filtr.autor}))
  }
  function wyszukaj(){
    const p=root.pf&&typ==='Społeczność'?el(root,'details','','pf-more'):root
    if(p!==root){el(p,'summary','Szukaj wpisów');p.open=!!szukaj}
    const r=el(p,'div','','wiersz')
    const poleFiltra=pole(r,kategoria==='osoby'?'Szukaj osób':'Szukaj wpisów',szukaj)
    poleFiltra.type='search'
    poleFiltra.maxLength=64
    poleFiltra.enterKeyHint='search'
    if(kategoria==='osoby')poleFiltra.placeholder='Wpisz imię lub nazwę profilu'
    const btn=przycisk(r,'Szukaj',()=>otworz({szukaj:poleFiltra.value.trim()}))
    poleFiltra.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();btn.click()}}
    if(szukaj)przycisk(r,'Wyczyść',()=>otworz(null))
  }
  const ja=stan.osoby.find(o=>o.id===stan.kto)
  if(typ==='Pojedynki'){
    el(root,'p','Wybierz osobę i rozwiń „Opcje znajomości”. Po przyjęciu zaproszenia porównamy tylko wyniki z okresu pojedynku.')
    if(root.pf)przycisk(root,'Znajdź znajomych',()=>root.pf.idz('Profil'))
    if(stan.ranking?.length){
      el(root,'h3','Top rywali w pojedynkach z Tobą')
      el(root,'p','Punkty rywala · 3 za wygraną, 1 za remis. Tylko widoczne rozstrzygnięcia.')
      for(const r of stan.ranking)el(root,'p',r.miejsce+'. '+r.nazwa+' · '+r.punkty+' pkt · spotkania '+r.mecze)
    }
    if(!stan.pojedynki.length)pusty(root,{znak:'puchar',tytul:'Brak pojedynków.',tekst:'Wybierz osobę ze swojej organizacji i ustal, co porównujecie: kilometry, liczbę biegów albo tempo.',akcje:[['Znajdź rywala',()=>idz('Profil')]]},przycisk)
    for(const d of stan.pojedynki){
      const a=el(root,'article')
      const jednostka={km:'km',count:'biegi',pace_5k:'s/km · minimum 5 km'}[d.tryb]
      el(a,'h3',d.rywal+' · '+jednostka)
      el(a,'p',d.stan+' · '+d.dni+(d.dni===1?' dzień':' dni'))
      if(d.start)el(a,'p',[d.start,d.koniec].map(t=>new Date(t).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})).join(' – ')+' · Warszawa')
      const autor=d.od===stan.kto
      if(d.stan==='oczekuje'){
        if(autor)akcja(a,'Anuluj','anuluj',d.id)
        else{
          akcja(a,'Akceptuję i udostępniam wynik','przyjmij',d.id,()=>({zgoda:true}))
          akcja(a,'Odrzuć','odrzuc',d.id)
        }
      }
      const znane=Number.isFinite(d.a)&&Number.isFinite(d.b)
      if(znane){
        const wynik=n=>d.tryb==='pace_5k'?(n?Math.floor(n/60)+':'+String(n%60).padStart(2,'0')+' min/km':'brak czasu'):n.toLocaleString('pl-PL')+' '+jednostka
        el(a,'p','Ty · '+wynik(autor?d.a:d.b)+' / Rywal · '+wynik(autor?d.b:d.a))
      }
      if(d.stan==='trwa'){
        akcja(a,'Przelicz wynik','przelicz',d.id)
        akcja(a,'Wycofaj zgodę','wycofajZgode',d.id)
      }
      if(d.stan==='koniec'&&(!znane||!d.wygrana&&d.a!==d.b))el(a,'strong','Archiwum · brak potwierdzonego rozstrzygnięcia')
      else if(d.stan==='koniec')el(a,'strong','Wynik końcowy · '+(!d.wygrana?'remis':d.wygrana===(autor?'autor':'adresat')?'wygrana':'przegrana'))
    }
    strony()
    return
  }
  if(typ==='Profil'){
    const ustawienia=root.pf&&ja?el(root,'details','','pf-more'):root
    if(ustawienia!==root)el(ustawienia,'summary','Mój profil i widoczność')
    if(!przed)await wizytowka(ustawienia,stan,odznaki,{api,wykonaj},idz)
    const u=el(ustawienia,'article')
    u.dataset.ustawieniaProfilu=''
    el(u,'h2',ja?'Ustawienia profilu':'Uzupełnij profil')
    if(ja)await zdjecie(u,{id:'@awatar',rodzaj:'tekst',nazwa:ja.nazwa,zdjecie:ja.awatarStan,fotoId:ja.awatarId},true)
    if(ja&&document.documentElement.hasAttribute('data-atlas')){
      const a=await api('atlas',{op:'stan'}),obraz=root.querySelector('img')
      if(obraz)obraz.style.outline='4px solid '+({zloto:'#e2ba49',miedz:'#ce7951',turkus:'#44cbbc'}[a.ramka]??'#ce7951')
    }
    const nazwa=pole(u,'Moja nazwa',ja?.nazwa??stan.nazwaKonta??'')
    const w=lista(u,'Widoczność',WIDOCZNOSC,ja?.widok)
    el(u,'p','Nikt spoza Twojej organizacji nie zobaczy profilu.')
    const pokaz=pole(u,'Pokazuj w organizacji trzy ostatnie jawne odznaki z ostatniej oceny')
    pokaz.type='checkbox'
    pokaz.checked=ja?.kolekcja===true
    w.onchange=()=>{
      pokaz.disabled=w.value!=='publiczny'
      if(pokaz.disabled)pokaz.checked=false
    }
    w.onchange()
    const panel=el(u,'details')
    el(panel,'summary','Moje decyzje i odwołania').style.minHeight='44px'
    const wynik=el(panel,'section')
    wynik.setAttribute('aria-live','polite')
    async function historia(po){
      wynik.replaceChildren()
      el(wynik,'p','Pobieranie decyzji…')
      let dane
      try{dane=await api('heritage',{typ:'mojeDecyzje',po})}
      catch{
        wynik.replaceChildren()
        el(wynik,'p','Nie można odczytać decyzji. Sprawdź dostęp do organizacji.')
        przycisk(wynik,'Ponów',()=>historia(po))
        return
      }
      wynik.replaceChildren()
      if(!dane.length)el(wynik,'p','Brak decyzji na tej stronie.')
      for(const d of dane){
        const a=el(wynik,'article')
        el(a,'h3',d.typ+' · '+(d.ukryty?'Ograniczono widoczność':'Zezwolono'))
        el(a,'small',new Date(d.czas).toLocaleString('pl-PL'))
        el(a,'p',d.powod||'Bez dodatkowego uzasadnienia')
        if(d.ukryty&&d.typ==='Zdjęcie')el(a,'p','Plik usunięto. Odwołanie dotyczy decyzji. Ponowne dodanie wymaga oceny.')
        if(d.odwolanie){
          const w=d.odwolanie.wynik
          el(a,'p','Odwołanie · '+d.odwolanie.powod)
          el(a,'p',w?(w.uznano?'Uwzględniono · ':'Podtrzymano decyzję · ')+w.powod:'Czeka na innego moderatora')
        }
        if(d.mozna){
          const powod=lista(a,'Powód odwołania',['Pomyłka','Pominięty kontekst','Niewłaściwa zasada'].map(v=>[v,v]),'Pomyłka')
          przycisk(a,'Złóż odwołanie',async()=>{
            await api('heritage',{typ:'odwolanie',id:d.id,powod:powod.value})
            await historia(po)
          })
        }
      }
      if(po)przycisk(wynik,'Nowsze decyzje',()=>historia(po-20))
      if(dane.length===20)przycisk(wynik,'Starsze decyzje',()=>historia(po+20))
    }
    panel.ontoggle=()=>{if(panel.open)historia(0)}
    function odznakiProfilu(a,o){
      if(!o?.odznaki?.length)return
      el(a,'small','Odznaki publiczne')
      const lista=el(a,'ul')
      for(const id of o.odznaki){
        const b=odznaki.find(x=>x.id===id&&!x.hidden)
        if(b)ikona(el(lista,'li',b.name),b,52)
      }
    }
    odznakiProfilu(u,ja)
    akcja(u,'Zapisz profil','profil',null,()=>({nazwa:nazwa.value,widok:w.value,kolekcja:pokaz.checked&&!pokaz.disabled}),[nazwa]).className='glowny'
    el(root,'h2','Osoby w organizacji')
    if(ja)wyszukaj()
    if(ja&&stan.osoby.length===1)el(root,'p',szukaj?'Nie znaleziono osoby. Spróbuj wpisać samo imię.':'Nie ma jeszcze innych widocznych profili w organizacji.')
    if(filtr.osoba&&!stan.osoby.some(o=>o.id===filtr.osoba))el(root,'p','Profil nie jest już widoczny na tej stronie.','uwaga')
    if(!ja)pusty(root,{znak:'ludzie',tytul:'Chcesz znaleźć znajomych?',tekst:'Zapisz nazwę i wybierz, kto może Cię zobaczyć. Potem wyszukasz osoby po imieniu.'},przycisk)
    const osoby=el(root,'div','','sig-osoby')
    for(const o of stan.osoby.toSorted((a,b)=>Number(!!b.otrzymane)-Number(!!a.otrzymane)))if(ja&&o!==ja){
      const a=el(osoby,'article')
      a.setAttribute('aria-label',o.nazwa)
      if(o.id===filtr.osoba)a.dataset.wybrany=''
      miniatura(a,o)
      el(a,'h3',o.nazwa)
      odznakiProfilu(a,o)
      if(o.obserwujeMnie)el(a,'small','Obserwuje Cię')
      if(o.znajomy)el(a,'small','Znajomi')
      if(o.wyslane)el(a,'small','Zaproszenie wysłane')
      if(o.otrzymane)el(a,'small','Zaprasza Cię do znajomych')
      if(root.pf)przycisk(a,'Zobacz wpisy',()=>idz('Społeczność',null,{filtrTablicy:{szukaj:o.nazwa.slice(0,64),autor:o.id},tablica:{szukaj,po,osoba:o.id}}))
      const opcje=root.pf?el(a,'details'):a
      if(root.pf)el(opcje,'summary','Opcje znajomości')
      if(o.otrzymane){
        akcja(a,'Przyjmij','akceptuj',o.id)
        if(root.pf)akcja(opcje,'Odrzuć zaproszenie','rozlacz',o.id)
      }
      else if(o.znajomy||o.wyslane)akcja(opcje,o.znajomy?'Usuń znajomość':'Anuluj zaproszenie','rozlacz',o.id)
      else akcja(a,'Zaproś','zapros',o.id)
      akcja(a,o.obserwuje?'Przestań obserwować':'Obserwuj',o.obserwuje?'przestan':'obserwuj',o.id)
      akcja(opcje,'Zablokuj','blok',o.id)
      if(root.pf)a.append(opcje)
      const d=el(opcje,'details')
      el(d,'summary','Zaproś do pojedynku')
      const rodzaj=lista(d,'Miara',[['km','Kilometry'],['count','Liczba biegów'],['pace_5k','Tempo od 5 km']])
      const dni=pole(d,'Dni (3–60)','7')
      dni.type='number'
      dni.min=3
      dni.max=60
      el(d,'p','Oboje zobaczycie tylko wynik za okres od przyjęcia zaproszenia.')
      akcja(d,'Zapraszam i udostępniam wynik','pojedynek',o.id,()=>({dni:dni.valueAsNumber,tryb:rodzaj.value,zgoda:true}),[dni])
    }
    strony()
    async function blokady(po=null,n=0){
      const wynik=await api('heritage',{typ:'strona',lista:'blokady',po})
      for(const id of wynik.blokady)akcja(root,'Odblokuj profil '+(++n),'odblokuj',id)
      if(wynik.nastepna){
        const btn=przycisk(root,'Dalsze blokady',async()=>{await blokady(wynik.nastepna,n);btn.remove()})
      }
    }
    if(stan.blokady.length)await blokady()
    return
  }
  const naglowek=el(root,'h2','Treningi znajomych')
  if(root.pf)naglowek.className='dr-strumien'
  if(ja)wyszukaj()
  function zglos(a,id,komentarz){
    const d=el(a,'details'),s=el(d,'summary',root.pf?'⋯':komentarz?'Zgłoś komentarz':'Zgłoś wpis')
    if(root.pf){d.className='pf-wiecej';s.title=komentarz?'Zgłoś komentarz':'Zgłoś wpis';s.setAttribute('aria-label',s.title)}
    const powod=lista(d,'Powód',[['spam','Spam'],['obraza','Obraza'],['prywatnosc','Prywatność'],['nieodpowiednie','Nieodpowiednie'],['inne','Inne']])
    akcja(d,'Wyślij zgłoszenie','zglos',id,()=>({powod:powod.value,komentarz}))
  }
  if(!ja)pusty(root,{znak:'ludzie',tytul:'Zacznij od uzupełnienia profilu.',tekst:'Wybierzesz nazwę i to, kto Cię widzi. Domyślnie nikt.',akcje:[['Uzupełnij profil',()=>idz('Profil')]]},przycisk)
  if(ja&&!stan.mozePisac)el(root,'p','Nie możesz teraz opublikować wpisu. Sprawdź, czy masz w dzienniku aktywność na co najmniej 1 km, która spełnia warunki publikacji.','uwaga')
  if(root.pf&&ja&&!stan.mozePisac)przycisk(root,'Sprawdź swój dziennik',()=>idz('Dziennik treningów'))
  if(ja&&stan.mozePisac){
    const nowy=root.pf?el(root,'details','','pf-more'):root
    if(root.pf)el(nowy,'summary','Napisz coś znajomym')
    const wpis=el(nowy,'article')
    const poleWpisu=pole(wpis,'Nowy wpis')
    poleWpisu.maxLength=280
    const odbiorcy=lista(wpis,'Widoczność wpisu',[['prywatny','Tylko ja'],['znajomi','Znajomi'],['publiczny','Organizacja']])
    akcja(wpis,'Dodaj wpis','post',null,()=>({tresc:poleWpisu.value,widok:odbiorcy.value}),[poleWpisu])
    // Lista treningów do pokazania jest zwinięta, gdy jest długa. Na górze mają stać ludzie, a nie własny dziennik.
    const szuflada=el(root,'details'),wybor=el(szuflada,'section')
    szuflada.prepend(Object.assign(document.createElement('summary'),{textContent:'Pokaż znajomym swój trening'}))
    wybor.className='treningi-hv'
    wybor.setAttribute('aria-label','Treningi do udostępnienia')
    if(root.pf?.udostepnij){szuflada.open=true;delete root.pf.udostepnij}
    const format=new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',weekday:'short',day:'numeric',month:'long'})
    async function treningi(po=null){
      let sport
      try{sport=await api('heritage',{typ:'strona',lista:'treningi',po})}
      catch(e){
        if(['401','403'].includes(e.message))throw e
        wybor.replaceChildren()
        el(wybor,'p','Lista treningów zmieniła się lub jest chwilowo niedostępna.','uwaga')
        przycisk(wybor,'Odśwież treningi',()=>treningi())
        return
      }
      wybor.replaceChildren()
      if(!root.pf&&!po&&sport.biegi.length<=3)szuflada.open=true
      if(po)przycisk(wybor,'Najnowsze treningi',()=>treningi())
      for(const b of sport.biegi){
        const a=el(wybor,'details')
        el(a,'summary','Udostępnij · '+format.format(b.utc)+' · '+kmy(b.metry)+' · '+({recznie:'wpis ręczny',gps:'GPS',sprzet:'sprzęt'}[b.zrodlo]??b.zrodlo))
        const pola=lista(a,'Treść wpisu',[['dystans',kmy(b.metry)],...(b.sekundy==null?[]:[['dystans-czas',kmy(b.metry)+' · '+zegar(b.sekundy)]])])
        const zgoda=pole(a,'Zgadzam się na publikację tego podsumowania znajomym')
        zgoda.type='checkbox'
        const btn=akcja(a,'Opublikuj znajomym','udostepnij',b.id,()=>({pola:pola.value,zgoda:zgoda.checked,widok:'znajomi',wersja:sport.wersja}))
        btn.disabled=true
        zgoda.onchange=()=>{btn.disabled=!zgoda.checked}
        pola.onchange=()=>{btn.disabled=true;zgoda.checked=false}
      }
      if(sport.nastepna)przycisk(wybor,'Starsze treningi',()=>treningi(sport.nastepna))
    }
    await treningi()
  }
  let wpisy=filtr.autor?stan.wpisy.filter(w=>w.autor===filtr.autor):stan.wpisy
  if(root.pf&&ja&&stan.mozePisac&&!po&&!szukaj&&!filtr.autor&&!szukany&&!tablica?.id){
    const znajomi=new Set(stan.osoby.filter(o=>o.znajomy).map(o=>o.id))
    const i=wpisy.findIndex(w=>!w.ukryty&&w.rodzaj==='trening'&&znajomi.has(w.autor))
    if(i>0)wpisy=[wpisy[i],...wpisy.slice(0,i),...wpisy.slice(i+1)]
  }
  if(!wpisy.length&&ja)pusty(root,{znak:'wiadomosc',tytul:'Brak widocznych wpisów.',tekst:filtr.autor?'Na tej stronie nie ma wpisów tej osoby.':szukaj?'Zmień szukane słowo.':'Otwórz Znajomych, wyszukaj profil i wyślij zaproszenie. Po przyjęciu zobaczysz tu udostępnione wpisy.',akcje:root.pf?(szukaj?[['Wszystkie wpisy',()=>otworz(null)]]:[['Znajdź znajomych',()=>idz('Profil')]]):[]},przycisk)
  const osoba=(a,o,id)=>{
    if(!root.pf||o.autor===stan.kto)return
    const b=przycisk(a,'Profil · '+o.nazwa,async()=>{
      await idz('Profil',null,{tablica:{szukaj,po,id,autor:filtr.autor},filtrTablicy:{szukaj:o.nazwa.slice(0,64),osoba:o.autor}})
    })
    b.setAttribute('aria-label','Profil · '+o.nazwa)
    b.classList.add('pf-osoba')
  }
  let wybrany
  const wskazany=szukany??root.pf?.wpis??filtr.id
  if(root.pf)delete root.pf.wpis
  for(const w of wpisy){
    const a=el(root,'article')
    if((w.id===tablica?.id||w.id===szukany&&w.autor===stan.kto)&&!w.ukryty)wybrany=a
    if(root.pf){
      a.classList.add('pf-post')
      if(!w.ukryty&&!w.awatar)el(a,'span',Array.from(w.nazwa||'')[0]||'','dr-inicjal').setAttribute('aria-hidden','true')
      if(w.rodzaj==='trening')a.dataset.trening=''
      a.setAttribute('aria-label','Wpis · '+w.nazwa)
      a.wpis=w.id
      if(w.id===wskazany&&!w.ukryty)a.dataset.wybrany=''
    }
    miniatura(a,w)
    el(a,'h3',w.nazwa)
    osoba(a,w,w.id)
    if(Number.isFinite(w.kiedy))el(a,'small',dzienSlowem(w.kiedy))
    el(a,'p',w.tresc)
    if(root.pf&&w.rodzaj==='trening'&&!w.ukryty){
      // Dystans i czas stoją już w treści wpisu, więc rozwijane podsumowanie powtarzało to samo.
      if(w.autor===stan.kto&&!w.zmiana&&w.widok==='znajomi')el(a,'small','Wynik widzą znajomi. Zakres zmienisz, cofając publikację.')
    }
    let decyzje
    if(w.zmiana&&w.autor===stan.kto){
      const d=el(a,'div','','rc6-wynik'),{wersja,wycofany,tresc}=w.zmiana
      d.dataset.zmianaWyniku=''
      el(d,'strong',wycofany?'Trening zniknął z dziennika':'Wynik w dzienniku się zmienił')
      el(d,'p',wycofany?'Ten wpis nadal jest widoczny.':'Teraz w dzienniku · '+tresc.replace(/^Trening · /,''))
      el(d,'small','Odbiorcy · '+(w.widok==='znajomi'?'znajomi':'organizacja')+'. Bez Twojej decyzji wpis pozostanie taki jak wyżej.')
      decyzje=el(d,'div','','rc6-wybor')
      if(!wycofany)akcja(decyzje,'Pokaż nowy wynik','poprawWynik',w.id,()=>({wersja}))
      akcja(decyzje,'Zostaw wpis bez zmian','zostawWynik',w.id,()=>({wersja}))
    }
    await zdjecie(a,w,w.autor===stan.kto)
    if(w.edytowano)el(a,'small','Po edycji')
    if(w.autor!==stan.kto&&ja&&stan.mozePisac&&!w.ukryty){
      const b=akcja(a,w.brawo?'Cofnij brawo':'Brawo','reakcja',w.id,()=>({brawo:!w.brawo}))
      b.setAttribute('aria-pressed',String(w.brawo))
    }
    if(w.brawa)el(a,'p','Brawa · '+w.brawa,'pf-brawa')
    if(w.autor===stan.kto){
      if(w.rodzaj==='tekst'&&!w.ukryty&&stan.mozePisac){
        const d=el(a,'details')
        el(d,'summary','Edytuj wpis')
        const zmiana=pole(d,'Treść po zmianie',w.tresc)
        zmiana.maxLength=280
        const zakres=lista(d,'Odbiorcy po zmianie',[['prywatny','Tylko ja'],['znajomi','Znajomi'],['publiczny','Organizacja']],w.widok)
        akcja(d,'Zapisz zmianę','edytuj',w.id,()=>({tresc:zmiana.value,widok:zakres.value,rewizja:w.rewizja??0}),[zmiana])
      }
      akcja(decyzje??a,'Usuń wpis','usun',w.id)
      if(w.widok==='prywatny')el(a,'p','Widoczne tylko dla Ciebie')
      else akcja(a,'Cofnij publikację','cofnij',w.id)
    }else if(ja&&stan.mozePisac)zglos(a,w.id)
    if(w.ukryty)el(a,'p','Wpis ukryty po zgłoszeniach.')
    let odpowiedz
    function komentarze(dane,po){
      const lista=el(a,'div','',root.pf?'pf-komentarze':'')
      for(const k of dane){
        const sekcja=root.pf?el(lista,'div'):lista
        el(sekcja,'p',k.nazwa+' · '+k.tresc)
        osoba(sekcja,k,w.id)
        if(root.pf&&!w.ukryty&&ja&&stan.mozePisac&&k.autor!==stan.kto){
          const b=el(sekcja,'button','Odpowiedz')
          b.type='button'
          b.setAttribute('aria-label','Odpowiedz · '+k.nazwa)
          b.onclick=()=>odpowiedz(k.nazwa)
        }
        if(k.autor===stan.kto||w.autor===stan.kto)akcja(sekcja,'Usuń komentarz','usunKomentarz',w.id,()=>({komentarz:k.id}))
        if(k.autor!==stan.kto&&ja&&stan.mozePisac)zglos(sekcja,w.id,k.id)
      }
      if(po){
        const btn=przycisk(lista,'Dalsze komentarze',async()=>{
          const r=await api('heritage',{typ:'strona',lista:'komentarze',id:w.id,po})
          btn.remove()
          komentarze(r.komentarze,r.nastepna)
        })
      }
    }
    komentarze(w.komentarze,w.dalej)
    if(!w.ukryty&&ja&&stan.mozePisac){
      const komentarz=root.pf?el(a,'details'):a
      if(root.pf)el(komentarz,'summary','Skomentuj')
      const k=pole(komentarz,'Komentarz')
      k.maxLength=280
      odpowiedz=nazwa=>{
        komentarz.open=true
        if(!k.value)k.value='@'+nazwa+' '
        k.focus()
      }
      if(root.pf)przycisk(komentarz,'Wróć do wpisu',()=>{
        komentarz.open=false
        komentarz.querySelector('summary').focus()
        a.scrollIntoView({block:'center'})
        if(k.value)return 'Komentarz czeka pod tym wpisem do opuszczenia widoku.'
      })
      const wyslij=akcja(komentarz,'Dodaj komentarz','komentarz',w.id,()=>({tresc:k.value}),[k])
      if(root.pf){
        komentarz.classList.add('pf-komentarz')
        k.enterKeyHint='send'
        k.onkeydown=e=>{
          if(e.key==='Enter'&&!e.isComposing){e.preventDefault();wyslij.click()}
        }
        // Po zmianie wysokości klawiatury pokaż obydwie kontrolki razem.
        const pokazPole=()=>{
          if(k!==document.activeElement||!k.isConnected)return
          const klawiatura=window.visualViewport
          const dol=(klawiatura?.height??innerHeight)+(klawiatura?.offsetTop??0)
          const nav=document.querySelector('.pf-nav')
          const granica=nav&&getComputedStyle(nav).position==='fixed'?Math.min(dol,nav.getBoundingClientRect().top):dol
          const nadmiar=wyslij.getBoundingClientRect().bottom-granica+10
          if(nadmiar>0)window.scrollBy(0,nadmiar)
        }
        let rozmiar
        const koniec=()=>{
          rozmiar?.disconnect()
          window.visualViewport?.removeEventListener('resize',pokazPole)
          root.zycie?.removeEventListener('abort',koniec)
        }
        k.onfocus=()=>{
          rozmiar=new ResizeObserver(pokazPole)
          rozmiar.observe(komentarz)
          root.zycie?.addEventListener('abort',koniec,{once:true})
          window.visualViewport?.addEventListener('resize',pokazPole)
        }
        k.onblur=koniec
      }
    }
  }
  strony()
  if(!po&&!szukaj)await starsze(()=>mobilnosc({root,el,przycisk,api,dalej,dni}))
  if(szukany||tablica?.id){
    if(wybrany){
      wybrany.tabIndex=-1
      requestAnimationFrame(()=>{wybrany.focus();wybrany.scrollIntoView({block:'center'})})
    }else{
      const info=el(root,'p',stan.nastepna?'Poszukaj wpisu na kolejnej stronie.':'Wpis nie jest już widoczny.','uwaga')
      info.dataset.wybrany=''
      if(stan.nastepna)przycisk(info,'Szukaj dalej',()=>idz('Społeczność',null,{wpis:szukany,filtrTablicy:{po:stan.nastepna,szukaj}}))
    }
  }
}
