// Ekrany klienta w aplikacji zawodnika: kod wejścia, zapisy, stanowiska, zajęcia na żywo i wspólne wyzwania.
import {dzisiaj,dodaj,dzien,chwila,godzina,ile,zegar,OBEJMUJE,RODZAJE,nazwaZ} from './wspolny.mjs'
import {rysujQr} from './qr.mjs'
import {STAN_KARNETU,krokZajec,tablicaZajec,tabelaLigi} from './recepcja.mjs'

const otwarte=n=>n.o.lokalizacje.filter(l=>!l.zamknieta).map(l=>[l.id,l.nazwa])
const gdzie=(n,id)=>n.o.lokalizacje.length>1?n.o.lokalizacje.find(l=>l.id===id)?.nazwa??'':''

export async function dzis(n,m){
  const [x,plan,treningi,pora]=await Promise.all([n.os('mojeStudio'),n.ma('urzadzenia')?n.os('mojPlanDnia'):null,n.os('mojeTreningi'),n.ma('opieka')&&n.o.lokalizacje.length?n.os('spokojnaPora',{lokalizacja:n.arg?.lokalizacja??n.o.lokalizacje[0].id}):null])
  if(n.o.silownia){const k=await import('./konto.mjs');await k.powitanie(n,m);if(n.ma('urzadzenia'))await k.wyniki(n,m)}
  const nowe=x.komunikaty.filter(k=>!k.odczyt)
  if(nowe.length){
    const k=n.karta(m,'Wiadomości ze studia · '+nowe.length),l=n.el(k,'ul','','studio-lista')
    for(const w of nowe){const e=n.el(l,'li'),t=n.el(e,'div');n.el(t,'b',w.tekst);n.el(t,'small',chwila(w.czas));if(w.rodzaj==='odwolane'&&w.cel&&n.ma('opieka'))n.guzik(e,'Co zamiast?',()=>n.idz('Zajęcia',{zamiast:w.cel}))}
    n.guzik(k,'Oznacz jako przeczytane',async()=>{await n.os('przeczytane',{nr:nowe[0].nr});return n.odswiez()})
  }
  const s=n.el(m,'div','','studio-siatka'),k=n.karta(s,'Wejście do studia'),kod=n.el(k,'div','','studio-kod')
  n.el(kod,'p','Pokaż kod w recepcji albo przy kiosku. Działa półtorej minuty i tylko raz.')
  let koniec=0,licznik=null
  const pokaz=async()=>{
    const w=await n.os('mojKod')
    koniec=Date.now()+w.sekundy*1000
    kod.replaceChildren(rysujQr(w.kod,'Kod wejścia '+w.kod.slice(5)))
    n.el(kod,'strong',w.kod.slice(5,9)+' '+w.kod.slice(9))
    licznik=n.el(kod,'span','')
    clearInterval(pokaz.t)
    pokaz.t=setInterval(()=>{
      if(!kod.isConnected&&Date.now()>koniec-80000)return clearInterval(pokaz.t)
      const z=Math.ceil((koniec-Date.now())/1000)
      if(z>0)licznik.textContent='Ważny jeszcze '+z+' s'
      else{clearInterval(pokaz.t);kod.replaceChildren();n.el(kod,'p','Kod wygasł.');n.guzik(kod,'Pokaż nowy kod',pokaz,'glowny')}
    },500)
    return 'Kod jest gotowy.'
  }
  n.guzik(kod,'Pokaż mój kod',pokaz,'glowny')
  const ka=n.karta(s,'Karnet'),kl=n.el(ka,'ul','','studio-lista'),wazne=x.karnety.filter(c=>['czynny','przyszly','zawieszony'].includes(c.stan))
  if(!wazne.length)n.pusto(ka,x.wejscia?'Pojedyncze wejścia do wykorzystania: '+x.wejscia:'Nie masz teraz karnetu. Zapytaj w recepcji.')
  for(const c of wazne){const e=n.el(kl,'li'),t=n.el(e,'div');n.el(t,'b',c.nazwa);n.el(t,'small',nazwaZ(OBEJMUJE,c.obejmuje)+' · do '+dzien(c.do)+(c.wejscia===null?'':' · zostało '+c.zostalo+' z '+c.wejscia));n.chip(e,...STAN_KARNETU[c.stan])}
  const r=n.karta(s,'Twoje zapisy'),rl=n.el(r,'ul','','studio-lista')
  if(!x.przyszle.length&&!x.rezerwacje.length)n.pusto(r,'Nie masz zapisów. Zajrzyj do zajęć.')
  for(const z of x.przyszle){const e=n.el(rl,'li'),t=n.el(e,'div');n.el(t,'b',dzien(z.data)+' '+z.godzina);n.el(t,'small',z.nazwa+(gdzie(n,z.miejsce)?' · '+gdzie(n,z.miejsce):''));if(n.ma('opieka')&&x.wizyt<=3)n.guzik(e,'Idę pierwszy raz',async()=>{const w=await n.os('ktosNaStart',{zajecia:z.id});return w.jest?w.imie+' przywita Cię przy wejściu.':'Na razie nikt z tych zajęć się nie zgłosił. Powiedz w recepcji, że to Twój pierwszy raz.'});if(n.o.silownia)zmianaTerminu(n,e,z)}
  for(const z of x.rezerwacje){const e=n.el(rl,'li'),t=n.el(e,'div');n.el(t,'b',dzien(z.dzien)+' '+godzina(z.od)+'–'+godzina(z.do));n.el(t,'small',z.stanowisko);if(z.stan==='obecny')n.chip(e,'wejście zapisane','dobrze');else{n.guzik(e,'Odwołaj',async()=>{await n.os('odwolajStanowisko',{id:z.id});return n.odswiez('Rezerwacja odwołana.')});if(n.o.silownia)n.formularz(n.rozwin(e,'Przenieś'),[{n:'stanowisko',e:'Stanowisko',t:'wybor',v:n.o.stanowiska.find(s=>s.nazwa===z.stanowisko)?.id,o:n.o.stanowiska.map(s=>[s.id,s.nazwa])},{n:'dzien',e:'Dzień',t:'data',v:z.dzien,min:dzisiaj()},{n:'od',e:'Od',t:'godzina',v:godzina(z.od)},{n:'minuty',e:'Minuty',t:'liczba',v:z.do-z.od,min:15,max:240}],'Przenieś rezerwację',async(q,id)=>{await n.os('przeniesStanowisko',{id:z.id,klucz:id,...q});return n.odswiez('Rezerwacja przeniesiona.')},{klasa:''})}}
  const biezacy=treningi.find(t=>['czeka','trwa'].includes(t.stan))
  if(biezacy)await trening(n,s,biezacy)
  else if(plan)planDnia(n,s,plan)
  if(pora)spokojna(n,s,pora)
}
function zmianaTerminu(n,e,z){
  const r=n.rozwin(e,'Zmień termin')
  r.ontoggle=async()=>{
    if(!r.open||r.dataset.jest)return;r.dataset.jest='1'
    const d=dzisiaj(),l=(await n.os('kalendarz',{od:d,do:dodaj(d,20)})).filter(x=>x.id!==z.id&&!x.odwolany&&x.wolne>0)
    if(!l.length)return n.pusto(r,'W najbliższych trzech tygodniach nie ma wolnego miejsca.')
    n.formularz(r,[{n:'na',e:'Nowy termin',t:'wybor',o:l.map(x=>[x.id,dzien(x.data)+' '+x.godzina+' · '+x.nazwa])}],'Przenieś mój zapis',async q=>{await n.os('przeniesZapis',{z:z.id,na:q.na});return n.odswiez('Zapis przeniesiony. Stare miejsce już wolne.')},{klasa:''})
  }
}
async function trening(n,s,w){
  const k=n.karta(s,'Trening przy stanowisku · '+w.miejsce)
  if(n.o.silownia&&n.o.stanowiska.length>1)n.formularz(n.rozwin(k,'Zmień stanowisko'),[{n:'stanowisko',e:'Przejdź na',t:'wybor',o:n.o.stanowiska.filter(x=>x.nazwa!==w.miejsce).map(x=>[x.id,x.nazwa])}],'Przenieś trening',async q=>{await n.os('przeniesTrening',{id:w.id,...q});return n.odswiez('Trening przeszedł razem z postępem.')},{klasa:''})
  n.el(k,'p',w.nazwa+' · '+zegar(w.kroki.reduce((a,x)=>a+x.sekundy,0))+' · '+(w.stan==='trwa'?'trwa':'czeka na Ciebie'))
  if(w.stan==='czeka'){n.guzik(k,'Zacznij',async()=>{await n.os('mojTrening',{id:w.id,stan:'trwa'});return n.odswiez('Ruszamy. Własne tempo.')},'glowny');n.guzik(k,'Nie teraz',async()=>{await n.os('mojTrening',{id:w.id,stan:'odrzucony'});return n.odswiez('Trening odłożony.')});return}
  const t=n.el(k,'div'),krok=()=>{let od=0;const ms=Date.now()-w.start;for(let i=0;i<w.kroki.length;i++){const d=w.kroki[i].sekundy*1000;if(ms<od+d)return [i,(od+d-ms)/1000];od+=d}return [w.kroki.length,0]}
  const rysuj=()=>{const [i,z]=krok();t.replaceChildren();const q=n.el(t,'div','','studio-krok');n.el(q,'strong',w.kroki[i]?.nazwa??'Gotowe!');if(w.kroki[i]){n.el(q,'span',zegar(z),'czas');n.el(q,'p',w.kroki[i].wskazowka)}}
  rysuj();n.co(1000,t,async()=>rysuj())
  n.guzik(k,'Zakończ trening',async()=>{await n.os('mojTrening',{id:w.id,stan:'zakonczony',krokow:krok()[0]});return n.odswiez('Trening zakończony. Dystans do dziennika dodaj z zegarka albo ręcznie.')},'glowny')
  n.el(k,'p','To kończy zapis. Maszynę zatrzymaj jej własnym przyciskiem.')
}
function planDnia(n,s,d){
  const k=n.karta(s,'Plan od trenera na stanowisko')
  if(!d.jednostki.length)return n.pusto(k,'Na dziś nie ma w planie treningu, który da się tu ustawić.')
  const wolne=d.stanowiska.filter(x=>!x.powod)
  for(const j of d.jednostki){
    n.el(k,'h3',j.typ+' · '+j.minut+' min · '+ile(j.kroki.length,'krok','kroki','kroków'))
    const r=n.rozwin(k,'Kroki');n.tabela(r,['Krok','Czas','Wskazówka'],j.kroki.map(x=>[x.nazwa,zegar(x.sekundy),x.wskazowka]),'Kroki treningu')
    if(!wolne.length){n.el(k,'p','Teraz nie ma wolnego stanowiska.');continue}
    n.formularz(k,[{n:'stanowisko',e:'Wolne teraz',t:'wybor',o:wolne.map(x=>[x.id,x.nazwa])}],'Ustaw na stanowisku',async(q,id)=>{await n.os('zacznijPlan',{klucz:id,nr:j.nr,...q});return n.odswiez('Trening czeka przy stanowisku.')})
  }
  n.el(k,'p','Kroki powstają z planu trenera. Studio zobaczy tylko, że trenujesz przy tym stanowisku.')
}
function spokojna(n,s,p){
  const k=n.karta(s,'Kiedy jest spokojnie')
  if(n.o.lokalizacje.length>1)n.wybor(k,'Miejsce',otwarte(n),p.lokalizacja,v=>n.idz('Dziś',{lokalizacja:v}))
  if(p.zaMalo)return n.pusto(k,'Potrzebujemy dziesięciu dni z wizytami. Mamy '+p.dniZDanymi+'.')
  const g=n.el(k,'div','','studio-pory'),opis={spokojnie:'spokojnie',srednio:'średnio',tloczno:'tłoczno'}
  for(const d of p.dni){const r=n.el(g,'div');n.el(r,'span',dzien(d.dzien,{weekday:'short',day:'numeric'}));const h=n.el(r,'div','','godziny');h.setAttribute('role','img');h.setAttribute('aria-label',d.najlepiej===null?'zamknięte':'najspokojniej o '+d.najlepiej+':00');for(const x of d.godziny){const i=n.el(h,'i','',x.poziom);i.title=x.h+':00 · '+opis[x.poziom]}}
  const naj=p.dni.filter(d=>d.najlepiej!==null).slice(0,3)
  n.el(k,'p','Zielone godziny są spokojne, pomarańczowe pełne. Najluźniej: '+naj.map(d=>dzien(d.dzien,{weekday:'long'})+' o '+d.najlepiej+':00').join(', ')+'.')
}
export async function zajecia(n,m){
  const d=dzisiaj(),l=await n.os('kalendarz',{od:d,do:dodaj(d,20)}),zam=n.arg?.zamiast
  if(zam){
    const z=await n.os('zamienniki',{zajecia:zam}),k=n.karta(m,'Co zamiast odwołanych zajęć')
    if(!z.length)n.pusto(k,'W najbliższym tygodniu nie ma podobnego wolnego terminu.')
    const u=n.el(k,'ul','','studio-lista')
    for(const x of z){const e=n.el(u,'li'),t=n.el(e,'div');n.el(t,'b',dzien(x.data)+' '+x.godzina+' · '+x.nazwa);n.el(t,'small','wolne '+x.wolne);n.guzik(e,'Zapisz mnie',()=>zapis(n,l.find(y=>y.id===x.id)??{id:x.id,cykl:0},'zapiszMnie'),'glowny')}
  }
  if(!l.length)return n.pusto(m,'Studio nie ma jeszcze zajęć w kalendarzu.')
  for(const [data,lista] of Object.entries(Object.groupBy(l,z=>z.data))){
    const k=n.karta(m,data===d?'Dziś, '+dzien(data):dzien(data,{weekday:'long',day:'numeric',month:'long'})),u=n.el(k,'ul','','studio-lista')
    for(const z of lista){
      const e=n.el(u,'li'),t=n.el(e,'div')
      n.el(t,'b',z.godzina+' · '+z.nazwa)
      n.el(t,'small',[z.minuty+' min',z.prowadzi?'prowadzi '+z.prowadzi+(z.zastepstwo?' (zastępstwo)':''):null,gdzie(n,z.miejsce),z.odwolany?null:z.wolne>0?'wolne '+z.wolne:'brak miejsc'].filter(Boolean).join(' · '))
      if(z.opis)n.el(t,'small',z.opis)
      if(z.odwolany){n.chip(e,'odwołane','zle');if(n.ma('opieka'))n.guzik(e,'Co zamiast?',()=>n.idz('Zajęcia',{zamiast:z.id}));continue}
      if(z.obecny){n.chip(e,'wejście zapisane','dobrze');continue}
      if(z.zapisany){n.chip(e,'masz miejsce','dobrze');n.guzik(e,'Zwolnij miejsce',()=>zapis(n,z,'wypiszMnie'));continue}
      if(z.pozycja){n.chip(e,'kolejka: '+z.pozycja+'.','uwaga');n.guzik(e,'Opuść kolejkę',()=>zapis(n,z,'nieCzekaj'));continue}
      if(!z.karnet&&!n.wejscia){n.wejscia=n.wejscia??(await n.os('mojeStudio')).wejscia}
      if(!z.karnet&&!n.wejscia){n.chip(e,'brak karnetu na te zajęcia');continue}
      if(z.wolne>0)n.guzik(e,'Zapisz mnie',()=>zapis(n,z,'zapiszMnie'),'glowny')
      else n.guzik(e,'Stań w kolejce',()=>zapis(n,z,'czekaj'))
    }
  }
}
// Zapis idzie zwykłym poleceniem One, tym samym co w „Moich wizytach”.
async function zapis(n,z,akcja){
  await n.api(akcja,{zajecia:z.id,cykl:z.cykl})
  return n.odswiez({zapiszMnie:'Masz miejsce. Wejście potwierdzisz w recepcji.',wypiszMnie:'Zwolniono miejsce.',czekaj:'Stoisz w kolejce. Gdy zwolni się miejsce, zapiszemy Cię sami.',nieCzekaj:'Opuszczono kolejkę.'}[akcja],null)
}
// Wspólne dla klienta i recepcji: dzień na stanowiskach, zajęte okna i nowa rezerwacja.
function czesciej(n,g,st,klienci,d){
  const kto=klienci?[{n:'konto',e:'Dla kogo',t:'wybor',o:klienci.map(x=>[x.konto,x.nazwa])}]:[]
  n.formularz(n.rozwin(g,'Powtarzaj co tydzień'),[...kto,{n:'stanowisko',e:'Stanowisko',t:'wybor',o:st.map(s=>[s.id,s.nazwa])},{n:'dzien',e:'Pierwszy dzień',t:'data',v:d,min:d},{n:'od',e:'Od',t:'godzina',v:'18:00'},{n:'minuty',e:'Ile minut',t:'liczba',v:60,min:15,max:240},{n:'tygodni',e:'Ile tygodni',t:'liczba',v:4,min:2,max:12}],'Zarezerwuj serię',async(q,id)=>{const w=await n.os('stanowiskoCoTydzien',{klucz:id,...q}),nie=w.filter(x=>!x.ok);return 'Zapisano terminów: '+(w.length-nie.length)+' z '+w.length+'.'+(nie.length?' Bez miejsca: '+nie.map(x=>dzien(x.dzien)+' ('+x.powod+')').join(', '):'')},{klasa:''})
  if(!klienci)n.formularz(n.rozwin(g,'Daj znać, gdy się zwolni'),[{n:'rodzaj',e:'Co',t:'wybor',o:[...new Set(n.o.stanowiska.map(s=>s.rodzaj))].map(r=>[r,nazwaZ(RODZAJE,r)])},{n:'lokalizacja',e:'Gdzie',t:'wybor',o:otwarte(n)},{n:'dzien',e:'Dzień',t:'data',v:d,min:d},{n:'od',e:'Od',t:'godzina',v:'17:00'},{n:'do',e:'Do',t:'godzina',v:'20:00'}],'Czekam na wolne',async q=>{await n.os('czekamNaStanowisko',q);return 'Napiszemy tutaj, gdy coś się zwolni. Miejsca nie blokujemy: kto pierwszy, ten trenuje.'},{klasa:''})
}
export async function rezerwacjeStanowisk(n,k,{klienci=null}={}){
  const g=n.el(k,'div'),d0=dzisiaj()
  let d=d0
  const rysuj=async()=>{
    const l=await n.os('stanowiskaDnia',{dzien:d})
    g.replaceChildren()
    const p=n.el(g,'div','','studio-pasek')
    if(d>d0)n.guzik(p,'Dzień wcześniej',async()=>{d=dodaj(d,-1);await rysuj()})
    n.el(p,'strong',d===d0?'Dziś':dzien(d))
    if(d<dodaj(d0,30))n.guzik(p,'Dzień później',async()=>{d=dodaj(d,1);await rysuj()})
    if(!l.length)return n.pusto(g,'Studio nie dodało jeszcze stanowisk.')
    const czynne=l.filter(s=>s.otwarte&&!s.niedostepne)
    if(czynne.length)n.formularz(g,[...(klienci?[{n:'konto',e:'Dla kogo',t:'wybor',o:klienci.map(x=>[x.konto,x.nazwa])}]:[]),{n:'stanowisko',e:'Stanowisko',t:'wybor',o:czynne.map(s=>[s.id,s.nazwa])},{n:'od',e:'Od',t:'godzina',v:godzina(Math.min(1380,d===d0?Math.ceil((new Date().toLocaleTimeString('sv-SE',{timeZone:'Europe/Warsaw'}).split(':').reduce((a,x,i)=>i<2?a*60+Number(x):a,0)+1)/15)*15:Math.max(480,czynne[0].otwarte[0])))},{n:'minuty',e:'Ile minut',t:'wybor',v:30,o:[[15,'15'],[30,'30'],[45,'45'],[60,'60']]}],'Zarezerwuj stanowisko',async(q,id)=>{await n.os('zarezerwujStanowisko',{klucz:id,dzien:d,...q,minuty:Number(q.minuty)});await rysuj();return 'Zarezerwowano stanowisko.'})
    if(czynne.length&&n.o.silownia)czesciej(n,g,czynne,klienci,d)
    const u=n.el(g,'ul','','studio-lista')
    for(const s of l){
      const e=n.el(u,'li'),t=n.el(e,'div');n.el(t,'b',s.nazwa);n.el(t,'small',s.otwarte?'czynne '+godzina(s.otwarte[0])+'–'+godzina(s.otwarte[1]):'zamknięte')
      if(s.niedostepne)n.chip(e,s.niedostepne,'zle')
      else if(!s.zajete.length&&s.otwarte)n.chip(e,'cały dzień wolne','dobrze')
      for(const z of s.zajete){n.chip(e,godzina(z.od)+'–'+godzina(z.do)+' '+(z.zajecia??(z.moja?'Twoja rezerwacja':z.kto??'zajęte')),z.moja?'trwa':'uwaga');if(z.id&&z.stan==='rezerwacja')n.guzik(e,'Odwołaj '+godzina(z.od),async()=>{await n.os('odwolajStanowisko',{id:z.id});await rysuj();return 'Rezerwacja odwołana.'})}
    }
  }
  await rysuj()
}
export async function stanowiska(n,m){
  await rezerwacjeStanowisk(n,n.karta(m,'Wybierz stanowisko i porę'))
  const f=n.rozwin(m,'Coś nie działa?')
  if(n.o.stanowiska.length)n.formularz(f,[{n:'stanowisko',e:'Stanowisko',t:'wybor',o:n.o.stanowiska.map(s=>[s.id,s.nazwa])},{n:'opis',e:'Co się dzieje',max:300}],'Zgłoś obsłudze',async(q,id)=>{await n.os('zglos',{klucz:id,...q});return n.odswiez('Dziękujemy. Obsługa już to widzi.')})
}
export async function zywe(n,m){
  const g=n.el(m,'div')
  let l=await n.os('zywe')
  const rysuj=()=>{
    g.replaceChildren()
    if(!l.length)n.pusto(g,'Teraz nie trwają zajęcia na żywo. Gdy prowadzący zacznie, zobaczysz je tutaj.')
    for(const z of l){
      const s=n.el(g,'div','','studio-siatka'),k=n.karta(s,z.nazwa)
      krokZajec(n,k,z)
      if(z.ja){
        const teraz=z.krok?.nr??z.krokow-1,moje=new Set(z.ja.potwierdzone),zalegle=Array.from({length:teraz},(_,i)=>i).filter(i=>!moje.has(i))
        if(moje.has(teraz))n.chip(k,'krok potwierdzony','dobrze')
        else n.guzik(k,'Zrobione',async()=>{await n.os('potwierdzKrok',{id:z.id,krok:teraz});l=await n.os('zywe');rysuj();return 'Potwierdzono krok '+(teraz+1)+'.'},'glowny')
        if(zalegle.length)n.guzik(k,'Potwierdź też wcześniejsze · '+zalegle.length,async()=>{for(const i of zalegle)await n.os('potwierdzKrok',{id:z.id,krok:i});l=await n.os('zywe');rysuj();return 'Potwierdzono wcześniejsze kroki.'})
        n.el(k,'p','Twoje kroki: '+moje.size+' z '+z.krokow+'. Potwierdzaj tylko te, które masz za sobą.')
      }else{
        const zdalnie=z.tryb==='wirtualny'?[['tak','Zdalnie']]:z.tryb==='sala'?[['nie','W sali']]:[['nie','W sali'],['tak','Zdalnie']]
        n.formularz(k,[{n:'zdalnie',e:'Gdzie jesteś',t:'wybor',v:z.wSali?'nie':zdalnie.at(-1)[0],o:zdalnie},{n:'pseudonim',e:'Pseudonim na ekranie, jeśli chcesz',max:20,puste:true}],'Dołącz',async q=>{await n.os('dolaczDoZajec',{id:z.id,zdalnie:q.zdalnie==='tak',pseudonim:q.pseudonim||null});l=await n.os('zywe');rysuj();return 'Jesteś na zajęciach.'})
        n.el(k,'p','Bez pseudonimu ekran pokaże tylko numer.')
      }
      tablicaZajec(n,n.karta(s,'Grupa'),z.tablica)
    }
  }
  rysuj()
  n.co(1500,g,async()=>{l=await n.os('zywe');rysuj()})
  const min=await n.os('minioneZajecia'),k=n.karta(m,'Podsumowania i powtórki'),u=n.el(k,'ul','','studio-lista'),ekran=n.el(m,'div')
  if(!min.length)n.pusto(k,'Tu pojawią się Twoje zajęcia na żywo i te, które obejmuje Twój karnet.')
  for(const z of min.slice(0,15)){const e=n.el(u,'li'),t=n.el(e,'div');n.el(t,'b',dzien(z.kiedy)+' '+z.godzina+' · '+z.nazwa);n.el(t,'small',z.tekst);if(n.ma('zywe'))n.guzik(e,'Zrób to samo',async()=>{powtorka(n,ekran,await n.os('powtorka',{id:z.id}));ekran.scrollIntoView({block:'start'});return 'Powtórka gotowa. Zacznij, kiedy chcesz.'})}
}
function powtorka(n,p,w){
  p.replaceChildren()
  const k=n.karta(p,'Powtórka · '+w.nazwa),t=n.el(k,'div'),r=n.el(k,'div','','studio-pasek')
  let start=0,minelo=0
  const ms=()=>minelo+(start?Date.now()-start:0),rysuj=()=>{
    t.replaceChildren()
    let od=0,i=0
    while(i<w.kroki.length&&ms()>=od+w.kroki[i].sekundy*1000){od+=w.kroki[i].sekundy*1000;i++}
    const x=w.kroki[i],q=n.el(t,'div','','studio-krok')
    n.el(q,'strong',x?.nazwa??'Koniec. Dobra robota!')
    if(!x)return
    n.el(q,'span',zegar((od+x.sekundy*1000-ms())/1000),'czas')
    n.el(q,'p',x.wskazowka)
    if(w.cien)n.el(q,'p','Ten krok potwierdziło wtedy '+w.cien[i]+'% grupy.')
  }
  rysuj()
  n.guzik(r,'Start',()=>{if(!start)start=Date.now()},'glowny')
  n.guzik(r,'Przerwa',()=>{if(start){minelo=ms();start=0}})
  n.co(500,t,async()=>rysuj())
}
export async function razem(n,m){
  const [w,l]=await Promise.all([n.os('wyzwania'),n.os('ligi')]),k=n.karta(m,'Wspólne wyzwania')
  if(!w.length)n.pusto(k,'Studio nie ma teraz wyzwania.')
  for(const x of w){
    n.el(k,'h3',x.nazwa);const p=n.el(k,'progress');p.max=100;p.value=x.procent;p.setAttribute('aria-label',x.nazwa)
    n.el(k,'p','Razem '+x.wynik+' z '+x.cel+' wejść · '+ile(x.osob,'osoba','osoby','osób')+(x.jestem?' · Twoje: '+x.moje:'')+' · do '+dzien(x.do))
    n.guzik(k,(x.jestem?'Wypisz się':'Dołącz')+' · '+x.nazwa,async()=>{await n.os('udzialWWyzwaniu',{id:x.id,tak:!x.jestem});return n.odswiez(x.jestem?'Wypisano z wyzwania.':'Dołączono. Liczy się każde Twoje wejście.')},x.jestem?'':'glowny')
  }
  for(const x of l)tabelaLigi(n,n.karta(m,'Liga studiów · '+x.nazwa),x)
  n.el(m,'p','Odznaki, pojedynki i znajomi są w Społeczności. Tu liczą się tylko wejścia do studia.')
}
export async function omnie(n,m){
  const [x,w]=await Promise.all([n.os('mojeStudio'),n.os('mojeWybory')]),k=n.karta(m,'Twoja kartoteka')
  n.miary(k,[['Wizyty',x.wizyt],['Pojedyncze wejścia',x.wejscia]])
  n.el(k,'p',x.etykiety.length?'Etykiety od studia: '+x.etykiety.join(', '):'Studio nie dodało etykiet.')
  n.el(k,'p',x.uwaga?'Uwaga recepcji: '+x.uwaga:'Recepcja nie zapisała żadnej uwagi. Gdy zapisze, zobaczysz ją tutaj.')
  const c=n.karta(m,'Twoje wybory')
  n.formularz(c,[{n:'opieka',e:'Studio może się odezwać, gdy długo mnie nie ma',t:'tak',v:w.opieka},{n:'wita',e:'Chętnie przywitam kogoś, kto przychodzi pierwszy raz',t:'tak',v:w.wita}],'Zapisz wybory',async q=>{await n.os('mojeWybory',q);return n.odswiez('Zapisano Twoje wybory.')})
  const h=n.karta(m,'Historia wizyt'),u=n.el(h,'ul','','studio-lista')
  if(!x.historia.length)n.pusto(h,'Jeszcze bez wizyt.')
  for(const v of x.historia){const e=n.el(u,'li');n.el(e,'b',chwila(v.czas));n.el(e,'small',v.opis+(gdzie(n,v.lokalizacja)?' · '+gdzie(n,v.lokalizacja):''))}
  if(x.komunikaty.length){const r=n.rozwin(m,'Wszystkie wiadomości ze studia');for(const v of x.komunikaty)n.el(r,'p',chwila(v.czas)+' · '+v.tekst)}
}
