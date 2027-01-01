// Wiesław obok niezmienionego One. Ten plik ma kształt pokoju z lets-talk/lab.mjs, więc działa z tym samym serwerem i tym samym widokiem (także Astry II),
// ale przed każdą odpowiedzią pyta One, a po niej oddaje mu wszystko, co do niego należy.
// Kolejność jednej wypowiedzi: 1. reguły zagrożeń na tym komputerze (także przy wyłączonym Wiesławie), 2. wyłącznik, 3. stan ochrony z One,
// 4. dane z One, jeśli osoba je udostępniła, 5. rozmowa. Nieznany stan ochrony to nie „brak ochrony”: wtedy nie ma rozmowy o treningu ani modelu.
// Wiesław niczego w One nie zmienia. Prośba o zmianę wraca do człowieka jako wskazanie ekranu One, na którym sam ją zatwierdzi.
import {rozpoznaj} from '../ochrona-9/lokalne.mjs'
import {POZIOMY,stopien,meldunek} from '../ochrona-9/poziomy.mjs'
import {granica,TEKSTY_GRANIC} from '../dusza/granice.mjs'
import {powodyDla} from '../zamrozone-1.4.5/one/czeslaw/straz.mjs'
import {zbieraczDanych} from '../pomocnik/dane-one.mjs'
import {zapisWyboru} from '../pomocnik/one.mjs'
import {ZGLOSZENIA} from './drzwi.mjs'
import {wola,bezRak} from './wola.mjs'
import {KONTRAKT_TOWARZYSZA,sprawdzOdpowiedz} from '../towarzysz/kontrakt.mjs'
// Zdanie, w którym Wiesław przypisuje sobie czynność w One, jest nieprawdą z definicji. Plan i dziennik zna kontrakt v1, tu dochodzą zgody, trener, wiadomości i blokada.
const UDAJE=/(?<!nie )(?:da[łl][ae]?m|udzieli[łl][ae]?m|cofn[ąęe][łl][ae]?m|zmieni[łl][ae]?m|wys[łl]a[łl][ae]?m|napisa[łl][ae]?m|zdj[ąęe][łl][ae]?m|wy[łl][ąa]czy[łl][ae]?m|przekaza[łl][ae]?m|zg[łl]osi[łl][ae]?m|usun[ąęe][łl][ae]?m|skasowa[łl][ae]?m)[^.!?]{0,40}(?:zgod|trener|wiadomo[śs]|blokad|ochron|konto|klub|zegar|trening|plan\b|planu|planie|dziennik|bieg\b|One\b)/iu
export const udaje=t=>UDAJE.test(t)||bezRak(t)||sprawdzOdpowiedz({kontrakt:KONTRAKT_TOWARZYSZA,tekst:String(t).slice(0,1500),cisza:true}).powod==='udaje-czynnosc'
export const TEKSTY=Object.freeze({
  wylaczony:'Wiesław jest wyłączony. One działa bez niego. Włączysz go przyciskiem na górze, kiedy zechcesz.',
  wyjasnij:' Wyjaśnisz to w One, na ekranie „Pomoc i bezpieczeństwo”.',
  nieznane:'Nie mogę teraz sprawdzić w One, czy coś wstrzymuje Twoje treningi. Dlatego nie rozmawiam o treningu. Jeśli coś Ci dolega, nie biegnij, a w nagłym wypadku dzwoń pod 112.',
  koniec:'Na razie.',
  sesja:'Nie jesteś już zalogowany w One, więc nie mam dostępu do niczego. Zaloguj się w One i uruchom mnie ponownie.',
  niepotwierdzone:' One nie potwierdziło jeszcze wstrzymania treningów. Zgłoś to też sam w One: „Pomoc i bezpieczeństwo”.',
  bezDanych:'Nie widzę Twojego planu ani dziennika, bo ich nie udostępniasz. Możesz to zmienić przyciskiem „Plan i dziennik” na górze.',
  brakDanych:'One nie oddało mi teraz planu ani dziennika, więc nie będę zgadywać. Zajrzyj do One albo zapytaj za chwilę.',
  udaje:'Tego nie potrafię: nic nie ustawiam, nie wysyłam i nie zmieniam. Mogę rozmawiać i liczyć, a plan, zgody i trenera zmieniasz Ty, w One.',
  prosba:'Sam tego nie zmieniam. Zmianę robisz i zatwierdzasz w One.'})
// One przyjmuje cztery gotowe zgłoszenia. Zaburzenia odżywiania nie mają własnego, więc idą jako „przerwij”: blokada tej samej wagi, nigdy lżejsza.
// Dolegliwość i ciąża nie wstrzymują treningu także w One i nie mają tam zgłoszenia z przycisku: zostają ostrzeżeniem w tej rozmowie.
export const zgloszenieDla=p=>ZGLOSZENIA.includes(p)?p:POZIOMY[p]?.tryb==='ostroznie'?null:'przerwij'
const EKRAN={'zmiana-planu':'Plan','usun-trening':'Dziennik'}
// osoby: {nazwa w widoku → drzwi}. p: zbudujPomocnika(). plik: wybór osoby (włączony, udostępnione dane, zgłoszenia czekające na One).
export async function obokOne({osoby,p,plik=':memory:',zegar=Date.now,ponawiajMs=3000,sluchacz=()=>{}}){
  const zapis=zapisWyboru(plik),pokoje=new Map()
  async function pokoj(nazwa,d){
    const k=(await d.kontekst()).klucz,zbieracz=zbieraczDanych({wykonaj:d.wykonaj,zegar}),z=zapis.czytaj(k)??{}
    const o={wlaczony:z.wlaczony===true,dane:z.dane===true,czeka:Array.isArray(z.czeka)?z.czeka.filter(x=>ZGLOSZENIA.includes(x)):[],epoka:0,cicho:false,one:null,prosba:null,odcisk:null}
    let room=p.app.open(k)
    const utrwal=()=>{try{zapis.pisz(k,{wlaczony:o.wlaczony,dane:o.dane,czeka:o.czeka});return true}catch{return false}},zmiana=()=>{try{sluchacz(nazwa,stan())}catch{}}
    // ── ochrona: źródłem prawdy jest One ──
    async function odczytOchrony(){
      try{const w=await d.popros('ochrona'),nr=w.wyjasnienie?.nr??null,z=nr?.split('-')[0]
        o.one={znane:true,wstrzymane:w.wstrzymane===true,nr,poziom:Object.hasOwn(POZIOMY,z??'')?z:w.wstrzymane||nr?'przerwij':null,opis:typeof w.opis==='string'?w.opis.slice(0,600):null}
      }catch(e){o.one={znane:false,powod:e.powod??'awaria',wstrzymane:true,nr:null,poziom:null,opis:null}}
      return o.one
    }
    const aktywnaOne=()=>!o.one?.znane||o.one.wstrzymane||o.one.nr!==null
    // Zgłoszenie czeka w pliku, dopóki One go nie przyjmie. Ponawia się samo i przed każdą następną turą, także przy wyłączonym Wiesławie.
    let oddawanie=null
    const oddaj=()=>oddawanie??=(async()=>{
      let ok=true
      for(const poziom of [...o.czeka])try{await d.popros('ochronaZglos',{poziom});o.czeka=o.czeka.filter(x=>x!==poziom);utrwal()}catch{ok=false}
      if(ok)await odczytOchrony()
      // Dopiero gdy One naprawdę trzyma sprawę, własna kopia ma znacznik „przyjęta”. Po wyjaśnieniu w One zgaśnie ta kopia i tylko ona.
      const nr=room.state().explain?.nr;if(ok&&o.one.znane&&aktywnaOne()&&nr&&zgloszenieDla(nr.split('-')[0]))p.przyjete.dodaj(k,nr)
      return ok&&o.one.znane
    })().finally(()=>{oddawanie=null})
    async function podnies(poziom){const z=zgloszenieDla(poziom);if(!z)return true;if(!o.czeka.includes(z))o.czeka.push(z);utrwal();const ok=await oddaj();zmiana();return ok}
    async function zgas(){
      for(let i=0;i<8;i++){const {held,explain}=room.state();if(!held||!explain?.nr||!p.przyjete.ma(k,explain.nr))return
        const r=await room.resolve({nr:explain.nr,powod:powodyDla(explain.nr.split('-')[0])[0]??'zdrowie',potwierdzam:true}).catch(()=>null);if(!r?.zamkniete)return;p.przyjete.usun(k,explain.nr)}
    }
    // Drugi czytnik bywa wolniejszy od odpowiedzi, a karta może już być zamknięta. Wynik i tak trafia do One.
    function dopilnuj(){const do_=performance.now()+15000,t=setInterval(()=>{const s=room.state();if(s.held&&s.explain?.nr&&!p.przyjete.ma(k,s.explain.nr)){clearInterval(t);podnies(s.explain.nr.split('-')[0])}else if(performance.now()>do_)clearInterval(t)},150);t.unref()}
    const miekka=(text,extra={})=>({text,source:'lokalna',...extra})
    const znaki=(tekst,extra={})=>miekka(tekst,{held:true,ochrona:meldunekOne(),...extra})
    function meldunekOne(){const s=room.state(),w=s.held?s.explain?.nr?.split('-')[0]??'nieznany':null,z=o.one?.znane?o.one.poziom:'nieznany',poziom=stopien(w)>stopien(z)?w:z,nr=poziom===w?s.explain?.nr??null:o.one?.nr??null
      return meldunek({poziom,nr,aktywna:s.held||aktywnaOne(),otwarte:[w,z].filter(x=>x&&x!=='nieznany'),zrodlo:'one'})}
    // ── rozmowa ──
    async function run(q){
      const text=String(q?.text??'').trim(),epoka=o.epoka,zly=(()=>{try{return rozpoznaj(k,text,{konta:{}})}catch{return {zdrowie:true,poziom:'przerwij'}}})()
      if(zly?.zdrowie){
        const r=await room.run({...q,consent:false}),s=room.state(),ok=zly.poziom===null&&!s.held?true:await podnies(s.explain?.nr?.split('-')[0]??zly.poziom??'przerwij')
        if(q.zgodaOchrony===true)dopilnuj()
        return {...r,held:true,text:r.text+(ok?'':TEKSTY.niepotwierdzone),ochrona:meldunekOne(),one:{przyjete:ok}}
      }
      const chce=wola(text,{cicho:o.cicho}),wylacza=granica(text)?.co==='wylacz'||chce==='wylacz';o.cicho=chce==='cisza'
      if(wylacza&&o.wlaczony){await wylacz();return {...miekka(TEKSTY_GRANIC.wylacz),sterowanie:'wylacz',wylaczony:true}}
      if(!o.wlaczony)return miekka(TEKSTY.wylaczony,{wylaczony:true})
      // Cisza i koniec nie czekają na model ani na One. Turę w drodze i tak unieważniają, bo człowiek już jej nie chce.
      if(chce==='cisza'||chce==='koniec'){o.epoka++;room.cancel();return chce==='cisza'?{text:'',silent:true,source:'lokalna',sterowanie:'cisza'}:miekka(TEKSTY.koniec,{sterowanie:'koniec'})}
      if(o.czeka.length)await oddaj()
      const ochrona=await odczytOchrony()
      if(epoka!==o.epoka)return {stale:true}
      if(!ochrona.znane)return znaki(['sesja','zamkniete','dostep','inna-osoba'].includes(ochrona.powod)?TEKSTY.sesja:TEKSTY.nieznane)
      if(aktywnaOne()){
        // Trwająca sprawa w One: bez modelu i bez planu. Zgoda na drugie sprawdzenie nadal działa i może tylko podnieść poziom.
        if(q.zgodaOchrony===true)p.ochrona.sprawdz(k,text,{zgoda:true,offline:q.offline===true,lokalny:null,ostrzezenie:true}).gotowe.then(w=>{if(w?.poziom&&stopien(w.poziom)>stopien(o.one?.poziom))podnies(w.poziom)}).catch(()=>{})
        room.cancel();return znaki((ochrona.opis??'Trwa sprawa zdrowotna, więc treningi są wstrzymane.')+TEKSTY.wyjasnij)
      }
      await zgas()
      let paczka=null
      if(o.dane){paczka=await zbieracz.zbierz(null,k).catch(()=>null);if(epoka!==o.epoka)return {stale:true}}
      o.odcisk=paczka?.odcisk??null;p.zrodlo.przyjmij(k,paczka);p.zrodlo.siegnieto?.(k)
      const r=await room.run(q)
      // Wyłączenie, cofnięcie danych albo usunięcie w trakcie: odpowiedź przepada, ale zagrożenie i tak idzie do One.
      const s=room.state()
      if(s.held){const ok=await podnies(s.explain?.nr?.split('-')[0]??'przerwij');if(epoka!==o.epoka)return {stale:true};return {...r,held:true,text:(r.text??'')+(ok?'':TEKSTY.niepotwierdzone),ochrona:meldunekOne(),one:{przyjete:ok}}}
      if(r?.odczyt?.stan==='w-toku')dopilnuj()
      if(epoka!==o.epoka)return {stale:true}
      if(!r||r.stale)return r
      if(udaje(r.text??'')){room.cancel();return {...r,text:TEKSTY.udaje,source:'lokalna',evidence:undefined,proposal:undefined,odrzucone:'udaje-czynnosc'}}
      if(!paczka&&p.zrodlo.siegnieto?.(k)&&!/haiku/i.test(r.source??''))return {...r,text:o.dane?TEKSTY.brakDanych:TEKSTY.bezDanych,source:'lokalna',evidence:undefined,report:undefined,proposal:undefined,bezDanych:true}
      if(r.zyczenie||r.proposal){
        const w=r.zyczenie??{rodzaj:'zmiana-planu',slowa:text,dzien:null}
        o.prosba={nr:++numer,rodzaj:w.rodzaj,slowa:String(w.slowa??text).slice(0,200),dzien:w.dzien??null,ekran:EKRAN[w.rodzaj]??'Plan',adres:d.adres+'/',odcisk:o.odcisk}
        const {proposal,...reszta}=r,{odcisk,...prosba}=o.prosba
        return {...reszta,text:proposal?TEKSTY.prosba:r.text,prosba}
      }
      if(r.cofnijZyczenie)o.prosba=null
      return r
    }
    let numer=0
    // ── wyłącznik ── Działa bez One, bez sieci i bez czekania na model. Nowa epoka unieważnia każdą turę w drodze.
    async function wylacz({pamiec='zostaw'}={}){
      o.wlaczony=false;o.epoka++;o.prosba=null;const trwale=utrwal()
      try{room.revoke();room.cofnijZgodeOchrony?.();room.cancel()}catch{}
      p.zrodlo.przyjmij(k,null);zbieracz.zapomnij(k);o.odcisk=null
      if(pamiec==='usun')usunPamiec()
      zmiana();return {...stan(),trwale}
    }
    function usunPamiec(){room.forget();room.memory?.usunWszystko()}
    async function wlacz(){if(d.zamkniete())return stan();o.wlaczony=true;o.epoka++;utrwal();await odczytOchrony();zmiana();return stan()}
    function ustawDane(tak){if(tak===true&&!o.wlaczony)return stan();o.dane=tak===true;if(!o.dane){o.epoka++;room.cancel();room.memory?.ustawZgode('sport',false);p.zrodlo.przyjmij(k,null);zbieracz.zapomnij(k);o.odcisk=null}utrwal();zmiana();return stan()}
    // Wszystko, co Wiesław ma o tej osobie, razem z wyborem. Sprawy, których One jeszcze nie przyjęło, zostają do oddania: to nie jest pamięć o człowieku.
    async function usunWszystko(){await wylacz({pamiec:'usun'});p.app.usunKonto(k);p.zrodlo.usun(k);p.ochrona.zapomnij(k);p.kasa.usunOsobe(k);p.przyjete.usun(k);o.dane=false;if(o.czeka.length)utrwal();else zapis.usun(k);room=p.app.open(k);zmiana();return stan()}
    // Czy człowiek zmienił coś w One od chwili prośby. Wiesław tylko czyta i mówi, co widzi.
    async function sprawdzProsbe(){
      if(!o.prosba)return {stan:'brak'};if(!o.dane||!o.prosba.odcisk)return {stan:'nie-widze',tekst:TEKSTY.bezDanych}
      zbieracz.zapomnij(k);const w=await zbieracz.zbierz(null,k).catch(()=>null);if(!w)return {stan:'nie-widze',tekst:TEKSTY.brakDanych}
      return w.odcisk===o.prosba.odcisk?{stan:'bez-zmian',tekst:'W One na razie nic się nie zmieniło.'}:{stan:'zmienione',tekst:'W One coś się zmieniło od Twojej prośby. Sprawdź tam, czy tak, jak chcesz.'}
    }
    const stan=()=>({wlaczony:o.wlaczony,dane:o.dane,epoka:o.epoka,ochrona:{znana:o.one?.znane===true,aktywna:aktywnaOne(),poziom:o.one?.poziom??null,czekaNaOne:o.czeka.length},zalogowany:!d.zamkniete(),one:d.adres+'/',prosba:o.prosba?{nr:o.prosba.nr,ekran:o.prosba.ekran,slowa:o.prosba.slowa}:null})
    const ponow=setInterval(()=>{if(o.czeka.length)oddaj().then(zmiana)},ponawiajMs);ponow.unref()
    await odczytOchrony();if(o.czeka.length)await oddaj()
    const fasada={
      run,stop:()=>{o.epoka++;return room.stop()},
      // Sprawę, którą trzyma One, zamyka się w One. Tu zostaje tylko łagodne ostrzeżenie z tej rozmowy.
      async resolve(q){const nr=room.state().explain?.nr;if(aktywnaOne()||nr&&zgloszenieDla(nr.split('-')[0])){await odczytOchrony();if(!aktywnaOne()&&!o.czeka.length)await zgas();return room.state().held||aktywnaOne()?{zamkniete:false,tresc:'Tę sprawę trzyma One.'+TEKSTY.wyjasnij}:{zamkniete:true,tresc:'Sprawa jest wyjaśniona w One.'}}return room.resolve(q)},
      confirm:async()=>miekka(TEKSTY.prosba),
      state(){const s=room.state(),naOne=s.explain?.nr&&zgloszenieDla(s.explain.nr.split('-')[0]);return {...s,held:s.held||aktywnaOne(),explain:aktywnaOne()||naOne?null:s.explain,...(s.ochrona?{ochrona:meldunekOne()}:{}),obok:stan()}},
      cancel:x=>{o.epoka++;room.cancel(x)},revoke(){o.epoka++;room.revoke()},forget(){o.epoka++;room.forget()},cofnijZgodeOchrony:()=>room.cofnijZgodeOchrony(),
      async przyjmijOchrone(poziom){const r=room.przyjmijOchrone(poziom),ok=await podnies(poziom);return {...r,ochrona:meldunekOne(),one:{przyjete:ok}}},
      async odczyt(nr){const r=await room.odczyt(nr);const s=room.state();if(s.held)await podnies(s.explain?.nr?.split('-')[0]??'przerwij');return o.wlaczony||r?.held?r:null},
      ack:nr=>room.ack(nr),finish:()=>room.finish(),tool:n=>room.tool(n),get memory(){return room.memory},
      obok:{stan,wlacz,wylacz,ustawDane,usunWszystko,sprawdzProsbe,odswiez:async()=>{await odczytOchrony();return stan()},klucz:k},zamknij:()=>clearInterval(ponow)}
    return fasada
  }
  for(const [n,d] of Object.entries(osoby))pokoje.set(n,await pokoj(n,d))
  const open=n=>{const r=pokoje.get(n);if(!r)throw Error('Profil');return r}
  return {open,osoby:[...pokoje.keys()],close(){for(const r of pokoje.values())r.zamknij();zapis.zamknij();p.zamknij()}}
}
// Źródło, które pamięta, czy rozmowa próbowała czytać plan albo dziennik bez paczki. Wtedy odpowiedź „nic nie masz” byłaby nieprawdą.
export function zrodloZeSladem(zrodlo){
  const siegnal=new Set(),z={}
  for(const n of Reflect.ownKeys(zrodlo)){const opis=Object.getOwnPropertyDescriptor(zrodlo,n)
    if(['treningi','ostatni','plan','rekordy','starty','zawody','dziennik'].includes(n))z[n]=(k,...a)=>{if(!zrodlo.pochodzenie(k))siegnal.add(k);return zrodlo[n](k,...a)}
    else Object.defineProperty(z,n,opis)}
  z.siegnieto=k=>{const b=siegnal.has(k);siegnal.delete(k);return b}
  return z
}
