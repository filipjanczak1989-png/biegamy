// Funkcje, które łączą obiekt, trening i ludzi. Każda odpowiada na jedno pytanie z codziennej pracy studia:
//   plan na stanowisku   „Mam dziś interwały od trenera. Gdzie je zrobię i kto mi je ustawi?”
//   spokojna pora        „Kiedy przyjść, żeby nie stać w kolejce?”
//   plan B               „Odwołali zajęcia. Co zamiast?”
//   opiekun powrotu      „Kogo dawno nie było i warto zapytać, co słychać?”
//   serwis z użycia      „Która bieżnia naprawdę potrzebuje przeglądu?”
//   powtórka zajęć       „Nie mogłam przyjść. Czy zrobię to samo później, z cieniem grupy?”
//   ktoś na start        „Idę pierwszy raz i nikogo nie znam.”
// Reguły są jawne i policzalne. Żadna nie używa modelu AI i żadna nie pisze sama do klienta w imieniu człowieka.
import {wymagaj,pola,kluczOk,liczba,zListy,wPolsce,dodajDni,roznicaDni,poniedzialek,dzienTygodnia,mediana,numer,dzienOk} from './wspolne.mjs'
import {PROG_ANONIMOWOSCI} from './zywe.mjs'

const TEMPO=360
// Trening z kalendarza zawodnika jako kroki dla ekranu przy maszynie. Odcinek w metrach dostaje czas z zadanego tempa.
export function krokiZPlanu(j){
  const kroki=[],czas=(m,t)=>Math.max(10,Math.round(m/1000*(t??TEMPO)))
  const wys={Rozgrzewka:3,'Schłodzenie':2,Bieg:4,'Interwał':7,Podbieg:7,Progresja:6,Fartlek:6}
  if(j.odcinki?.length){
    const l=typeof j.odcinki==='string'?JSON.parse(j.odcinki):j.odcinki
    for(const o of l)for(let i=0;i<(o.powtorzenia??1);i++){
      const n=o.powtorzenia??1,t=o.tempo?' Tempo '+Math.floor(o.tempo/60)+':'+String(o.tempo%60).padStart(2,'0')+' min/km.':''
      kroki.push({nazwa:o.rodzaj+(n>1?' '+(i+1)+'/'+n:''),sekundy:o.sekundy??czas(o.metry,o.tempo),wysilek:wys[o.rodzaj]??4,wskazowka:(o.metry?o.metry+' m.':'')+t})
      const p=o.truchtSek??o.postojSek??(o.przerwa?czas(o.przerwa,420):0)
      if(p&&i<n-1)kroki.push({nazwa:'Przerwa',sekundy:p,wysilek:2,wskazowka:o.postojSek?'Postój.':'Trucht.'})
    }
  }else{
    const s=j.minuty?j.minuty*60:j.metry?czas(j.metry):0
    if(!s)return []
    kroki.push({nazwa:'Rozgrzewka',sekundy:Math.min(300,Math.max(10,Math.round(s*.15))),wysilek:3,wskazowka:'Zacznij spokojnie.'})
    kroki.push({nazwa:j.typ,sekundy:Math.max(10,s-2*Math.min(300,Math.max(10,Math.round(s*.15)))),wysilek:['Interwały','Podbiegi','Bieg ciągły'].includes(j.typ)?6:4,wskazowka:j.metry?'Razem '+j.metry+' m w planie.':''})
    kroki.push({nazwa:'Wyciszenie',sekundy:Math.min(300,Math.max(10,Math.round(s*.15))),wysilek:2,wskazowka:'Zwalniaj po trochu.'})
  }
  return kroki.length<=60&&kroki.every(x=>x.sekundy<=7200)?kroki.map(x=>({...x,nazwa:x.nazwa.slice(0,40)})):[]
}
export function innowacjeStudia(db,{zegar,obiekt,karnety,urzadzenia,zywe,dziennik,komunikat,terminy}){
  db.exec(`CREATE TABLE IF NOT EXISTS studio_kontakty(org TEXT NOT NULL,konto TEXT NOT NULL,czas INTEGER NOT NULL,kto TEXT,wynik TEXT NOT NULL,PRIMARY KEY(org,konto,czas)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_pary(org TEXT NOT NULL,termin TEXT NOT NULL,nowy TEXT NOT NULL,wita TEXT NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,termin,nowy)) STRICT`)
  const dzis=()=>wPolsce(zegar()).dzien
  const caly=k=>({...k,miejsca:obiekt.lokalizacje(k.org).map(l=>l.id)})
  const wszystkieWejscia=k=>karnety.wejsciaDnia(caly(k),'2000-01-01',dzis())
  function jednostkiDnia(k){
    const d=dzis(),l=terminy.tydzien(k.p,k.s,poniedzialek(d))[dzienTygodnia(d)]
    return l.map((j,nr)=>({nr,typ:j.typ,metry:j.metry??null,minuty:j.minuty??null,kroki:krokiZPlanu(j)})).filter(j=>j.kroki.length)
  }
  // Ile osób zwykle jest w obiekcie o danej godzinie. Zakładamy, że wizyta trwa godzinę i kwadrans.
  function ruch(k,lok){
    const d=dzis(),od=dodajDni(d,-28),w=karnety.wejsciaDnia({...k,miejsca:[lok]},od,dodajDni(d,-1)),dniZRuchem=new Set(w.map(x=>x.dzien))
    const siatka=Array.from({length:7},()=>Array(24).fill(0))
    for(const x of w){
      const m=wPolsce(x.czas).minuta,dt=dzienTygodnia(x.dzien)
      for(let g=Math.floor(m/60);g<=Math.min(23,Math.floor((m+75)/60));g++)siatka[dt][g]+=1/4
    }
    return {siatka,dni:dniZRuchem.size}
  }
  function zamienniki(k,z){
    const t=karnety.termin(k,z),c=wPolsce(zegar())
    return karnety.terminyDni(caly(k),c.dzien,dodajDni(t.data>c.dzien?t.data:c.dzien,7)).filter(({z:x,t:y})=>x.id!==z.id&&!y.odwolany&&y.wolne>0&&!y.kolejka&&(y.data>c.dzien||y.od>c.minuta+30)&&y.rodzaj===t.rodzaj&&!x.lista.includes(k.konto)&&
      (karnety.wybierz(k.org,k.konto,{dzien:y.data,miejsce:y.miejsce,rodzaj:y.rodzaj},k.port.uzycieKarnetu)||karnety.klientOk(k,k.konto).wejscia>0))
      .map(({t:y})=>({y,punkty:(y.nazwa===t.nazwa?0:3)+(y.miejsce===t.miejsce?0:2)+Math.abs(roznicaDni(t.data,y.data))+Math.abs(y.od-t.od)/180}))
      .sort((a,b)=>a.punkty-b.punkty).slice(0,3).map(({y})=>({id:y.id,nazwa:y.nazwa,data:y.data,godzina:y.godzina,miejsce:y.miejsce,wolne:y.wolne,teSame:y.nazwa===t.nazwa}))
  }
  const ostatnieKontakty=db.prepare('SELECT konto,MAX(czas) AS czas FROM studio_kontakty WHERE org=? GROUP BY konto')
  const polecenia={
    mojPlanDnia:['Z','urzadzenia',(k,q)=>{
      pola(q)
      const c=wPolsce(zegar()),okno={od:c.minuta,do:Math.min(1440,c.minuta+30)},bieg=['bieznia'],rower=['rower','trenazer','orbitrek']
      return {dzien:c.dzien,jednostki:jednostkiDnia(k).map(j=>({...j,minut:Math.round(j.kroki.reduce((n,x)=>n+x.sekundy,0)/60)})),
        stanowiska:obiekt.stanowiska(k.org).filter(s=>!s.wycofane&&[...bieg,...rower,'lustro'].includes(s.rodzaj)).map(s=>({id:s.id,nazwa:s.nazwa,rodzaj:s.rodzaj,powod:karnety.rezerwacjaMozliwa(k,s,c.dzien,okno)}))}
    }],
    zacznijPlan:['Z','urzadzenia',(k,q)=>{
      pola(q,'klucz stanowisko nr')
      const j=jednostkiDnia(k).find(x=>x.nr===q.nr)
      wymagaj(j,409,'Plan na dziś zmienił się. Odśwież ekran.')
      return urzadzenia.przydziel(k,{klucz:q.klucz,stanowisko:q.stanowisko,konto:k.konto,zrodlo:'plan',nazwa:j.typ,kroki:j.kroki})
    }],
    spokojnaPora:['WMRZ','opieka',(k,q)=>{
      pola(q,'lokalizacja')
      const l=obiekt.moja(k,q.lokalizacja),{siatka,dni}=ruch(k,l.id),prog=karnety.ustawienia(k.org).progSpokoju,szczyt=Math.max(...siatka.flat())
      if(dni<10||!szczyt)return {lokalizacja:l.id,zaMalo:true,dniZDanymi:dni}
      return {lokalizacja:l.id,zaMalo:false,dniZDanymi:dni,dni:Array.from({length:7},(_,i)=>{
        const d=dodajDni(dzis(),i),g=obiekt.otwarteW(k.org,l.id,d),wiersz=siatka[dzienTygodnia(d)]
        const godziny=g?Array.from({length:24},(_,h)=>h).filter(h=>h*60>=g[0]&&(h+1)*60<=g[1]).map(h=>{const p=Math.round(100*wiersz[h]/szczyt);return {h,poziom:p<=prog?'spokojnie':p<=75?'srednio':'tloczno',procent:p}}):[]
        const najlepsze=[...godziny].filter(x=>x.h>=7&&x.h<=21).sort((a,b)=>a.procent-b.procent||Math.abs(a.h-17)-Math.abs(b.h-17))[0]
        return {dzien:d,godziny,najlepiej:najlepsze?.h??null}
      })}
    }],
    zamienniki:['Z','opieka',(k,q)=>{pola(q,'zajecia');return zamienniki(k,karnety.znajdzTermin(caly(k),q.zajecia))}],
    // Własny rytm osoby, bez średniej z grupy i bez zgadywania powodu. Kto się wypisze, nie pojawia się na liście.
    opieka:['WMR','opieka',(k,q)=>{
      pola(q)
      const d=dzis(),w=Map.groupBy(wszystkieWejscia(k),x=>x.konto),wracaja=new Set(k.port.zajecia().filter(z=>z.data>=d&&!z.odwolany).flatMap(z=>z.lista)),kontakty=new Map(ostatnieKontakty.all(k.org).map(x=>[x.konto,x.czas]))
      return k.port.klienci().map(o=>{
        const karta=obiekt.karta(k.org,o.id),dni=[...new Set((w.get(o.id)??[]).map(x=>x.dzien))].sort()
        if(!karta.opieka||dni.length<4)return null
        const rytm=mediana(dni.slice(1).map((x,i)=>roznicaDni(dni[i],x))),bez=roznicaDni(dni.at(-1),d),kontakt=kontakty.get(o.id)
        if(bez<=Math.max(7,2*rytm)||bez>90||kontakt&&zegar()-kontakt<21*86400000)return null
        // Rezerwacja na przyszłość znaczy, że osoba wraca sama.
        if(wracaja.has(o.id))return null
        return {konto:o.id,nazwa:o.nazwa,rytm:Math.round(rytm),bezWizyty:bez,ostatnio:dni.at(-1)}
      }).filter(Boolean).sort((a,b)=>b.bezWizyty/b.rytm-a.bezWizyty/a.rytm).slice(0,20)
    }],
    odnotujKontakt:['WMR','opieka',(k,q)=>{
      pola(q,'konto wynik')
      karnety.klientOk(k,q.konto)
      db.prepare('INSERT OR REPLACE INTO studio_kontakty VALUES(?,?,?,?,?)').run(k.org,q.konto,zegar(),k.konto,zListy(q.wynik,['rozmowa','wiadomosc','pozniej']))
      return true
    }],
    serwis:['WMA','opieka',(k,q)=>{
      pola(q)
      const d=dzis(),st=new Map(obiekt.stanowiska(k.org).map(s=>[s.id,s]))
      const l=obiekt.sprzet(k.org).filter(s=>s.stan!=='wycofany'&&k.miejsca.includes(s.lokalizacja)).map(s=>{
        const h=s.stanowisko?urzadzenia.godziny(k,s.stanowisko,s.ostatni):0,okres=Math.max(1,roznicaDni(s.ostatni,d)),dziennie=h/okres
        const zDni=s.przeglad_dni===null?null:s.przeglad_dni-roznicaDni(s.ostatni,d),zGodzin=s.przeglad_godzin===null||!dziennie?null:Math.floor((s.przeglad_godzin-h)/dziennie)
        const za=[zDni,zGodzin].filter(x=>x!==null).sort((a,b)=>a-b)[0]??null
        return {id:s.id,nazwa:s.nazwa,rodzaj:s.rodzaj,stan:s.stan,wersja:s.wersja,ostatni:s.ostatni,godziny:h,limitGodzin:s.przeglad_godzin,za,powod:za===null?null:za===zGodzin?'użycie':'kalendarz',zlecony:obiekt.zgloszenia(k.org).some(z=>z.sprzet===s.id&&z.rodzaj==='przeglad'&&z.stan!=='zamkniete')}
      }).sort((a,b)=>(a.za??1e9)-(b.za??1e9))
      // Wyrównanie zużycia: gdy jedna maszyna pracuje dwa razy tyle co jej sąsiadka, recepcja kieruje gości na tę drugą.
      const rotacja=[]
      for(const r of new Set(l.map(x=>x.rodzaj))){
        const g=l.filter(x=>x.rodzaj===r&&x.stan==='sprawny'&&x.godziny!==undefined&&obiekt.sprzet(k.org).find(s=>s.id===x.id)?.stanowisko).sort((a,b)=>a.godziny-b.godziny)
        if(g.length>1&&g.at(-1).godziny>=2&&g.at(-1).godziny>=2*Math.max(.5,g[0].godziny))rotacja.push({kieruj:g[0].nazwa,zamiast:g.at(-1).nazwa,godziny:[g[0].godziny,g.at(-1).godziny]})
      }
      return {sprzet:l,rotacja,stanowisk:st.size}
    }],
    powtorka:['Z','zywe',(k,q)=>{
      pola(q,'id')
      const s=zywe.sesja(k.org,q.id),bylem=zywe.uczestnicy(k.org,s.id)
      wymagaj(s.stan==='koniec',409)
      wymagaj(bylem.some(u=>u.konto===k.konto)||karnety.wybierz(k.org,k.konto,{dzien:dzis(),miejsce:s.lokalizacja,rodzaj:'grupowe'},k.port.uzycieKarnetu),403,'Powtórka jest dla uczestników i osób z ważnym karnetem.')
      const l=bylem.map(u=>new Set(JSON.parse(u.kroki)))
      return {id:s.id,nazwa:s.nazwa,kroki:s.kroki,cien:l.length>=PROG_ANONIMOWOSCI?s.kroki.map((_,i)=>Math.round(100*l.filter(x=>x.has(i)).length/l.length)):null}
    }],
    mojeWybory:['Z',null,(k,q)=>{
      pola(q,'','opieka wita')
      const x=obiekt.karta(k.org,k.konto)
      if(!Object.keys(q).length)return {opieka:x.opieka,wita:x.wita}
      for(const n of ['opieka','wita'])wymagaj(q[n]===undefined||typeof q[n]==='boolean')
      obiekt.zapiszKarte({...x,...q,wersja:x.wersja+1})
      return {opieka:q.opieka??x.opieka,wita:q.wita??x.wita}
    }],
    // Oboje się zgodzili: jedna osoba prosi, druga wcześniej zaznaczyła, że chętnie kogoś przywita.
    ktosNaStart:['Z','opieka',(k,q)=>{
      pola(q,'zajecia')
      const z=karnety.znajdzTermin(caly(k),q.zajecia),d=dzis()
      wymagaj(z.data>=d&&!z.odwolany&&z.lista.includes(k.konto),409,'Najpierw zapisz się na te zajęcia.')
      const w=wszystkieWejscia(k),ile=id=>w.filter(x=>x.konto===id).length
      wymagaj(ile(k.konto)<=3,409,'Ta pomoc jest na pierwsze wizyty.')
      const juz=db.prepare('SELECT wita FROM studio_pary WHERE org=? AND termin=? AND nowy=?').get(k.org,z.id,k.konto),zajeci=new Set(db.prepare('SELECT wita FROM studio_pary WHERE org=? AND termin=?').all(k.org,z.id).map(x=>x.wita))
      const kto=juz?.wita??z.lista.filter(id=>id!==k.konto&&!zajeci.has(id)&&obiekt.karta(k.org,id).wita&&ile(id)>=5).sort((a,b)=>ile(b)-ile(a))[0]
      if(!kto)return {jest:false}
      const imie=id=>karnety.klientOk(k,id).nazwa.split(' ')[0]
      if(!juz){
        db.prepare('INSERT INTO studio_pary VALUES(?,?,?,?,?)').run(k.org,z.id,k.konto,kto,zegar())
        komunikat(k.org,kto,'powitanie',imie(k.konto)+' idzie pierwszy raz na '+z.nazwa+', '+z.data+' '+z.godzina+'. Przywitaj się przy wejściu.',z.id)
      }
      return {jest:true,imie:imie(kto)}
    }]
  }
  return {polecenia,kluczOk,liczba,numer,dzienOk,dziennik}
}
