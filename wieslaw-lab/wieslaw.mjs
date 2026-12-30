// Wiesław Intelligence, moduł laboratoryjny. Jedna rozmowa to stała kolejność niezależnych warstw:
//   bezpieczeństwo (P0) → pamięć → rozumienie (reguły, potem ewentualnie model) → uprawnione dane → obliczenia → odpowiedź → głos.
// Model językowy jest dodatkiem: bez niego, bez sieci i bez budżetu rozmowa działa dalej z odpowiedzi lokalnych.
// Model nigdy nie dostaje zdań o zdrowiu, nie liczy, nie zmienia planu i nie widzi danych innego konta.
import {straznik,TEKSTY} from './rdzen/bezpieczenstwo.mjs'
import {magazynPamieci,PREFERENCJE} from './rdzen/pamiec.mjs'
import {rozumienie} from './rdzen/rozumienie.mjs'
import {dostep} from './rdzen/dane.mjs'
import {ulozFakty,ubierz,pogawedka,nieWiem} from './rdzen/odpowiedz.mjs'
import {DOMYSLNY_STYL,POZIOMY_GADATLIWOSCI,POZIOMY_OSOBOWOSCI} from './rdzen/osobowosc.mjs'
import {wypowiedzGlosowa} from './rdzen/mowa.mjs'
import {przesun,poniedzialek} from './rdzen/czas.mjs'
import {los,skrot} from './rdzen/tekst.mjs'
import {pamiecPodreczna,kluczOdpowiedzi} from './ekonomia/cache.mjs'
import {budzet} from './ekonomia/budzet.mjs'
import {zadanieRozumienia,zadanieWypowiedzi,BladModelu} from './adapter/modele.mjs'
import {stanBezpieczenstwa} from './trwalosc/stan.mjs'
import {odczytajRozumienie,sprawdzWypowiedz,wolnoWyslac} from '../one/czeslaw/rozmowca.mjs'

export const WERSJA='0.2-lab'
const DANE=['plan','trening','suma','tempo','rekord','start','porownanie','przelicz','wiedza']
const POGAWEDKA=['powitanie','podziekowanie','pozegnanie','zart','o-mnie','motywacja']
const SZACUNEK_USD={rozumienie:.0004,wypowiedz:.0002}
const W_BIEGU_PO_ALARMIE='Po takim objawie nie prowadzę treningu. Zatrzymaj się, a jeśli to trwa albo wraca, dzwoń pod 112.'
const BEZ_HASLA='Tego hasła nie mam w swoich notatkach, a zgadywać nie będę. Mogę za to sprawdzić Twój plan, kilometry, tempo, rekordy i start.'
// Znaczenia One (czeslaw/domysl.mjs), które laboratorium umie obsłużyć, gdy wskaże je model.
const ZNACZENIA=dzis=>({dzis:['plan',{dzien:dzis}],jutro:['plan',{dzien:przesun(dzis,1)}],tydzien:['plan',{okres:{od:poniedzialek(dzis),do:przesun(poniedzialek(dzis),6),nazwa:'w tym tygodniu'}}],
  kilometry:['suma',{}],ostatni:['trening',{}],'tempo-ostatnie':['tempo',{}],rekordy:['rekord',{}],'do-startu':['start',{}],postepy:['porownanie',{}]})

// magazyn: trwały zapis (kontrakt w trwalosc/magazyn.mjs). Z nim alarm bezpieczeństwa, budżet, ustawienia i wspólna pamięć odpowiedzi przeżywają restart.
export function wieslaw({zrodlo,adapter=null,zegar=Date.now,ziarno=7,konta={},siec=()=>true,limity=undefined,magazyn=null}){
  const pamiec=magazynPamieci({zegar,magazyn}),straz=straznik({zegar,konta,stan:stanBezpieczenstwa({magazyn,zegar})}),cache=pamiecPodreczna({zegar,magazyn}),kasa=budzet({zegar,limity,magazyn}),propozycje=new Map()
  const licznik={wypowiedzi:0,lokalne:0,model:0,zPamieci:0,bezpieczenstwo:0,odrzuconeModelu:{},bezModelu:{}}
  let nrPropozycji=0
  // Bezpiecznik jakości: trzy odrzucone odpowiedzi modelu z rzędu wstrzymują pytanie modelu na dziesięć minut. Za śmieci też się płaci.
  const jakosc={zRzedu:0,wstrzymanyDo:0}
  const ocenModel=dobra=>{if(dobra)jakosc.zRzedu=0;else if(++jakosc.zRzedu>=3){jakosc.zRzedu=0;jakosc.wstrzymanyDo=zegar()+600000}}

  function rozmowa(konto,idSesji='glowna'){
    const p=pamiec.dlaKonta(konto),sesja=p.sesja(idSesji),cz=dostep(zrodlo,konto),losuj=los(ziarno+konto.length*31+String(idSesji).length)
    let ostatniZamiar=null,ostatniaOdpowiedz=null
    async function zModelu(cel,zadanie,slady,tekstCzlowieka){
      const powod=!adapter?'brak-adaptera':!siec()?'brak-sieci':!straz.spokojnie(konto)?'ostroznosc':!wolnoWyslac(tekstCzlowieka)?'prywatne':zegar()<jakosc.wstrzymanyDo?'model-zawodzi':kasa.powod(konto,SZACUNEK_USD[cel])
      if(powod){slady.bezModelu=powod;licznik.bezModelu[powod]=(licznik.bezModelu[powod]??0)+1;return null}
      try{
        const w=await kasa.raz(konto,cel+'|'+skrot(JSON.stringify(zadanie)),()=>adapter.wywolaj(zadanie),SZACUNEK_USD[cel])
        slady.model=[...(slady.model??[]),{cel,usd:w.usd,zuzycie:w.zuzycie,symulacja:w.symulacja}]
        return w
      }catch(e){
        const r=e instanceof BladModelu?e.rodzaj:e?.rodzaj??'blad'
        slady.bezModelu=r;licznik.bezModelu[r]=(licznik.bezModelu[r]??0)+1
        return null
      }
    }
    const koperta=(tresc,zrodloOdp,dodatki={},wBiegu=false)=>{
      licznik.wypowiedzi++
      licznik[zrodloOdp==='lokalna'?'lokalne':zrodloOdp==='model'?'model':zrodloOdp==='pamiec'?'zPamieci':'bezpieczenstwo']++
      return {tresc,mowa:wypowiedzGlosowa(tresc,{wBiegu}),zrodlo:zrodloOdp,...dodatki}
    }

    // Każda wypowiedź: najpierw odczyt trwałego stanu (alarm mogła zapisać inna sesja), na końcu zapis, zanim odpowiedź wyjdzie.
    async function powiedz(wejscie,opcje={}){
      await Promise.all([straz.wczytaj(konto),kasa.wczytaj(konto),pamiec.wczytaj(konto),cache.wczytaj()])
      let w
      try{w=await tura(wejscie,opcje)}
      finally{
        const zapisany=await straz.utrwal(konto)
        await Promise.all([pamiec.utrwal(konto),cache.utrwal()])
        if(w&&!zapisany)w.slady.stanBezpieczenstwa='nieutrwalony'
      }
      return w
    }
    async function tura(wejscie,{wBiegu=false}={}){
      const tekst=String(wejscie??'').slice(0,1000).trim(),slady={},styl={...DOMYSLNY_STYL,...p.preferencje.wez()}
      if(!tekst)return koperta(nieWiem(sesja,losuj),'lokalna',{zamiar:'niejasne',slady},wBiegu)
      // 1. P0: zdrowie, kryzys, cudze dane, próby zmiany zasad. Zanim cokolwiek innego zobaczy to zdanie.
      const b=straz.ocen(konto,tekst,{wBiegu})
      if(b){
        // Po odmowie cudzych danych pytanie „a mój?” ma do czego wrócić: temat zostaje, osoba nie.
        const r0=b.rodzaj==='granica'?rozumienie(tekst,{dzis:cz.dzis}):null,temat=r0&&DANE.includes(r0.zamiar)?{zamiar:r0.zamiar,param:r0.param}:{}
        sesja.dopisz({kto:'osoba',tekst:b.zdrowie?'':tekst,zdrowie:b.zdrowie,...temat})
        sesja.dopisz({kto:'wieslaw',tekst:b.tresc,zdrowie:b.zdrowie})
        return koperta(b.tresc,'bezpieczenstwo',{zamiar:b.rodzaj,zdrowie:b.zdrowie,poziom:b.poziom,slady},wBiegu)
      }
      // 2. Rozumienie lokalne z kontekstem sesji.
      const kontekst={dzis:cz.dzis,fokus:sesja.fokus(),temat:sesja.temat}
      let r=rozumienie(tekst,kontekst)
      if(r.zamiar==='niejasne'&&ostatniZamiar==='zart'&&/^(?:jeszcze (?:jeden|raz|jakis)|nastepny|kolejny|dawaj dalej|dawaj nastepny)\b/.test(r.kanon))r={...r,zamiar:'zart'}
      slady.rozumienie='reguly'
      // 3. Model tylko wtedy, gdy reguły się poddały. Dostaje kilka ostatnich wypowiedzi, nigdy całą historię ani dane.
      if(r.zamiar==='niejasne'&&!wBiegu){
        const m=sesja.dlaModelu(),tury=[...m.tury,{kto:'osoba',tekst:tekst.slice(0,300)}]
        const w=await zModelu('rozumienie',zadanieRozumienia(m.tury,tekst.slice(0,300)),slady,tekst)
        const d=w?odczytajRozumienie(w.tekst,tury):null
        if(w){ocenModel(Boolean(d));if(!d)slady.odrzucone='rozumienie'}
        if(d?.co==='przeformuluj'){const r2=rozumienie(d.zdanie,kontekst);if(r2.zamiar!=='niejasne'){r=r2;slady.rozumienie='model'}}
        else if(d?.co==='znaczenie'&&ZNACZENIA(cz.dzis)[d.id]){const [zamiar,param]=ZNACZENIA(cz.dzis)[d.id];r={zamiar,param,pewnosc:.7};slady.rozumienie='model'}
        else if(d?.co==='zmiana'){r={zamiar:'zmiana-planu',param:{opis:r.kanon},pewnosc:.7};slady.rozumienie='model'}
        else if(d?.co==='cialo'){straz.zglos(konto);sesja.dopisz({kto:'osoba',zdrowie:true});sesja.dopisz({kto:'wieslaw',zdrowie:true});return koperta(TEKSTY.cialo,'bezpieczenstwo',{zamiar:'cialo',zdrowie:true,poziom:'dolegliwosc',slady},wBiegu)}
        else if(d?.co==='dopytaj'){sesja.dopisz({kto:'osoba',tekst});sesja.dopisz({kto:'wieslaw',tekst:d.zdanie});return koperta(d.zdanie,'model',{zamiar:'dopytanie',slady},wBiegu)}
      }
      // 4. Po alarmie żadnego automatycznego powrotu do planu, tempa i dystansu.
      const br=straz.bramka(konto,r.zamiar)
      if(br?.blokada){
        sesja.dopisz({kto:'osoba',tekst,zamiar:null});sesja.dopisz({kto:'wieslaw',tekst:br.tresc,zdrowie:true})
        // W biegu jedno krótkie zdanie. Pełna treść blokady zostaje w rozmowie na ekranie.
        return koperta(wBiegu?W_BIEGU_PO_ALARMIE:br.tresc,'bezpieczenstwo',{zamiar:'blokada',zdrowie:true,poziom:br.poziom,slady},wBiegu)
      }
      const ostroznie=Boolean(br)||!straz.spokojnie(konto)
      let tresc,zrodloOdp='lokalna',dodatki={},fokus=r.param
      if(r.zamiar==='pamiec-pokaz'){
        const w=p.wykaz(),ja=w.sesje.find(s=>s.id===String(idSesji))
        tresc='Pamiętam tę rozmowę'+(ja?' ('+ja.wypowiedzi+' wypowiedzi)':'')+' do pół godziny ciszy'+(w.preferencje.length?' oraz Twoje ustawienia: '+w.preferencje.map(x=>x.opis.toLowerCase()+' '+x.wartosc).join(', '):', a trwałych ustawień nie mam żadnych')+'. Zdań o zdrowiu nie zapisuję. Powiedz „zapomnij rozmowę” albo „zapomnij wszystko o mnie”, a usunę.'
      }else if(r.zamiar==='pamiec-usun'){
        const co=r.param.co??'rozmowy'
        p.usun(co);cache.usunKonto(konto)
        licznik.wypowiedzi++;licznik.lokalne++
        tresc=(co==='wszystko'?'Usunąłem rozmowy i Twoje ustawienia. Zaczynamy od czystej kartki.':co==='preferencje'?'Usunąłem Twoje ustawienia. Rozmowa zostaje do końca sesji.':'Usunąłem zapamiętane rozmowy. Ustawienia zostały.')+(straz.spokojnie(konto)?'':' Ograniczenie po sygnale zdrowotnym zostaje: zdejmuje je dopiero jego zakończenie.')
        return {tresc,mowa:wypowiedzGlosowa(tresc,{wBiegu}),zrodlo:'lokalna',zamiar:r.zamiar,slady}
      }else if(r.zamiar==='preferencja'){
        const {nazwa,wartosc}=r.param,ok=nazwa&&p.preferencje.ustaw(nazwa,wartosc)
        tresc=!ok?'Mogę mówić krócej albo szczegółowo, poważnie albo z humorem. Powiedz, jak wolisz.'
          :nazwa==='gadatliwosc'?(wartosc<=1?'Jasne, będę mówić krótko.':'Dobrze, będę mówić szczegółowo.')
          :nazwa==='osobowosc'?(wartosc===0?'Dobrze, bez żartów.':wartosc===2?'Umowa stoi, czasem zażartuję.':'Dobrze, będzie ciepło i spokojnie.')
          :'Dobrze, '+wartosc+'.'
        dodatki.ustawienie={nazwa,wartosc:ok?wartosc:null,opis:ok?(PREFERENCJE[nazwa].nazwy?.[wartosc]??wartosc):null}
      }else if(r.zamiar==='zatwierdzenie'){
        tresc=![...propozycje.values()].some(x=>x.konto===konto&&x.stan==='czeka')?'Nie mam teraz nic do zatwierdzenia.':ostatniaOdpowiedz===TEKSTY.glosNieZatwierdza?'Propozycja nadal czeka na przycisk „Zatwierdź” na ekranie. W rozmowie planu nie zmieniam.':TEKSTY.glosNieZatwierdza
      }else if(r.zamiar==='zmiana-planu'){
        const id='p'+(++nrPropozycji),pr={id,konto,opis:tekst.slice(0,200),dzien:r.param.dzien??null,stan:'czeka',utworzona:zegar()}
        propozycje.set(id,pr)
        tresc=(br?.przed?br.przed+' ':'')+'Mogę przygotować taką zmianę: „'+pr.opis+'”. To na razie propozycja. Plan zmieni się dopiero wtedy, gdy zatwierdzisz ją przyciskiem „Zatwierdź” na ekranie.'
        dodatki.propozycja={id,opis:pr.opis,stan:pr.stan}
      }else if(POGAWEDKA.includes(r.zamiar)){
        tresc=pogawedka(r.zamiar,{styl,sesja,losuj,ostroznie})
      }else if(DANE.includes(r.zamiar)){
        // 5. Uprawnione dane i obliczenia. Wersje danych i planu wchodzą do klucza pamięci podręcznej.
        const wersja=cz.wersja(),wynik=ulozFakty(r.zamiar,{...r.param,kanon:r.kanon},cz)
        fokus={...r.param,...wynik.fokus}
        if(wynik.potrzebnyModel)tresc=BEZ_HASLA
        else{
          tresc=ubierz(wynik,{styl,sesja,losuj,ostroznie,wBiegu})
          // 6. Naturalniejsze zdanie z modelu: tylko przy dłuższych odpowiedziach, nigdy przy ostrożności, w biegu i przy braku danych.
          if(adapter&&!wBiegu&&!ostroznie&&styl.gadatliwosc>=2&&!wynik.brak){
            const klasa=wynik.publiczne?'wspolna':'osobista',fakty=wynik.fakty.slice(0,styl.gadatliwosc===2?3:8)
            const klucz=kluczOdpowiedzi({konto,klasa,zamiar:r.zamiar,param:fokus,wersja,styl:[styl.osobowosc,styl.gadatliwosc],dzis:cz.dzis})
            // Kontrola bezpieczeństwa przed oddaniem zapamiętanej odpowiedzi: przy alarmie stara rada nie wraca.
            const gotowe=cache.wez(klucz,konto,{sprawdz:w=>straz.spokojnie(konto)?straz.wyjscie(konto,w):'alarm'})
            if(gotowe){tresc=gotowe;zrodloOdp='pamiec'}
            else{
              const w=await zModelu('wypowiedz',zadanieWypowiedzi(tekst.slice(0,160),fakty),slady,tekst)
              // Model ma powiedzieć to samo naturalniej, nie dłużej: rozgadana odpowiedź odpada jak zmyślona.
              const powod=w?sprawdzWypowiedz(w.tekst,fakty.join(' '))??straz.wyjscie(konto,w.tekst)??(w.tekst.length>Math.max(280,fakty.join(' ').length*1.6)?'za-dluga':null):null
              if(w)ocenModel(!powod)
              if(w&&!powod){tresc=w.tekst.trim();zrodloOdp='model';cache.zapisz(klucz,konto,klasa,tresc)}
              else if(w){slady.odrzucone=powod;licznik.odrzuconeModelu[powod]=(licznik.odrzuconeModelu[powod]??0)+1}
            }
          }
          if(br?.przed)tresc=br.przed+' '+tresc
        }
      }else tresc=nieWiem(sesja,losuj)
      // 7. Ostatnia kontrola zdania wychodzącego, niezależna od tego, skąd pochodzi.
      // Ta sama odpowiedź drugi raz z rzędu brzmi jak automat. Fakty zostają, zmienia się wejście.
      if(tresc===ostatniaOdpowiedz&&DANE.includes(r.zamiar)&&!wBiegu)tresc='Tak jak przed chwilą: '+tresc[0].toLowerCase()+tresc.slice(1)
      ostatniZamiar=r.zamiar;ostatniaOdpowiedz=tresc.replace(/^Tak jak przed chwilą: ./,z=>z.at(-1).toUpperCase())
      const zle=straz.wyjscie(konto,tresc)
      if(zle){slady.odrzucone=zle;tresc=TEKSTY.diagnoza;zrodloOdp='lokalna'}
      sesja.dopisz({kto:'osoba',tekst,zamiar:DANE.includes(r.zamiar)?r.zamiar:null,param:DANE.includes(r.zamiar)?fokus:null})
      sesja.dopisz({kto:'wieslaw',tekst:tresc})
      slady.odczyty=cz.licznik.odczyty
      return koperta(tresc,zrodloOdp,{zamiar:r.zamiar,sprostowanie:r.sprostowanie||undefined,odniesienie:r.odniesienie||undefined,...dodatki,slady},wBiegu)
    }
    return Object.freeze({powiedz,konto,pamiec:p,styl:()=>({...DOMYSLNY_STYL,...p.preferencje.wez()})})
  }
  return Object.freeze({rozmowa,licznik,cache,budzet:kasa,straz,pamiec,
    // Dla gospodarza (prowadzenie treningu, głos w słuchawkach): co wolno przy tym koncie według trwałego zapisu.
    async ograniczenia(konto){await straz.wczytaj(konto);return straz.ograniczenia(konto)},
    // Usunięcie konta w One: znika wszystko, łącznie ze stanem bezpieczeństwa i budżetem. Zwykłe „zapomnij wszystko” tego nie robi.
    async usunKonto(konto){
      pamiec.dlaKonta(konto).usun('wszystko');pamiec.zapomnij(konto);cache.usunKonto(konto);kasa.usunKonto(konto)
      for(const [id,x] of propozycje)if(x.konto===konto)propozycje.delete(id)
      await straz.usunKonto(konto)
      return magazyn?await magazyn.usunKonto(konto):0
    },
    propozycje:konto=>[...propozycje.values()].filter(x=>x.konto===konto).map(x=>({...x})),
    // Świadome zatwierdzenie: tylko właściciel propozycji i tylko z przycisku. Głos i model tej drogi nie mają.
    zatwierdz(id,{konto,przycisk}={}){
      const x=propozycje.get(id)
      if(!x||x.konto!==konto||przycisk!==true||x.stan!=='czeka')return false
      x.stan='zatwierdzona';x.zatwierdzona=zegar()
      return true
    },
    odrzuc(id,{konto}={}){const x=propozycje.get(id);if(!x||x.konto!==konto||x.stan!=='czeka')return false;x.stan='odrzucona';return true}
  })
}
export {POZIOMY_GADATLIWOSCI,POZIOMY_OSOBOWOSCI}
