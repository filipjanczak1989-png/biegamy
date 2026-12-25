// Wiesław w klubie: gdzie jest, kiedy pracuje i co mówi w danym miejscu. Rozmowę prowadzi wspólny silnik (one/czeslaw/), tu go nie ma.
// Każde zdanie powstaje z faktu, który to miejsce i tak zna. Na ekranie wspólnym nie ma imienia, historii, zdrowia, pieniędzy ani rekordów.
// Godziny pracy: chłop ma swoje lata. Najwyżej dwanaście godzin dziennie, domyślnie osiem, z przerwą na herbatę.
import {wymagaj,pola,liczba,zListy,naMinuty,wPolsce,dodajDni,dzienTygodnia,zJson} from './wspolne.mjs'

export const MIEJSCA=Object.freeze({recepcja:'Kiosk w recepcji',ekran:'Ekran z grafikiem',stanowisko:'Tablety i maszyny',lustro:'Smart Mirror',arena:'Arena',klient:'Aplikacja klienta',trener:'Panel trenera',obsluga:'Panel recepcji',wlasciciel:'Panel właściciela'})
export const PUBLICZNE=['recepcja','ekran','stanowisko','lustro','arena'],NAJDLUZEJ=12*60
const DZIEN={od:'09:00',do:'17:00',przerwaOd:'13:00',przerwaDo:'13:30'}
export const DOMYSLNE=Object.freeze({wersja:0,wlaczony:true,miejsca:Object.keys(MIEJSCA),zart:'delikatnie',szczegoly:'normalnie',godziny:[DZIEN,DZIEN,DZIEN,DZIEN,DZIEN,{...DZIEN,od:'10:00',do:'14:00',przerwaOd:null,przerwaDo:null},null]})
// Stany postaci z kontraktu INTEGRACJA-ALIVE.md. Na ekranie wspólnym nie ma troski ani ostrzeżenia. Mapowanie przejmie one/czeslaw/stany.mjs.
export const STANY=['spoczynek','powitanie','sluchanie','namysl','mowienie','wyjasnianie','motywowanie','radosc','gratulacje','pozegnanie']
// Zamknięta lista żartów. Wybiera je numer serii, nie los, więc to samo miejsce mówi to samo. Nową listę da Klaudiusz II.
const ZARTY={przerwa:['Ja też posiedzę. W moim wieku to się należy.','W odpoczywaniu to akurat jestem mistrzem.','Woda dla Ciebie, herbata dla mnie.'],poczatek:['No to do roboty. Ja popatrzę.','Zaczynamy. Czapka na głowie, można.'],koniec:['Dobra robota. Aż mi się pić zachciało.','Ładnie. Schody do szatni masz gratis.'],poPracy:['Wiesław poszedł już do domu. Zupa stygnie.']}
const zart=(u,rodzaj,nr)=>u.zart==='bez'?'':' '+ZARTY[rodzaj][nr%ZARTY[rodzaj].length]
export const ludzie=n=>n===1?'1 osoba':n%10>1&&n%10<5&&(n%100<10||n%100>20)?n+' osoby':n+' osób'
const kg=n=>String(n).replace('.',',')+' kg'
const m=(tekst,stan)=>({tekst,stan})
// Lustro i tablet: słowa do etapu sesji z lustro.mjs.
export function przySesji(v,u){
  const c=v.cwiczenie,krotko=u.szczegoly==='krotko'
  switch(v.etap){
    case 'wybor':return m('Wybierz trening. Poprowadzę Cię seria po serii.','powitanie')
    case 'prezentacja':return m(c.nazwa+'. '+c.opis+(krotko?'':' '+c.uwaga)+(v.seria===1?zart(u,'poczatek',v.serii):''),'wyjasnianie')
    case 'odliczanie':return m('Przygotuj się.','motywowanie')
    case 'seria':
      if(v.niepewny)return m('Nie widzę Cię dobrze. Licz na głos, a liczbę wpiszesz po serii.','sluchanie')
      if(v.zostaloMs!==null&&v.cel.sekundy)return m(v.zostaloMs<=v.cel.sekundy*500?'Połowa za Tobą. Oddychaj.':'Trzymaj i oddychaj.','motywowanie')
      return m(v.licznik&&v.cel.powt&&v.licznik>=v.cel.powt?'Tyle było w planie. Możesz kończyć.':'Swoim tempem. Kończysz, kiedy Ty zdecydujesz.','motywowanie')
    case 'zapis':return m(v.cel.sekundy?'Zapisać ten czas?':v.licznik?'Naliczyłem '+v.licznik+'. Popraw, jeśli było inaczej.':'Ile powtórzeń wyszło?','sluchanie')
    case 'przerwa':return m(v.zostaloMs<=10000?'Zaraz wracamy. Serię zaczniesz przyciskiem.':'Przerwa.'+(krotko?'':' Potem '+c.nazwa+(v.cel.kg!==null?', '+kg(v.cel.kg):'')+'.')+(v.seria%3===0?zart(u,'przerwa',v.seria/3|0):''),'spoczynek')
    case 'pauza':return m('Czekam. Wrócisz, kiedy zechcesz.','sluchanie')
    case 'podsumowanie':case 'koniec':{
      const p=v.podsumowanie
      if(!p.serii)return m('Nic nie zapisuję. Do zobaczenia.','pozegnanie')
      return p.przerwana?m('Kończymy tutaj i to jest w porządku. Zapisane serie: '+p.serii+'.','pozegnanie'):m('Cały trening za Tobą. Serie: '+p.serii+', minuty: '+p.minut+'.'+zart(u,'koniec',p.serii),'gratulacje')
    }
  }
}
// Trening z krokami na maszynie. Prędkość ustawia człowiek, więc nie pada tu żadna liczba do ustawienia.
export function przyMaszynie(t,teraz,u){
  if(!t)return m('Stanowisko jest wolne. Trening wybierzesz w aplikacji albo w recepcji.','spoczynek')
  if(t.stan==='czeka')return m('Trening czeka: '+t.nazwa.replace(/ \(symulacja\)$/,'')+'. Zaczynasz przyciskiem.'+zart(u,'poczatek',t.kroki.length),'powitanie')
  let ms=teraz-t.start,i=0
  while(i<t.kroki.length&&ms>=t.kroki[i].sekundy*1000)ms-=t.kroki[i++].sekundy*1000
  const x=t.kroki[i]
  if(!x)return m('Wszystkie kroki za Tobą. Zwolnij i zatrzymaj maszynę jej przyciskiem.','gratulacje')
  return m(x.nazwa+', wysiłek '+x.wysilek+' na 10.'+(u.szczegoly==='krotko'?'':' '+(x.wskazowka||'Własne tempo.')),x.wysilek>=6?'motywowanie':'mowienie')
}
export function przyGrafiku(e,minuta,u){
  if(e.zywa?.krok)return m('Trwają zajęcia: '+e.zywa.krok.nazwa+'.','motywowanie')
  const z=e.zajecia.find(x=>!x.odwolany&&!x.trwa),od=z&&naMinuty(z.godzina)-minuta
  if(!z)return m('Na dziś zajęcia już się skończyły. Sala jest dla Was.','spoczynek')
  return m((od<=60?'Za '+od+' min zaczyna się '+z.nazwa+'.':'Następne zajęcia: '+z.nazwa+' o '+z.godzina+'.')+(u.szczegoly==='krotko'?'':z.wolne>0?' Wolne miejsca: '+z.wolne+'.':' Lista jest pełna, zapisy na kolejkę w aplikacji.'),'mowienie')
}
export function przyArenie(a){
  if(a.stan==='otwarta')return m(a.tory.length?'Na starcie '+ludzie(a.tory.length)+'. Każdy goni własny cel.':'Arena czeka. Zajmij tor w aplikacji.','powitanie')
  if(a.stan==='pauza')return m('Pauza. Napijcie się wody.','spoczynek')
  const l=[...a.tory].filter(t=>t.zmiana!==false).sort((x,y)=>y.procent-x.procent)[0]
  return m(l&&l.procent>0?'Najbliżej swojego celu: tor '+l.tor+', '+l.procent+'%.':'Ruszyliście. Każdy we własnym tempie.','motywowanie')
}
const godzinyDnia=(u,d)=>u.godziny[dzienTygodnia(d)]
export function dostepny(u,teraz){
  const {dzien,minuta}=wPolsce(teraz),g=godzinyDnia(u,dzien)
  if(!u.wlaczony)return {jest:false,powod:'wylaczony',wraca:null}
  if(g&&minuta>=naMinuty(g.od)&&minuta<naMinuty(g.do)){
    if(g.przerwaOd&&minuta>=naMinuty(g.przerwaOd)&&minuta<naMinuty(g.przerwaDo))return {jest:false,powod:'przerwa',wraca:'o '+g.przerwaDo}
    return {jest:true,powod:null,wraca:null}
  }
  if(g&&minuta<naMinuty(g.od))return {jest:false,powod:'przed',wraca:'dziś o '+g.od}
  for(let i=1;i<8;i++){const d=dodajDni(dzien,i),h=godzinyDnia(u,d);if(h)return {jest:false,powod:'po',wraca:(i===1?'jutro':['w poniedziałek','we wtorek','w środę','w czwartek','w piątek','w sobotę','w niedzielę'][dzienTygodnia(d)])+' o '+h.od}}
  return {jest:false,powod:'po',wraca:null}
}
export function wieslawStudia(db,{zegar,dziennik,karnety}){
  db.exec('CREATE TABLE IF NOT EXISTS studio_wieslaw(org TEXT PRIMARY KEY,dane TEXT NOT NULL,wersja INTEGER NOT NULL) STRICT')
  const wiersz=db.prepare('SELECT dane,wersja FROM studio_wieslaw WHERE org=?')
  const ustawienia=org=>{const w=wiersz.get(org);return w?{...DOMYSLNE,...zJson(w.dane),wersja:w.wersja}:DOMYSLNE}
  // Co powiedzieć w tym miejscu. Poza godzinami pracy ekran działa dalej, tylko bez Wiesława.
  function mow(org,miejsce,fn){
    const u=ustawienia(org),d=dostepny(u,zegar())
    if(!u.wlaczony||!u.miejsca.includes(miejsce))return null
    if(!d.jest)return {jest:false,wraca:d.wraca,tekst:(d.powod==='przerwa'?'Wiesław ma przerwę na herbatę.':'Wiesław jest po pracy.')+(d.wraca?' Wraca '+d.wraca+'.':''),stan:'spoczynek'}
    const w=fn(u)
    return w?{jest:true,...w}:null
  }
  function sprawdz(q){
    wymagaj(typeof q.wlaczony==='boolean'&&Array.isArray(q.miejsca)&&new Set(q.miejsca).size===q.miejsca.length&&q.miejsca.every(x=>Object.hasOwn(MIEJSCA,x)))
    zListy(q.zart,['bez','delikatnie']);zListy(q.szczegoly,['krotko','normalnie'])
    wymagaj(Array.isArray(q.godziny)&&q.godziny.length===7)
    const godziny=q.godziny.map(g=>{
      if(g===null)return null
      pola(g,'od do','przerwaOd przerwaDo')
      const a=naMinuty(g.od),b=naMinuty(g.do),pa=g.przerwaOd??null,pb=g.przerwaDo??null
      wymagaj(a<b,400,'Koniec pracy musi być po początku.')
      wymagaj(b-a<=NAJDLUZEJ,400,'Wiesław pracuje najwyżej dwanaście godzin dziennie. Ma już swoje lata.')
      wymagaj((pa===null)===(pb===null)&&(pa===null||naMinuty(pa)>=a&&naMinuty(pa)<naMinuty(pb)&&naMinuty(pb)<=b),400,'Przerwa musi mieścić się w godzinach pracy.')
      return {od:g.od,do:g.do,przerwaOd:pa,przerwaDo:pb}
    })
    wymagaj(godziny.some(g=>g===null)||godziny.reduce((n,g)=>n+naMinuty(g.do)-naMinuty(g.od),0)<=60*60,400,'Daj Wiesławowi wolny dzień albo najwyżej 60 godzin w tygodniu.')
    return {wlaczony:q.wlaczony,miejsca:q.miejsca,zart:q.zart,szczegoly:q.szczegoly,godziny}
  }
  const zapisz=(k,q,wersja)=>{const d=sprawdz(q);db.prepare('INSERT OR REPLACE INTO studio_wieslaw VALUES(?,?,?)').run(k.org,JSON.stringify(d),wersja);dziennik(k,'wieslaw','')}
  const polecenia={
    ustawieniaWieslawa:['WMA','wieslaw',(k,q)=>{pola(q);const u=ustawienia(k.org);return {...u,opisyMiejsc:MIEJSCA,publiczne:PUBLICZNE,teraz:dostepny(u,zegar()),godzinWTygodniu:Math.round(u.godziny.reduce((n,g)=>n+(g?naMinuty(g.do)-naMinuty(g.od)-(g.przerwaOd?naMinuty(g.przerwaDo)-naMinuty(g.przerwaOd):0):0),0)/6)/10}}],
    zapiszWieslawa:['WM','wieslaw',(k,q)=>{pola(q,'wlaczony miejsca zart szczegoly godziny wersja');const w=ustawienia(k.org).wersja;wymagaj(q.wersja===w,409);zapisz(k,q,liczba(w+1,1,1e9));return true}]
  }
  return {polecenia,mow,ustawienia,zapisz,zajecDzis:k=>karnety.terminyDni(k,wPolsce(zegar()).dzien,wPolsce(zegar()).dzien).filter(({t})=>!t.odwolany)}
}
