// Panel operatora: organizacje, abonamenty próbne, granice pakietów, bilety i dostęp wsparcia za zgodą klubu.
import {dzisiaj,dodaj,dzien,chwila,ile,nazwaZ} from './wspolny.mjs'

const ETAPY=['rozmowa','umowa','konfiguracja','szkolenie','dzialajace','wstrzymane'].map(x=>[x,x==='dzialajace'?'działający klub':x]),STANY=[['proba','próba'],['czynny','czynny'],['wstrzymany','wstrzymany'],['zakonczony','zakończony']]
const G=[['stanowisk','Stanowiska'],['lokalizacji','Lokalizacje'],['urzadzen','Urządzenia'],['klientow','Klienci']]
const PAKIETY=[['studio-start','Studio Start'],['studio-pro','Studio Pro'],['studio-smart','Studio Smart'],['studio-enterprise','Studio Enterprise']]
export async function chmura(n,m){
  const [x,d]=await Promise.all([n.os('chmura'),n.os('mojeDostepy')])
  n.el(m,'p','Wydanie '+x.wydanie+', kontrakt urządzeń '+x.kontraktUrzadzen+'. Widać liczby i ustawienia klubu, nigdy klientów. Sprzedaż jest wyłączona, a abonamenty zapisuje się bez cen i bez opłat.')
  n.miary(m,[['Organizacje',x.organizacje.length],['Stanowiska',x.organizacje.reduce((a,o)=>a+o.stanowisk,0)],['Urządzenia na linii',x.organizacje.reduce((a,o)=>a+o.naLinii,0),'z '+x.organizacje.reduce((a,o)=>a+o.sparowanych,0)],['Otwarte zgłoszenia',x.organizacje.reduce((a,o)=>a+o.biletow,0)]])
  for(const o of x.organizacje){
    const k=n.karta(m,o.nazwa),a=o.abonament;n.chip(k,o.nazwaPakietu,'dobrze');if(a)n.chip(k,nazwaZ(STANY,a.stan)+' · '+nazwaZ(ETAPY,a.etap),a.stan==='czynny'?'dobrze':'uwaga');if(o.przekroczone.length)n.chip(k,'ponad pakiet: '+o.przekroczone.map(g=>nazwaZ(G,g)).join(', '),'zle')
    n.miary(k,[...G.map(([g,nazwa])=>[nazwa,o[g]??'mniej niż 5',o.granice?.[g]?'z '+o.granice[g]:'']),['Na linii',o.naLinii+' z '+o.sparowanych]])
    if(o.domena)n.el(k,'p','Zamówiona domena: '+o.domena)
    n.formularz(n.rozwin(k,'Abonament bez opłat'),[{n:'stan',e:'Stan',t:'wybor',v:a?.stan,o:STANY},{n:'etap',e:'Etap wdrożenia',t:'wybor',v:a?.etap,o:ETAPY},{n:'od',e:'Od',t:'data',v:a?.od??dzisiaj()},{n:'do',e:'Do',t:'data',v:a?.do??dodaj(dzisiaj(),30),puste:true},{n:'uwaga',e:'Uwaga bez danych osób',v:a?.uwaga??'',max:300,puste:true}],'Zapisz abonament',async q=>{const {do:koniec,...r}=q;await n.os('zapiszAbonament',{org:o.id,...r,...(koniec?{do:koniec}:{}),wersja:a?.wersja??0});return n.odswiez('Zapisano. Nikt niczego nie zapłacił.')},{klasa:''})
    const w=n.rozwin(k,'Dostęp wsparcia');n.el(w,'p','Prośba trafia do właściciela. Dostęp otwiera wyłącznie on, na określony czas, a każdy odczyt widzi u siebie.')
    for(const y of d.filter(y=>y.org===o.id)){const e=n.el(w,'div','','studio-wiersz');n.el(e,'b',y.powod);n.el(e,'small',({czeka:'czeka na zgodę',otwarty:'otwarty',odmowa:'odmowa',cofniety:'cofnięty',zakonczony:'zakończony'})[y.stan]+(y.do?' · do '+chwila(y.do):''));if(y.stan==='otwarty')n.guzik(e,'Obejrzyj ustawienia · '+o.nazwa,async()=>{const p=await n.os('podgladWsparcia',{org:o.id,id:y.id}),r=w.querySelector('.podglad')??n.el(w,'div','','podglad');r.replaceChildren();n.tabela(r,['Urządzenie','Rola','Stan'],p.urzadzenia.map(u=>[u.nazwa,u.rola,u.polaczone?'na linii':u.sparowane?'milczy':'niesparowane']),'Urządzenia');n.tabela(r,['Stanowisko','Rodzaj','Stan'],p.stanowiska.map(s=>[s.nazwa,s.rodzaj,s.wylaczone?'wyłączone':'czynne']),'Stanowiska');return 'Odczyt zapisany u właściciela.'})}
    n.formularz(w,[{n:'powod',e:'Po co',max:200},{n:'minuty',e:'Na ile minut',t:'liczba',v:30,min:15,max:240}],'Poproś o dostęp · '+o.nazwa,async(q,id)=>{await n.os('poprosODostep',{klucz:id,org:o.id,...q});return n.odswiez('Prośba czeka na właściciela.')},{klasa:''})
  }
  const k=n.karta(m,'Granice pakietów');n.el(k,'p','Puste pole oznacza brak granicy. Ceny ustala Dyrektor poza systemem.')
  for(const [id,nazwa] of PAKIETY){const g=x.granice.find(y=>y.pakiet===id);n.formularz(n.rozwin(k,nazwa+(g?' · '+G.map(([p,e])=>g[p]?e.toLowerCase()+' '+g[p]:null).filter(Boolean).join(', '):' · nieustalone')),[...G.map(([p,e])=>({n:p,e,t:'liczba',v:g?.[p]??'',min:1,puste:true})),{n:'probaDni',e:'Okres bezpłatny w dniach',t:'liczba',v:g?.proba_dni??30,min:0,max:365}],'Zapisz granice · '+nazwa,async q=>{await n.os('zapiszGranice',{pakiet:id,wersja:g?.wersja??0,probaDni:q.probaDni,...Object.fromEntries(G.flatMap(([p])=>q[p]?[[p,q[p]]]:[]))});return n.odswiez('Zapisano granice.')},{klasa:''})}
}
export async function bilety(n,m){
  const l=await n.os('zgloszeniaPlatformy');if(!l.length)n.pusto(m,'Żaden klub nie czeka na odpowiedź.')
  for(const b of l){const k=n.karta(m,b.nazwa+' · '+b.tytul);n.chip(k,b.pilnosc==='pilna'?'pilne':'zwykłe',b.pilnosc==='pilna'?'zle':'');n.chip(k,b.stan,b.stan==='zamkniety'?'dobrze':'uwaga');for(const w of b.wpisy)n.el(k,'p',(w.strona==='klub'?'Klub':'Operator')+', '+chwila(w.czas)+': '+w.tekst);n.formularz(n.rozwin(k,'Odpowiedz',b.stan!=='zamkniety'),[{n:'tekst',e:'Odpowiedź',t:'dlugi',max:1000},{n:'stan',e:'Stan',t:'wybor',v:'czeka na klub',o:[['w toku','w toku'],['czeka na klub','czeka na klub'],['zamkniety','zamknięte']]}],'Wyślij odpowiedź · '+b.nazwa,async q=>{await n.os('odpowiedzNaBilet',{org:b.org,id:b.id,...q});return n.odswiez('Klub widzi odpowiedź.')},{klasa:''})}
}
