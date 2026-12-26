// Konto klienta w klubie: płatności, umowy, wyniki do dziennika, goście, dokumenty, ankiety i wydarzenia.
import {dzien,chwila,ile} from './wspolny.mjs'
import {zl,symulacja} from './kasa.mjs'
import {wizytowka} from './firma.mjs'
import {metry} from './tory.mjs'

// Bieg i pozostałe treningi mają w One osobne wejścia, więc osoba najpierw mówi, co to było. Kilometry biegowe rosną tylko z biegu.
const WPISY=[['bieg','Bieg na bieżni'],['Rower','Rower'],['Ergometr','Wioślarz'],['Orbitrek','Orbitrek'],['Trening siłowy','Trening siłowy'],['Joga i mobilność','Mobilność'],['Spacer','Spacer'],['Inna aktywność','Inna aktywność']]
const RODZAJ={bieznia:'bieg',rower:'Rower',trenazer:'Rower',wioslarz:'Ergometr',orbitrek:'Orbitrek',sila:'Trening siłowy',lustro:'Joga i mobilność'}
const BEZ_METROW=['Orbitrek','Trening siłowy','Joga i mobilność']
export async function wyniki(n,p){
  const l=await n.os('wynikiDoDziennika');if(!l.length)return
  const k=n.karta(p,'Trening ze studia czeka na Ciebie','studio-wynik')
  for(const w of l){
    const metryWolno=w.metry>0&&!w.symulacja,wpisy=metryWolno?WPISY:WPISY.filter(([r])=>r!=='bieg'),domyslny=w.nazwa==='Trening siłowy'?w.nazwa:RODZAJ[w.rodzaj]??'Inna aktywność'
    n.el(k,'h3',dzien(w.dzien)+' · '+w.nazwa);n.el(k,'p',[w.minuty+' min',w.metry?metry(w.metry):null,w.symulacja?'wynik z symulatora, nie z maszyny':w.metry?'pomiar maszyny':null].filter(Boolean).join(' · '))
    const f=n.formularz(k,[{n:'rodzaj',e:'Co to było',t:'wybor',v:wpisy.some(([r])=>r===domyslny)?domyslny:'Inna aktywność',o:wpisy},...(metryWolno?[{n:'metry',e:'Metry, puste: bez dystansu',t:'liczba',v:w.metry,min:1,max:300000,puste:true}]:[])],'Dodaj do dziennika',async q=>{
      if(q.rodzaj==='bieg'){
        if(!q.metry)return 'Bieg potrzebuje dystansu. Wpisz metry albo wybierz inny rodzaj.'
        // Ten sam start, dystans i czas daje w One ten sam wpis, więc powtórka nie dubluje biegu.
        await n.api('zapiszReczny',{utc:w.start,metry:q.metry,czas:w.sekundy,wersja:(await n.api('porownaj',{})).wersja,potwierdzam:true})
      }else{
        // Ten sam identyfikator przy powtórce: wpis w dzienniku One powstaje najwyżej raz.
        try{await n.api('zapiszAktywnosc',{id:w.id,wersja:0,rodzaj:q.rodzaj,dzien:w.dzien,minuty:w.minuty,metry:BEZ_METROW.includes(q.rodzaj)?null:q.metry||null})}catch(e){if(e.message!=='409')throw e}
      }
      await n.os('oznaczPrzekazany',{id:w.id});return n.odswiez('Trening jest w Twoim dzienniku.')
    });if(w.symulacja)n.el(f,'small','Metry z symulatora nie trafią do dziennika. Zapisze się sam czas, i tylko jeśli naprawdę ćwiczysz.')
    n.guzik(k,'Nie dodawaj · '+w.nazwa,async()=>{await n.os('oznaczPrzekazany',{id:w.id});return n.odswiez('Zostaje tylko w historii studia.')})
  }
}
export async function powitanie(n,m){
  const [p,z]=await Promise.all([n.os('powitanie'),n.os('witryna').catch(()=>null)]),k=n.el(m,'section','','studio-powitanie');n.el(k,'p',p.tekst)
  if(p.pytanie){const d=n.el(k,'div','','studio-pasek');n.guzik(d,'Przygotuj trening',()=>n.idz('Dziś',{trening:p.plan,stanowisko:p.stanowisko}),'glowny')}
  else if(!p.stanowisko)n.guzik(k,'Zobacz wolne stanowiska',()=>n.idz('Mapa'),'glowny')
  const w=z?.wydarzenia.find(x=>!x.odwolane);if(w)n.el(k,'small','Najbliższe wydarzenie: '+dzien(w.dzien)+', '+w.nazwa)
}
export async function konto(n,m){
  const [w,dok,ank,roz,pol]=await Promise.all([n.os('witryna'),n.os('mojeDokumenty'),n.ma('relacje')?n.os('ankiety'):[],n.ma('kasa')?n.os('mojeRozrachunki'):null,n.ma('relacje')?n.os('mojePolecenie'):null]),oferta=n.ma('kasa')?await n.os('cennik'):[]
  await wyniki(n,m)
  const do_=dok.filter(d=>!d.zaakceptowano);if(do_.length){const k=n.karta(m,'Przeczytaj i zaakceptuj');for(const d of do_){const r=n.rozwin(k,d.nazwa+' · wersja '+d.nr);n.el(r,'p',d.tresc,'studio-tresc');n.guzik(r,'Akceptuję · '+d.nazwa,async()=>{await n.os('akceptujDokument',{rodzaj:d.rodzaj,nr:d.nr});return n.odswiez('Zapisano akceptację.')},'glowny')}}
  const s=n.el(m,'div','','studio-siatka')
  for(const a of ank){const k=n.karta(s,a.pytanie);n.el(k,'p','Studio zobaczy tylko wspólny wynik, od pięciu odpowiedzi, bez nazwisk.');n.formularz(k,[{n:'ocena',e:'0 — wcale, 10 — na pewno',t:'liczba',v:a.moja?.ocena??'',min:0,max:10},{n:'uwaga',e:'Dlaczego? Bez danych, po których Cię poznają',t:'dlugi',v:a.moja?.uwaga??'',max:300,puste:true}],a.moja?'Zmień odpowiedź':'Odpowiedz',async q=>{await n.os('odpowiedzAnkieta',{id:a.id,ocena:q.ocena,...(q.uwaga?{uwaga:q.uwaga}:{})});return n.odswiez('Dziękujemy.')})}
  if(roz){
    const k=n.karta(s,'Płatności');symulacja(n,k,'Próba systemu. Nikt nie pobiera pieniędzy.');n.miary(k,[['Do zapłaty',zl(Math.max(0,roz.saldo))]])
    for(const u of roz.umowy){const e=n.el(k,'div','','studio-wiersz');n.el(e,'b',(oferta.find(o=>o.id===u.produkt)?.nazwa??'Karnet odnawialny')+' · '+zl(u.cena));n.el(e,'small',u.stan==='czynna'?'odnawia się sam, wypowiedzenie '+ile(u.wypowiedzenie,'dzień','dni','dni'):u.stan==='wypowiedziana'?'kończy się '+dzien(u.koniec):'zakończona');if(u.stan==='czynna'){const r=n.rozwin(e,'Zrezygnuj');n.el(r,'p','Karnet działa do końca okresu wypowiedzenia. Do tego dnia możesz się rozmyślić.');n.guzik(r,'Wypowiadam umowę',async()=>{const x=await n.os('rezygnacja',{umowa:u.id,wersja:u.wersja});return n.odswiez('Umowa kończy się '+dzien(x.koniec)+'.')})}else if(u.stan==='wypowiedziana')n.guzik(e,'Zostaję, cofnij rezygnację',async()=>{await n.os('cofnijRezygnacje',{umowa:u.id,wersja:u.wersja});return n.odswiez('Umowa trwa dalej.')})}
    if(roz.wpisy.length)n.tabela(n.rozwin(k,'Historia płatności'),['Dzień','Co','Kwota'],roz.wpisy.slice(0,60).map(x=>[dzien(x.dzien),x.opis,(x.rodzaj==='wplata'?'−':'')+zl(x.kwota)]),'Historia')
  }
  const g=n.karta(s,'Zaproś kogoś')
  if(n.ma('bramka')){const o=n.el(g,'div','','studio-kod');n.guzik(g,'Utwórz jednorazowe zaproszenie',async()=>{const x=await n.os('zaprosGoscia');o.replaceChildren();n.el(o,'strong',x.kod);n.el(o,'p','Jedno wejście do '+dzien(x.do)+'. '+(w.gosc||'Gość podaje kod w recepcji.')+' Nie zapisujemy, kto przyszedł.');return 'Zaproszenie gotowe.'})}
  if(pol){n.el(g,'p','Twój kod polecenia: ');n.el(g,'code',pol.kod);n.el(g,'p','Osoby, które przyszły z Twoim kodem: '+pol.poleconych+'. Nie pokazujemy ich nazwisk.')}
  const e=n.karta(s,'Wydarzenia');if(!w.wydarzenia.length)n.pusto(e,'Klub nic teraz nie planuje.')
  for(const x of w.wydarzenia){n.el(e,'h3',dzien(x.dzien)+' '+x.godzina+' · '+x.nazwa+(x.odwolane?' (odwołane)':''));if(x.opis)n.el(e,'p',x.opis);if(!x.odwolane)n.guzik(e,x.jestem?'Rezygnuję · '+x.nazwa:'Będę · '+x.nazwa,async()=>{await n.os('udzialWWydarzeniu',{id:x.id,tak:!x.jestem});return n.odswiez(x.jestem?'Wypisano.':'Do zobaczenia!')},x.jestem?'':'glowny')}
  wizytowka(n,n.karta(s,w.marka.nazwa),w)
  const z=dok.filter(d=>d.zaakceptowano);if(z.length){const k=n.rozwin(m,'Zaakceptowane dokumenty');for(const d of z){const r=n.rozwin(k,d.nazwa+' · '+chwila(d.zaakceptowano));n.el(r,'p',d.tresc,'studio-tresc')}}
}
