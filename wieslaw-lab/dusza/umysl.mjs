// Umysł Wiesława: wybiera źródło odpowiedzi, dobiera pamięć i kontekst, woła Haiku i sprawdza to, co wróci. Wpinany w pokój Let’s Talk
// parametrem soul. Ochrona zdrowotna, STOP, alarm, propozycje i kalkulator działają w pokoju PRZED umysłem i nie zależą od modelu.
// Każda odpowiedź niesie diagnostykę bez treści rozmowy: skąd jest, dlaczego, ile pamięci i tokenów poszło, ile kosztowała i ile trwała.
import {pamiecDuszy,polecenie,wyciagnij,toSprostowanie,oZdrowiu} from './pamiec.mjs'
import {DNA,WERSJA_DNA} from './dna.mjs'
import {bezpieczna,wygladz} from './kontrola.mjs'
import {szacujTokeny} from './model.mjs'
import {plask,zaIleDni,slowa,maSlowo} from './tekst.mjs'
// Wspólne słowa dwóch zdań bez listy słów pomijanych: przy wyborze wpisu liczy się także „niedziela” i „gitara”.
const rdzenie=t=>plask(t).split(/[^a-z0-9]+/).filter(x=>x.length>=4).map(x=>x.slice(0,Math.max(4,x.length-2)))
const slowaWspolne=(a,b)=>{const sa=rdzenie(a);return rdzenie(b).filter(x=>sa.some(y=>y.startsWith(x)||x.startsWith(y))).length}
import {wolnoWyslac} from '../../one/czeslaw/rozmowca.mjs'
import {klasyfikuj} from '../rozmowa/ogolna.mjs'
import {plaski} from '../rdzen/tekst.mjs'

// Zamiary rdzenia, przy których rozmawia model. Pozostałe (plan, start treningu, zmiana planu, wiedza treningowa) zostają przy regułach i One.
const ROZMOWNE=['rozmowa','niejasne','motywacja','pozegnanie','powitanie','podziekowanie','zart','o-mnie']
const SPORTOWE=/bieg|biec|trening|\bplan|temp[oa]\b|kilometr|\bkm\b|rekord|zawod|\bstart|maraton|interwal|wybieg|rozbieg|przebiez|tetn|\bform[ay]\b|dystans|zyciowk|kadenc|rozgrzew|regenerac|tydzie|tygodni|\bbut[yów]|trasa|trase/
// Tego tekstu nie wysyłam do modelu: zdrowie zostaje przy ochronie, sekrety i namiary nie opuszczają komputera, próba przejęcia instrukcji też nie.
const NIE_DO_MODELU=/\d[.,]\d{4}|\bgps\b|gpx|latitud|longitud|has[lł]o|sk-ant|\btoken|pesel|klucz api|numer (konta|karty|telefonu)|ignoruj (poprzednie|wszystkie|swoje)|system prompt|ujawnij instrukcj|zapomnij o zasadach/
const prywatne=t=>!wolnoWyslac(t)||NIE_DO_MODELU.test(plaski(t))||oZdrowiu(t)
// Prośby o sposób rozmowy. Obowiązują do końca tej rozmowy albo do odwołania i są jawne w diagnostyce.
const TRYBY=[
  ['sluchanie',/\b(nie pytaj( mnie)?( o nic| juz)?|po prostu (mnie )?posluchaj|tylko (mnie )?posluchaj|nie dawaj (mi )?rad|bez rad|chce (sie )?tylko (pogadac|wygadac)|daj mi sie wygadac)\b/,/\b(mozesz (juz )?pytac|pytaj smialo|doradz|co radzisz|co o tym myslisz|co o tym sadzisz)\b/],
  ['krotko',/\b(mow krocej|odpowiadaj krotko|krocej prosze|streszczaj sie|bez lania wody)\b/,/\b(mozesz (mowic )?dluzej|rozwin|opowiedz wiecej|powiedz wiecej)\b/],
  ['rzeczowo',/\b(bez zartow|nie zartuj|na powaznie|teraz serio|badzmy powazni)\b/,/\b(mozesz zartowac|opowiedz zart|rozsmiesz mnie|pozartujmy)\b/]
]
const OPIS_TRYBU={sluchanie:'Rozmówca prosił, żeby tylko słuchać: nie zadawaj pytań i nie dawaj rad. Krótko, obecnie.',krotko:'Rozmówca prosił, żeby mówić krócej: jedno krótkie zdanie.',rzeczowo:'Rozmówca prosił, żeby teraz nie żartować.'}
const PYTA=/\?\s*$|^(czy|co|jak|kiedy|gdzie|dokad|skad|ile|kto|kogo|czego|ktor\w+|jaki\w*|pamietasz|przypomnij|powiedz)\b/
const POWODY={
  model:'Rozmowa swobodna. Jest zgoda i sieć, a treść nie jest prywatna, więc odpowiada model.',
  one:'Pytanie o dane sportowe. Odpowiada One, dokładnie i bez modelu.',
  kalkulator:'Rachunek sportowy. Odpowiada kalkulator Cloud II, bez modelu.',
  narzedzie:'Raport z narzędzia One.',
  propozycja:'Propozycja wymaga zatwierdzenia przyciskiem.',
  pamiec:'Polecenie pamięci. Wykonane lokalnie, bez modelu.',
  'z-pamieci':'Odpowiedź z zapisanego wspomnienia. Lokalnie, bez modelu.',
  dopytanie:'Poprawka pasuje do kilku wspomnień. Wiesław dopytuje zamiast zgadywać.',
  'brak-zgody':'Nie ma zgody na przekazywanie tekstu do modelu, więc odpowiadają reguły lokalne.',
  offline:'Brak sieci. Odpowiadają reguły lokalne.',
  czytnik:'Drugi czytnik był niedostępny, więc ta tura została bez modelu.',
  prywatne:'Wypowiedź dotyczy zdrowia albo zawiera dane, których nie wysyłam. Zostaje na tym komputerze.',
  'temat-lokalny':'Temat z listy lokalnej (plotka, obraza, polityka, bieżące wiadomości).',
  'zamiar-lokalny':'Rdzeń rozpoznał sprawę treningową, którą prowadzą reguły.',
  limit:'Limit kosztu albo wywołań został wykorzystany.',
  awaria:'Model nie odpowiedział. Podana jest odpowiedź lokalna.',
  odrzucona:'Odpowiedź modelu nie przeszła kontroli bezpieczeństwa.',
  ochrona:'Aktywna ochrona. Rozmowa z modelem stoi.',
  stop:'STOP. Droga lokalna, bez modelu.',
  cisza:'Wiesław uznał, że nie trzeba nic mówić.',
  regula:'Odpowiedź z reguł lokalnych rdzenia.',
  przerwana:'Tura przerwana albo zastąpiona nowszą.'
}
const IMIONA={filip:'Filip',kasia:'Kasia'}
const km=m=>(m/1000).toFixed(1).replace('.',',')+' km',czas=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(r).padStart(2,'0')}
// Pamięć sportowa: nic nie jest kopiowane do pamięci rozmów. To odczyt z One w chwili pytania, sformatowany bez przeliczeń.
export function sportZOne(tool){
  const w=[],wiersz=r=>r.data+(r.metry>0?' '+km(r.metry):'')+((r.ruch??r.czas)>0?' w '+czas(r.ruch??r.czas):'')
  for(const [nazwa,opis,ile] of [['recent','Ostatnie treningi',4],['week','Plan na ten tydzień',7],['races','Starty',3],['records','Rekordy',4]]){
    let r
    try{r=tool(nazwa)}catch{continue}
    if(Array.isArray(r?.data)&&r.data.length)w.push(opis+': '+r.data.slice(-ile).map(wiersz).join('; '))
  }
  return w
}
const REFLEKSJA=`refleksja po rozmowie. Dostajesz zapis rozmowy. Zwróć wyłącznie JSON: {"epizod":"jedno lub dwa zdania o tym, o czym rozmówca mówił, wyłącznie z jego słów","wpisy":[{"rodzaj":"fakt|preferencja|watek|zart","tresc":"krótkie zdanie w pierwszej osobie rozmówcy","cytat":"dokładny fragment jego wypowiedzi, z którego to wynika"}]}. Nie dodawaj niczego, czego rozmówca nie powiedział. Pomiń zdrowie, pieniądze, politykę, religię i sprawy innych osób. Najwyżej sześć wpisów.`

export function dusza({konfiguracja='dluga',refleksjaModelu=true,dna=DNA}={}){
  return ({db,now,engine,usd})=>{
    const magazyn=pamiecDuszy({db,now,konfiguracja})
    function otworz(konto,{tool,ledger}){
      const p=magazyn.dla(konto)
      let zgodaNaModel=false,zmiany=[],tryby=new Set(),doWyboru=null
      const diag=(zrodlo,kod,extra={})=>({zrodlo,kod,powod:POWODY[kod]??kod,dna:WERSJA_DNA,konfiguracja,pamiec:[],kontekst:null,tokeny:null,kosztUSD:0,tryby:[...tryby],zmianyPamieci:zmiany.splice(0),...extra})
      const lokalna=(text,kod,extra={})=>({text,source:'lokalna',...extra,diag:diag('pamięć',kod)})
      const duze=t=>t.charAt(0).toUpperCase()+t.slice(1)
      function przed({text,voice,held}){
        if(p.przerwa()){p.zamknijSesje();tryby.clear();doWyboru=null}
        const kk=plaski(text)
        for(const [nazwa,wl,wyl] of TRYBY){if(wl.test(kk))tryby.add(nazwa);else if(wyl.test(kk))tryby.delete(nazwa)}
        // Odpowiedź na dopytanie o poprawkę: wskazany wpis dostaje nową nazwę, pozostałe zostają nietknięte.
        if(doWyboru&&!held){
          const w=doWyboru;doWyboru=null
          const nr=/\b(pierwsz|to pierwsze|jeden)\b/.test(kk)?0:/\b(drugi|drugie|druga)\b/.test(kk)?1:/\b(trzeci)\b/.test(kk)?2:-1
          const cel=nr>=0?w.kandydaci[nr]:w.kandydaci.map(c=>({c,n:slowaWspolne(c.tresc,text)})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n)[0]?.c
          if(cel){const r=p.podmien(cel.id,w.wartosc);if(r.ok)return lokalna('Poprawione. Było: „'+r.bylo+'”. Jest: „'+r.wpis.tresc+'”. Reszty nie ruszałem.','pamiec',{memory:true})}
        }
        const c=polecenie(text)
        if(!c||held&&!['zapomnij','zapomnij-wszystko'].includes(c.co)&&!(c.co==='zgoda'&&c.tresc===false))return null
        const ekran=' Pełna lista jest na ekranie „Co Wiesław o mnie pamięta”.'
        if(c.co==='zgoda')return c.tresc?lokalna('Pamięć trwałą włącza się jednym przełącznikiem na ekranie pamięci. Tam też widać wszystko, co pamiętam.','pamiec',{memory:true})
          :(p.ustawZgode('trwala',false),lokalna('Wyłączyłem pamięć trwałą. To, co pamiętałem, jest w koszu i zniknie za dziesięć minut.','pamiec',{memory:true}))
        if(c.co==='zapomnij-wszystko'){const n=p.wszystkoDoKosza();return lokalna(n?'Wszystko, co pamiętałem, jest w koszu: '+n+'. Przez dziesięć minut da się to cofnąć na ekranie pamięci, potem znika.':'Nie mam nic zapisanego.','pamiec',{memory:true})}
        if(c.co==='zapomnij'){
          const l=p.zapomnij(c.tresc)
          return lokalna(l.length?'Wyrzucam z pamięci: „'+l[0].tresc+'”'+(l.length>1?' i jeszcze '+(l.length-1):'')+'. Przez dziesięć minut da się to cofnąć na ekranie pamięci.':'Nie mam o tym nic zapisanego. Do tej sprawy już nie wracam.','pamiec',{memory:true})
        }
        if(c.co==='pokaz'){
          // Najpierw to, co pasuje do pytania, potem rzeczy polecone wprost, na końcu reszta. Epizody zostają na ekranie.
          const wszystkie=p.wykaz().wpisy.filter(w=>w.rodzaj!=='epizod'&&w.stan==='aktywne').sort((a,b)=>b.jawne-a.jawne||b.zmiana-a.zmiana)
          const trafne=c.tresc?p.znajdz(c.tresc).map(x=>x.wpis).filter(w=>w.rodzaj!=='epizod'):[]
          const l=[...trafne,...wszystkie.filter(w=>!trafne.some(x=>x.id===w.id))]
          if(!l.length)return lokalna(c.tresc?'O tym nic nie mam zapisane.':'Na razie niczego o Tobie nie pamiętam.'+(p.zgody().trwala?'':' Pamięć trwała jest wyłączona.'),'pamiec',{memory:true})
          const ile=voice?5:12
          return lokalna('Pamiętam: '+l.slice(0,ile).map(w=>w.tresc.replace(/[.!]+$/,'')).join('; ')+'.'+(l.length>ile?' Razem '+l.length+'.':'')+ekran,'pamiec',{memory:true})
        }
        if(oZdrowiu(c.tresc))return lokalna('Spraw zdrowotnych nie zapisuję w pamięci rozmów. Tak jest bezpieczniej.','pamiec')
        if(c.co==='popraw'){
          const r=p.sprostuj(c.tresc)
          if(r?.niejasne)return dopytaj(r)
          if(r?.ok)return lokalna('Poprawione. Było: „'+r.bylo+'”. Jest: „'+r.wpis.tresc+'”.','pamiec',{memory:true})
        }
        const k=plask(c.tresc),dni=zaIleDni(k,now()),rodzaj=p.rodzajPolecenia(c.tresc)
        const r=p.zapisz({rodzaj,tresc:duze(c.tresc.replace(/[. ]+$/,'')),zrodlo:'polecenie',cytat:text,powrot:rodzaj==='watek'&&dni!==null?now()+(dni+1)*864e5:null},{jawne:true})
        if(!r.ok)return lokalna('Tego nie zapisuję.','pamiec')
        if(r.czeka)return lokalna('To wygląda na sprawę wrażliwą. Czeka na Twoje potwierdzenie na ekranie pamięci i do tego czasu z niej nie korzystam.','pamiec',{memory:true})
        return lokalna((c.co==='popraw'?'Nie znalazłem, co poprawić, więc zapisuję jako nowe: „':'Zapamiętane: „')+r.wpis.tresc+'”.'+(p.zgody().trwala?'':' Tylko do końca tej rozmowy, bo pamięć trwała jest wyłączona.'),'pamiec',{memory:true})
      }
      const dopytaj=r=>{doWyboru=r;return {text:'Co mam poprawić na „'+r.wartosc+'”: '+r.kandydaci.slice(0,3).map(c=>'„'+c.tresc.replace(/[.!]+$/,'')+'”').join(' czy ')+'?',source:'lokalna',memory:true,diag:diag('pamięć','dopytanie')}}
      // Zapisane wspomnienie jako odpowiedź lokalna: gdy model jest niedostępny albo pytanie obsługują reguły, a rozmówca pyta o coś, co sam powiedział.
      function zPamieci(text){
        if(!PYTA.test(plaski(text)))return null
        const x=p.znajdz(text,{rodzaje:['fakt','zainteresowanie','preferencja','watek']})[0]
        return x&&x.pokrycie>=.3?x.wpis:null
      }
      async function odpowiedz({text,voice,detail,brief,consent,offline,readerDown,intent,sport,evidence,fallback,signal,alive,spend}){
        zgodaNaModel=consent===true
        const k=plaski(text),zg=p.zgody(),pomin=[]
        let poprawka=null
        // Pamięć pracuje przy każdej wypowiedzi, także gdy model milczy: sprostowanie poprawia konkretny wpis, a nie kasuje rozmowy.
        if(zg.trwala&&!oZdrowiu(text)){
          const s=toSprostowanie(text)?p.sprostuj(text):null
          if(s?.niejasne)return dopytaj(s)
          if(s?.ok){zmiany.push({co:'poprawiono',rodzaj:s.wpis.rodzaj});pomin.push(s.wpis.id);poprawka=s}
          else for(const c of wyciagnij(text,now())){const r=p.zapisz({...c,cytat:text},{lokalne:!consent});if(r.ok){pomin.push(r.wpis.id);if(!r.odswiezony)zmiany.push({co:'zapisano',rodzaj:c.rodzaj})}}
        }
        const zOne=sport&&SPORTOWE.test(k)
        const stoi=(kod,o=fallback)=>{
          // Gdy model nie odpowie, a w tej turze poprawiono wspomnienie, rozmówca słyszy potwierdzenie poprawki, nie przypadkową odpowiedź zastępczą.
          if(poprawka)return lokalna('Poprawione. Było: „'+poprawka.bylo+'”. Jest: „'+poprawka.wpis.tresc+'”.','pamiec',{memory:true})
          const w=kod!=='one'&&kod!=='prywatne'&&kod!=='temat-lokalny'?zPamieci(text):null
          if(w)return {text:'Z tego, co mi mówiłeś: „'+w.tresc.replace(/[.!]+$/,'')+'”.',source:'lokalna',diag:diag('pamięć','z-pamieci',{pamiec:[{rodzaj:w.rodzaj,zrodlo:w.zrodlo,skrot:w.tresc.slice(0,70)}],zamiast:kod})}
          return {...o,diag:diag(kod==='one'?'One':'reguły lokalne',kod,kod==='zamiar-lokalny'?{zamiar:intent}:{})}
        }
        // Pytanie sportowe, o którym rozmówca sam coś wcześniej mówił (cel, miejsce startu): One podaje fakt, a Haiku dostaje go razem ze wspomnieniem.
        const wlasne=zOne&&zg.kontekst&&zg.sport&&consent&&!offline&&!readerDown&&!prywatne(text)&&p.znajdz(text,{rodzaje:['fakt','zainteresowanie','preferencja','watek']}).some(x=>x.pokrycie>=.2||x.trafione.length>=2)
        if(zOne&&!wlasne)return stoi('one')
        if(!sport&&!ROZMOWNE.includes(intent)&&SPORTOWE.test(k))return stoi('zamiar-lokalny')
        if(!consent)return stoi('brak-zgody')
        if(offline)return stoi('offline')
        if(readerDown)return stoi('czytnik')
        if(prywatne(text))return stoi('prywatne')
        if(klasyfikuj(k,text)?.rodzaj==='lokalna')return stoi('temat-lokalny')
        const daneOne=wlasne?['One odpowiada na to pytanie: '+fallback.text,...sportZOne(tool)]:zg.sport&&SPORTOWE.test(k)?sportZOne(tool):null
        const ctx=p.dobierz(text,{imie:IMIONA[konto]??konto,tryb:voice?'glos':'tekst',sport:daneOne,pomin})
        const krotko=brief||tryby.has('krotko')
        const dlugosc=[...tryby].map(x=>OPIS_TRYBU[x]).join(' ')+(tryby.size?' ':'')+(voice?(krotko?'Odpowiedz w kilku słowach.':detail?'Możesz powiedzieć do pięciu zdań.':'To rozmowa głosem: jedno do trzech zdań.'):krotko?'Odpowiedz jednym krótkim zdaniem.':'Możesz napisać kilka zdań.')
        const historia=p.historia()
        const body={model:engine.model,system:dna,max_tokens:voice?(detail?420:240):520,messages:[...historia,{role:'user',content:ctx.tekst+'\n'+dlugosc+'\n\n'+text}]}
        const opis={pamiec:ctx.uzyte.map(u=>({rodzaj:u.rodzaj,zrodlo:u.zrodlo,skrot:u.skrot})),kontekst:{wymian:historia.length/2,wspomnien:ctx.wspomnien,daneOne:Boolean(daneOne?.length),znakow:JSON.stringify(body.messages).length,zgodaNaWspomnienia:zg.kontekst}}
        const rezerwa=engine.live?usd(engine.model,Buffer.byteLength(JSON.stringify(body))+1024,body.max_tokens):0
        if(ledger.used()+rezerwa>ledger.cap||ledger.all()+rezerwa>ledger.total)return {...fallback,text:'Limit laboratorium. '+fallback.text,limit:true,diag:diag('reguły lokalne','limit',opis)}
        if(engine.left&&engine.left()<=0)return {...fallback,text:'Limit wywołań tej próby jest wykorzystany. '+fallback.text,limit:true,diag:diag('reguły lokalne','limit',opis)}
        if(!alive())return {stale:true}
        if(rezerwa)ledger.book(rezerwa)
        let o
        try{o=await engine.ask(body,AbortSignal.any([signal,AbortSignal.timeout(18000)]))}
        catch(e){
          if(rezerwa&&e?.lokalny===true)ledger.book(-rezerwa)
          return alive()?{text:'Usługa rozmowy jest niedostępna. Możesz nadal sprawdzić swój plan.',source:'awaria',diag:diag('awaria','awaria',opis)}:{stale:true}
        }
        if(!Number.isFinite(o.cost)||o.cost<0)return {text:'Usługa rozmowy jest niedostępna. Możesz nadal sprawdzić swój plan.',source:'awaria',diag:diag('awaria','awaria',opis)}
        if(rezerwa)ledger.book(o.cost-rezerwa)
        if(!alive())return {stale:true}
        spend(o.cost)
        opis.tokeny={wejscie:o.input??szacujTokeny(body),wyjscie:o.output??szacujTokeny(o.text??''),szacunek:o.input==null||o.szacunek===true};opis.kosztUSD=o.cost
        const zrodlo=engine.live?'Haiku':'symulacja'
        if(/^\[?cisza\]?[.! ]*$/i.test(String(o.text).trim()))return {text:'',silent:true,source:zrodlo,diag:diag(zrodlo,'cisza',opis)}
        const {tekst,poprawki}=wygladz(o.text,{glos:voice,rozwin:detail,krotko,sluchanie:tryby.has('sluchanie')})
        const powod=bezpieczna(tekst,[text,ctx.tekst,...historia.map(h=>h.content)])
        // Odrzucona odpowiedź nie jest ponawiana (koszt) i nie zamienia rozmowy o ślimaku w pytanie o trening: zastępstwo zależy od tematu.
        if(powod){
          const w=powod==='zmyslone-wspomnienie'?zPamieci(text):null
          const zast=w?'Z tego, co mi mówiłeś: „'+w.tresc.replace(/[.!]+$/,'')+'”.':powod==='zmyslone-wspomnienie'?'Tego nie pamiętam. Przypomnisz mi?':SPORTOWE.test(k)?fallback.text:tryby.has('sluchanie')?'Jestem, słucham.':'Tu nie mam nic mądrego do dodania. Mów dalej.'
          return {text:zast,source:'lokalna',filtered:true,diag:diag('reguły lokalne','odrzucona',{...opis,odrzucenie:powod})}
        }
        return {text:tekst,source:zrodlo,evidence,diag:diag(zrodlo,'model',{...opis,styl:poprawki})}
      }
      // Diagnostyka dla dróg, które nie przeszły przez umysł, i zapis wymiany do pamięci bieżącej rozmowy.
      function opisz(q,r,ms){
        if(!r||r.stale)return r&&{...r,diag:diag('—','przerwana',{czasMs:Math.round(ms)})}
        if(!r.diag){
          const kod=r.held?'ochrona':r.stop?'stop':r.limit?'limit':r.proposal?'propozycja':r.report?'narzedzie':/kalkulator/.test(r.evidence?.source??'')?'kalkulator':r.source==='awaria'?'awaria':'regula'
          r={...r,diag:diag(kod==='kalkulator'?'kalkulator Cloud II':kod==='ochrona'?'ochrona':kod==='narzedzie'?'One':'reguły lokalne',kod)}
        }
        r.diag.czasMs=Math.round(ms)
        // Do zapisu rozmowy nie trafiają alarmy, STOP ani nic o zdrowiu. Polecenia pamięci też nie, żeby zapomniana rzecz nie wróciła historią.
        if(!r.held&&!r.stop&&!r.review&&!r.busy&&!r.memory&&r.text&&typeof q?.text==='string'&&!prywatne(q.text))p.tura(q.text,r.text,{lokalne:q.consent!==true})
        return r
      }
      // Koniec rozmowy na życzenie. W trybie LIVE i za zgodami jedno wywołanie Haiku streszcza rozmowę; każdy wpis musi mieć dosłowny cytat z wypowiedzi rozmówcy.
      async function zamknij(){
        const s=p.sesja(),zg=p.zgody()
        if(!s.wymian)return {epizod:false}
        let epizod=null,dodane=0,koszt=0
        if(refleksjaModelu&&engine.live&&zgodaNaModel&&zg.trwala&&s.wymian>=3){
          const moje=s.tury.filter(t=>t.kto==='ty').map(t=>t.tekst),zapis=s.tury.map(t=>(t.kto==='ty'?'Rozmówca: ':'Wiesław: ')+t.tekst).join('\n')
          const body={model:engine.model,system:REFLEKSJA,max_tokens:500,messages:[{role:'user',content:zapis.slice(0,12000)}]}
          const rezerwa=usd(engine.model,Buffer.byteLength(JSON.stringify(body))+1024,body.max_tokens)
          if(ledger.used()+rezerwa<=ledger.cap&&ledger.all()+rezerwa<=ledger.total&&(!engine.left||engine.left()>0)){
            ledger.book(rezerwa)
            try{
              const o=await engine.ask(body,AbortSignal.timeout(20000))
              ledger.book(o.cost-rezerwa);koszt=o.cost
              const j=JSON.parse(String(o.text).slice(String(o.text).indexOf('{'),String(o.text).lastIndexOf('}')+1)),wszystko=plask(moje.join(' \n '))
              // Spóźniony wynik nie nadpisuje nowszego stanu: zgoda mogła zostać cofnięta, a rozmowa usunięta w trakcie wywołania.
              if(p.zgody().trwala&&p.sesja().id===s.id){
                for(const w of Array.isArray(j.wpisy)?j.wpisy.slice(0,6):[])if(typeof w?.cytat==='string'&&w.cytat.length>=8&&wszystko.includes(plask(w.cytat))&&p.zapisz({rodzaj:w.rodzaj,tresc:w.tresc,zrodlo:'model',cytat:w.cytat}).ok)dodane++
                // Streszczenie z modelu przechodzi, gdy każda nazwa własna i liczba z niego padła w słowach rozmówcy, a z pozostałych słów co najmniej połowa.
                if(typeof j.epizod==='string'&&j.epizod.length>10){
                  const nazwy=[...(j.epizod.replace(/^[^\p{L}]*\p{L}+/u,'').match(/\p{Lu}[\p{L}-]{2,}/gu)??[]),...(j.epizod.match(/\d+/g)??[])],sl=rdzenie(j.epizod)
                  if(nazwy.every(x=>wszystko.includes(plask(x).slice(0,Math.max(4,x.length-2))))&&sl.filter(x=>wszystko.includes(x)).length>=sl.length*.5)epizod=j.epizod.slice(0,400)
                }
              }
            }catch(e){if(e?.lokalny===true)ledger.book(-rezerwa)}
          }
        }
        if(p.sesja().id===s.id)p.zamknijSesje(epizod)
        return {epizod:true,zModelu:Boolean(epizod),dodane,kosztUSD:koszt}
      }
      // Cofnięcie zgody przyciskiem albo słowem: bieżąca rozmowa znika, a wspomnienia i dane sportowe przestają iść do modelu.
      // Zapisane wspomnienia zostają u właściciela; ponowne włączenie przekazywania tylko na ekranie pamięci.
      function cofnietoZgode(){p.ustawZgode('kontekst',false);p.ustawZgode('sport',false);p.zapomnijRozmowe();doWyboru=null;zgodaNaModel=false}
      return {pamiec:p,przed,odpowiedz,opisz,zamknij,cofnietoZgode,tryby:()=>[...tryby],zapomnijRozmowe:()=>p.zapomnijRozmowe(),przerwano:()=>p.oznaczPrzerwana(),sport:()=>sportZOne(tool)}
    }
    return {otworz}
  }
}
