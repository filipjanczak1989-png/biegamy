// Sprzedaż, rozrachunki, cennik, kody, bony i umowy. Wszystko to symulacja i każdy ekran mówi to wprost.
import {dzisiaj,dodaj,dzien,chwila,liczba,ile,DNI,nazwaZ,klucz} from './wspolny.mjs'

export const zl=x=>x===null||x===undefined?'—':(x/100).toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2})+' zł'
const grosze=x=>Math.round(x*100)
export const symulacja=(n,m,t='To nie jest prawdziwa kasa. Nikt nie płaci, terminal nie pracuje, a dokument nie jest fakturą.')=>n.el(m,'p',t,'studio-syntetyczne')
const METODY=[['gotowka','Gotówka (próba)'],['karta','Karta (próba)'],['przelew','Przelew (próba)'],['online','Online (próba)']]
const KATEGORIE=[['miesieczny','Miesięczny'],['roczny','Roczny'],['open','OPEN'],['godzinowy','W wybranych godzinach'],['poranny','Poranny'],['weekendowy','Weekendowy'],['wejscia','Pakiet wejść'],['jednorazowe','Jednorazowe wejście'],['trening','Trening personalny'],['pakiet','Pakiet treningów'],['grupowe','Zajęcia grupowe'],['rodzinny','Rodzinny'],['firmowy','Firmowy'],['sieciowy','Wiele lokalizacji'],['probne','Wejście próbne'],['wynajem','Wynajem stanowiska lub sali']]
const NAZWY={naleznosc:'sprzedaż',korekta:'korekta',wplata:'wpłata',zwrot:'zwrot'}
const wpisy=(n,p,l,{wplata,szef,osoba}={})=>n.tabela(p,['Dzień',...(osoba?['Kto']:[]),'Co','Kwota','Sposób','Dokument'],l.map(w=>[dzien(w.dzien),...(osoba?[w.kto??'—']:[]),NAZWY[w.rodzaj]+' · '+w.opis,(['wplata'].includes(w.rodzaj)?'−':w.rodzaj==='zwrot'?'+':'')+zl(w.kwota),w.metoda??'—',c=>{
  if(w.rodzaj!=='naleznosc'){c.textContent=w.dotyczy?'do poz. '+w.dotyczy:'—';return}
  if(szef)n.guzik(c,'Podgląd dokumentu · poz. '+w.nr,async()=>{const d=await n.os('projektDokumentu',{nr:w.nr}),r=p.querySelector('.studio-dokument')??n.el(p,'div','','studio-dokument');r.replaceChildren();n.el(r,'h3','Projekt dokumentu · poz. '+w.nr);n.el(r,'p',d.status);n.miary(r,[['Netto',zl(d.netto)],['VAT '+(d.vat==='zw'?'zw.':d.vat+'%'),zl(d.podatek)],['Brutto',zl(d.netto+d.podatek)]]);if(d.nabywca)n.el(r,'p','Nabywca: '+(d.nabywca.nazwa??'osoba prywatna')+(d.nabywca.nip?', NIP '+d.nabywca.nip:''));n.el(r,'p','Sprzedawca: '+d.sprzedawca+' · kanał: '+d.kanal);n.el(r,'p','Przed wystawieniem prawdziwego dokumentu sprawdź: '+d.sprawdzic.join(', ')+'.');r.scrollIntoView({block:'nearest'})});else c.textContent='poz. '+w.nr
}]),'Wpisy w księdze')
// Rozrachunek jednej osoby: używa go kasa i kartoteka klienta.
export async function rozrachunek(n,p,konto,{po}={}){
  const r=await n.os('rozrachunki',{konto}),szef='WM'.includes(n.kim)&&!n.o.kierownik,dalej=async t=>po?po(t):n.odswiez(t)
  n.miary(p,[['Do zapłaty',zl(Math.max(0,r.saldo)),r.saldo<0?'nadpłata '+zl(-r.saldo):'']])
  if(!r.wpisy.length)return n.pusto(p,'Księga jest pusta.')
  wpisy(n,p,r.wpisy.slice(0,40),{szef:szef||n.kim==='K'})
  const nal=r.wpisy.filter(w=>w.rodzaj==='naleznosc'),o=nal.map(w=>[w.nr,'poz. '+w.nr+' · '+w.opis+' · '+zl(w.kwota)])
  if(!nal.length)return
  if('WMR'.includes(n.kim))n.formularz(n.rozwin(p,'Przyjmij wpłatę (próba)',r.saldo>0),[{n:'dotyczy',e:'Do pozycji',t:'wybor',o},{n:'kwota',e:'Kwota w zł',t:'liczba',v:Math.max(0,r.saldo)/100||'',min:.01,max:1000000},{n:'metoda',e:'Sposób',t:'wybor',o:METODY}],'Zapisz wpłatę',async(q,id)=>{await n.os('wplata',{klucz:id,dotyczy:Number(q.dotyczy),kwota:grosze(q.kwota),metoda:q.metoda});return dalej('Zapisano próbną wpłatę.')})
  if(szef)for(const [typ,nazwa,opis] of [['zwrot','Zwrot','Zwrot zapisany. Pieniędzy nikt nie przelał, to symulacja.'],['korekta','Korekta','Korekta zapisana. Pierwszy wpis zostaje w historii.']])n.formularz(n.rozwin(p,nazwa),[{n:'dotyczy',e:'Do pozycji',t:'wybor',o},{n:'kwota',e:typ==='zwrot'?'Kwota w zł':'Zmiana w zł, ze znakiem',t:'liczba'},{n:'powod',e:'Powód',max:160}],'Zapisz · '+nazwa.toLowerCase(),async(q,id)=>{await n.os(typ,{klucz:id,dotyczy:Number(q.dotyczy),kwota:grosze(q.kwota),powod:q.powod});return dalej(opis)},{klasa:''})
  for(const i of p.querySelectorAll('input[data-pole=kwota]'))i.step=.01
}
export function sprzedaz(n,p,{konto,klienci,cennik,firmy=[],po}){
  const l=cennik.filter(x=>x.aktywny&&x.cena!==null)
  if(!l.length)return n.pusto(p,'Żadna pozycja oferty nie ma ceny. Uzupełnij ją w Karnetach i w Cenniku.')
  const f=n.formularz(p,[...(konto?[]:[{n:'konto',e:'Klient',t:'wybor',o:klienci.map(k=>[k.konto,k.nazwa])}]),{n:'produkt',e:'Co sprzedajesz',t:'wybor',o:l.map(x=>[x.id,x.nazwa+' · '+zl(x.cena)])},{n:'od',e:'Ważne od',t:'data',v:dzisiaj()},{n:'metoda',e:'Zapłata',t:'wybor',v:'karta',o:[...METODY,['','Zapłaci później']]},{n:'kod',e:'Kod rabatowy',max:20,puste:true},{n:'bon',e:'Kod bonu',max:20,puste:true},...(firmy.length?[{n:'firma',e:'Płaci',t:'wybor',v:'',o:[['','Klient'],...firmy.map(x=>[x.id,x.nazwa])]}]:[]),...(klienci?.length>1?[{n:'osoby',e:'Osoby w karnecie rodzinnym',t:'wiele',o:klienci.map(k=>[k.konto,k.nazwa])}]:[]),{n:'odnawialna',e:'Odnawiaj co okres (umowa)',t:'tak'}],'Sprzedaj (próba)',async(q,id)=>{
    const x=l.find(y=>y.id===q.produkt),osoby=q.osoby??[],w=await n.os('sprzedaz',{klucz:id,konto:konto??q.konto,produkt:q.produkt,od:q.od,...(q.metoda?{metoda:q.metoda}:{}),...(q.kod?{kod:q.kod}:{}),...(q.bon?{bon:q.bon}:{}),...(q.firma?{firma:q.firma}:{}),...(x.osob>1&&osoby.length?{osoby:[...new Set([konto??q.konto,...osoby])]}:{}),...(q.odnawialna?{odnawialna:true}:{})})
    const t='Sprzedano · '+x.nazwa+'. Do zapłaty: '+zl(w.doZaplaty)+'.'
    return po?po(t):n.odswiez(t)
  })
  // Pola, które nie dotyczą wybranej pozycji, znikają.
  const ukryj=()=>{const x=l.find(y=>y.id===f.wej.produkt.value);f.wej.odnawialna.parentElement.hidden=!x.odnawialny;f.wej.osoby?.[0]?.[1].closest('fieldset').toggleAttribute('hidden',x.osob<2)}
  f.wej.produkt.onchange=ukryj;ukryj()
}
export async function kasa(n,m){
  const d=n.arg?.dzien??dzisiaj(),szef='WM'.includes(n.kim)&&!n.o.kierownik,pracuje='WMR'.includes(n.kim),pelna=!n.o.kierownik
  symulacja(n,m)
  const [k,r,kl,c,f,ob]=await Promise.all([pelna?n.os('kasa',{dzien:d}):null,pelna?n.os('rozrachunki'):null,pracuje?n.os('klienci'):[],n.os('cennik'),'WMK'.includes(n.kim)?n.os('firmy'):[],pelna?n.os('umowy'):[]])
  if(k){
    const p=n.el(m,'div','','studio-pasek'),i=n.el(n.el(p,'label','Dzień'),'input');i.type='date';i.value=d;i.max=dzisiaj();i.onchange=()=>i.value&&n.idz('Kasa',{dzien:i.value})
    n.miary(m,[['Sprzedaż',zl(k.naleznosci),'należności tego dnia'],['Wpłaty',zl(k.wplaty)],['Zwroty',zl(k.zwroty)],['Zaległości razem',zl(r.zalegle.reduce((a,x)=>a+x.saldo,0)),ile(r.zalegle.length,'osoba','osoby','osób')]])
  }
  const s=n.el(m,'div','','studio-siatka')
  if(pracuje&&kl.length)sprzedaz(n,n.karta(s,'Nowa sprzedaż'),{klienci:kl,cennik:c,firmy:f,konto:undefined})
  if(r){
    const z=n.karta(s,'Do zapłaty'),u=n.el(z,'ul','','studio-lista'),szcz=n.el(m,'div')
    if(!r.zalegle.length)n.pusto(z,'Nikt nie ma zaległości.')
    for(const x of [...r.zalegle,...r.nadplaty].slice(0,40)){const e=n.el(u,'li'),t=n.el(e,'div');n.el(t,'b',x.nazwa);n.el(t,'small',(x.saldo<0?'nadpłata ':'')+zl(Math.abs(x.saldo))+' · ostatni ruch '+dzien(x.ostatni));if(x.konto)n.guzik(e,'Rozrachunek · '+x.nazwa,async()=>{szcz.replaceChildren();const q=n.karta(szcz,'Rozrachunek · '+x.nazwa);await rozrachunek(n,q,x.konto);q.scrollIntoView({block:'start'})})}
    const w=n.karta(m,'Ruch tego dnia');if(!k.wpisy.length)n.pusto(w,'Tego dnia nic się nie działo.');else{n.el(w,'p',k.metody.map(x=>x.nazwa+': '+zl(x.kwota)).join(' · '));wpisy(n,w,k.wpisy,{szef:szef||n.kim==='K',osoba:true})}
  }
  if(ob.length||szef){
    const u=n.karta(m,'Umowy odnawialne')
    if(!ob.length)n.pusto(u,'Nie ma jeszcze umów. Powstają przy sprzedaży z zaznaczonym odnawianiem.')
    else n.tabela(u,['Klient','Pakiet','Cena','Stan',''],ob.slice(0,200).map(x=>[x.nazwa,x.co,zl(x.cena),x.stan==='czynna'?'czynna':x.stan==='wypowiedziana'?'kończy się '+dzien(x.koniec):'zakończona',e=>{if(!pracuje||x.stan==='zakonczona')return void(e.textContent='—');n.guzik(e,x.stan==='czynna'?'Wypowiedz · '+x.nazwa:'Cofnij wypowiedzenie · '+x.nazwa,async()=>{const w=await n.os(x.stan==='czynna'?'rezygnacja':'cofnijRezygnacje',{umowa:x.id,wersja:x.wersja});return n.odswiez(w?.koniec?'Umowa kończy się '+dzien(w.koniec)+'.':'Umowa trwa dalej.')})}]),'Umowy')
    if(szef)n.guzik(u,'Nalicz odnowienia na dziś',async()=>{const w=await n.os('naliczOdnowienia');return n.odswiez('Odnowiono umów: '+w.odnowiono+'. To symulacja, nikt nie zapłacił.')})
  }
  if(szef)await bonyIKody(n,m,c,f)
}
async function bonyIKody(n,m,c,f){
  const [kody,bony]=await Promise.all([n.os('kody'),n.os('bony')]),s=n.el(m,'div','','studio-siatka'),k=n.karta(s,'Kody rabatowe'),d=dzisiaj()
  for(const x of kody){const r=n.rozwin(k,x.kod+' · '+(x.procent?x.procent+'%':zl(x.kwota))+' · użyto '+x.uzyto+(x.limit_uzyc?' z '+x.limit_uzyc:'')+(x.aktywny?'':' · wyłączony'));n.el(r,'p',x.nazwa+' · '+dzien(x.od)+' – '+dzien(x.do));n.guzik(r,x.aktywny?'Wyłącz kod · '+x.kod:'Włącz kod · '+x.kod,async()=>{await n.os('zapiszKod',{kod:x.kod,nazwa:x.nazwa,...(x.procent?{procent:x.procent}:{kwota:x.kwota}),od:x.od,do:x.do,...(x.limit_uzyc?{limit:x.limit_uzyc}:{}),aktywny:!x.aktywny,wersja:x.wersja});return n.odswiez('Zmieniono kod.')})}
  n.formularz(n.rozwin(k,'Dodaj kod',!kody.length),[{n:'kod',e:'Kod',max:20,p:'START20'},{n:'nazwa',e:'Do czego służy',max:60},{n:'rodzaj',e:'Rabat',t:'wybor',o:[['procent','Procent'],['kwota','Kwota w zł']]},{n:'ile',e:'Ile',t:'liczba',v:20,min:1,max:100000},{n:'od',e:'Od',t:'data',v:d},{n:'do',e:'Do',t:'data',v:dodaj(d,30),min:d},{n:'limit',e:'Ile razy, puste: bez limitu',t:'liczba',min:1,puste:true}],'Dodaj kod',async({rodzaj,ile:i,...q})=>{await n.os('zapiszKod',{...q,kod:q.kod.toUpperCase(),[rodzaj]:rodzaj==='kwota'?grosze(i):i,aktywny:true,wersja:0});return n.odswiez('Dodano kod.')})
  const b=n.karta(s,'Bony'),l=c.filter(x=>x.aktywny&&x.cena!==null)
  n.el(b,'p','Kod bonu widać tylko raz, zaraz po wydaniu.')
  const nowy=n.el(b,'div','','studio-kod')
  if(l.length)n.formularz(b,[{n:'produkt',e:'Na co',t:'wybor',o:l.map(x=>[x.id,x.nazwa+' · '+zl(x.cena)])}],'Wydaj bon (próba)',async(q,id)=>{const w=await n.os('wydajBon',{klucz:klucz(),...q});nowy.replaceChildren();n.el(nowy,'strong',w.kod);n.el(nowy,'p','Zapisz albo wydrukuj ten kod teraz.');return 'Bon gotowy.'})
  if(bony.length)n.tabela(b,['Bon','Na co','Ważny do','Stan'],bony.slice(0,30).map(x=>['…'+x.koncowka,x.produkt,dzien(x.do),x.uzyto?'użyty '+chwila(x.uzyto):'czeka']),'Bony')
  const q=n.karta(s,'Firmy')
  for(const x of f)n.el(q,'p',x.nazwa+' · NIP '+x.nip)
  n.formularz(n.rozwin(q,'Dodaj firmę',!f.length),[{n:'nazwa',e:'Nazwa firmy',max:120},{n:'nip',e:'NIP, 10 cyfr',max:10}],'Dodaj firmę',async w=>{await n.os('zapiszFirme',w);return n.odswiez('Dodano firmę.')})
}
export async function cennik(n,m){
  const l=await n.os('cennik'),moge='WM'.includes(n.kim)&&!n.o.kierownik
  n.el(m,'p',moge?'Zasady każdej pozycji: kiedy działa, czy się odnawia, dla ilu osób i z jakim VAT. Nazwę i cenę zmienisz w Karnetach.':'Oferta studia.')
  if(!l.length)return n.pusto(m,'Oferta jest pusta. Zacznij w zakładce Karnety.')
  const g=n.el(m,'div','','studio-siatka')
  for(const x of l.filter(y=>y.aktywny||moge)){
    const k=n.karta(g,x.nazwa+(x.aktywny?'':' (wycofany)'),'studio-oferta')
    n.el(k,'strong',zl(x.cena),'cena')
    n.el(k,'p',[nazwaZ(KATEGORIE,x.kategoria),x.wejscia?ile(x.wejscia,'wejście','wejścia','wejść'):null,x.od?x.od+'–'+x.do:null,x.dni?.length?x.dni.map(d=>DNI[d]).join(', '):null,x.osob>1?'do '+x.osob+' osób':null,x.odnawialny?'odnawialny, wypowiedzenie '+ile(x.wypowiedzenie,'dzień','dni','dni'):null].filter(Boolean).join(' · '))
    if(!moge)continue
    n.el(k,'small','netto '+zl(x.netto)+' · VAT '+(x.vat==='zw'?'zwolniony':x.vat+'%'))
    n.formularz(n.rozwin(k,'Zasady'),[{n:'kategoria',e:'Rodzaj oferty',t:'wybor',v:x.kategoria,o:KATEGORIE},{n:'vat',e:'VAT, ustala księgowość',t:'wybor',v:x.vat,o:[['23','23%'],['8','8%'],['5','5%'],['0','0%'],['zw','zwolniony']]},{n:'od',e:'Wejście od',t:'godzina',v:x.od,puste:true},{n:'do',e:'Wejście do',t:'godzina',v:x.do,puste:true},{n:'dni',e:'Dni tygodnia, puste: wszystkie',t:'wiele',v:(x.dni??[]).map(String),o:DNI.map((d,i)=>[String(i),d])},{n:'osob',e:'Ile osób',t:'liczba',v:x.osob,min:1,max:200},{n:'odnawialny',e:'Można odnawiać co okres',t:'tak',v:x.odnawialny},{n:'wypowiedzenie',e:'Wypowiedzenie, dni',t:'liczba',v:x.wypowiedzenie,min:0,max:365}],'Zapisz zasady · '+x.nazwa,async q=>{await n.os('zapiszCennik',{produkt:x.id,wersja:x.wersja,kategoria:q.kategoria,vat:q.vat,osob:q.osob,odnawialny:q.odnawialny,wypowiedzenie:q.wypowiedzenie,...(q.od&&q.do?{od:q.od,do:q.do}:{}),...(q.dni.length?{dni:q.dni.map(Number)}:{})});return n.odswiez('Zapisano zasady. Wydane karnety zmieniają się tak samo: zasady czyta wejście.')})
  }
}
// Zmiany karnetu z kartoteki. Każda zostawia wpis w księdze albo w dzienniku.
export function zmianyKarnetu(n,e,c,x,oferta){
  const szef='WM'.includes(n.kim)
  if(c.pauza)n.guzik(e,'Odwieś dziś · '+c.nazwa,async()=>{await n.os('odwiesKarnet',{id:c.id,wersja:c.wersja});return n.odswiez('Karnet znów działa. Niewykorzystane dni przerwy wróciły.')})
  if(c.stan!=='czynny')return
  const r=n.rozwin(e,'Rozlicz, zmień albo przedłuż')
  n.guzik(r,'Policz niewykorzystaną część · '+c.nazwa,async()=>{const w=await n.os('rozliczKarnet',{karnet:c.id});return 'Zostało '+w.podstawa+(w.jestNaleznosc?', czyli około '+zl(w.propozycja):'')+'. '+w.uwaga})
  if(!szef)return
  const inne=oferta.filter(o=>o.aktywny&&o.id!==c.produkt&&o.nazwa!==c.nazwa)
  if(inne.length)n.formularz(r,[{n:'produkt',e:'Zmień na',t:'wybor',o:inne.map(o=>[o.id,o.nazwa+(o.cena===null?'':' · '+zl(o.cena))])}],'Zmień pakiet · '+c.nazwa,async(q,id)=>{await n.os('zmienKarnet',{klucz:id,karnet:c.id,...q});return n.odswiez('Zmieniono pakiet. Niewykorzystana część zmniejszyła należność.')},{klasa:''})
  n.formularz(r,[{n:'dni',e:'Przedłuż o dni',t:'liczba',v:7,min:1,max:365},{n:'powod',e:'Powód',max:120}],'Przedłuż · '+c.nazwa,async q=>{await n.os('przedluzKarnet',{id:c.id,wersja:c.wersja,...q});return n.odswiez('Przedłużono karnet.')},{klasa:''})
}
