// Analiza biznesowa. Każda liczba ma opisaną metodę, a rzeczywistość, prognoza, należność, wpłata, netto i brutto nigdy nie leżą w jednym polu.
// Właściciel widzi działalność obiektu. Treningów, tętna i samopoczucia klientów tu nie ma.
import {wymagaj,pola,liczba,dzienOk,dodajDni,roznicaDni,wPolsce,dzienTygodnia,zListy} from './wspolne.mjs'
import {csv} from './centrum.mjs'

export const METODY=Object.freeze({
  naleznosci:['Należności','Suma sprzedaży i korekt z okresu, brutto. Netto liczone stawką VAT zapisaną przy sprzedaży.'],
  wplaty:['Wpłaty','Suma zapisanych wpłat pomniejszona o zwroty. Dziś wszystkie są symulowane.'],
  zaleglosci:['Zaległości','Dodatnie salda wszystkich osób i firm na teraz, a nie na koniec okresu.'],
  powtarzalny:['Przychód powtarzalny','Ceny czynnych umów odnawialnych przeliczone na 30 dni.'],
  arpu:['Przychód na osobę','Należności netto z okresu podzielone przez osoby, które miały w nim choć jedną wizytę.'],
  prognoza:['Prognoza','Odnowienia czynnych umów, które przypadają w następnych 30 dniach. Bez nowych klientów i bez rezygnacji, których jeszcze nie ma.'],
  zajecia:['Wynik zajęć','Cena netto karnetu dzieli się równo na wizyty zrobione na ten karnet. Koszt to stawka prowadzącego. Bez czynszu i mediów.'],
  aktywni:['Aktywni klienci','Osoby z co najmniej jedną wizytą w okresie.'],
  nowi:['Nowi klienci','Pierwszy karnet albo pierwsza wizyta przypada w okresie.'],
  odejscia:['Odejścia','Ostatni karnet skończył się w okresie, nie ma następnego i od 30 dni nie było wizyty.'],
  retencja:['Retencja','Część osób z danego miesiąca, która przyszła też w następnym.'],
  czasWizyty:['Średni czas wizyty','Tylko wizyty z odnotowanym wyjściem. Obok stoi ich liczba.'],
  konwersja:['Konwersja','Zapytania z okresu, które zostały klientami.'],
  oblozenie:['Obłożenie','Średnia liczba wejść w danej godzinie tygodnia. Godzina wejścia, a nie czas pobytu.'],
  przestoje:['Przestoje','Godziny od zgłoszenia, które wyłączyło stanowisko, do jego zamknięcia.'],
  kolejki:['Kolejki','Osoby na listach oczekujących zajęć z okresu.'],
  trenerzy:['Rozliczenie prowadzących','Liczba odbytych zajęć i godzin razy stawka wpisana przez właściciela. To podstawa do sprawdzenia, a nie lista płac.']
})
const zl=g=>g/100,procent=(a,b)=>b?Math.round(100*a/b):null
export function analizaStudia(db,{zegar,dziennik,obiekt,karnety,centrum,kasa,relacje,utrzymanie}){
  db.exec('CREATE TABLE IF NOT EXISTS studio_stawki(org TEXT NOT NULL,konto TEXT NOT NULL,za_zajecia INTEGER NOT NULL,za_godzine INTEGER NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,konto)) STRICT')
  const dzis=()=>wPolsce(zegar()).dzien
  const stawka=(org,konto)=>db.prepare('SELECT * FROM studio_stawki WHERE org=? AND konto=?').get(org,konto)
  function okres(k,q){
    wymagaj(roznicaDni(dzienOk(q.od),dzienOk(q.do))>=0&&roznicaDni(q.od,q.do)<=366,400,'Okres ma najwyżej rok.')
    if(q.lokalizacja===undefined||q.lokalizacja===null)return {...k,miejsca:'WK'.includes(k.kim)?obiekt.lokalizacje(k.org).map(l=>l.id):k.miejsca}
    wymagaj(k.kim==='K'?obiekt.lokalizacje(k.org).some(l=>l.id===q.lokalizacja):k.miejsca.includes(q.lokalizacja),403)
    return {...k,miejsca:[q.lokalizacja]}
  }
  // Kierujący jedną lokalizacją widzi pieniądze tylko z niej.
  const calosc=k=>obiekt.lokalizacje(k.org).every(l=>k.miejsca.includes(l.id))
  const odbyte=(k,od,koniec)=>karnety.terminyDni(k,od,koniec).filter(({z,t})=>!t.odwolany&&t.data<=dzis()&&(z.obecni.length||t.data<dzis()))
  const placa=(org,konto,zajec,minut)=>{const s=stawka(org,konto);return s?s.za_zajecia*zajec+Math.round(s.za_godzine*minut/60):null}
  function prowadzacy(k,od,koniec){
    const m=new Map()
    for(const {z,t} of odbyte(k,od,koniec))if(t.prowadzacy&&t.prowadzacy!=='czeslaw'){const w=m.get(t.prowadzacy)??{zajec:0,minut:0,osob:0,miejsc:0,indywidualnych:0};w.zajec++;w.minut+=t.do-t.od;w.osob+=z.obecni.length;w.miejsc+=t.limit;w.indywidualnych+=t.rodzaj==='indywidualne'?1:0;m.set(t.prowadzacy,w)}
    return [...m].map(([konto,w])=>{const s=stawka(k.org,konto);return {konto,nazwa:k.port.nazwaKonta(konto),zajec:w.zajec,godzin:Math.round(w.minut/6)/10,osob:w.osob,indywidualnych:w.indywidualnych,wypelnienie:procent(w.osob,w.miejsc),zaZajecia:s?.za_zajecia??null,zaGodzine:s?.za_godzine??null,wersja:s?.wersja??0,doRozliczenia:placa(k.org,konto,w.zajec,w.minut)}}).sort((a,b)=>b.zajec-a.zajec)
  }
  // Księga pod filtrem lokalizacji zna tylko sprzedaż z tej lokalizacji, w której pracowała osoba sprzedająca.
  const wKsiedze=(k,l,wszystkie)=>wszystkie?l:l.filter(x=>k.miejsca.includes(x.lokalizacja))
  function finanse(k,od,koniec,wszystkie=true){
    const l=wKsiedze(k,kasa.ksiega(k.org,od,koniec),wszystkie),cala=wKsiedze(k,kasa.calaKsiega(k.org),wszystkie),s=(r,l2=l)=>l2.filter(x=>r.includes(x.rodzaj)).reduce((n,x)=>n+x.kwota,0),d=dzis()
    const nal=l.filter(x=>['naleznosc','korekta'].includes(x.rodzaj)),netto=nal.reduce((n,x)=>n+kasa.netto(x.kwota,x.vat),0),salda=new Map()
    for(const x of cala)salda.set(x.firma??x.konto,(salda.get(x.firma??x.konto)??0)+(x.rodzaj==='wplata'?-x.kwota:x.kwota))
    const osoby=new Set(karnety.wejsciaDnia(k,od,koniec).map(w=>w.konto)).size,pr=new Map(karnety.produkty(k.org).map(p=>[p.id,p])),umowy=kasa.umowy(k.org).filter(u=>u.stan==='czynna'||u.stan==='wypowiedziana'&&u.koniec>=d),kar=new Map(karnety.wszystkieKarnety(k.org).map(w=>[w.id,w]))
    const mies=u=>Math.round(u.cena*30/(pr.get(u.produkt)?.dni??30)),odnowi=umowy.filter(u=>{const w=kar.get(u.karnet);if(!w||w.anulowany)return false;const n=dodajDni(karnety.koniec(w),1);return n<=dodajDni(d,30)&&(u.stan==='czynna'||n<=u.koniec)})
    const sprzet=new Map(obiekt.sprzet(k.org).map(x=>[x.id,x.lokalizacja])),koszty=utrzymanie.koszty(k.org).filter(x=>x.dzien>=od&&x.dzien<=koniec&&(wszystkie||k.miejsca.includes(sprzet.get(x.sprzet)))).reduce((n,x)=>n+x.kwota,0),prow=prowadzacy(k,od,koniec),place=prow.reduce((n,x)=>n+(x.doRozliczenia??0),0)
    const prod=new Map()
    for(const x of nal){const p=prod.get(x.produkt)??{nazwa:pr.get(x.produkt)?.nazwa??'Inne',sztuk:0,brutto:0,netto:0};p.sztuk+=x.rodzaj==='naleznosc'?1:0;p.brutto+=x.kwota;p.netto+=kasa.netto(x.kwota,x.vat);prod.set(x.produkt,p)}
    const mc=new Map()
    for(const x of l){const m=x.dzien.slice(0,7),w=mc.get(m)??{miesiac:m,naleznosci:0,wplaty:0};if(x.rodzaj==='wplata')w.wplaty+=x.kwota;else if(x.rodzaj==='zwrot')w.wplaty-=x.kwota;else w.naleznosci+=x.kwota;mc.set(m,w)}
    return {symulacja:true,od,do:koniec,zrealizowane:{naleznosciBrutto:s(['naleznosc','korekta']),naleznosciNetto:netto,wplaty:s(['wplata']),zwroty:s(['zwrot']),wplywy:s(['wplata'])-s(['zwrot']),kosztySerwisu:koszty,kosztProwadzacych:place,bezStawki:prow.filter(x=>x.doRozliczenia===null).length},
      naDzis:{zaleglosci:[...salda.values()].filter(x=>x>0).reduce((a,b)=>a+b,0),dluznikow:[...salda.values()].filter(x=>x>0).length,powtarzalny:umowy.filter(u=>u.stan==='czynna').reduce((n,u)=>n+mies(u),0),umow:umowy.filter(u=>u.stan==='czynna').length},
      prognoza:{dni:30,odnowienia:odnowi.reduce((n,u)=>n+u.cena,0),umow:odnowi.length},arpu:osoby?Math.round(netto/osoby):null,osob:osoby,produkty:[...prod.values()].sort((a,b)=>b.brutto-a.brutto),miesiace:[...mc.values()].sort((a,b)=>a.miesiac.localeCompare(b.miesiac)),zajecia:wynikZajec(k,od,koniec),
      lokalizacje:obiekt.lokalizacje(k.org).map(x=>({nazwa:x.nazwa,naleznosci:l.filter(w=>w.lokalizacja===x.id&&['naleznosc','korekta'].includes(w.rodzaj)).reduce((n,w)=>n+w.kwota,0)}))}
  }
  function wynikZajec(k,od,koniec){
    const cena=new Map(),wizyt=new Map(),g=new Map()
    for(const x of kasa.calaKsiega(k.org))if(x.karnet&&['naleznosc','korekta'].includes(x.rodzaj))cena.set(x.karnet,(cena.get(x.karnet)??0)+kasa.netto(x.kwota,x.vat))
    const zaj=k.port.zajecia()
    for(const z of zaj)for(const o of z.obecni)if(z.karnety[o])wizyt.set(z.karnety[o],(wizyt.get(z.karnety[o])??0)+1)
    for(const x of db.prepare('SELECT karnet,COUNT(*) AS n FROM studio_wejscia WHERE org=? AND cofniete=0 AND karnet IS NOT NULL GROUP BY karnet').all(k.org))wizyt.set(x.karnet,(wizyt.get(x.karnet)??0)+x.n)
    for(const {z,t} of odbyte(k,od,koniec)){
      const w=g.get(t.wzor)??{nazwa:t.nazwa,godzina:t.godzina,terminow:0,osob:0,przychod:0,koszt:0,bezStawki:false},kosztT=t.prowadzacy&&t.prowadzacy!=='czeslaw'?placa(k.org,t.prowadzacy,1,t.do-t.od):0
      w.terminow++;w.osob+=z.obecni.length;w.przychod+=z.obecni.reduce((n,o)=>n+(z.karnety[o]?(cena.get(z.karnety[o])??0)/wizyt.get(z.karnety[o]):0),0)
      if(kosztT===null)w.bezStawki=true;else w.koszt+=kosztT
      g.set(t.wzor,w)
    }
    return [...g.values()].map(w=>({...w,przychod:Math.round(w.przychod),wynik:w.bezStawki?null:Math.round(w.przychod-w.koszt)})).sort((a,b)=>b.przychod-a.przychod).slice(0,60)
  }
  function klienci(k,od,koniec){
    const d=dzis(),w=karnety.wejsciaDnia(k,od,koniec),wszystkie=karnety.wejsciaDnia({...k,miejsca:obiekt.lokalizacje(k.org).map(l=>l.id)},'2000-01-01',d),ost=new Map(),osoby=new Set(w.map(x=>x.konto)),pocz=relacje.poczatki(k),znani=new Set(k.port.klienci().map(x=>x.id))
    for(const x of wszystkie)if(x.dzien>(ost.get(x.konto)??''))ost.set(x.konto,x.dzien)
    const koncowe=new Map()
    for(const x of karnety.wszystkieKarnety(k.org))if(!x.anulowany&&karnety.koniec(x)>(koncowe.get(x.konto)??''))koncowe.set(x.konto,karnety.koniec(x))
    const odejscia=[...koncowe].filter(([o,do_])=>do_>=od&&do_<=koniec&&do_<d&&(ost.get(o)??'')<dodajDni(d,-30)&&roznicaDni(do_,d)>=30).length
    const wyj=db.prepare('SELECT konto,dzien,czas,lokalizacja FROM studio_wyjscia WHERE org=? AND dzien BETWEEN ? AND ?').all(k.org,od,koniec).map(x=>{const we=w.filter(y=>y.konto===x.konto&&y.dzien===x.dzien&&y.lokalizacja===x.lokalizacja&&y.czas<=x.czas).at(-1);return we?(x.czas-we.czas)/60000:null}).filter(x=>x!==null&&x<=600)
    const tyg=Math.max(1,(roznicaDni(od,koniec<d?koniec:d)+1)/7)
    return {od,do:koniec,aktywni:osoby.size,wszyscy:znani.size,nowi:[...pocz].filter(([o,x])=>x>=od&&x<=koniec&&znani.has(o)).length,odejscia,wizyt:w.length,naTydzien:osoby.size?Math.round(10*w.length/osoby.size/tyg)/10:null,czasWizyty:wyj.length?Math.round(wyj.reduce((a,b)=>a+b,0)/wyj.length):null,zWyjsciem:wyj.length,retencja:centrum.retencja(k,d.slice(0,7)),lejek:relacje.lejek(k,od,koniec),
      niewykorzystane:relacje.niewykorzystane(k).length}
  }
  function obiektStan(k,od,koniec){
    const d=dzis(),kon=koniec<d?koniec:d,w=karnety.wejsciaDnia(k,od,kon),siatka=Array.from({length:7},()=>Array(24).fill(0)),ile=Array(7).fill(0)
    for(let x=od;x<=kon;x=dodajDni(x,1))ile[dzienTygodnia(x)]++
    for(const x of w)siatka[dzienTygodnia(x.dzien)][Math.floor(wPolsce(x.czas).minuta/60)]++
    const st=centrum.wykorzystanieStanowisk(k,od,kon),odMs=Date.parse(od+'T00:00Z'),doMs=Math.min(zegar(),Date.parse(koniec+'T23:59Z')),sprzet=obiekt.sprzet(k.org).filter(s=>k.miejsca.includes(s.lokalizacja)&&s.stan!=='wycofany')
    const zgl=obiekt.zgloszenia(k.org).filter(z=>k.miejsca.includes(z.lokalizacja)),nazwy=new Map(obiekt.stanowiska(k.org).map(s=>[s.id,s.nazwa])),prz=new Map()
    for(const z of zgl.filter(z=>z.wylacza&&z.stanowisko)){const h=(Math.min(z.zamknieto??zegar(),doMs)-Math.max(z.czas,odMs))/3600000;if(h>0)prz.set(z.stanowisko,(prz.get(z.stanowisko)??0)+h)}
    const sale=obiekt.sale(k.org).filter(s=>k.miejsca.includes(s.lokalizacja)&&!s.zamknieta).map(s=>{let otw=0;for(let x=od;x<=kon;x=dodajDni(x,1)){const g=obiekt.otwarteW(k.org,s.lokalizacja,x);if(g)otw+=g[1]-g[0]}const zaj=karnety.terminyDni(k,od,kon).filter(({t})=>t.sala===s.id&&!t.odwolany).reduce((n,{t})=>n+t.do-t.od,0);return {nazwa:s.nazwa,zajete:procent(zaj,otw)}})
    return {od,do:koniec,oblozenie:siatka.map((r,i)=>r.map(x=>ile[i]?Math.round(10*x/ile[i])/10:0)),stanowiska:st.slice(0,60),najczesciej:st.slice(0,5),przestoje:[...prz].map(([id,h])=>({nazwa:nazwy.get(id)??'Wycofane',godzin:Math.round(h)})).sort((a,b)=>b.godzin-a.godzin),
      zuzycie:sprzet.map(s=>({nazwa:s.nazwa,...utrzymanie.przebieg(k,s)})).sort((a,b)=>b.godziny-a.godziny).slice(0,40),kolejki:centrum.popularnosc(k,od,koniec).filter(x=>x.oczekujacych).map(x=>({nazwa:x.nazwa,godzina:x.godzina,osob:x.oczekujacych})),sale}
  }
  function personel(k,od,koniec){
    const m=new Map()
    for(const z of obiekt.zmiany(k.org,od,koniec).filter(z=>k.miejsca.includes(z.lokalizacja)))m.set(z.konto,(m.get(z.konto)??0)+z.do-z.od)
    const p=prowadzacy(k,od,koniec),kto=new Set([...m.keys(),...p.map(x=>x.konto)])
    return {od,do:koniec,osoby:[...kto].map(konto=>{const x=p.find(y=>y.konto===konto),g=Math.round((m.get(konto)??0)/6)/10;return {konto,nazwa:k.port.nazwaKonta(konto),funkcja:obiekt.personel(k.org,konto)?.funkcja??null,godzinGrafiku:g,zajec:x?.zajec??0,godzinZajec:x?.godzin??0,indywidualnych:x?.indywidualnych??0,wypelnienie:x?.wypelnienie??null,naZajeciach:g?Math.min(100,procent(x?.godzin??0,g)):null}}).sort((a,b)=>b.godzinGrafiku-a.godzinGrafiku)}
  }
  const zOkresem=(kto,fn)=>[kto,'raporty',(k,q)=>{pola(q,'od do','lokalizacja');const z=okres(k,q);return fn(z,q.od,q.do,calosc(z))}]
  const RAPORTY={
    finanse:(k,od,koniec,w)=>{const f=finanse(k,od,koniec,w),r=f.zrealizowane;return [['Finanse (SYMULACJA)',k.nazwa],['Okres',od,koniec],[],['ZREALIZOWANE','zł'],['Należności brutto',zl(r.naleznosciBrutto)],['Należności netto',zl(r.naleznosciNetto)],['Wpłaty',zl(r.wplaty)],['Zwroty',zl(r.zwroty)],['Koszty serwisu',zl(r.kosztySerwisu)],['Koszt prowadzących',zl(r.kosztProwadzacych)],[],['NA DZIŚ','zł'],['Zaległości',zl(f.naDzis.zaleglosci)],['Przychód powtarzalny, 30 dni',zl(f.naDzis.powtarzalny)],[],['PROGNOZA','zł'],['Odnowienia w 30 dni',zl(f.prognoza.odnowienia)],[],['Produkt','Sztuk','Brutto zł','Netto zł'],...f.produkty.map(p=>[p.nazwa,p.sztuk,zl(p.brutto),zl(p.netto)]),[],['Zajęcia','Godzina','Terminy','Osoby','Przypisany przychód netto zł','Koszt zł','Wynik zł'],...f.zajecia.map(z=>[z.nazwa,z.godzina,z.terminow,z.osob,zl(z.przychod),z.bezStawki?null:zl(z.koszt),z.wynik===null?null:zl(z.wynik)])]},
    klienci:(k,od,koniec)=>{const c=klienci(k,od,koniec);return [['Klienci',k.nazwa],['Okres',od,koniec],['Aktywni',c.aktywni],['Nowi',c.nowi],['Odejścia',c.odejscia],['Wizyty',c.wizyt],['Wizyty na osobę w tygodniu',c.naTydzien],['Średni czas wizyty, min',c.czasWizyty],['Wizyty z odnotowanym wyjściem',c.zWyjsciem],['Zapytania',c.lejek.zapytan],['Konwersja %',c.lejek.konwersja],[],['Miesiąc','Osoby','Wróciło','Retencja %'],...c.retencja.map(r=>[r.miesiac,r.osob,r.wrocilo,r.procent])]},
    obiekt:(k,od,koniec)=>{const o=obiektStan(k,od,koniec);return [['Obiekt',k.nazwa],['Okres',od,koniec],[],['Stanowisko','Minuty','Wykorzystanie %'],...o.stanowiska.map(s=>[s.nazwa,s.minuty,s.procent]),[],['Przestój','Godziny'],...o.przestoje.map(s=>[s.nazwa,s.godzin]),[],['Sprzęt','Godziny pracy','Metry'],...o.zuzycie.map(s=>[s.nazwa,s.godziny,s.metry]),[],['Sala','Zajęta %'],...o.sale.map(s=>[s.nazwa,s.zajete])]},
    personel:(k,od,koniec)=>[['Personel',k.nazwa],['Okres',od,koniec],[],['Osoba','Funkcja','Godziny grafiku','Zajęcia','Godziny zajęć','Indywidualne'],...personel(k,od,koniec).osoby.map(o=>[o.nazwa,o.funkcja,o.godzinGrafiku,o.zajec,o.godzinZajec,o.indywidualnych])],
    trenerzy:(k,od,koniec)=>[['Rozliczenie prowadzących (do sprawdzenia)',k.nazwa],['Okres',od,koniec],[],['Osoba','Zajęcia','Godziny','Za zajęcia zł','Za godzinę zł','Razem zł'],...prowadzacy(k,od,koniec).map(o=>[o.nazwa,o.zajec,o.godzin,o.zaZajecia===null?null:zl(o.zaZajecia),o.zaGodzine===null?null:zl(o.zaGodzine),o.doRozliczenia===null?null:zl(o.doRozliczenia)])]
  }
  const polecenia={
    metody:['WMK','raporty',(k,q)=>{pola(q);return Object.entries(METODY).map(([id,[nazwa,opis]])=>({id,nazwa,opis}))}],
    analizaFinansow:zOkresem('WMK',finanse),
    analizaKlientow:zOkresem('WM',klienci),
    analizaObiektu:zOkresem('WM',obiektStan),
    analizaPersonelu:zOkresem('WM',personel),
    rozliczenieTrenerow:zOkresem('WK',prowadzacy),
    zapiszStawke:['W','raporty',(k,q)=>{
      pola(q,'konto zaZajecia zaGodzine wersja')
      wymagaj(k.port.konta().some(o=>o.konto===q.konto&&o.role.some(r=>['trener','pracownik','wlasciciel'].includes(r))),404)
      db.prepare('INSERT OR REPLACE INTO studio_stawki VALUES(?,?,?,?,?)').run(k.org,q.konto,liczba(q.zaZajecia,0,1e7),liczba(q.zaGodzine,0,1e7),obiekt.wersja(stawka(k.org,q.konto)?.wersja??0,q))
      dziennik(k,'stawka',q.konto)
      return true
    }],
    eksportAnalizy:['WMK','raporty',(k,q)=>{
      pola(q,'co od do','lokalizacja')
      zListy(q.co,k.kim==='K'?['finanse','trenerzy']:k.kim==='M'?['finanse','klienci','obiekt','personel']:Object.keys(RAPORTY))
      const z=okres(k,q)
      dziennik(k,'eksport','analiza-'+q.co)
      return {nazwa:q.co+'-'+q.od+'-'+q.do+'.csv',tresc:csv(RAPORTY[q.co](z,q.od,q.do,calosc(z)))}
    }]
  }
  return {polecenia,finanse,klienci,prowadzacy}
}
