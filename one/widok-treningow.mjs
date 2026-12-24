import {formularzOceny,odczucia} from './odczucia.mjs'
import {rozwinPomiar} from './widok-pomiaru.mjs'

const ZRODLA={fit:'plik FIT',gpx:'GPX · szacunek',telefon:'telefon',reczny:'wpis ręczny',biegamy:'BiegaMy.run'}
const kiedy=ms=>new Date(ms).toLocaleString('pl-PL',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Warsaw'})
const dzienMiesiaca=d=>d.slice(8)+'.'+d.slice(5,7)
const dwa=n=>String(n).padStart(2,'0')
const czas=s=>s>=3600?Math.floor(s/3600)+':'+dwa(Math.floor(s%3600/60))+':'+dwa(s%60):Math.floor(s/60)+':'+dwa(s%60)
const oddech=(w,brak)=>w.feel?odczucia[w.feel]:brak

// Dziennik zawodnika: każdy trening z odczuciami i rozmową. Trener (cel) widzi to samo bez tego, czego zawodnik mu nie pokazał.
export async function widokTreningow(cel,{root,el,przycisk,lista,api}){
  const zakres=cel?{cel}:{},narzedzia={el,lista,przycisk,api}
  el(root,'p',cel?'Treningi z okresu bieżącej zgody. Odczucia widzisz tylko pod tymi, które zawodnik Ci pokazał.':
    'Każdy zapisany trening. Pod każdym możesz zapisać, jak poszło, i pokazać to trenerowi.')
  const skroty=el(root,'div'),spis=el(root,'div','','treningi'),stopka=el(root,'div','','wiersz')
  let zdrowie
  function tekst(pole,t){el(pole,'p',t).style.overflowWrap='anywhere'}
  function rozmowaTrenera(blok,w,odswiez){
    if(!w.ocena)return el(blok,'p','Zawodnik nie pokazał Ci odczuć po tym treningu.','sub')
    el(blok,'b','Samopoczucie · '+oddech(w.ocena,'bez oceny'))
    if(w.ocena.comment)tekst(blok,w.ocena.comment)
    for(const o of w.odpowiedzi)tekst(blok,(o.aktualna?'Twoja odpowiedź · ':'Twoja odpowiedź do wcześniejszego wpisu · ')+kiedy(o.czas)+' · '+o.tekst)
    if(!w.znacznik)return
    const pole=el(el(blok,'label','Odpowiedz zawodnikowi'),'textarea')
    pole.maxLength=500
    pole.rows=2
    el(blok,'p','Jedna odpowiedź do tego wpisu. Zawodnik zobaczy ją pod treningiem i dostanie znak w Moim dniu.','sub')
    przycisk(blok,'Wyślij odpowiedź',async()=>{
      const t=pole.value.trim()
      if(!t)return 'Wpisz odpowiedź dla zawodnika.'
      try{await api('odpowiedzTreningu',{cel,dostawca:w.dostawca,id:w.id,znacznik:w.znacznik,tekst:t})}
      catch(e){
        if(e.message!=='409')throw e
        await odswiez()
        return 'Zawodnik zmienił wpis. Przeczytaj go i odpowiedz jeszcze raz.'
      }
      await odswiez()
      return 'Odpowiedź zapisana.'
    },'glowny')
  }
  function rozmowaZawodnika(blok,w,odswiez){
    if(w.ocena){
      el(blok,'b','Samopoczucie · '+oddech(w.ocena,'bez oceny'))
      if(w.ocena.comment)tekst(blok,w.ocena.comment)
      el(blok,'p',w.ocena.dlaTrenera?'Trener widzi ten wpis.':'Ten wpis widzisz tylko Ty.','sub')
    }
    for(const o of w.odpowiedzi){
      const r=el(blok,'div','','uwaga')
      el(r,'b',(o.nowa?'Nowa odpowiedź trenera · ':'Odpowiedź trenera · ')+kiedy(o.czas)+(o.aktualna?'':' · do wcześniejszego wpisu'))
      tekst(r,o.tekst)
      if(o.nowa)przycisk(r,'Przeczytane',async()=>{
        await api('odczytTreningu',{dostawca:w.dostawca,id:w.id,nr:o.nr})
        await odswiez()
      })
    }
    formularzOceny(blok,{ocena:w.ocena,mozna:w.mozna,zgoda:zdrowie?.odczucia,trening:true},{...narzedzia,
      api:(_,q)=>api('ocenaTreningu',{dostawca:w.dostawca,id:w.id,feel:q.feel,comment:q.comment,wersja:q.wersja,dlaTrenera:q.dlaTrenera})},odswiez)
    if(w.historia.length){
      const h=el(blok,'details')
      el(h,'summary','Wcześniejsze wersje wpisu · '+w.historia.length)
      for(const x of w.historia)tekst(h,kiedy(x.czas)+' · '+oddech(x,'bez oceny')+(x.comment?' · '+x.comment:''))
    }
  }
  function karta(blok,w){
    blok.replaceChildren()
    blok.dataset.trening=w.dostawca+'/'+w.id
    const dzien=new Date(w.dzien+'T12:00:00Z').toLocaleDateString('pl-PL',{weekday:'short',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})
    el(blok,'h2',dzien+(w.nazwa?' · '+w.nazwa:''))
    el(blok,'p',['Bieg',w.metry?(w.metry/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km':'',czas(w.czas),ZRODLA[w.dostawca]??'zegarek'].filter(Boolean).join(' · '))
    if(w.odcinki){
      el(blok,'p','Ten bieg jest przypisany do planu z odcinkami. Odczucia i odpowiedź są przy odcinkach.','sub')
      rozwinPomiar(blok,w.odcinki,cel,false,narzedzia)
      return
    }
    ;(cel?rozmowaTrenera:rozmowaZawodnika)(blok,w,()=>jeden(blok,w))
  }
  async function jeden(blok,w){
    const r=await api('treningi',{...zakres,dostawca:w.dostawca,id:w.id})
    zdrowie=r.zdrowie
    if(blok.isConnected)karta(blok,r.wpisy[0])
  }
  async function strona(od){
    const r=await api('treningi',{...zakres,...(od?{od}:{})})
    if(!spis.isConnected)return
    zdrowie=r.zdrowie
    skroty.replaceChildren()
    spis.replaceChildren()
    stopka.replaceChildren()
    if(r.czekaja?.length)el(skroty,'p','Czekają na Twoją odpowiedź · '+r.czekaja.length+' · '+r.czekaja.slice(0,5).map(w=>dzienMiesiaca(w.dzien)).join(', ')+(r.czekaja.length>5?' i wcześniejsze':''),'uwaga')
    if(r.nowe)el(skroty,'p','Nowe odpowiedzi trenera · '+r.nowe+(r.noweDni?.length?' · '+r.noweDni.map(dzienMiesiaca).join(', '):''),'uwaga')
    if(!r.ile)el(spis,'p',cel?'Brak treningów z okresu bieżącej zgody.':'Nie masz jeszcze zapisanych treningów.')
    for(const w of r.wpisy)karta(el(spis,'section','','zapis'),w)
    for(const w of r.wycofane??[]){
      const b=el(spis,'details','','zapis')
      el(b,'summary','Notatka przy wycofanym wpisie · '+w.dzien)
      tekst(b,oddech(w,'bez oceny')+(w.comment?' · '+w.comment:''))
      el(b,'p','Ten trening jest wycofany z dziennika. Trener nie widzi ani jego, ani notatki.','sub')
    }
    if(od)przycisk(stopka,'Nowsze treningi',()=>strona(Math.max(0,od-10)))
    if(r.dalej)przycisk(stopka,'Wcześniejsze treningi · '+(r.ile-r.dalej),()=>strona(r.dalej))
  }
  await strona(0)
}
