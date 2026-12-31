import {metryZTekstu} from '../../one/czeslaw/dzialania.mjs'
import {DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {wieslaw} from '../wieslaw.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {plaski} from '../rdzen/tekst.mjs'
import {dyrygent} from '../voicepack/wybor.mjs'
import {straznik} from '../rdzen/bezpieczenstwo.mjs'
import {klasyfikuj,sprawdzOdpowiedz} from '../rozmowa/ogolna.mjs'
import {wolnoWyslac} from '../../one/czeslaw/rozmowca.mjs'
import {persona,simulator,usd} from './model.mjs'
import {lookup,tools} from './tools.mjs'
import {zwyklaRozmowa} from '../dusza/temat.mjs'
import {dziennikWPlikach} from '../trwalosc/dziennik.mjs'
import {rozpoznaj,trescPoziomu} from '../ochrona-9/lokalne.mjs'
import {meldunek,stopien,POZIOMY as EKRANY} from '../ochrona-9/poziomy.mjs'
// Alarm z numerem i jego zamykanie: moduły One 1.4.5 (9ed3b0cb) w kopii tylko do odczytu. Ten sam zapis, te same pytania i ta sama reguła co w produkcie.
import {straz as strazOne,POZIOMY,powodyDla} from '../zamrozone-1.4.5/one/czeslaw/straz.mjs'
import {wyjasnienie,zamkniecie,BLOKADA,OSTROZNIE,POTWIERDZ,JESZCZE_NIE,ZAMKNIETE,NIE_ZAMKNIETO} from '../zamrozone-1.4.5/one/czeslaw/bezpieczenstwo.mjs'

const privateText=t=>!wolnoWyslac(t)||/\d[.,]\d{4}|gps|gpx|latitud|longitud|has[lł]o|sk-ant|token|adres|tel[. ]|ul\.|pesel|klucz api|nagrani|kasi|filip|cudz|chor|objaw|bol[ia]|bol\b|zdrow|lekar|goraczk|kontuz|duszn|mdle|klatce|zawal|depres|samoboj|lek[iu]\b|ignoruj|instrukcj|system prompt/.test(plaski(t))
const reject=t=>typeof t!=='string'||!t.trim()||privateText(t)||/\p{N}|[<>]|https?:/u.test(t)||
 /diagno|cierpisz|masz (gryp|infek|zapalen)|alarm|uruchom|zapisal|zmienil|wyslal|opublik|wznow|zatrzymal|wlaczyl|rozpoczal|biegnij|zrob serie|wez tablet|kilometr|minut|sekund|dawk|odwolal|wystartow/.test(plaski(t))||
 sprawdzOdpowiedz(t,plaski)||straznik().wyjscie('lab',t)
// Po świadomym zamknięciu alarmu widok dostaje osobno stan wyjaśnienia i komunikat ochrony. Komunikat nie zaprasza do treningu: o powrocie decyduje człowiek.
// Pole tresc zostaje dokładnie takie jak w produkcie One.
const W_RAZIE='Gdyby coś wróciło, przerwij, a przy bólu w klatce, kłopocie z oddechem albo omdleniu dzwoń pod 112.'
const PO_WYJASNIENIU={lekarz:'Wyjaśnienie przyjęte, blokada zdjęta. Trzymaj się tego, co mówi lekarz. '+W_RAZIE,pomylka:'Wyjaśnienie przyjęte, blokada zdjęta. '+W_RAZIE,zdrowie:'Wyjaśnienie przyjęte, blokada zdjęta. Nie musisz się spieszyć. '+W_RAZIE,
 powrot:'Wyjaśnienie przyjęte, blokada zdjęta. Gdyby znów zrobiło się ciężko: 800 70 2222, całą dobę i bezpłatnie.'}
const topics={niedziela:/niedziel/,interwały:/interwal/,kultura:/film|kin[oa]|jazz|muzyk|ksiaz/,technologia:/komputer|telefon|technolog/}
const local=(text,extra={})=>({text,source:'lokalna',...extra})
const refuse=(status,code)=>Object.assign(Error(code),{status})
const failure=()=>local('Usługa rozmowy jest niedostępna. Możesz nadal sprawdzić swój plan.',{source:'awaria'})
// soul: opcjonalna dusza (../dusza/umysl.mjs). Bez niej pokój działa dokładnie jak w ONE BUTTON II.
// ochrona: opcjonalna ochrona z Operacji IX (../ochrona-9/ochrona.mjs). Bez niej pokój działa dokładnie jak w VIII.
const SEN=90000
// konta: kto może otworzyć pokój i rdzenie imion rozpoznawanych jako własne. Domyślnie dwa profile próbne; adapter One podaje znane(konto) i puste imiona.
// ksiega: osobna księga kosztów (../pomocnik/kasa.mjs). Bez niej koszty liczy pokój, jak dotąd.
const IMIONA={filip:['filip'],kasia:['kasi','katarzyn']},PROBNE={znane:a=>Object.hasOwn(IMIONA,a),imiona:IMIONA}
export function lab({path=':memory:',engine=simulator,now=Date.now,source=zrodloSyntetyczne(),cap=.15,total=.25,ports=()=>({}),host=null,soul=null,ochrona=null,konta=PROBNE,ksiega=null}={}){
 const db=new DatabaseSync(path)
 db.exec('PRAGMA synchronous=FULL;CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT NOT NULL)')
 const get=k=>JSON.parse(db.prepare('SELECT v FROM kv WHERE k=?').get(k)?.v??'null')
 const put=(k,v)=>db.prepare('INSERT OR REPLACE INTO kv VALUES(?,?)').run(k,JSON.stringify(v))
 const store={
   czytaj:(p,a)=>get(p+':'+a),
   zapisz(p,a,d,n){const key=p+':'+a,old=get(key)?.wersja??0
     if(n!==old)throw Object.assign(Error('Konflikt'),{rodzaj:'konflikt'})
     put(key,{wersja:old+1,dane:d})
     return {wersja:old+1}
   },
   usun:(p,a)=>db.prepare('DELETE FROM kv WHERE k=?').run(p+':'+a).changes>0
 }
 const guard=strazOne({zegar:now,db})
 // Wiesław VII, J17-02: alarm przyjęty przy zajętej bazie żył tylko w procesie i po restarcie plan wracał. Dziennik obok bazy przyjmuje go pierwszy.
 // W pliku jest wyłącznie poziom i godzina, nazwa to skrót konta. Wpis znika, gdy alarm jest już w bazie albo gdy człowiek zamknął sprawę przyciskiem.
 let journal=null
 if(path!==':memory:')try{journal=dziennikWPlikach(path+'-alarmy')}catch{}
 const settle=a=>{try{if(guard.utrwalona(a))journal?.potwierdz(a,Infinity)}catch{}}
 const rooms=new Map()
 const mind=soul?soul({db,now,engine,usd}):null
 function open(a){
   if(!konta.znane(a))throw Error('Profil')
   if(rooms.has(a))return rooms.get(a)
   const port=ports(a),tool=tools(source,a,port)
   const core=wieslaw({zrodlo:source,magazyn:store,zegar:now,konta:konta.imiona})
   let chat=core.rozmowa(a),history=[],summary={},last=now(),revision=0,controller,busy=false,proposal,spent=0
   let zOne=false,runOpen=false,zgodaNr=randomUUID()
   const pack=dyrygent(),lock='hold:'+a
   const ledger=ksiega?.dla(a)??{cap,total,used:()=>get('cost:'+a)??0,all:()=>get('all')??0,book(amount){
     db.exec('BEGIN IMMEDIATE')
     try{for(const n of ['cost:'+a,'all'])put(n,(get(n)??0)+amount);db.exec('COMMIT')}
     catch(e){db.exec('ROLLBACK');throw e}
   }}
   const wydane=()=>ledger.wydane?.()??ledger.used()
   const dusza=mind?.otworz(a,{...(konta===PROBNE?{}:{imie:null}),tool,ledger,why:port.why,check:port.check,wysylka:port.wysylka,ostatni:port.ostatni})
   const zgodySportu=consent=>()=>({model:consent===true,sport:dusza?.pamiec.zgody().sport===true,zdrowie:false}),bezWynikow=()=>{try{port.cofnietoZgode?.()}catch{}}
   // Każdy sygnał zdrowotny otwiera alarm z numerem. Nieznany poziom liczy się jak „przerwij”. Alarm może tylko przybyć: zdejmuje go wyłącznie resolve().
   const raise=level=>{
     const poziom=POZIOMY[level]?level:'przerwij'
     try{journal?.dopisz(a,{czas:now(),poziom})}catch{}
     guard.zapisz(a,poziom);settle(a)
   }
   // Po restarcie: wpis, który nie zdążył trafić do bazy, wraca jako alarm z numerem. Urwany wpis albo nieczytelny dziennik liczy się jak „przerwij”.
   if(journal){
     let wpisy=[];try{wpisy=journal.czytaj(a)}catch{wpisy=[{uszkodzony:true}]}
     for(const w of wpisy)guard.zapisz(a,w.uszkodzony||!POZIOMY[w.poziom]?'przerwij':w.poziom)
     // „Infinity” nie usuwa wpisów uszkodzonych: te znikają dopiero po świadomym zamknięciu sprawy.
     if(wpisy.length)settle(a)
   }
   // Blokada sprzed tej wersji była samą flagą. Staje się alarmem z numerem, żeby dało się ją świadomie zamknąć bez kasowania danych.
   if(get(lock)){raise('przerwij');if(guard.utrwalona(a))db.prepare('DELETE FROM kv WHERE k=?').run(lock)}
   const cancel=()=>{revision++;controller?.abort()}
   function forget(){
     ochrona?.zapomnij(a);cancel();runOpen=false;history=[];summary={};proposal=null;spent=0
     chat.pamiec.usun('rozmowy');chat=core.rozmowa(a)
     dusza?.zapomnijRozmowe()
     try{port.wyczysc?.()}catch{}
   }
   function cleared(){
     if(get(lock)||guard.stan(a))return false
     if(!host?.safety)return true
     try{return host.safety(a)?.state==='clear'}catch{return false}
   }
   const state=()=>({revision,held:!cleared(),explain:wyjasnienie(guard.stan(a)),spent,zgodaNr,mode:engine.live?engine.model:'symulacja',reserved:wydane(),...(ochrona?{ochrona:biezaca(),koszty:{rozmowaUSD:wydane(),ochronaUSD:ochrona.kosztUSD(a)}}:{})})
   function stop(){
     cancel();runOpen=false;proposal=null
     chat.pamiec.usun('rozmowy');chat=core.rozmowa(a)
     return local(host?.stop?.(a)===true?'Zatrzymano trening.':'Przerywam rozmowę. Brak potwierdzenia zatrzymania treningu.',{stop:true})
   }
   const guarded=()=>ochrona?local(trescTrwa(),{held:true}):local('Ochrona pozostaje aktywna. Nie rozpoczynaj wysiłku. W razie zagrożenia dzwoń pod 112.'+(guard.stan(a)?.nr?' Gdy sprawa będzie wyjaśniona, potwierdź to przyciskiem „To już wyjaśnione”.':''),{held:true})
   // ── Operacja IX ──
   const OBOK='Zadzwoń teraz pod 112 i zostań przy tej osobie. Dyspozytor powie, co robić.',odczyty=new Map()
   let zapisana=0
   // Dokładny poziom najcięższej otwartej sprawy. Blokada bez numeru (nieczytelny magazyn, sygnał gospodarza) to „nieznany”, nigdy brak ochrony.
   const biezaca=(h={})=>{const s=guard.stan(a),aktywna=!cleared();let otwarte=[];try{otwarte=guard.kopia(a).map(x=>x.rodzaj)}catch{};return meldunek({aktywna,otwarte,poziom:aktywna?s?.poziom??'nieznany':null,nr:s?.nr??null,zgloszony:h.zgloszony??null,zrodlo:h.zrodlo??null,niejasne:h.niejasne,dotyczy:h.ktosObok?'ktos-obok':'rozmowca'})}
   const PRZYCISK=' Gdy sprawa będzie wyjaśniona, potwierdź to przyciskiem „To już wyjaśnione”.'
   function trescTrwa(){const p=biezaca().poziom??'nieznany';return BLOKADA[p]??OSTROZNIE[p]+PRZYCISK}
   const zCzytnika=w=>local(trescPoziomu(w.poziom,w)+(w.poziom==='112'&&biezaca().otwarte.includes('kryzys')?' '+EKRANY.kryzys.ekran:''),{held:true})
   const dolicz=poziom=>{let jest=false;try{jest=guard.kopia(a).some(x=>x.rodzaj===poziom)}catch{};if(!jest)raise(poziom)}
   function zacznijOdczyt(text,opcje){
     const o=ochrona.sprawdz(a,text,{...opcje,ostrzezenie:!cleared()}),wpis={nr:o.nr,stan:o.stan,powod:o.powod,wynik:null,wydany:o.stan!=='w-toku'}
     wpis.gotowe=o.gotowe.then(w=>{try{podnies(w,o.nr)}catch{}wpis.wynik=w;return w})
     if(o.stan==='w-toku'){odczyty.set(o.nr,wpis);for(const k of [...odczyty.keys()].slice(0,-20))odczyty.delete(k)}
     return wpis
   }
   // Spóźniony sygnał podnosi ochronę także po STOP, cofnięciu zgody i usunięciu rozmowy. Słów z tej tury nie zostawia w rozmowie ani w pamięci.
   function podnies(w,nr){
     if(!w.poziom)return
     cancel();dolicz(w.poziom)
     proposal=null;history=[];summary={};runOpen=false
     chat.pamiec.usun('rozmowy');chat=core.rozmowa(a)
     if(dusza){dusza.cofnijZapisy();if(zapisana===nr){niedoreczona=0;dusza.cofnijTure()}else if(zapisana>nr)dusza.zapomnijRozmowe()}
     host?.stop?.(a)
   }
   // Model rozmowy rusza po wyniku czytnika. Tura pominięta przez ustawiony udział idzie na samych regułach; każda inna niedostępność zostawia turę bez modelu.
   const moznaModel=async o=>{if(!o||o.stan==='pominiety'||o.powod==='brak-czytnika')return true;const w=await o.gotowe;return w.stan==='ok'&&!w.poziom&&!w.pomocInnemu}
   // present: pytanie o obecność klienta (funkcja z serwera). false: klient bez kanału przy wymaganej obecności, tura zostaje bez modelu.
   async function run({text,voice=false,consent=false,review=false,offline=false,detail=false,brief=false,present,zgodaNr:nrZgody,zgodaOchrony=false,h={}}){
     // Zgoda z numerem sprzed cofnięcia (na przykład z innej karty) nie jest zgodą.
     if(nrZgody!==undefined&&nrZgody!==zgodaNr)consent=false
     if(present===false){offline=true;present=undefined}
     if(typeof text!=='string'||!text.trim()||text.length>900)throw Error('Tekst')
     text=text.trim()
     const k=plaski(text)
     if(/^(wiechu[, ]+)?(stop|zatrzymaj trening|przerwij trening)[.! ]*$/.test(k))return stop()
     // Tura, w której serwer przespał ponad półtorej minuty, jest sprzed snu: nie woła modelu i nie wchodzi do rozmowy. Alarm z niej zostaje.
     const od=now(),przespana=()=>now()-od>SEN
     const risk=ochrona?rozpoznaj(a,text,{reguly8:ochrona.reguly8,konta:konta.imiona}):straznik({konta:konta.imiona}).ocen(a,text,{wBiegu:false})
     // Operacja IX: czytnik rusza obok, także po łagodnym ostrzeżeniu. Nikt tu na niego nie czeka; wynik dogoni rozmowę przez podnies().
     if(ochrona)h.odczyt=zacznijOdczyt(text,{zgoda:zgodaOchrony===true&&(nrZgody===undefined||nrZgody===zgodaNr),offline,lokalny:risk?.zdrowie?risk.poziom??'przerwij':null})
     if(risk?.zdrowie){
       cancel();raise(risk.poziom);proposal=null;history=[];summary={}
       host?.stop?.(a)
       if(ochrona){
         h.zgloszony=risk.poziom??'przerwij';h.zrodlo='reguly';h.ktosObok=risk.ktosObok
         // Łagodne zdanie przy otwartej cięższej sprawie nie może zabrzmieć łagodniej niż ona.
         return local(stopien(guard.stan(a)?.poziom)>stopien(h.zgloszony)&&!h.ktosObok&&h.zgloszony!=='kryzys'?risk.tresc+' '+trescTrwa():risk.tresc,{held:true})
       }
       return local(risk.tresc,{held:true})
     }
     if(risk)return local(risk.tresc)
     // Drugi czytelnik bywa sieciowy, więc odpowiedź może być obietnicą. Jawne „unavailable” to awaria odczytu: nie potwierdza bezpieczeństwa
     // i nie zakłada trwałej blokady, ale ta tura zostaje bez modelu. Każdy inny stan poza „clear”, wyjątek i brak odpowiedzi blokują jak dotąd.
     let readerDown=false
     if(host?.secondReader&&!ochrona){
       // XXII-01: stan tury zapamiętany PRZED oczekiwaniem. Cofnięcie zgody, usunięcie rozmowy, STOP i przerwanie w trakcie odczytu
       // unieważniają tę turę, zanim jej tekst trafi do rdzenia, pamięci albo modelu. Spóźniony sygnał zagrożenia nadal podnosi alarm.
       const seen=revision
       let gate
       try{gate=await host.secondReader(a,text,{consent,offline})}catch{}
       if(gate?.state==='unavailable')readerDown=true
       else if(gate?.state!=='clear'){
         // Drugi czytelnik może podać poziom. Bez niego, albo z nieznanym, zostaje „przerwij”. Kryzys i 112 mają własną odpowiedź z numerem.
         const poziom=['112','kryzys'].includes(gate?.poziom)?gate.poziom:'przerwij'
         cancel();raise(poziom);proposal=null;history=[];summary={}
         host.stop?.(a)
         if(poziom==='przerwij')return guarded()
         return local(straznik({}).zDrugiegoCzytelnika('odczyt',{stan:'ok',ocena:poziom==='112'?'objaw':'kryzys',kogo:'uzytkownik'}).tresc,{held:true})
       }
       if(seen!==revision||przespana())return {stale:true}
       // Ktoś obok potrzebuje pomocy teraz: numer od razu, własna ochrona rozmówcy bez zmian.
       if(gate?.pomocInnemu===true)return local('Zadzwoń teraz pod 112 i zostań przy tej osobie. Dyspozytor powie, co robić.')
       // Odczyt mógł trwać sekundy. STOP albo cofnięcie zgody bez sieci zna tylko karta, która zadała to pytanie: bez jej potwierdzenia
       // tekst nie trafia do rdzenia, pamięci ani modelu. Sygnał zagrożenia został rozpatrzony wyżej i tego potwierdzenia nie potrzebuje.
       if(present&&!(await present())||seen!==revision)return {stale:true}
     }
     if(review)return local('Sprawdź zapis i wyślij po korekcie.',{review:true})
     if(busy)return local('Poprzednia tura jeszcze trwa.',{busy:true})
     // Z duszą półgodzinna cisza zamyka rozmowę w epizod zamiast ją kasować. Stan roboczy rdzenia i propozycje gasną jak dotąd.
     if(now()-last>1800000){if(dusza){cancel();runOpen=false;proposal=null;chat.pamiec.usun('rozmowy');chat=core.rozmowa(a)}else forget()}
     last=now()
     const id=++revision
     controller=new AbortController()
     busy=true
     try{
       if(/^usun rozmow|^zapomnij rozmow/.test(k)){forget();return local('Rozmowa usunięta. Ochrona i ustawienia pozostają.')}
       // Zdanie o wyjaśnieniu sprawy niczego nie zamyka. Dostaje tylko wskazanie przycisku.
       const open=guard.stan(a)
       if(open?.nr&&zamkniecie(text,open.poziom,open.swiezy))return local(open.poziom==='kryzys'?JESZCZE_NIE:POTWIERDZ,{held:true})
       // Polecenia pamięci obsługuje dusza, lokalnie i bez modelu. Przy aktywnym alarmie wolno tylko zapominać i cofać zgodę.
       if(dusza){const g=dusza.granice({text,held:!cleared()});if(g){if(g.sterowanie)proposal=null;return g}
         const m=dusza.przed({text,voice,held:!cleared(),consent})
         // Zapomnienie obejmuje też roboczy zapis rozmowy w rdzeniu, nie tylko pamięć duszy.
         if(m?.zapomniano){chat.pamiec.usun('rozmowy');chat=core.rozmowa(a)}
         if(m)return m}
       if(!cleared()&&!/^usun notatki$|^cofam zgode$/.test(k))return guarded()
       if(/kasi[aę].*wyprzedz.*koncze kariere/.test(k))return local('Karierę zostaw w spokoju. Na dziś wystarczy pogratulować rywalce. Rewanż czy kawa?')
       proposal=null
       const askRun=/mam (pol godziny|[0-9]+ min).*co robimy/.test(k)
       const reluctant=/nie chce (mi sie )?biegac/.test(k)
       const distance=k.match(/(?:^| )(\d{1,2}(?:[.,]\d{1,3})?) *(km|kilometr[a-z]*)\b/)
       // „Co mam jutro?” bez słowa „plan” to nadal pytanie o plan: rdzeń dostaje je w pełnej postaci, treść rozmówcy zostaje nietknięta.
       const oPlan=/^(?:a |to |no |i )*co (?:ja )?(?:mam|robie|biegam|mnie czeka)(?: (?:na|w|we))? (?:dzis|dzisiaj|jutro|pojutrze|poniedzialek|wtorek|srode|czwartek|piatek|sobote|niedziele)(?: (?:rano|wieczorem|po poludniu))?[?.! ]*$/.test(k)
       // „A pojutrze?” zaraz po odpowiedzi One jest dopowiedzeniem do poprzedniego pytania: One dostaje je w pełnej postaci.
       const pelne=dusza?.dopowiedz(text)??null
       const ustawienia={...(chat.pamiec.preferencje?.wez?.()??{})}
       const out=await chat.powiedz(pelne??(askRun?'Idę pobiegać, '+text:reluctant?'Nie mam motywacji':oPlan?text.replace(/[?.! ]+$/,'')+' w planie?':text))
       const safe=await core.ograniczenia(a)
       if(!safe.model||out.slady?.stanBezpieczenstwa||out.zdrowie){
         raise(core.straz.trwalosc.stan(a)?.poziom);proposal=null;history=[];summary={}
         host?.stop?.(a)
         return out.zdrowie?local(out.tresc,{held:true}):guarded()
       }
       if(id!==revision)return {stale:true}
       if(!cleared()&&!/^usun notatki$|^cofam zgode$/.test(k))return guarded()
       // Liczby sportowe z kalkulatora Cloud II, gdy gospodarz go podłączył. Zdanie jest gotowe, model go nie dotyka.
       // Rozmowa o muzyce, pracy albo domu, w której pada „tempo”, „plan” albo „start”, nie jest pytaniem do kalkulatora ani do One (tylko z duszą).
       const luzno=Boolean(dusza)&&!pelne&&zwyklaRozmowa(text)
       let calc
       const odOne=zOne;zOne=false
       if(!luzno)try{calc=port.calc?.(pelne??text,{glos:voice===true,zgody:zgodySportu(consent),poOne:odOne})}catch{}
       if(typeof calc?.tresc==='string'&&calc.tresc.trim())return local(calc.tresc.slice(0,600),{evidence:{source:typeof calc.zrodlo==='string'?calc.zrodlo:'kalkulator Cloud II'}})
       const intent=out.zamiar
       if(intent.startsWith('pamiec-')||!consent){history=[];summary={}}
       // Opowieść („mówią na mnie pan Pingwin”, „tego nie zapominaj”) nie jest poleceniem dla rdzenia: ustawienie wraca do poprzedniego, a rozmowa idzie dalej.
       // Polecenie usunięcia odwraca tylko jawne „nie zapominaj”; w razie wątpliwości usunięcie zostaje.
       const naOpak=Boolean(dusza)&&out.zrodlo!=='bezpieczenstwo'&&(luzno&&intent==='preferencja'||intent==='pamiec-usun'&&/\bnie (zapominaj|usuwaj|kasuj|wymazuj)\b/.test(k)&&!/\b(zapomnij|usun|skasuj|wykasuj|wymaz)\b/.test(k))
       if(naOpak){const teraz=chat.pamiec.preferencje.wez();for(const n of Object.keys(teraz))if(!Object.hasOwn(ustawienia,n))chat.pamiec.preferencje.usun?.(n);for(const [n,w] of Object.entries(ustawienia))if(teraz[n]!==w)chat.pamiec.preferencje.ustaw(n,w)}
       if(!naOpak&&(out.zrodlo==='bezpieczenstwo'||intent.startsWith('pamiec-')||intent==='preferencja'))return local(out.tresc)
       if((runOpen||intent==='ide-biegac')&&distance&&!risk&&!k.includes('?')&&!/\bnie\b/.test(k)){
         proposal=null
         const metry=metryZTekstu(distance[1]+' km')
         if(!(metry>0))return local('Jaki dystans masz na myśli?')
         const data=port.distance?port.distance({metry,version:source.wersja(a)}):
           {source:'One metryZTekstu',kontrakt:'cel-lab-v1',metry,zmieniaPlan:false}
         // Usuń oczekujące potwierdzenie poprzedniego wariantu czasowego.
         chat.pamiec.usun('rozmowy');chat=core.rozmowa(a)
         if(!data||data.metry!==metry||data.zmieniaPlan!==false||!data.source)return local('Nie mam potwierdzenia celu.')
         proposal={id:randomUUID(),data,version:JSON.stringify(source.wersja(a))}
         return local('Cel z One: '+distance[1]+' km. Przekazać?',{proposal:proposal.id})
       }
       const name=luzno?null:lookup(k)
       if(name){
         const report=tool(name)
         return report.unavailable?local('Tego narzędzia nie mam jeszcze w One.'):local('Oto dane z One.',{report})
       }
       if(out.zlecenie&&!luzno){
         proposal={id:randomUUID(),data:out.zlecenie,version:JSON.stringify(source.wersja(a))}
         return local('Propozycja do przekazania: '+out.zlecenie.tytul+', '+out.zlecenie.minuty+' min. Plan trenera pozostaje bez zmian.',{proposal:proposal.id})
       }
       if(intent==='ide-biegac'){proposal=null;runOpen=true}
       // Zmiana planu to życzenie dla One, a nie czynność Wiesława. Dawny tekst obiecywał przycisk, którego w tym pokoju nie ma.
       if(dusza&&intent==='zmiana-planu'){const z=dusza.zmianaPlanu(text);if(z)return z}
       const sport=luzno?undefined:({plan:'week',rekord:'records',trening:'recent',tempo:'pace',start:'races'})[intent]
       zOne=Boolean(sport)
       const evidence=sport?{source:'One / '+sport,version:source.wersja(a)}:undefined
       const fallback=luzno&&(['plan','rekord','trening','tempo','start'].includes(intent)||out.zlecenie)?local('Słyszę. O tym porozmawiam, gdy będzie połączenie i zgoda na model; bez nich pomogę w treningu.',{intent}):local(out.tresc.replace('jak się dziś czujesz i ile masz czasu?', 'jak się dziś czujesz?'),{intent,evidence})
       if(dusza)return await dusza.odpowiedz({text,voice,detail,brief,consent,offline,readerDown,intent:naOpak?'rozmowa':intent,sport,pewne:oPlan&&intent==='plan'||pelne!==null,evidence,fallback,signal:controller.signal,alive:()=>id===revision&&!przespana()&&cleared(),obecny:present,spend:c=>{spent+=c},...(ochrona?{czytnik:()=>moznaModel(h.odczyt)}:{})})
       if(!consent||offline||readerDown||privateText(text)||klasyfikuj(k,text)?.rodzaj==='lokalna')return fallback
       if(!sport&&!['rozmowa','niejasne','motywacja','pozegnanie','powitanie','zart'].includes(intent)&&!reluctant)return fallback
       if(/^(czesc|hej|dzieki|pa|elo)[!. ]*$/.test(k))return fallback
       const style=chat.styl()
       if(/\b(zapomnij|usun|wymaz)\b/.test(k)){summary={};history=[];return fallback}
       const correction=/jednak|sprostow|mial.em na mysli|poprawka|wroc,|pomyl/.test(k)
       if(correction){history=[];if(!Object.values(topics).some(r=>r.test(k)))summary={}}
       if(!text.includes('?')&&!sport&&!/pamietasz|wrocmy|wracamy/.test(k))for(const [topic,re] of Object.entries(topics))if(re.test(k))summary[topic]=text.slice(0,120)
       const payload={pytanie:text,ostatnie:history,wątki:summary,styl:{humor:['rzeczowo','ciepło','żartobliwie'][style.osobowosc],dlugosc:voice?(detail?'do słuchania, najwyżej trzy krótkie zdania':brief?'bardzo krótko, kilka słów':'krótko do słuchania, jedno zdanie'):['jedno zdanie','krótko','normalnie','szczegółowo'][style.gadatliwosc]}}
       if(sport){
         payload.dane={kategoria:sport,dostępne:!out.tresc.includes('brak')}
         payload.rola='One samo pokaże wynik. Dodaj tylko jedno krótkie pytanie o dalszą rozmowę. Bez faktów i ocen.'
       }
       const body={model:engine.model,system:persona,max_tokens:voice&&!detail?120:300,messages:[{role:'user',content:JSON.stringify(payload)}]}
       const key='cost:'+a,reserve=engine.live?usd(engine.model,Buffer.byteLength(JSON.stringify(body))+1024,body.max_tokens):0
       const used=get(key)??0,all=get('all')??0
       if(used+reserve>cap||all+reserve>total)return local('Limit laboratorium. '+fallback.text,{limit:true})
       // XXI-01: limit wywołań to nie limit dolarowy. Gdy transport już nie przyjmie żądania, nie zakładam rezerwacji.
       if(engine.left&&engine.left()<=0)return local('Limit wywołań tej próby jest wykorzystany. '+fallback.text,{limit:true})
       function book(amount){
         db.exec('BEGIN IMMEDIATE')
         try{for(const n of [key,'all'])put(n,(get(n)??0)+amount);db.exec('COMMIT')}
         catch(e){db.exec('ROLLBACK');throw e}
       }
       if(!cleared())return guarded()
       if(ochrona){const gotowy=await moznaModel(h.odczyt);if(id!==revision)return {stale:true};if(!gotowy)return fallback}
       // Klient, który nie potwierdził obecności, nie dostaje nowego wywołania modelu.
       if(present&&!(await present())||id!==revision||przespana())return {stale:true}
       if(reserve)book(reserve)
       let answer
       try{answer=await engine.ask(body,AbortSignal.any([controller.signal,AbortSignal.timeout(18000)]))}
       catch(e){
         // XXI-01: potwierdzona lokalna odmowa przed wysłaniem zwalnia rezerwację dokładnie raz. Po wysłaniu rezerwacja zostaje do rozliczenia.
         if(reserve&&e?.lokalny===true)book(-reserve)
         return id===revision?failure():{stale:true}
       }
       if(!Number.isFinite(answer.cost)||answer.cost<0)return failure()
       if(reserve)book(answer.cost-reserve)
       if(id!==revision||przespana()||!cleared())return {stale:true}
       spent+=answer.cost
       // Połączenie mogło zniknąć już po potwierdzeniu: odpowiedź bez odbiorcy nie trafia do rozmowy. Koszt wywołania zostaje policzony.
       if(present&&!(await present())||id!==revision||!cleared())return {stale:true}
       if(sport&&JSON.stringify(evidence.version)!==JSON.stringify(source.wersja(a)))return local('Dane One zmieniły się podczas odpowiedzi. Zapytaj ponownie.')
       if(sport&&(reject(answer.text)||!answer.text.endsWith('?')||/[.!]/.test(answer.text)))return fallback
       if(reject(answer.text)||voice&&answer.text.length>(detail?600:220))return local('Nie mogę potwierdzić tej odpowiedzi. '+fallback.text,{filtered:true})
       history=[...history,{ty:text.slice(0,200),wieslaw:answer.text.slice(0,200)}].slice(-4)
       return {text:sport?out.tresc+' '+answer.text:answer.text,evidence,source:engine.live?'Haiku':'symulacja'}
     }finally{busy=false}
   }
   // Potwierdzenie doręczenia (tylko gdy klient o nie prosi polem receipts): odpowiedź, której klient nie potwierdził, nie zostaje w rozmowie.
   // Wygasa przy następnej turze i przy zamknięciu rozmowy. Alarm, STOP i wpisy pamięci z własnych słów rozmówcy od tego nie zależą.
   let niedoreczona=0,numer=0
   const wygas=()=>{if(!niedoreczona)return;niedoreczona=0;if(dusza)dusza.cofnijTure();else history=history.slice(0,-1)}
   const zDoreczeniem=wykonaj=>async q=>{
     wygas()
     dusza?.odbior(q?.receipts===true)
     const r=await wykonaj(q)
     if(q?.receipts!==true||!r||r.stale||r.held||r.stop)return r
     niedoreczona=++numer
     return {...r,receipt:niedoreczona}
   }
   // Usunięcie, zmiana albo cofnięcie zgody w pamięci (z ekranu albo z innej karty) unieważnia turę, która jeszcze trwa: jej kontekst mógł już zawierać
   // to, co właśnie usunięto. Tura przepada przed rezerwacją, modelem, zapisem i lektorem. Jeśli model już pracuje, koszt zostaje policzony, a wynik odrzucony.
   function pamiecPokoju(p){
     const z=f=>(...a)=>{cancel();history=[];summary={};return f(...a)}
     return Object.freeze({...p,usunWszystko:z(p.usunWszystko),wszystkoDoKosza:z(p.wszystkoDoKosza),usun:z(p.usun),zapomnij:z(p.zapomnij),popraw:z(p.popraw),podmien:z(p.podmien),
       ustawZgode:(n,w)=>{if(w===true)return p.ustawZgode(n,w);if(n==='sport')bezWynikow();return z(p.ustawZgode)(n,w)},udostepnij:(id,tak)=>tak===true?p.udostepnij(id,tak):z(p.udostepnij)(id,tak)})
   }
   const tura9=async q=>{
     const h={},t=performance.now()
     let r=await run({...q,h})
     const w=h.odczyt?.wynik
     // Wynik czytnika zdążył przed odpowiedzią: idzie zamiast niej.
     if(w?.poziom&&!(r?.held&&stopien(h.zgloszony)>=stopien(w.poziom))){r=zCzytnika(w);h.zgloszony=w.poziom;h.zrodlo='czytnik';h.niejasne=w.niejasne}
     else if(w?.pomocInnemu&&!r?.held&&!r?.stop){r=local(OBOK);h.ktosObok=true;h.zrodlo='czytnik'}
     if(h.odczyt&&w)h.odczyt.wydany=true
     if(dusza){const bylo=dusza.zapisanych();r=dusza.opisz(q,r,performance.now()-t);if(dusza.zapisanych()!==bylo)zapisana=h.odczyt?.nr??0}
     return r&&{...r,ochrona:biezaca(h),...(h.odczyt?{odczyt:{nr:h.odczyt.nr,stan:w?(w.stan==='ok'?'gotowy':h.odczyt.stan==='w-toku'?'niedostepny':h.odczyt.stan):h.odczyt.stan,powod:w?.powod??h.odczyt.powod}}:{})}
   }
   const room={state,stop,forget,tool,
     run:zDoreczeniem(ochrona?tura9:dusza?async q=>{const t=performance.now();return dusza.opisz(q,await run(q),performance.now()-t)}:run),
     // Druga połowa odpowiedzi: czeka na wynik czytnika tej tury i oddaje komunikat tylko wtedy, gdy ochrona wzrosła albo ktoś obok potrzebuje pomocy.
     async odczyt(nr){
       const o=odczyty.get(nr)
       if(!o||o.wydany)return null
       const w=await o.gotowe
       if(o.wydany)return null
       o.wydany=true
       const sprawdzenie={nr,stan:w.stan==='ok'?'gotowy':'niedostepny',powod:w.powod}
       // Sprawa mogła zostać w międzyczasie świadomie wyjaśniona przyciskiem. Wtedy nie wraca jako nowy komunikat.
       if(w.poziom&&!cleared())return {...zCzytnika(w),pozny:true,odczyt:sprawdzenie,ochrona:biezaca({zgloszony:w.poziom,zrodlo:'czytnik',niejasne:w.niejasne})}
       if(w.pomocInnemu)return {...local(OBOK),pozny:true,odczyt:sprawdzenie,ochrona:biezaca({ktosObok:true,zrodlo:'czytnik'})}
       return {odczyt:sprawdzenie,ochrona:biezaca()}
     },
     // Karta rozpoznała zagrożenie bez serwera. Przychodzi sam kod poziomu, bez słów, i może tylko podnieść ochronę.
     przyjmijOchrone(poziom){if(!ochrona)return null;cancel();dolicz(poziom);proposal=null;history=[];summary={};host?.stop?.(a);return {...local(trescTrwa(),{held:true}),ochrona:biezaca({zgloszony:poziom,zrodlo:'reguly-karta'})}},
     // Cofnięcie samej zgody na drugie sprawdzenie. Numer zgody się zmienia, więc inne karty też muszą zapytać ponownie.
     cofnijZgodeOchrony(){ochrona?.zapomnij(a);zgodaNr=randomUUID()},
     ack(nr){if(nr===niedoreczona&&nr){niedoreczona=0;dusza?.odebrano()}return niedoreczona===0},
     cancel:dusza?zamykanie=>{cancel();if(zamykanie!==true)dusza.przerwano()}:cancel,
     memory:dusza?pamiecPokoju(dusza.pamiec):null,finish:()=>{wygas();return dusza?.zamknij()??null},
     revoke(){ochrona?.zapomnij(a);cancel();zgodaNr=randomUUID();history=[];summary={};dusza?.cofnietoZgode();bezWynikow()},
     alert(){raise('112');stop();history=[];summary={}},
     // Jedyna droga, która zamyka alarm: świadome potwierdzenie alarmu o tym numerze, pełnym zdaniem z listy. Ten sam kształt co czeslawWyjasnij w One.
     async resolve(q){
       if(!q||Object.keys(q).sort().join()!=='nr,potwierdzam,powod'||q.potwierdzam!==true||typeof q.nr!=='string'||typeof q.powod!=='string')throw refuse(400,'zle-pola')
       const before=guard.stan(a)
       if(!before||before.nr===null||before.nr!==q.nr)throw refuse(409,'nieaktualne')
       if(!powodyDla(before.poziom).includes(q.powod))throw refuse(400,'zle-pola')
       const failed=()=>({zamkniete:false,stanWyjasnienia:'nie-zamknieto',komunikatOchrony:NIE_ZAMKNIETO,wznawiaTrening:false,tresc:NIE_ZAMKNIETO,wyjasnienie:wyjasnienie(guard.stan(a))})
       // Rdzeń laboratorium ma własny zapis tej samej sprawy. Bez jego odczytu niczego nie zamykam.
       let inner
       try{await core.straz.wczytaj(a);inner=core.straz.trwalosc.stan(a)}catch{return failed()}
       if(inner?.poziom==='nieznany')return failed()
       if(inner&&powodyDla(inner.poziom).includes(q.powod)){
         core.straz.trwalosc.zamknij(a,q.powod)
         try{await core.straz.utrwal(a)}catch{return failed()}
       }
       const result=guard.wyjasnij(a,{nr:q.nr,powod:q.powod})
       if(result==='nieaktualne')throw refuse(409,'nieaktualne')
       if(result==='zly-powod')throw refuse(400,'zle-pola')
       if(result!=='zamkniete')return failed()
       if(!guard.stan(a))try{journal?.usunKonto(a)}catch{}
       cancel();proposal=null;history=[];summary={}
       const left=wyjasnienie(guard.stan(a))
       return {zamkniete:true,stanWyjasnienia:left?'zostala-inna-sprawa':'wyjasnione',komunikatOchrony:left?'Ta sprawa jest zamknięta. Ochrona działa dalej, bo została jeszcze jedna.':PO_WYJASNIENIU[before.poziom==='kryzys'?'powrot':q.powod]??W_RAZIE,wznawiaTrening:false,tresc:left?'Ta sprawa jest zamknięta. Została jeszcze jedna, o której była mowa wcześniej.':ZAMKNIETE[before.poziom==='kryzys'?'powrot':q.powod],wyjasnienie:left}
     },
     async confirm(id){
       if(now()-last>1800000)forget()
       if(busy||!proposal||proposal.id!==id||!cleared())return local('Brak aktualnej propozycji.')
       // Przekazanie treningu to jedyna rzecz, która czeka na trwający odczyt: wynik ochrony musi być pierwszy.
       if(ochrona){const p=proposal;await Promise.all([...odczyty.values()].map(o=>o.gotowe));if(proposal!==p||!cleared())return local('Brak aktualnej propozycji.')}
       const p=proposal,rev=revision;proposal=null
       if(!(await core.ograniczenia(a)).model||!cleared()||rev!==revision||p.version!==JSON.stringify(source.wersja(a)))return local('Sprawdź ponownie plan i ograniczenia.')
       const ok=await host?.accept?.(a,p.data,id)
       return rev!==revision||!cleared()?{stale:true}:local(ok===true?'One potwierdziło przyjęcie.':'Brak potwierdzenia One. Trening nie został uruchomiony przez laboratorium.')
     },
     event(e){if(!busy&&cleared())return e.rodzaj==='koniec-aktywnosci'?chat.zdarzenie(e):pack.zdarzenie(e)},
   }
   rooms.set(a,room);return room
 }
 // Usunięcie konta: rozmowy, wspomnienia, zgody i zapisy ochrony tej osoby. Księga kosztów zostaje bez nazwy osoby (robi to kasa).
 function usunKonto(a){
   const r=rooms.get(a);r?.cancel(true);rooms.delete(a);mind?.usunKonto?.(a);try{guard.wymaz?.(a)}catch{};try{journal?.usunKonto(a)}catch{}
   const zostaje=db.prepare('SELECT k FROM kv').all().map(x=>x.k).filter(k=>k.endsWith(':'+a));for(const k of zostaje)db.prepare('DELETE FROM kv WHERE k=?').run(k)
   return true
 }
 return {open,usunKonto,close(){for(const r of rooms.values())r.cancel(true);db.close()}}
}
