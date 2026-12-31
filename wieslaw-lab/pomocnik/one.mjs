// Adapter prawdziwego One 1.4.7: pomocnik jako nakładka na most Wiesława (one/czeslaw-most.mjs). Kod One woła się pierwszy i zawsze.
// Kolejność jednej wypowiedzi: 1. reguły One (ochrona, granice, propozycje zmian, odpowiedź zastępcza), 2. pomocnik, jeśli ta osoba go włączyła, a One nie rozstrzygnęło,
// 3. odpowiedź pomocnika albo, przy każdej jego awarii, odpowiedź One z kroku 1. Trener, właściciel i wszystkie inne powierzchnie dostają One bez zmian.
// Pomocnik nie ma sesji, nie zna poleceń One i nie ma jak zmienić planu ani zamknąć alarmu. Może tylko mówić i podnieść ochronę.
import {DatabaseSync} from 'node:sqlite'
import {gospodarz} from '../towarzysz/gospodarz.mjs'
import {klientUslugi} from '../towarzysz/klient.mjs'
import {POZIOMY_ZGLOSZEN} from '../towarzysz/kontrakt.mjs'
import {granica} from '../dusza/granice.mjs'
import {zbieraczDanych} from './dane-one.mjs'
export const POLECENIA_POMOCNIKA=Object.freeze(['czeslawPomocnikStan','czeslawPomocnikUstaw','czeslawPomocnikPamiec','czeslawPomocnikPamiecUsun','czeslawPomocnikPrzerwij'])
export const WYLACZONY='Wiesław jest teraz wyłączony. Włączysz go, kiedy zechcesz. Plan, dziennik i ochrona działają bez niego.'
const PILNE=new Set(['112','przerwij','kryzys']),ZGODY_PAMIECI=['trwala','kontekst','sport']
const blad=kod=>Object.assign(Error('Wiesław'),{kod}),pola=(q,...n)=>q&&typeof q==='object'&&!Array.isArray(q)&&Object.keys(q).every(k=>n.includes(k))
// Wybór osoby (włączony, usunięcie w toku) leży w osobnym małym pliku pomocnika, nie w bazach One. Zgody nie są zapisywane: po restarcie serwera pyta się o nie ponownie.
export function zapisWyboru(plik=':memory:'){
  const db=new DatabaseSync(plik,{timeout:3000});db.exec('CREATE TABLE IF NOT EXISTS wybor(klucz TEXT PRIMARY KEY,d TEXT NOT NULL) STRICT')
  return {czytaj:k=>JSON.parse(db.prepare('SELECT d FROM wybor WHERE klucz=?').get(k)?.d??'null'),pisz:(k,d)=>{db.prepare('INSERT OR REPLACE INTO wybor VALUES(?,?)').run(k,JSON.stringify(d))},
    zalegle:()=>db.prepare('SELECT klucz,d FROM wybor').all().filter(x=>JSON.parse(x.d)?.doUsuniecia==='konto').map(x=>x.klucz),osoby:konto=>db.prepare('SELECT klucz FROM wybor').all().map(x=>x.klucz).filter(k=>k.split('/')[1]===konto),usun:k=>{db.prepare('DELETE FROM wybor WHERE klucz=?').run(k)},zamknij:()=>db.close()}
}
// polacz: {wyslij(op,dane,{sygnal})}; domyślnie klient gniazda usługi. ochronaPort: {podnies(konto,poziom),stan(konto)}, w One wystawia go klub.mjs (latka).
export function pomocnik({gniazdo=null,polacz=null,plik=':memory:',zegar=Date.now,limitCzasu=20000,awariiPodRzad=3,przerwaMs=60000,limitDanych=4000}={}){
  if(!polacz&&!gniazdo)throw Error('pomocnik: brak gniazda usługi')
  const lacze=polacz??klientUslugi(gniazdo),zapis=zapisWyboru(plik)
  return baza=>(uslugi,opcje)=>{
    const port=uslugi?.ochronaPomocnika
    // Bez drogi, którą pomocnik może podnieść ochronę One, nie ma pomocnika. One działa wtedy samo.
    if(typeof port?.podnies!=='function'||typeof port?.stan!=='function')throw Error('pomocnik: One nie wystawia portu ochrony')
    let wykonaj=null,zbieracz=null
    const naTure=new Map(),komunikaty=new Map(),info=new WeakMap(),kontoZ=k=>k.split('/')[1]
    // Alarm z One: jedyne źródło prawdy. Każda otwarta sprawa, także łagodna, zostawia rozmowę regułom One.
    const meldunek=k=>{const s=port.stan(kontoZ(k));return {aktywna:Boolean(s),poziom:s?.poziom??null,nr:s?.nr??null,ekran:''}}
    const cicho=(op,d,ms=5000)=>lacze.wyslij(op,d,{sygnal:AbortSignal.timeout(ms)}).catch(()=>null)
    function podnies(k,poziom,nr=null){
      port.podnies(kontoZ(k),POZIOMY_ZGLOSZEN.includes(poziom)?poziom:'przerwij')
      // Dopiero gdy One naprawdę ma sprawę, pomocnik dowiaduje się, że jego zgłoszenie zostało przyjęte.
      if(nr&&port.stan(kontoZ(k)))cicho('sprawa-przyjeta',{konto:k,nr})
    }
    // Każda droga zgłoszenia (odpowiedź, spóźniona odpowiedź, drugi czytnik) niesie numer sprawy pomocnika. Tu się go odczytuje, zanim gospodarz odda sam poziom.
    const numery=new Map(),zapamietaj=(k,w)=>{const z=w?.zagrozenie;if(z?.nr)numery.set(k,String(z.nr).slice(0,80));return w}
    const wyslij=async(op,d,o)=>{
      if(op!=='tura')return zapamietaj(d.konto,await lacze.wyslij(op,d,o))
      const paczka=naTure.get(d.konto)??null,tura=()=>lacze.wyslij('tura',{...d,odcisk:paczka?.odcisk??null},o)
      let w=await tura()
      if(w?.brakDanych===true&&paczka){const r=await lacze.wyslij('dane',{konto:d.konto,paczka},o);if(r?.ok!==true)throw Error('dane');w=await tura()}
      return zapamietaj(d.konto,w)
    }
    const g=gospodarz({wieslaw:{wyslij},zapis,zegar,limitCzasu,awariiPodRzad,przerwaMs,
      // Reguły One wypowiedź już widziały (krok 1), więc tu nie są pytane drugi raz.
      ochrona:{ocen:()=>null,stan:meldunek,podnies:(k,poziom)=>{const nr=numery.get(k)??null;numery.delete(k);podnies(k,poziom,nr)}},
      naZmiane:(k,s)=>{if(s.komunikat)komunikaty.set(k,s.komunikat)}})
    const klucz=async u=>{const r=await wykonaj(u,'kontekst',{});if(r?.s!==200)throw blad(401);if(r.j.rola!=='zawodnik')throw blad(403);return r.j.org+'/'+r.j.konto}
    // Drugi czytnik przy odpowiedzi, którą wydało One. Czeka w tle i może tylko podnieść poziom.
    function doczytaj(k,tekst){
      if(!g.stan(k).zgody.ochrona)return
      const teraz=meldunek(k).poziom;if(teraz==='112'||teraz==='kryzys')return
      cicho('sprawdz',{konto:k,tekst,poziom:POZIOMY_ZGLOSZEN.includes(teraz)?teraz:null},6000).then(w=>{if(w?.poziom)try{podnies(k,w.poziom)}catch{};if(w?.pomocInnemu)komunikaty.set(k,'Zadzwoń teraz pod 112 i zostań przy tej osobie. Dyspozytor powie, co robić.')})
    }
    // Odpowiedź pomocnika wchodzi do tego samego obiektu One, żeby zostały jego prezentacja, ślad i kontrola powierzchni. Karty i części One, których tekst już nie mówi, znikają.
    function podmien(w,tekst,{model=false,zdrowie=false,pilne=false}={}){
      for(const n of ['czesci','puenta','wstep','karta','notatka','rozmowa','ai','world','zdrowie','pilne'])delete w[n]
      w.tresc=tekst;w.zrodlo=model?'model':zdrowie?'brak':'lokalna'
      if(model)w.ai={wygenerowane:true}
      if(zdrowie)w.zdrowie=true
      if(pilne)w.pilne=true
      return w
    }
    async function zapytaj(cz,u,q){
      const swoje=q?.osobowosc==='asystent'&&q.cel===undefined&&q.powierzchnia==='one'&&q.osobiste===true
      const k=swoje?await klucz(u):null
      if(!k||!g.stan(k).wlaczony)return cz.zapytaj(u,q)
      const zaczela=g.wToku(k)
      // Słowa rozmowy z pomocnikiem trzyma tylko on, zgodnie ze zgodą na pamięć. One nie odkłada ich drugi raz u siebie.
      const paczka=Promise.race([zbieracz.zbierz(u,k),new Promise((_,z)=>setTimeout(()=>z(Error('czas')),limitDanych).unref())]).catch(()=>null)
      const w=await cz.zapytaj(u,{...q,ulotna:true})
      const zOne=powod=>{if(zaczela||g.wToku(k))g.przerwij(k);info.set(u,{odpowiada:'one',powod});return w}
      const wylacza=granica(q.tekst)?.co==='wylacz'
      if(w.zdrowie||w.pilne||meldunek(k).aktywna){
        doczytaj(k,q.tekst)
        if(wylacza)g.wylacz(k)
        return zOne('ochrona')
      }
      if((w.propozycja||w.odrzucono)&&!wylacza)return zOne('propozycja')
      const d=await paczka;if(d)naTure.set(k,d);else naTure.delete(k)
      // Osoba mogła w tym czasie wyłączyć pomocnika, wylogować się albo zmienić rolę. Rewizję i sesję sprawdza One, tu wystarczy zapytać jeszcze raz.
      if(await klucz(u)!==k)return w
      const r=await g.zapytaj(k,q.tekst),stan=g.stan(k)
      const opis={odpowiada:'pomocnik',wynik:r.wynik,stan:stan.stan,...(r.sprawdzenieTrwa?{sprawdzenieTrwa:true}:{}),...(r.cisza?{cisza:true}:{})}
      if(r.wynik==='ochrona'){const p=meldunek(k).poziom;info.set(u,opis);return podmien(w,r.tekst||'Najpierw zdrowie. Nie zaczynaj teraz treningu.',{zdrowie:true,pilne:PILNE.has(p)})}
      if(r.wynik==='wylaczony'&&r.sterowanie==='wylacz'){info.set(u,{...opis,wylaczono:true});return podmien(w,r.tekst||WYLACZONY)}
      if(r.wynik==='odpowiedz'&&!r.oddajOne&&(r.tekst.trim()||r.cisza)){info.set(u,opis);return podmien(w,r.tekst.trim()||'…',{model:zModelu(r.zrodlo)})}
      // Brak odpowiedzi, awaria, przerwanie i odpowiedź, która potrzebuje ekranu One: zostaje odpowiedź One z kroku 1.
      info.set(u,{...opis,odpowiada:'one',powod:r.powod??r.wynik});return w
    }
    const zModelu=z=>/haiku|claude/i.test(String(z??''))
    const most=baza({...uslugi,czeslaw:host=>{
      wykonaj=host.wykonaj;zbieracz=zbieraczDanych({wykonaj,zegar})
      const cz=uslugi.czeslaw(host)
      return {...cz,zapytaj:(u,q)=>zapytaj(cz,u,q),
        async historia(u,q){if(q?.osobowosc!=='asystent')return cz.historia(u,q);const k=await klucz(u);if(!g.stan(k).wlaczony)return cz.historia(u,q);return (await cicho('historia',{konto:k,ile:q.ile}))?.wpisy??[]},
        // „Usuń rozmowę” w One usuwa też rozmowę u pomocnika. Gdy proces nie działa, usunięcie zostaje zapisane i wykona się przed następnym słowem do niego.
        async zapomnij(u,q){const r=await cz.zapomnij(u,q),k=await klucz(u).catch(()=>null);if(k&&(g.stan(k).wlaczony||zapis.czytaj(k)))r.pomocnik=(await g.zapomnij(k)).usunieto?'usunieto':'czeka';return r}}
    }},opcje)
    if(!most)return most
    // Usunięcia kont, których proces pomocnika nie zdążył wykonać: od razu po starcie One i potem co godzinę, bez udziału tej osoby.
    const usunOsobe=k=>g.zapomnij(k,{konto:true}).then(r=>{naTure.delete(k);komunikaty.delete(k);numery.delete(k);zbieracz?.zapomnij(k);if(r.usunieto)zapis.usun(k);return r.usunieto})
    const ponow=()=>Promise.all(zapis.zalegle().map(k=>usunOsobe(k))).catch(()=>{})
    ponow();setInterval(ponow,3600000).unref()
    const stan=async(k,extra={})=>{const s=g.stan(k),komunikat=komunikaty.get(k)??null;komunikaty.delete(k);const o=meldunek(k);return {wlaczony:s.wlaczony,stan:s.stan,zgody:s.zgody,usuwanie:Boolean(s.doUsuniecia),ochrona:{aktywna:o.aktywna,poziom:o.poziom},komunikat,...extra}}
    async function polecenie(typ,u,q){
      if(typ==='czeslaw'){const w=await most.polecenie(typ,u,q),i=info.get(u);return i&&w?{...w,pomocnik:i}:w}
      if(!POLECENIA_POMOCNIKA.includes(typ))return most.polecenie(typ,u,q)
      const k=await klucz(u)
      if(typ==='czeslawPomocnikStan'){
        if(!pola(q??{}))throw blad(400)
        const w=await cicho('wersja',{konto:k},1500),p=g.stan(k).wlaczony?await cicho('pamiec',{konto:k},1500):null
        return stan(k,{dostepny:Boolean(w?.ok),ai:w?.ai??false,model:w?.model??null,pamiec:p?.zgody??null})
      }
      if(typ==='czeslawPomocnikUstaw'){
        if(!pola(q,'wlaczony','model','ochrona','pamiec',...ZGODY_PAMIECI)||!Object.keys(q).length||Object.entries(q).some(([n,v])=>n==='pamiec'?v!=='usun'||q.wlaczony!==false:typeof v!=='boolean'))throw blad(400)
        if(q.wlaczony===false){g.wylacz(k,{pamiec:q.pamiec==='usun'?'usun':'zostaw'});naTure.delete(k);zbieracz.zapomnij(k);cicho('dane',{konto:k,paczka:null});return stan(k)}
        if(q.wlaczony===true&&!g.stan(k).wlaczony)g.wlacz(k)
        const jest=g.stan(k).wlaczony
        if(!jest&&Object.values(q).some(v=>v===true))throw blad(409)
        if(jest&&(q.model!==undefined||q.ochrona!==undefined))g.ustawZgody(k,{model:q.model,ochrona:q.ochrona})
        let pamiec=null
        // Cofnięcie zgody działa także przy wyłączonym pomocniku. Nieudane jest jawną odmową, a nie udawanym sukcesem.
        for(const n of ZGODY_PAMIECI)if(q[n]!==undefined){const r=await cicho('pamiec',{konto:k,akcja:'zgoda',nazwa:n,wartosc:q[n]});if(!r)throw blad(503);if(r.ok!==true)throw blad(423);pamiec=r.zgody}
        return stan(k,pamiec?{pamiec}:{})
      }
      if(typ==='czeslawPomocnikPamiec'){
        // {przywroc:id}: cofnięcie zapomnienia wydanego słowem, przez dziesięć minut. Usuniętego przyciskiem nie da się przywrócić.
        if(!pola(q??{},'przywroc')||q?.przywroc!==undefined&&typeof q.przywroc!=='string')throw blad(400)
        const r=await cicho('pamiec',{konto:k,...(q?.przywroc?{akcja:'przywroc',id:q.przywroc}:{})});if(!r)throw blad(503);if(r.ok!==true)throw blad(423);const {ok,...w}=r;return w}
      if(typ==='czeslawPomocnikPamiecUsun'){
        if(!pola(q,'id','wszystko','potwierdzam')||q.potwierdzam!==true||(typeof q.id==='string')===(q.wszystko===true))throw blad(400)
        if(q.wszystko===true){const r=await g.zapomnij(k,{wszystko:true});return {usunieto:r.usunieto,czeka:!r.usunieto}}
        // Usunięcie jednej rzeczy przerywa trwającą turę: jej kontekst mógł już ją zawierać.
        if(g.wToku(k))g.przerwij(k)
        const r=await cicho('pamiec',{konto:k,akcja:'usun',id:q.id});if(!r?.ok)throw blad(503)
        return {usunieto:true,czeka:false}
      }
      if(!pola(q??{}))throw blad(400)
      const trwala=g.wToku(k);if(trwala)g.przerwij(k);return {przerwano:trwala}
    }
    return {...most,typy:[...most.typy,...POLECENIA_POMOCNIKA],polecenie,
      // Dla usuwania konta w One (dane-osobowe.mjs, przedUsunieciem). Nieudane zostaje w pliku wyboru i ponawia się przy starcie oraz co godzinę ze sprzątaniem.
      usunKonto:konto=>Promise.all(zapis.osoby(konto).map(k=>usunOsobe(k))).then(l=>l.every(Boolean)),
      licznik:g.licznik}
  }
}
// Wejście wołane przez łatkę One (serwer.mjs). Ustawienia: BM_POMOCNIK_GNIAZDO i BM_POMOCNIK_PLIK.
export const zUstawien=(env=process.env)=>pomocnik({gniazdo:env.BM_POMOCNIK_GNIAZDO,plik:env.BM_POMOCNIK_PLIK??':memory:'})
