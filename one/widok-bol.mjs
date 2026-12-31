import {klucz,dzienPl} from './widok-planu.mjs'

const NIE_PORADA='BiegaMy One zapisuje Twoje słowa. Niczego nie rozpoznaje i nie doradza leczenia. Gdy ból jest silny, nie mija albo Cię niepokoi, skontaktuj się z lekarzem lub fizjoterapeutą. Przy bólu w klatce piersiowej, duszności, omdleniu albo poważnym urazie przerwij wysiłek i zadzwoń pod 112.'
const gdzie=w=>w.miejsce+(w.strona==='nie dotyczy'?'':' · strona '+(w.strona==='obie'?'lewa i prawa':w.strona))
const stan=w=>w.stan==='trwa'?'Trwa od '+dzienPl(w.dzien):'Ustąpił '+dzienPl(w.koniec)+' · początek '+dzienPl(w.dzien)
const kiedy=ms=>new Date(ms).toLocaleString('pl-PL',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Warsaw'})
function opisZgloszenia(b,w,{el}){
  el(b,'h3',gdzie(w)).style.overflowWrap='anywhere'
  el(b,'p',stan(w))
  el(b,'p',w.nasilenie+' · '+w.wplyw)
  if(w.opis)el(b,'p',w.opis).style.overflowWrap='anywhere'
  if(!w.historia.length)return
  const d=el(b,'details')
  el(d,'summary','Wcześniejsze wpisy · '+w.historia.length)
  for(const h of w.historia)el(d,'p',kiedy(h.zapisano)+' · '+[gdzie(h),h.nasilenie,h.wplyw,h.stan==='trwa'?'':'ustąpił '+dzienPl(h.koniec),h.opis].filter(Boolean).join(' · ')).style.overflowWrap='anywhere'
}

export async function widokBolu(cel,{root,el,przycisk,lista,api}){
  if(cel)return bolPodopiecznego(cel,{root,el,przycisk,api})
  el(root,'p',NIE_PORADA,'uwaga')
  const {zdrowie}=await api('kontekst'),mozna=!zdrowie||zdrowie.bol===true,miejsce=el(root,'div')
  miejsce.dataset.bol=mozna?'':'zamknięte'
  if(!mozna)el(miejsce,'p','Zgłoszenia bólu to dane o zdrowiu. Zapis włączymy, gdy będzie gotowa osobna zgoda na ten rodzaj danych. Do tego czasu powiedz o bólu trenerowi osobiście.')
  function formularz(rodzic,x,w){
    const d=el(rodzic,'details','','reczny')
    el(d,'summary',w?'Zmień albo zakończ':'Zgłoś ból lub dyskomfort')
    const r=el(d,'div','','wiersz'),pole=(nazwa,o)=>Object.assign(el(el(r,'label',nazwa),'input'),o)
    const miejsca=lista(r,'Miejsce',[...(w?[]:[['','Wybierz']]),...x.miejsca.map(n=>[n,n])],w?.miejsce??''),strona=lista(r,'Strona ciała',x.strony.map(n=>[n,n]),w?.strona??'nie dotyczy')
    miejsca.required=true
    const nasilenie=lista(r,'Nasilenie',x.nasilenia.map(n=>[n,n]),w?.nasilenie??'Lekki'),wplyw=lista(r,'Wpływ na trening',x.wplyw.map(n=>[n,n]),w?.wplyw??x.wplyw[0])
    const od=pole('Od kiedy',{type:'date',required:true,min:w?'2000-01-01':x.odDnia,max:x.dzis,value:w?.dzien??x.dzis})
    const st=lista(r,'Teraz',[['trwa','Nadal trwa'],['ustąpił','Ustąpił']],w?.stan??'trwa'),koniec=pole('Kiedy ustąpił',{type:'date',min:od.value,max:x.dzis,value:w?.koniec??x.dzis})
    const ustaw=()=>{koniec.parentElement.hidden=st.value==='trwa';koniec.required=st.value!=='trwa';koniec.min=od.value}
    st.onchange=od.onchange=ustaw
    ustaw()
    const opis=Object.assign(el(el(d,'label','Opis (opcjonalny)'),'textarea'),{maxLength:500,rows:3,value:w?.opis??''})
    let pokaz=null
    if(x.trener){
      const l=el(d,'label')
      pokaz=Object.assign(el(l,'input'),{type:'checkbox',checked:w?.dlaTrenera??false})
      l.append(' Pokaż to zgłoszenie trenerowi')
      if(w?.dlaTrenera)el(d,'p','Gdy odznaczysz, trener straci dostęp do całego zgłoszenia, razem z wcześniejszymi wpisami.','sub')
    }else el(d,'p','Trener tego nie zobaczy, bo nie ma od Ciebie zakresu „Ból i dyskomfort” razem z „Treningi i raporty”. Możesz je dać w Moim koncie, w zakładce Zgody.','sub')
    const id=w?.id??klucz()
    przycisk(d,w?'Zapisz zmianę zgłoszenia':'Zapisz zgłoszenie',async()=>{
      if(![miejsca,od,koniec].every(e=>e.reportValidity()))return 'Uzupełnij zaznaczone pole.'
      try{await api('zapiszBol',{id,wersja:w?.wersja??0,dzien:od.value,miejsce:miejsca.value,strona:strona.value,nasilenie:nasilenie.value,wplyw:wplyw.value,opis:opis.value.trim(),stan:st.value,koniec:st.value==='trwa'?null:koniec.value,dlaTrenera:!!pokaz?.checked})}
      catch(e){if(e.message!=='409')throw e;await odswiez();return 'Zgłoszenie albo zgoda trenera zmieniły się w innym oknie. Sprawdź i spróbuj ponownie.'}
      await odswiez()
      return pokaz?.checked?'Zapisano. Trener zobaczy zgłoszenie w swoim One. Nie wysyłamy wiadomości poza One. Treningi wstrzymasz w „Pomoc i bezpieczeństwo”.':'Zapisano. Zgłoszenie widzisz tylko Ty. Treningi wstrzymasz w „Pomoc i bezpieczeństwo”.'
    },'glowny')
  }
  async function odswiez(){
    const x=await api('bol',{})
    if(!miejsce.isConnected)return
    miejsce.replaceChildren()
    if(mozna)formularz(miejsce,x,null)
    for(const [nazwa,l] of [['Trwa',x.zgloszenia.filter(w=>w.stan==='trwa')],['Ustąpiło',x.zgloszenia.filter(w=>w.stan!=='trwa')]]){
      if(!l.length)continue
      el(miejsce,'h2',nazwa+' · '+l.length)
      for(const w of l){
        const b=el(miejsce,'section','','zapis')
        b.dataset.zgloszenie=w.miejsce
        opisZgloszenia(b,w,{el})
        el(b,'p',w.dlaTrenera?w.odczyt?'Trener przeczytał · '+kiedy(w.odczyt):'Pokazane trenerowi, jeszcze nieprzeczytane':'Widzisz tylko Ty','sub')
        if(mozna)formularz(b,x,w)
        const u=el(b,'details')
        el(u,'summary','Usuń zgłoszenie')
        el(u,'p','Usuniemy je razem z wcześniejszymi wpisami. Trener też przestanie je widzieć.')
        przycisk(u,'Usuń na stałe · '+w.miejsce,async()=>{
          try{await api('usunBol',{id:w.id,wersja:w.wersja})}
          catch(e){if(e.message!=='409')throw e;await odswiez();return 'Zgłoszenie zmieniło się w innym oknie. Sprawdź je i spróbuj ponownie.'}
          await odswiez()
          return 'Usunięto zgłoszenie.'
        })
      }
    }
    if(!x.zgloszenia.length)el(miejsce,'p','Nie masz żadnych zgłoszeń.')
  }
  if(mozna)return odswiez()
  // Wcześniejsze wpisy osoba czyta i usuwa zawsze, także bez obowiązującej zgody.
  if((await api('bol',{})).zgloszenia.length)await odswiez()
}
async function bolPodopiecznego(cel,{root,el,przycisk,api}){
  const miejsce=el(root,'div')
  async function odswiez(){
    const x=await api('bol',{cel})
    if(!miejsce.isConnected)return
    miejsce.replaceChildren()
    el(miejsce,'p',x.podopieczny)
    el(miejsce,'p','Widzisz tylko zgłoszenia, które zawodnik Ci pokazał. To jego opis, a nie rozpoznanie. One nie ocenia, czy można trenować.','uwaga')
    for(const w of x.zgloszenia){
      const b=el(miejsce,'section','','zapis')
      b.dataset.zgloszenie=w.miejsce
      opisZgloszenia(b,w,{el})
      if(w.nowe)przycisk(b,'Przeczytane · '+w.miejsce,async()=>{
        try{await api('odczytBolu',{cel,id:w.id,wersja:w.wersja})}
        catch(e){if(!['404','409'].includes(e.message))throw e;await odswiez();return 'Zawodnik zmienił zgłoszenie. Wczytano aktualne.'}
        await odswiez()
        return 'Zawodnik zobaczy, że zgłoszenie zostało przeczytane.'
      },'glowny')
      else el(b,'p','Przeczytane','sub')
    }
    if(!x.zgloszenia.length)el(miejsce,'p','Nie ma zgłoszeń pokazanych Tobie.')
  }
  await odswiez()
}
export const CO_ILE_BOL=45000
// Przycisk ze zgłoszeniami na pulpicie trenera. Pyta w tle tylko na widocznej karcie i dopóki ten ekran stoi. Bez zakresu „Ból i dyskomfort” od choćby
// jednej osoby nie ma go wcale, a po cofnięciu zgody znika. O błędach i dostępie mówi kontrola panelu, nie ten przycisk.
export async function pilnujBolu(miejsce,{api,przycisk},otworz){
  let bylo=null
  const pokaz=z=>{
    const teraz=z.osoby.length?'Zgłoszenia bólu'+(z.nowe?' · '+z.nowe:''):''
    if(teraz===bylo)return
    const fokus=miejsce.contains(document.activeElement)
    bylo=teraz
    miejsce.replaceChildren()
    if(!teraz)return
    const b=przycisk(miejsce,teraz,otworz,z.nowe?'glowny':'')
    if(fokus)b.focus({preventScroll:true})
  }
  pokaz(await api('noweBole',{}))
  let trwa=false
  const sprawdz=async()=>{
    if(!miejsce.isConnected){clearInterval(co);document.removeEventListener('visibilitychange',sprawdz);return}
    if(trwa||document.hidden)return
    trwa=true
    try{const z=await api('noweBole',{});if(miejsce.isConnected)pokaz(z)}catch{}finally{trwa=false}
  }
  const co=setInterval(sprawdz,CO_ILE_BOL)
  document.addEventListener('visibilitychange',sprawdz)
}
// Lista dla trenera: kto zgłosił. Szczegóły są dopiero na ekranie osoby.
export async function widokZgloszen({root,el,przycisk,api},otworz){
  el(root,'p','Osoby, które pokazały Ci zgłoszenie bólu lub dyskomfortu. Nie wysyłamy o tym wiadomości poza One, więc zaglądaj tu przed treningiem.')
  const spis=el(root,'div')
  let bylo=null
  const pokaz=({osoby})=>{
    const teraz=JSON.stringify(osoby)
    if(teraz===bylo)return
    bylo=teraz
    spis.replaceChildren()
    for(const a of osoby){
      const l=el(spis,'div','','linia')
      l.dataset.osoba=a.nazwa
      el(l,'b',a.nazwa)
      el(l,'span',[a.nowe?'nowe · '+a.nowe:'przeczytane',a.trwa?'trwa od '+dzienPl(a.od):'ustąpiło'].join(' · '))
      przycisk(l,'Otwórz',()=>otworz('Ból i dyskomfort',a.id)).setAttribute('aria-label','Zgłoszenia · '+a.nazwa)
    }
    if(!osoby.length)el(spis,'p','Nikt nie pokazał Ci zgłoszenia. To nie znaczy, że nikogo nic nie boli.')
  }
  pokaz(await api('noweBole',{}))
  const co=setInterval(async()=>{
    if(!spis.isConnected)return clearInterval(co)
    if(document.hidden)return
    try{const z=await api('noweBole',{});if(spis.isConnected)pokaz(z)}catch{}
  },CO_ILE_BOL)
}
