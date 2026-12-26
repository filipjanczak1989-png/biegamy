// Kreator klubu, porównanie wariantów i raport wykorzystania.
import {ile,godzina,minuty,zamkniecie,DNI} from './wspolny.mjs'
import {kolumny} from './wykresy.mjs'

const NAZWY={lokalizacje:'nowe lokalizacje',sale:'sale',stanowiska:'stanowiska',oferta:'pozycje oferty',dokumenty:'dokumenty'}
export async function kreator(n,m){
  const x=await n.os('wdrozenie'),pierwsza=n.o.lokalizacje.find(l=>!l.zamknieta),k=n.karta(m,'Nowy klub w jednym kroku')
  n.el(k,'p','Najpierw zobaczysz, co powstanie. Nic nie zapisze się bez drugiego przycisku, a tego, co już masz, kreator nie usuwa.')
  const wynik=document.createElement('div'),g=pierwsza?.otwarte
  const dane=q=>({wzor:q.wzor,lokalizacje:[{nazwa:q.nazwa,adres:q.adres,otwarte:DNI.map((_,i)=>i===6&&!q.niedziela?null:i>4?[minuty(q.wOd),zamkniecie(q.wDo)]:[minuty(q.od),zamkniecie(q.do)])},...q.kolejne.split('\n').map(w=>w.split(';').map(t=>t.trim())).filter(([a])=>a).map(([nazwa,adres])=>({nazwa,adres:adres??'',otwarte:DNI.map((_,i)=>i>4?[minuty(q.wOd),zamkniecie(q.wDo)]:[minuty(q.od),zamkniecie(q.do)])}))],marka:{kolor:q.kolor,powitanie:q.powitanie,haslo:q.haslo},dokumenty:q.dokumenty})
  const f=n.formularz(k,[{n:'wzor',e:'Rodzaj klubu',t:'wybor',o:x.wzory.map(w=>[w.id,w.nazwa+' · '+w.stanowisk+' stanowisk'])},{n:'nazwa',e:'Nazwa klubu',v:pierwsza?.nazwa??'',max:60},{n:'adres',e:'Adres',v:pierwsza?.adres??'',max:120},
    {n:'od',e:'Otwarte w tygodniu od',t:'godzina',v:g?.[0]?godzina(g[0][0]):'06:00'},{n:'do',e:'do',t:'godzina',v:g?.[0]?godzina(g[0][1]):'22:00'},{n:'wOd',e:'W weekend od',t:'godzina',v:g?.[5]?godzina(g[5][0]):'08:00'},{n:'wDo',e:'do',t:'godzina',v:g?.[5]?godzina(g[5][1]):'20:00'},{n:'niedziela',e:'Otwarte w niedzielę',t:'tak',v:true},
    {n:'kolor',e:'Kolor marki',t:'kolor',v:'#e8561e'},{n:'powitanie',e:'Powitanie na ekranach',v:'Miło Cię widzieć!',max:40},{n:'haslo',e:'Hasło pod nazwą',v:'',max:60,puste:true},
    ...(n.ma('multi')?[{n:'kolejne',e:'Kolejne lokalizacje, każda w nowym wierszu: nazwa; adres',t:'dlugi',max:2000,puste:true}]:[]),{n:'dokumenty',e:'Dodaj przykładowy regulamin i warunki karnetu, do sprawdzenia przez prawnika',t:'tak',v:true}],'Pokaż, co powstanie',async q=>{
    const d=dane({kolejne:'',...q}),r=await n.os('kreatorKlubu',{...d,sprawdz:true});wynik.replaceChildren()
    n.el(wynik,'h3','Powstanie');n.miary(wynik,Object.entries(r.dodano).map(([c,i])=>[NAZWY[c],i]));for(const p of r.pominiete)n.el(wynik,'p','Pominięte. '+p)
    n.guzik(wynik,'Zbuduj ten klub',async()=>{const z=await n.os('kreatorKlubu',{...d,sprawdz:false});return n.odswiez(z.dalej.length?'Klub zbudowany. Zostało kroków: '+z.dalej.length+'.':'Klub zbudowany i gotowy.')},'glowny')
    wynik.scrollIntoView({block:'nearest'})
  });f.dataset.kreator='1';k.append(wynik)
  const n2=n.karta(m,'Co dalej');n.el(n2,'p','Zespół, import próbnych klientów i próba otwarcia są w zakładce Wdrożenie. Ceny ze wzoru to przykłady.');n.guzik(n2,'Przejdź do wdrożenia',()=>n.idz('Wdrożenie'))
}
const limity=l=>{const w=[['klientow','klientów'],['stanowisk','stanowisk'],['lokalizacji','lokalizacji'],['urzadzen','urządzeń']].filter(([k])=>l[k]!==null&&l[k]!==undefined);return w.length?'Najwyżej: '+w.map(([k,n])=>n+' '+l[k].toLocaleString('pl-PL')).join(', ')+'.':'Bez limitu klientów, stanowisk, lokalizacji i urządzeń.'}
export async function warianty(n,m){
  const w=await n.os('warianty');n.el(m,'p','Cztery propozycje zakresu. Sprzedaż nie działa, a ceny ustala Dyrektor.')
  const s=n.el(m,'div','','studio-siatka')
  for(const v of w.warianty){
    const k=n.karta(s,v.nazwa+(v.id===w.obecny?' · Twój wariant':''));n.el(k,'p',v.dla)
    if(v.limity)n.el(k,'p',limity(v.limity))
    if(v.miesci===false)n.el(k,'p','Twój klub jest dziś większy niż ten wariant.','studio-ostrzezenie')
    if(v.nowe.length){n.el(k,'h3',v===w.warianty[0]?'W zakresie':'Dochodzi');const l=n.el(k,'ul');for(const f of v.nowe)n.el(l,'li',f)}else n.el(k,'p','Te same funkcje co w poprzednim wariancie. Różnicę robią skala, wdrożenie i umowa.')
    const d=n.rozwin(k,'Sprzęt, nakład i ryzyka');n.el(d,'p',v.sprzet);n.el(d,'p',v.naklad);for(const r of v.ryzyka)n.el(d,'p','Ryzyko: '+r)
  }
}
export async function wykorzystanie(n,m){
  const lok=n.o.lokalizacje.filter(l=>!l.zamknieta),a=n.arg?.lokalizacja??'',x=await n.os('raportWykorzystania',a?{lokalizacja:a}:{})
  if(lok.length>1)n.wybor(n.el(m,'div','','studio-pasek'),'Miejsce',[['','Wszystkie'],...lok.map(l=>[l.id,l.nazwa])],a,l=>n.idz('Wykorzystanie',{lokalizacja:l||undefined}))
  const k=n.karta(m,'Ostatnie 28 dni');n.miary(k,[['Wejścia',x.wejsc.toLocaleString('pl-PL')],['Osoby',x.osob.toLocaleString('pl-PL')],['Najwięcej wejść',x.szczyt===null?'—':'o '+x.szczyt+':00'],['Zajętość stanowisk',x.stanowiska.procent.toLocaleString('pl-PL')+'%',x.stanowiska.razem.toLocaleString('pl-PL')+' h treningów na maszynach'],['Wypełnienie zajęć',x.zajecia.wypelnienie===null?'—':x.zajecia.wypelnienie+'%',ile(x.zajecia.terminow,'termin','terminy','terminów')]])
  if(x.wejsc)kolumny(k,n,{opis:'Wejścia w poszczególnych godzinach',jednostka:'wejść',naglowek:'Godzina',dane:x.godzinDoby.map((v,i)=>({e:String(i),v,o:i+':00–'+(i+1)+':00'})).slice(5,23)})
  const s=n.el(m,'div','','studio-siatka'),t=(p,tyt,l)=>n.tabela(n.karta(p,tyt),['Stanowisko','Godziny'],l.map(y=>[y.nazwa,y.godzin.toLocaleString('pl-PL',{maximumFractionDigits:1})]),tyt)
  t(s,'Najczęściej zajęte',x.stanowiska.najwiecej);t(s,'Najrzadziej zajęte',x.stanowiska.najmniej)
  const f=n.karta(m,'Funkcje w wariancie '+x.wariant),l=n.el(f,'ul','','studio-lista');n.el(f,'p','Liczymy ślady użycia z ostatnich 28 dni. Zero znaczy, że klub ma funkcję i z niej nie korzysta.','studio-dopisek')
  for(const y of x.funkcje){const e=n.el(l,'li');n.el(n.el(e,'div'),'b',y.nazwa);n.chip(e,y.uzyto===null?'nie liczymy':y.uzyto?'używana':'nieużywana',y.uzyto===null?'':y.uzyto?'dobrze':'uwaga')}
}
