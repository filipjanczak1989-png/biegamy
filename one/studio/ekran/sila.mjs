// Trening siłowy w panelach: zawodnik ma plan, propozycje i wyniki, trener układa i przypisuje, właściciel widzi liczby klubu.
import {dzien,dzisiaj,klucz,nazwaZ,ile} from './wspolny.mjs'
import {silaNaEkranie,seriaPl} from './lustro.mjs'

const kg=n=>n.toLocaleString('pl-PL')+' kg'
const opisC=c=>c.nazwa+' · '+(c.sekundy?c.sekundy+' s':c.powt+' powt.')+(c.kg===null?'':' · '+kg(c.kg))+(c.rir===null?'':' · RIR '+c.rir+' (RPE '+(10-c.rir)+')')
const UKLADY=[['serie','Serie'],['superseria','Superseria'],['obwod','Obwód']],CELE=[['sila','Siła'],['sprawnosc','Ogólna sprawność'],['bieg','Siła dla biegacza'],['wstep','Pierwsze kroki']]
function uklad(n,p,x){for(const b of x.bloki){n.el(p,'h3',nazwaZ(UKLADY,b.uklad)+' · '+ile(b.rundy,'runda','rundy','rund'));const l=n.el(p,'ul','','studio-lista');for(const c of b.cwiczenia)n.el(n.el(l,'li'),'div',opisC(c)+(c.uwagi?' · '+c.uwagi:''))}}
const OCENA={dobry:['dobrze','Dobry dzień'],uwaga:['uwaga','Możliwe'],slaby:['zle','Lepiej nie']}
// Otwarty trening: ten sam widok co na lustrze, a do tego poprzednie serie i uwagi trenera, których lustro nie pokazuje.
async function trwa(n,m){
  const k=n.karta(m,''),info=n.el(k,'p'),e=silaNaEkranie({el:n.el,guzik:n.guzik,wieslaw:false,krok:async q=>{const s=await n.os('krokSesjiSily',{krok:q});if(s.etap==='koniec')return n.odswiez('Trening zapisany.');rysuj(await n.os('mojaSesjaSily'))}})
  const rysuj=s=>{if(!s)return n.odswiez();info.textContent=s.poprzednio?'Ostatnio, '+dzien(s.poprzednio.dzien)+': '+s.poprzednio.serie.map(seriaPl).join(', ')+(s.uwagi?'. Uwaga trenera: '+s.uwagi:''):s.uwagi?'Uwaga trenera: '+s.uwagi:'';info.hidden=!info.textContent;e.rysuj(s)}
  k.append(e.el);rysuj(await n.os('mojaSesjaSily'))
  n.co(2000,k,async()=>rysuj(await n.os('mojaSesjaSily')))
}
export async function sila(n,m){
  const x=await n.os('mojaSila')
  if(x.trwa){n.el(m,'p','Trening trwa: '+x.trwa.stanowisko+'. Możesz sterować stąd albo z ekranu przy stanowisku.');return trwa(n,m)}
  const wolne=x.stanowiska.filter(s=>s.stan==='wolne'||s.moje),rodzaj=s=>({lustro:0,mata:1,sila:2})[s.rodzaj]
  wolne.sort((a,b)=>rodzaj(a)-rodzaj(b))
  const zacznij=(p,plan)=>{
    if(!wolne.length){n.pusto(p,'Teraz nie ma wolnego lustra, maty ani maszyny siłowej.');return}
    n.formularz(p,[{n:'stanowisko',e:'Gdzie zaczynasz',t:'wybor',o:wolne.map(s=>[s.id,s.nazwa])}],'Zacznij trening',async(q,id)=>{await n.os('zacznijSesjeSily',{klucz:id,stanowisko:q.stanowisko,plan});return n.odswiez('Trening otwarty. Ekran przy stanowisku już go widzi.')})
  }
  const plan=(p,q,moj)=>{
    const k=moj?n.karta(p,q.nazwa):n.rozwin(p,q.nazwa+' · '+q.minuty+' min')
    n.el(k,'p',[q.przypisanie?.od?'od: '+q.przypisanie.od:null,q.przypisanie?.zajecia?'na Twoje zajęcia':null,'około '+q.minuty+' min',q.opis].filter(Boolean).join(' · '))
    for(const w of q.propozycje.filter(w=>w.co!=='powtorz').slice(0,4)){const d=n.el(k,'div','','studio-wiersz');n.el(d,'strong',w.nazwa+': '+kg(w.teraz)+' → '+kg(w.kg));n.el(d,'span',w.powod);n.guzik(d,'Przyjmij '+kg(w.kg),async()=>{await n.os('przyjmijCiezar',{cwiczenie:w.nazwa,kg:w.kg});return n.odswiez('Zapisano. Następnym razem zaczniesz od '+kg(w.kg)+'.')})}
    const zajete=q.dostepnosc.filter(d=>d.stan!=='wolne');if(zajete.length){const d=n.rozwin(k,'Teraz zajęte albo niedostępne: '+zajete.length);for(const z of zajete)n.el(d,'p',z.nazwa+(z.zamiast?.length?' · możesz zamiast tego: '+z.zamiast.join(' albo '):' · nic podobnego nie jest wolne'))}
    const b=x.bieg[q.id]??[],d=n.rozwin(k,'Kiedy to zrobić przy Twoim planie biegu');for(const w of b){const l=n.el(d,'div','','studio-wiersz');n.el(l,'strong',dzien(w.dzien));n.chip(l,OCENA[w.ocena][1],OCENA[w.ocena][0]);n.el(l,'span',w.powod)}
    const u=n.rozwin(k,'Cały plan i wyjaśnienie');uklad(n,u,q);n.guzik(u,'Wyjaśnij mi ten plan',async()=>{const w=await n.os('wyjasnijPlanSily',{plan:q.wybor});for(const z of w.zdania)n.el(u,'p',z);u.lastElementChild.scrollIntoView({block:'nearest'})})
    zacznij(k,q.wybor)
    if(q.przypisanie&&!q.przypisanie.zajecia){n.guzik(k,q.przypisanie.pokaz?'Przestań pokazywać wyniki trenerowi':'Pokaż trenerowi wyniki z tego planu',async()=>{await n.os('pokazSileTrenerowi',{id:q.przypisanie.id,tak:!q.przypisanie.pokaz});return n.odswiez(q.przypisanie.pokaz?'Trener nie widzi już wyników.':'Trener widzi wyniki z tego planu. Możesz to cofnąć.')});n.guzik(k,'Zdejmij ten plan',async()=>{await n.os('cofnijPlanSily',{id:q.przypisanie.id});return n.odswiez('Plan zdjęty. Wyniki zostają.')})}
  }
  for(const q of x.plany)plan(m,q,true)
  if(!x.plany.length)n.el(m,'p','Trener nie przypisał Ci jeszcze planu. Możesz zacząć od gotowego.')
  const s=n.karta(m,'Gotowe treningi');for(const q of x.biblioteka)plan(s,q)
  const w=n.karta(m,'Twoje wyniki')
  if(!x.historia.length)n.pusto(w,'Po pierwszym treningu zobaczysz tu serie i rekordy.')
  const rek=x.rekordy.filter(r=>r.ciezar||r.powtorzen||r.czas);if(rek.length)n.tabela(n.rozwin(w,'Rekordy',true),['Ćwiczenie','Najlepiej','Dzień','Szacunek na raz'],rek.map(r=>[r.nazwa,r.ciezar?kg(r.ciezar.wartosc)+' × '+r.ciezar.powt:r.powtorzen?r.powtorzen.wartosc+' powt.':r.czas.wartosc+' s',dzien((r.ciezar??r.powtorzen??r.czas).dzien),r.szacunek?kg(r.szacunek.wartosc):'—']),'Rekordy')
  for(const h of x.historia){const d=n.rozwin(w,dzien(h.dzien)+' · '+h.nazwa+' · '+ile(h.podsumowanie.serii,'seria','serie','serii')+(h.podsumowanie.przerwana?' · przerwany':''));for(const c of h.sesja.cwiczenia)n.el(d,'p',c.nazwa+': '+c.serie.map(seriaPl).join(', '));n.guzik(d,'Usuń ten trening',async()=>{await n.os('usunSesjeSily',{id:h.id});return n.odswiez('Usunięto.')})}
  n.el(w,'p','Widzisz je tylko Ty. Trener dopiero wtedy, gdy mu je pokażesz. Kilogramów nie zamieniamy na kilometry.','studio-dopisek')
}
function edytor(n,p,kat,x){
  const bloki=x?structuredClone(x.bloki):[{uklad:'serie',rundy:3,przerwa:90,cwiczenia:[{nazwa:'Przysiad',powt:8,sekundy:null,kg:null,rir:2,przerwa:90,uwagi:''}]}],id=klucz(),g=n.el(p,'div'),nazwy=kat.cwiczenia.map(c=>[c.nazwa,c.nazwa+' · '+kat.wzorce[c.wzorzec]])
  const pole=(r,e,v,zm,{t='number',...a}={})=>{const l=n.el(r,'label',e),i=n.el(l,'input');Object.assign(i,{type:t,value:v??'',...a});i.onchange=()=>zm(t==='number'?i.value===''?null:i.valueAsNumber:i.value.trim());return i}
  const wyb=(r,e,o,v,zm)=>{const l=n.el(r,'label',e),i=n.el(l,'select');for(const [a,b] of o){const y=n.el(i,'option',b);y.value=a;y.selected=a===v}i.onchange=()=>zm(i.value)}
  const dane={nazwa:x?.nazwa??'',opis:x?.opis??'',cel:x?.cel??'sila',widoczny:x?.widoczny??false}
  function rysuj(){
    g.replaceChildren();const o=n.el(g,'div','','studio-formularz');pole(o,'Nazwa planu',dane.nazwa,v=>dane.nazwa=v,{t:'text',maxLength:60});pole(o,'Opis',dane.opis,v=>dane.opis=v,{t:'text',maxLength:200});wyb(o,'Cel',CELE,dane.cel,v=>dane.cel=v)
    const z=n.el(o,'label','','studio-znacznik'),zi=n.el(z,'input');zi.type='checkbox';zi.checked=dane.widoczny;zi.onchange=()=>dane.widoczny=zi.checked;z.append('Widoczny dla wszystkich klientów')
    bloki.forEach((b,i)=>{
      const f=n.el(g,'fieldset','','studio-dokument');n.el(f,'legend','Blok '+(i+1));const r=n.el(f,'div','','studio-formularz');wyb(r,'Układ',UKLADY,b.uklad,v=>b.uklad=v);pole(r,'Rundy albo serie',b.rundy,v=>b.rundy=v,{min:1,max:10});pole(r,'Przerwa między rundami, s',b.przerwa,v=>b.przerwa=v,{min:0,max:600,step:5})
      b.cwiczenia.forEach((c,j)=>{const w=n.el(f,'div','','studio-formularz');wyb(w,'Ćwiczenie '+(j+1),nazwy,c.nazwa,v=>c.nazwa=v);pole(w,'Powtórzenia',c.powt,v=>c.powt=v,{min:1,max:100});pole(w,'albo sekundy',c.sekundy,v=>c.sekundy=v,{min:5,max:1800});pole(w,'Ciężar, kg',c.kg,v=>c.kg=v,{min:0,max:600,step:.5});pole(w,'Zapas (RIR)',c.rir,v=>c.rir=v,{min:0,max:5});pole(w,'Przerwa po serii, s',c.przerwa,v=>c.przerwa=v??0,{min:0,max:600,step:5});pole(w,'Uwaga dla klienta',c.uwagi,v=>c.uwagi=v,{t:'text',maxLength:120});if(b.cwiczenia.length>1)n.guzik(w,'Usuń ćwiczenie',()=>{b.cwiczenia.splice(j,1);rysuj()})})
      n.guzik(f,'Dodaj ćwiczenie',()=>{b.cwiczenia.push({...b.cwiczenia.at(-1),uwagi:''});rysuj()});if(bloki.length>1)n.guzik(f,'Usuń blok',()=>{bloki.splice(i,1);rysuj()})
    })
    if(bloki.length<6)n.guzik(g,'Dodaj blok',()=>{bloki.push(structuredClone(bloki.at(-1)));rysuj()})
    n.guzik(g,'Zapisz plan',async()=>{await n.os('zapiszPlanSily',{...(x?{id:x.id,wersja:x.wersja}:{}),nazwa:dane.nazwa,opis:dane.opis,rodzaj:dane.cel,widoczny:dane.widoczny,bloki});return n.odswiez('Zapisano plan.')},'glowny').dataset.klucz=id
  }
  rysuj()
}
export async function plany(n,m){
  const d=dzisiaj(),[l,kat,klienci,kal,moi,klub]=await Promise.all([n.os('planySily'),n.os('katalogSily'),n.os(n.kim==='T'?'osobySily':'klienci'),n.os('kalendarz',{od:d,do:new Date(Date.parse(d)+13*864e5).toISOString().slice(0,10)}),n.kim==='T'?n.os('silaPodopiecznych'):null,n.kim==='T'?null:n.os('silaKlubu')])
  const zaj=kal.filter(z=>!z.odwolany&&(n.kim!=='T'||z.moje)),osoby=klienci.map(k=>[k.id,k.nazwa])
  if(klub){
    const k=n.karta(m,'Siłownia w liczbach, 28 dni')
    if(klub.zaMalo)n.pusto(k,'Za mało osób, żeby pokazać liczby. Potrzeba '+klub.prog+'.')
    else{n.miary(k,[['Treningi',klub.sesji],['Osoby',klub.osob],['Średnio',klub.sredniaMinut+' min'],['Do końca',klub.doKonca+'%']]);const s=n.el(k,'div','','studio-siatka');n.tabela(s,['Ćwiczenie','Osoby'],klub.cwiczenia.map(c=>[c.nazwa,c.osob]),'Ćwiczenia');n.tabela(s,['Stanowisko','Treningi'],klub.stanowiska.map(c=>[c.nazwa,c.sesji]),'Stanowiska');n.el(k,'p','Bez nazwisk i bez ciężarów. Ćwiczenie widać dopiero od pięciu osób.','studio-dopisek')}
  }
  if(moi){
    const k=n.karta(m,'Twoi podopieczni');if(!moi.length)n.pusto(k,'Przypisz komuś plan, a zobaczysz go tutaj.')
    for(const x of moi){const r=n.rozwin(k,(x.kto??'Zajęcia')+' · '+x.nazwaPlanu);if(x.kto&&!x.pokaz)n.el(r,'p','Wyniki zobaczysz, gdy ta osoba je pokaże.');for(const h of x.sesje??[])n.el(r,'p',dzien(h.dzien)+': '+h.sesja.cwiczenia.map(c=>c.nazwa+' '+c.serie.map(seriaPl).join(', ')).join('; '));for(const w of (x.propozycje??[]).filter(w=>w.co!=='powtorz'))n.el(r,'p',w.nazwa+': '+kg(w.teraz)+' → '+kg(w.kg)+'. '+w.powod);n.guzik(r,'Zdejmij plan',async()=>{await n.os('cofnijPlanSily',{id:x.id});return n.odswiez('Plan zdjęty.')})}
  }
  n.rozwin(m,'Ułóż nowy plan').ontoggle=e=>{const r=e.currentTarget;if(r.open&&!r.dataset.jest){r.dataset.jest='1';edytor(n,r,kat)}}
  const s=n.el(m,'div','','studio-siatka')
  for(const x of l){
    const k=n.karta(s,x.nazwa+(x.aktywny?'':' (wyłączony)'));n.el(k,'p',nazwaZ(CELE,x.cel)+' · około '+x.minuty+' min · '+(x.klubowy?x.widoczny?'widzą go klienci':'tylko przypisany':'z biblioteki')+(x.opis?' · '+x.opis:''))
    const u=n.rozwin(k,'Co jest w środku');uklad(n,u,x)
    if(osoby.length)n.formularz(n.rozwin(k,'Przypisz osobie'),[{n:'konto',e:'Kto',t:'wybor',o:osoby}],'Przypisz plan',async(q,id)=>{await n.os('przypiszPlanSily',{klucz:id,plan:x.id,konto:q.konto});return n.odswiez('Przypisano. Osoba dostała wiadomość.')})
    if(zaj.length)n.formularz(n.rozwin(k,'Przypisz zajęciom'),[{n:'zajecia',e:'Zajęcia',t:'wybor',o:zaj.slice(0,60).map(z=>[z.id,dzien(z.dzien)+' '+z.godzina+' · '+z.nazwa])}],'Przypisz grupie',async(q,id)=>{await n.os('przypiszPlanSily',{klucz:id,plan:x.id,zajecia:q.zajecia});return n.odswiez('Plan zobaczą wszyscy zapisani.')})
    if(x.bloki.some(b=>b.uklad==='obwod')){const r=n.rozwin(k,'Rozpiska dla grupy'),w=document.createElement('div');n.formularz(r,[{n:'osob',e:'Ile osób',t:'liczba',v:12,min:1,max:60}],'Rozpisz',async q=>{const z=await n.os('rozpiskaSily',{plan:x.id,osob:q.osob});w.replaceChildren();n.tabela(w,['Grupa','Osób',...z.stacje.map((_,i)=>'Zmiana '+(i+1))],z.grupy.map(g=>['Grupa '+g.grupa,g.osob,...g.trasa.map(t=>z.stacje[t-1].nazwa)]),'Rozpiska')});r.append(w)}
    if(x.klubowy)n.rozwin(k,'Zmień plan').ontoggle=e=>{const r=e.currentTarget;if(r.open&&!r.dataset.jest){r.dataset.jest='1';edytor(n,r,kat,x)}}
  }
}
