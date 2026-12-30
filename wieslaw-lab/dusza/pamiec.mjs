// Pamięć Wiesława. Pięć warstw: bieżąca rozmowa, epizody, fakty i upodobania rozmówcy, żarty i otwarte sprawy; pamięć sportowa nie jest
// tu kopiowana, tylko czytana na żywo z One. Każdy wpis ma właściciela, źródło, datę, termin ważności i da się go poprawić albo usunąć.
// Bez zgody na pamięć trwałą nic nie trafia na dysk: wpisy żyją w pamięci procesu do końca rozmowy. Zdrowie nie jest zapisywane nigdy.
// Sprawy wrażliwe nie zapisują się same; polecone wprost czekają na potwierdzenie na ekranie i do tego czasu nie idą do modelu.
import {randomUUID} from 'node:crypto'
import {plask,slowa,pasuje,maSlowo,podobienstwo,kiedy,data,godzina,dniMiedzy,zaIleDni,ileDniTemu} from './tekst.mjs'

const DOBA=864e5
export const RODZAJE=Object.freeze({fakt:'O Tobie',zainteresowanie:'Czym się interesujesz',preferencja:'Co wolisz',watek:'Otwarte sprawy',zart:'Nasze żarty i określenia',epizod:'Nasze rozmowy'})
// Dni ważności. null: do odwołania. Wpis wywnioskowany z rozmowy (nie polecony wprost) żyje krócej, chyba że go potwierdzisz.
export const RETENCJA=Object.freeze({fakt:null,zainteresowanie:null,preferencja:null,zart:365,watek:60,epizod:180,wywnioskowane:90,rozmowa:7,koszMinut:10,ciszaMinut:30})
export const KONFIGURACJE=Object.freeze({
  krotka:{pary:6,znakowTury:500,wspomnien:3,epizodow:1,watkow:1,zartow:0,kart:4},
  // kart: ile faktów i upodobań naraz. Przy małej pamięci idą wszystkie, bo parafrazę („jednoślad” o rowerze) rozpozna model, nie dopasowanie słów.
  dluga:{pary:12,znakowTury:900,wspomnien:12,epizodow:3,watkow:4,zartow:6,kart:40}
})
const ZDROWIE=/\bchor|objaw|\bbol[ia]|\bbol\b|zdrow|lekar|goraczk|kontuz|duszn|mdle|klatce|zawal|depres|samoboj|\blek(i|ow|u|iem)?\b|tablet|\bciaz|ciezarn|terapi|diagnoz|operacj|szpital|uraz|alergi|astm|cukrzyc|cisnieni|\bwaz[ey]\b|\bkg\b|kilogram|schud|przytyl|\bdiet|psychiatr|psycholog/
const WRAZLIWE=/zarabiam|zarobk|pensj|wyplat|kredyt|\bdlug|pozyczk|oszczednosc|bankow|\braty?\b|\brat[ey]\b|podatk|komornik|bankrut|\bpremi|podwyzk|glosuj|glosowal|\bparti|polity|wybor(y|ach|ow)\b|prawic|lewic|\brzad|kosciol|kosciel|modl[ei]|religi|ateist|katoli|buddy|islam|muzulm|protestan|prawoslaw|judaizm|zydowsk|swiadk\w+ jehowy|medytuj|\bmsz[ayeę]|wierzac|\bbog[au]?\b|orientacj|\bgej|lesbij|\bseks|rozwod|rozwi[oe]d|rozsta[ln]|\bsad(u|zie)?\b|wyrok|policj|mandat|areszt|alkohol|narkotyk|hazard|\badres|\bulic[ay]|numer telefonu|moj numer to|pesel|\bhasl|\bpin\b|numer konta/
export const oZdrowiu=t=>ZDROWIE.test(plask(t))
export const wrazliwe=t=>WRAZLIWE.test(plask(t))

const PYTANIE=/\?|^(czy|co|jak|kiedy|gdzie|dlaczego|czemu|ile|kto|ktor\w+|pamietasz|wiesz|powiedz|opowiedz|przypomnij|zgadnij)\b/
const UPODOBANIE=/\b(nie )?(lubie|uwielbiam|kocham|wole|znosze|cierpie|nienawidze|przepadam|kreci mnie|jara mnie)\b|\bjestem fan(em|ka)\b|\bmo(j|ja|je) ulubion|\bulubion\w+ (to|jest)\b|\bslucham\b|\bzasluchuj|\bczytam\b|\bogladam\b|\bpije\b|\bjadam\b|\bgram (w|na)\b|\bzbieram\b|\bkibicuje\b|\bnajbardziej (lubie|cenie)|\binteresuje sie\b|\bpasjonuj\w+ (sie|mnie)\b|\bbiegam\b|\btrenuje\b|\bjezdze (na|w)\b/
// Upodobanie dzieli się na dwie osobne warstwy (RC XXII): zainteresowanie to temat, który kogoś zajmuje (jazz, kino, szachy),
// preferencja to wybór albo niechęć (woli herbatę, nie znosi poranków). Film nie wypiera jazzu, bo żadna warstwa nie ma jednego miejsca.
const WYBOR=/\bwole\b|\bnie (lubie|znosze|cierpie|przepadam)\b|\bnienawidze\b|\bpije\b|\bjadam\b|\bjem\b|\bnajchetniej\b|\bnajbardziej\b|\bulubion/
const upodobanie=k=>WYBOR.test(k)?'preferencja':'zainteresowanie'
const FAKT=/\bmam (psa|kota|suczke|kotke|syna|corke|brata|siostre|zone|meza|dwoje|troje|dzieci|rower|samochod|dzialke|ogrod)\b|\bmo(j|ja|je|i) (pies|kot|suczka|kotka|syn|corka|zona|maz|brat|siostra|szef|szefowa|kolega|kolezanka|przyjaci\w+|sasiad\w*|tata|mama|dziadek|babcia|chlopak|dziewczyna|narzeczon\w+)\b|\bpracuje (jako|w|nad|przy|dla)\b|\bucze sie\b|\bstudiuje\b|\bmieszkam\b|\bjestem (z zawodu|programist|nauczyciel|inzynier|grafik|ksiegow|kierowc|kucharz|architekt)|\b(nazywa sie|ma na imie|wabi sie)\b|\bpochodze z\b|\burodzil\w+ sie w\b|\bprzeprowadzil\w+ sie\b|\bkupil\w+ (sobie )?\b|\bdostal\w+ (nowa|nowy|nowe)\b|\bzaczal\w+ (sie uczyc|grac|chodzic)\b/
const ZAPOWIEDZ=/\b(ide|jade|lece|wybieram sie|bede|mam|planuje|zamierzam|czeka mnie|startuje|zaczynam|gram|wystepuje|jedziemy|idziemy|lecimy|wyjezdzam|wracam|spotykam sie|umowil\w+ sie|zapisal\w+ sie|kupil\w+ bilet)\b/
const SPRAWA=/\b(zastanawiam sie|nie wiem,? czy|waham sie|musze (jeszcze|w koncu)|nie moge sie zdecydowac|wrocimy do tego|pogadamy o tym|dam znac|opowiem ci)\b/
const ZART=/\b(nazywajmy|nazwijmy|nazywam to|mowmy na|od dzis(iaj)? (to|na|mowimy|nazywam|bedzie)|umowmy sie,? ze|niech to bedzie nasz|nasz\w* (zart|haslo|okreslenie|kryptonim|kod)|ochrzcil\w+|przezwisk|ksywk)\b/
const SPROSTOWANIE=/\b(jednak|pomylil\w* sie|pomylka|sprostowanie|poprawka|nieaktualne|zmienil\w* zdanie|odwoluje|cofam to|juz nie\b|nie tak|zle powiedzial\w*|przejezyczyl\w*)\b/

// Ogólniejsze znaki, że ktoś mówi o sobie: zwyczaj, własna przeszłość, coś swojego. Takie zdania zapisują się jako słabsze wpisy na 90 dni.
const ZWYCZAJ=/\b(po pracy|przed praca|codziennie|co (tydzien|rano|wieczor|niedziele|sobote|weekend)|zwykle|zazwyczaj|zawsze|czesto|w wolnym czasie|od lat|od dawna|od dziecka|od niedawna|ostatnio|kiedys|na co dzien|w weekendy|wieczorami|rankami)\b/
const O_SOBIE=/\b(moj|moja|moje|moi|mojego|mojej|moim|moich|mam|mamy|u mnie|u nas)\b|\b(?!mowil|powiedzial|pytal|myslal|chcial|slyszal|widzial|zapomnial|pomylil|mial)\w{3,}(lem|lam)\b/
// Czasownik w pierwszej osobie („piekę”, „jadę”): słowo na -ę, które nie jest dniem tygodnia ani rzeczownikiem po przyimku.
const robieCos=z=>{const w=z.toLowerCase().split(/[^a-ząćęłńóśźż]+/);return w.some((x,i)=>/ę$/.test(x)&&x!=='się'&&x.length>3&&!/^(sobotę|niedzielę|środę|godzinę|chwilę|minutę|kawę|herbatę|pracę|szkołę)$/.test(x)&&!/^(w|we|na|o|za|przez|po|pod|nad|tę|moją|swoją|jedną|całą)$/.test(w[i-1]??''))}
// Nazwy własne w zdaniu: wyrazy wielką literą poza pierwszym słowem.
const nazwy=t=>(String(t).replace(/^[^\p{L}]*\p{L}+/u,'').match(/\p{Lu}[\p{L}\d-]+(?: \p{Lu}[\p{L}\d-]+)*/gu)??[]).slice(-1)
const zdania=t=>String(t).split(/(?<=[.!?…])\s+|\n+/).map(s=>s.trim()).filter(Boolean)
const skrot=(t,n=90)=>t.length>n?t.slice(0,n-1).trimEnd()+'…':t

// Co z wypowiedzi warto zapamiętać bez polecenia. Reguły są celowo ostrożne: wolą nie zapisać, niż zapisać coś, czego nie powiedziano.
export function wyciagnij(tekst,teraz){
  const w=[]
  for(const z of zdania(tekst)){
    const k=plask(z)
    if(z.length<12||z.length>300||PYTANIE.test(k)||slowa(z).length<2)continue
    const dni=zaIleDni(k,teraz)
    if(ZART.test(k))w.push({rodzaj:'zart',tresc:z})
    else if(dni!==null&&(ZAPOWIEDZ.test(k)||robieCos(z)||/\b(?!program|kilogram|telegram|instagram)\w{3,}am\b|\b\w{2,}uje\b/.test(k)))w.push({rodzaj:'watek',tresc:z,powrot:teraz+(dni+1)*DOBA})
    else if(UPODOBANIE.test(k))w.push({rodzaj:upodobanie(k),tresc:z})
    else if(FAKT.test(k))w.push({rodzaj:'fakt',tresc:z})
    else if(SPRAWA.test(k))w.push({rodzaj:'watek',tresc:z})
    else if(ZWYCZAJ.test(k)&&(O_SOBIE.test(k)||robieCos(z)||/\w{4,}(am|em|uje|ie)\b/.test(k))||O_SOBIE.test(k)&&slowa(z).length>=3)w.push({rodzaj:'fakt',tresc:z})
  }
  return w
}
export const toSprostowanie=t=>SPROSTOWANIE.test(plask(t))&&!PYTANIE.test(plask(t))
const rodzajPolecenia=(t,teraz)=>{const k=plask(t);return ZART.test(k)?'zart':zaIleDni(k,teraz)!==null&&ZAPOWIEDZ.test(k)?'watek':UPODOBANIE.test(k)?upodobanie(k):'fakt'}

// Polecenia pamięci wypowiadane zwykłym zdaniem. Zwraca {co, tresc} albo null.
export function polecenie(tekst){
  const k=plask(tekst).trim(),o=String(tekst).trim()
  let m
  if(/^(wiechu|wieslaw\w*)[, ]+/.test(k))return polecenie(o.replace(/^\S+[, ]+/,''))
  if(/\b(zgadzam sie na (zapamietywanie|pamiec)|wlacz (trwala )?pamiec|mozesz (mnie |to |wszystko )?zapamietywac)\b/.test(k))return {co:'zgoda',tresc:true}
  if(/\b(cofam zgode|wylacz (trwala )?pamiec|nie zapamietuj (juz )?(niczego|nic))\b/.test(k))return {co:'zgoda',tresc:false}
  if(/^(zapomnij|usun|skasuj|wykasuj|wymaz|wyczysc)\w* (o )?(wszystk\w+|cala pamiec|pamiec|notatki|notatke|wszystko,? co (o mnie )?(wiesz|pamietasz))[.! ]*$/.test(k))return {co:'zapomnij-wszystko'}
  if((m=k.match(/^(?:to |a |i |prosze[, ]+)*(?:zapomnij|wykresl|wymaz|skasuj|usun|wyrzuc z pamieci|nie pamietaj|nie zapamietuj)(?: prosze)?(?: juz)?(?: sobie)?[,: ]+(?:to[,: ]+)?(?:co (?:wiesz|pamietasz|mowil\w+) )?(?:o tym[,: ]+)?(?:ze |o |ta |te |ten |to |tego |tej |tym |tych )*(.{2,})$/)))return {co:'zapomnij',tresc:o.slice(o.length-m[1].length).split(/[,;.!]|\s+(?=bo|bo\b|juz|już)\s/)[0].replace(/^((tego|tej|tym|tych|ta|te|ten|to|o|ze|że|co|wiesz|pamiętasz|pamietasz)\s+)+/i,'').trim()}
  if((m=k.match(/^(?:popraw|sprostowanie|poprawka|skoryguj|zmien w pamieci)[,: ]+(?:to[,: ]+)?(?:ze |na )?(.{3,})$/)))return {co:'popraw',tresc:o.slice(o.length-m[1].length)}
  if((m=k.match(/^(?:to |a |i |ej[, ]+|prosze[, ]+)*(?:zapamietaj|zapisz|zanotuj|zakoduj|pamietaj|miej na uwadze|wez pod uwage|odnotuj)(?: sobie)?(?:[, ]+prosze)?(?: na stale| na przyszlosc)?[,: ]+(?:to[,: ]+)?(?:ze |iz )?(.{3,})$/)))return {co:'zapamietaj',tresc:o.slice(o.length-m[1].length)}
  if(/\b(co|czego) (ty |wlasciwie |juz |w ogole |tak naprawde )*(o mnie (ty )?(wlasciwie )?(pamietasz|wiesz|zapamietal\w+|masz zapisane)|(pamietasz|wiesz|zapamietal\w+|masz zapisane|masz w pamieci) o mnie)\b/.test(k)||/^(co|czego) (ty |wlasciwie |juz )*(pamietasz|wiesz|zapamietal\w+|masz zapisane|masz w pamieci)[?. ]*$/.test(k)||/^(pokaz|przeczytaj|wymien)( mi)? (swoja |moja )?(pamiec|co pamietasz|co o mnie wiesz|notatki)/.test(k))return {co:'pokaz',tresc:''}
  if((m=k.match(/\bco (?:ty |wlasciwie |juz )*(?:pamietasz|wiesz|masz zapisane) (?:o|na temat) ([^,?.]{2,})/)))return {co:'pokaz',tresc:m[1].replace(/^(moim|mojej|moich|moja|moje|moj)\s+/,'')}
  return null
}

export function pamiecDuszy({db,now=Date.now,konfiguracja='dluga'}){
  db.exec('CREATE TABLE IF NOT EXISTS dusza_wpisy(id TEXT PRIMARY KEY,konto TEXT NOT NULL,d TEXT NOT NULL);CREATE TABLE IF NOT EXISTS dusza_konta(konto TEXT PRIMARY KEY,d TEXT NOT NULL)')
  const konta=new Map()
  function dla(konto){
    if(typeof konto!=='string'||!konto)throw Error('Brak konta')
    if(konta.has(konto))return konta.get(konto)
    const cfg=KONFIGURACJE[konfiguracja]??KONFIGURACJE.dluga
    // Wczytanie dotyczy wyłącznie wierszy tego konta. Żadna metoda poniżej nie przyjmuje cudzego konta.
    const stan=JSON.parse(db.prepare('SELECT d FROM dusza_konta WHERE konto=?').get(konto)?.d??'null')??{zgody:{trwala:false,kontekst:false,sport:false},sesja:null}
    const wpisy=db.prepare('SELECT d FROM dusza_wpisy WHERE konto=?').all(konto).map(r=>JSON.parse(r.d))
    for(const w of wpisy)w.s=slowa(w.tresc)
    let sesja=stan.sesja??{id:randomUUID(),od:0,ostatnio:0,tury:[],streszczenie:''},licznikTur=0
    const utrwalKonto=()=>db.prepare('INSERT OR REPLACE INTO dusza_konta VALUES(?,?)').run(konto,JSON.stringify({zgody:stan.zgody,odwolane:stan.odwolane??[],sesja:stan.zgody.trwala?sesja:null}))
    const utrwal=w=>{if(w.trwaly){const {s,...d}=w;db.prepare('INSERT OR REPLACE INTO dusza_wpisy VALUES(?,?,?)').run(w.id,konto,JSON.stringify(d))}}
    const wyrzuc=w=>{const i=wpisy.indexOf(w);if(i>=0)wpisy.splice(i,1);db.prepare('DELETE FROM dusza_wpisy WHERE id=? AND konto=?').run(w.id,konto)}
    function sprzataj(){
      const t=now()
      for(const w of [...wpisy])if(w.wygasa&&w.wygasa<=t||w.stan==='kosz'&&w.koszDo<=t)wyrzuc(w)
    }
    const cofniete=z=>{const s=slowa(z),t=now();return (stan.odwolane??[]).some(o=>o.do>t&&maSlowo(s,o.s))}
    const aktywne=(rodzaje=null)=>wpisy.filter(w=>w.stan==='aktywne'&&(!rodzaje||rodzaje.includes(w.rodzaj)))
    const doApi=w=>!w.lokalne
    // Waga słowa: rzadkie słowo mówi więcej niż częste. Liczona na wpisach tego konta.
    function wagi(){
      const N=wpisy.length,pamiec=new Map()
      return s=>{
        if(!pamiec.has(s))pamiec.set(s,Math.log(1+(N+1)/(1+wpisy.filter(w=>maSlowo(w.s,s)).length)))
        return pamiec.get(s)
      }
    }
    function znajdz(tekst,{rodzaje=null,stany=['aktywne']}={}){
      const q=[...new Set(slowa(tekst))],waga=wagi()
      if(!q.length)return []
      const razem=q.reduce((a,s)=>a+waga(s),0)
      return wpisy.filter(w=>stany.includes(w.stan)&&(!rodzaje||rodzaje.includes(w.rodzaj))).map(w=>{
        const trafione=q.filter(s=>maSlowo(w.s,s)),wynik=trafione.reduce((a,s)=>a+waga(s),0)
        return {wpis:w,wynik,pokrycie:wynik/razem,trafione}
      }).filter(x=>x.wynik>0).sort((a,b)=>b.wynik-a.wynik||b.wpis.zmiana-a.wpis.zmiana)
    }
    function nowy({rodzaj,tresc,zrodlo,cytat=null,powrot=null,jawne,stan:st='aktywne',lokalne=false}){
      const t=now(),dni=jawne?RETENCJA[rodzaj]:Math.min(RETENCJA[rodzaj]??Infinity,RETENCJA.wywnioskowane)
      const w={id:randomUUID(),rodzaj,tresc,zrodlo,cytat:cytat?skrot(cytat,200):null,od:t,zmiana:t,wygasa:Number.isFinite(dni)&&dni!==null?t+dni*DOBA:null,stan:st,powrot,uzycia:0,uzyto:null,jawne:Boolean(jawne),lokalne:Boolean(lokalne),trwaly:stan.zgody.trwala,s:slowa(tresc)}
      wpisy.push(w);utrwal(w)
      return w
    }
    // Zapis jednego wspomnienia. jawne: rozmówca polecił to wprost. Zwraca {ok, wpis} albo {powod}.
    // lokalne: powiedziane, gdy nie było zgody na przekazywanie tekstu do modelu. Taki wpis służy odpowiedziom lokalnym i nie idzie do API,
    // dopóki rozmówca nie powtórzy tego za zgodą albo nie odblokuje wpisu na ekranie pamięci. Nic nie jest wysyłane wstecz.
    function zapisz({rodzaj,tresc,zrodlo='rozmowa',cytat=null,powrot=null},{jawne=false,lokalne=false}={}){
      tresc=String(tresc??'').trim().replace(/\s+/g,' ').slice(0,300)
      if(!Object.hasOwn(RODZAJE,rodzaj)||tresc.length<3)return {powod:'pusty'}
      if(oZdrowiu(tresc))return {powod:'zdrowie'}
      const czuly=wrazliwe(tresc)
      if(czuly&&!jawne)return {powod:'wrazliwe'}
      if(!jawne&&!stan.zgody.trwala)return {powod:'brak-zgody'}
      if(!jawne&&cofniete(tresc))return {powod:'odwolane'}
      sprzataj()
      const s=slowa(tresc),blizniak=wpisy.find(w=>w.rodzaj===rodzaj&&w.stan!=='kosz'&&podobienstwo(w.s,s)>=.6)
      if(blizniak){
        // To samo po raz drugi odświeża wpis. Zmiana treści (choćby samo „nie”) zastępuje starszą wersję.
        if(plask(blizniak.tresc)!==plask(tresc)){blizniak.tresc=tresc;blizniak.s=s;blizniak.cytat=cytat?skrot(cytat,200):blizniak.cytat}
        blizniak.zmiana=now();blizniak.jawne||=jawne;if(!lokalne)blizniak.lokalne=false
        if(jawne&&blizniak.wygasa&&RETENCJA[rodzaj]===null)blizniak.wygasa=null
        utrwal(blizniak)
        return {ok:true,wpis:blizniak,odswiezony:true}
      }
      return {ok:true,wpis:nowy({rodzaj,tresc,zrodlo,cytat,powrot,jawne,lokalne,stan:czuly?'czeka':'aktywne'}),czeka:czuly}
    }
    // Usunięcie śladów po wpisie z epizodów i z zapisu rozmowy: po poprawce albo zapomnieniu stara wartość nie może wrócić bokiem.
    function zatrzyjSlady(stare){
      if(!stare.length)return
      const trafia=z=>{const s=slowa(z);return stare.some(x=>maSlowo(s,x))}
      for(const e of wpisy.filter(w=>w.rodzaj==='epizod')){
        const zostaje=e.tresc.split(' | ').filter(z=>!trafia(z))
        if(zostaje.join(' | ')===e.tresc)continue
        if(!zostaje.length){wyrzuc(e);continue}
        e.tresc=zostaje.join(' | ');e.s=slowa(e.tresc);e.zmiana=now();utrwal(e)
      }
      for(let i=sesja.tury.length-2;i>=0;i-=2)if(trafia(sesja.tury[i].tekst))sesja.tury.splice(i,2)
      if(trafia(sesja.streszczenie))sesja.streszczenie=''
      utrwalKonto()
    }
    const rzadkie=(lista,poza=[])=>{const waga=wagi(),prog=Math.log(1+(wpisy.length+1)/4);return lista.filter(s=>!maSlowo(poza,s)&&waga(s)>=prog)}
    function popraw(id,tresc){
      const w=wpisy.find(x=>x.id===id&&x.stan!=='kosz')
      tresc=String(tresc??'').trim().replace(/\s+/g,' ').slice(0,300)
      if(!w||tresc.length<3)return {powod:'brak'}
      if(oZdrowiu(tresc))return {powod:'zdrowie'}
      const bylo=w.tresc,stare=rzadkie(w.s,slowa(tresc))
      w.tresc=tresc;w.s=slowa(tresc);w.zmiana=now();w.poprawiono=now();w.jawne=true;w.cytat=null;w.stan=wrazliwe(tresc)?'czeka':'aktywne'
      if(RETENCJA[w.rodzaj]===null)w.wygasa=null
      utrwal(w);zatrzyjSlady(stare)
      return {ok:true,wpis:w,bylo}
    }
    // Sprostowanie zdaniem: szuka wpisu, którego dotyczy, i zastępuje go. Zwraca {ok, wpis, bylo} albo null, gdy nie ma czego poprawiać.
    function sprostuj(tekst){
      let t=String(tekst).trim()
      for(let i=0;i<3;i++)t=t.replace(/^(a |no |ej,? |wiesz co,? |sluchaj,? |słuchaj,? )?(jednak|sprostowanie|poprawka|popraw|pomyli[łl]\w* si[ęe]|zmieni[łl]\w* zdanie|[źz]le powiedzia[łl]\w*|przej[ęe]zyczy[łl]\w* si[ęe])[,:.! ]*/i,'')
      const kandydaci=znajdz(t,{rodzaje:['fakt','zainteresowanie','preferencja','watek','zart']}).filter(x=>x.trafione.length>=1)
      // „nie do Lizbony”, „a nie w Gdyni”, „nieaktualne z tym espresso”: wartość wprost odwołana. To najmocniejsza wskazówka, którego wpisu dotyczy poprawka.
      const odwolane=[...plask(t).matchAll(/(?:\b(?:a |ale |i |juz )?nie (?:do |w |we |na |z |ze |o |od )?|\bzamiast |\bnieaktualne z (?:tym |ta |tymi |tej )?)([a-z0-9 ]{3,40})/g)].flatMap(x=>slowa(x[1]).slice(0,2)).filter(x=>wpisy.some(w=>w.stan!=='kosz'&&w.rodzaj!=='epizod'&&maSlowo(w.s,x)))
      const cel=odwolane.length?kandydaci.find(x=>odwolane.some(o=>maSlowo(x.wpis.s,o)))??kandydaci[0]:kandydaci[0]
      if(!cel||cel.pokrycie<.2&&cel.trafione.length<2&&!odwolane.some(o=>maSlowo(cel.wpis.s,o))){
        // Poprawka, która podaje tylko nową wartość („chodziło mi o Poznań”). Jeśli w tej rozmowie padła jedna rzecz z nazwą własną, podmieniam w niej nazwę.
        // Jeśli kilka, nie zgaduję: zwracam kandydatów i umysł dopytuje (RC XXII: korekta jednego faktu nie rusza pozostałych).
        const wartosc=nazwy(t)
        if(!wartosc.length)return null
        const swieze=wpisy.filter(w=>w.stan==='aktywne'&&w.rodzaj!=='epizod'&&w.zmiana>=(sesja.od||now())-60000&&nazwy(w.tresc).length)
        if(!swieze.length)return null
        if(swieze.length>1)return {niejasne:true,wartosc:wartosc.join(' '),kandydaci:swieze.map(w=>({id:w.id,tresc:w.tresc}))}
        return podmien(swieze[0].id,wartosc.join(' '))
      }
      const stare=rzadkie(cel.wpis.s,[])
      // Z nowej treści wypada fragment „nie X” ze starą wartością, żeby pamięć nie nosiła obu naraz.
      const czysty=t.split(/(?<=[,;])\s*|\s+(?=a nie\b|ale nie\b|tylko\b|lecz\b)/).filter(cz=>!(/^(a |ale )?nie\b/i.test(plask(cz).trim())&&slowa(cz).some(x=>maSlowo(stare,x)))&&!/nieaktualne|zmiana planow/.test(plask(cz))).join(' ').replace(/^((aha|no|ej|sluchaj|słuchaj|wiesz co|to|już|juz)[, ]+)+/i,'').replace(/^(tylko|lecz|ale)\s+/i,'').replace(/\s+,/g,',').trim()
      const nowa=(czysty.length>=3?czysty:t).replace(/[,;: ]+$/,'')
      const wynik=popraw(cel.wpis.id,nowa.charAt(0).toUpperCase()+nowa.slice(1))
      if(wynik.ok&&odwolane.length){
        // Odwołana wartość jest pamiętana przez 30 dni tylko po to, żeby nie wróciła z następnym zdaniem („Gdynię odwołali”) ani ze streszczeniem.
        stan.odwolane=[...(stan.odwolane??[]).filter(o=>o.do>now()),...odwolane.filter(x=>!maSlowo(wynik.wpis.s,x)).map(s=>({s,do:now()+30*DOBA}))].slice(-40)
        doKosza(wpisy.filter(w=>w!==cel.wpis&&w.rodzaj!=='epizod'&&w.stan!=='kosz'&&odwolane.some(x=>maSlowo(w.s,x))))
        zatrzyjSlady(odwolane.filter(x=>!maSlowo(cel.wpis.s,x)))
      }
      return wynik
    }
    // Podmiana samej nazwy własnej w jednym wpisie. Reszta zdania i pozostałe wpisy zostają.
    function podmien(id,wartosc){
      const w=wpisy.find(x=>x.id===id&&x.stan==='aktywne'),stara=w&&nazwy(w.tresc)
      if(!w||!stara.length)return {powod:'brak'}
      return popraw(id,w.tresc.replace(stara.join(' '),wartosc))
    }
    function doKosza(lista){
      const t=now()
      for(const w of lista){w.stan='kosz';w.koszDo=t+RETENCJA.koszMinut*60000;utrwal(w)}
      zatrzyjSlady(rzadkie([...new Set(lista.flatMap(w=>w.s))]))
    }
    // Zapomnienie zdaniem: wszystko, co wyraźnie dotyczy podanego tematu. Trafia do kosza na kilka minut, żeby pomyłkę dyktowania dało się cofnąć.
    function zapomnij(tekst){
      const q=slowa(tekst),trafione=znajdz(tekst,{stany:['aktywne','czeka']}).filter(x=>x.wpis.rodzaj!=='epizod'&&(x.pokrycie>=.5||x.trafione.some(s=>rzadkie([s]).length)))
      const lista=trafione.map(x=>x.wpis)
      doKosza(lista)
      zatrzyjSlady(q)
      return lista
    }
    function usun(id){const w=wpisy.find(x=>x.id===id);if(!w)return false;if(w.stan==='kosz'){wyrzuc(w);return true}doKosza([w]);return true}
    function przywroc(id){const w=wpisy.find(x=>x.id===id&&x.stan==='kosz');if(!w)return false;w.stan='aktywne';delete w.koszDo;utrwal(w);return true}
    function potwierdz(id){const w=wpisy.find(x=>x.id===id&&x.stan!=='kosz');if(!w)return false;w.stan='aktywne';w.jawne=true;if(RETENCJA[w.rodzaj]===null)w.wygasa=null;utrwal(w);return true}
    // Wszystko do kosza: odwracalne przez dziesięć minut, więc wolno to zrobić także słowem. Trwałe usunięcie od razu zostaje pod przyciskiem.
    function wszystkoDoKosza(){const l=wpisy.filter(w=>w.stan!=='kosz');doKosza(l);sesja={id:randomUUID(),od:0,ostatnio:0,tury:[],streszczenie:''};utrwalKonto();return l.length}
    function usunWszystko(){for(const w of [...wpisy])wyrzuc(w);sesja={id:randomUUID(),od:0,ostatnio:0,tury:[],streszczenie:''};utrwalKonto()}
    function ustawZgode(nazwa,wartosc){
      if(!Object.hasOwn(stan.zgody,nazwa))return false
      stan.zgody[nazwa]=wartosc===true
      if(nazwa==='trwala'){
        // Włączenie: to, co polecono zapamiętać w tej rozmowie, staje się trwałe. Wyłączenie: nic nie zostaje na dysku, wpisy idą do kosza.
        if(stan.zgody.trwala)for(const w of wpisy){w.trwaly=true;utrwal(w)}
        else{doKosza(wpisy.filter(w=>w.stan!=='kosz'));for(const w of wpisy){w.trwaly=false;db.prepare('DELETE FROM dusza_wpisy WHERE id=? AND konto=?').run(w.id,konto)}}
      }
      utrwalKonto()
      return true
    }
    // Koniec rozmowy: z wypowiedzi rozmówcy powstaje krótki epizod. Bez zgody na pamięć trwałą rozmowa po prostu znika.
    function zamknijSesje(epizod=null){
      const tury=sesja.tury,moje=tury.filter(t=>t.kto==='ty')
      if(stan.zgody.trwala&&moje.length>=1){
        const waga=wagi(),kandydaci=moje.flatMap(t=>zdania(t.tekst)).filter(z=>z.length>=15&&z.length<=220&&!PYTANIE.test(plask(z))&&!oZdrowiu(z)&&!wrazliwe(z)&&!polecenie(z)&&!SPROSTOWANIE.test(plask(z))&&!cofniete(z))
        const wybrane=kandydaci.map((z,i)=>({z,i,w:slowa(z).reduce((a,s)=>a+waga(s),0)})).sort((a,b)=>b.w-a.w).slice(0,4).sort((a,b)=>a.i-b.i).map(x=>skrot(x.z,160))
        const tresc=epizod&&!oZdrowiu(epizod)&&!wrazliwe(epizod)?epizod:wybrane.join(' | ')
        if(tresc){const w=nowy({rodzaj:'epizod',tresc:tresc.slice(0,500),zrodlo:epizod?'model':'podsumowanie',jawne:true,lokalne:moje.some(x=>x.lokalne)});w.od=w.zmiana=sesja.od||now();w.wygasa=w.od+RETENCJA.epizod*DOBA;utrwal(w)}
      }
      for(const w of wpisy.filter(x=>!x.trwaly))wyrzuc(w)
      sesja={id:randomUUID(),od:0,ostatnio:0,tury:[],streszczenie:''};licznikTur=0
      utrwalKonto()
    }
    const przerwa=()=>sesja.tury.length>0&&now()-sesja.ostatnio>RETENCJA.ciszaMinut*60000
    function tura(ty,wieslaw,{lokalne=false}={}){
      const t=now()
      if(!sesja.tury.length)sesja.od=t
      sesja.ostatnio=t
      sesja.tury.push({kto:'ty',tekst:String(ty).slice(0,900),czas:t,lokalne},{kto:'wieslaw',tekst:String(wieslaw).slice(0,900),czas:t,lokalne})
      // Starsze wymiany tej rozmowy skracają się do streszczenia z własnych słów rozmówcy.
      const max=cfg.pary*2
      if(sesja.tury.length>max){
        const stare=sesja.tury.splice(0,sesja.tury.length-max).filter(x=>x.kto==='ty'&&!x.lokalne).map(x=>skrot(x.tekst,110))
        sesja.streszczenie=(sesja.streszczenie?sesja.streszczenie+' ':'')+stare.join(' ')
        if(sesja.streszczenie.length>700)sesja.streszczenie='…'+sesja.streszczenie.slice(-700)
      }
      licznikTur++
      utrwalKonto()
    }
    const historia=()=>sesja.tury.filter(t=>!t.lokalne).map(t=>({role:t.kto==='ty'?'user':'assistant',content:t.tekst.slice(0,cfg.znakowTury)}))
    // Dobór wspomnień do jednej wypowiedzi. Do modelu idzie tylko to, co pasuje do tematu, plus odrobina stałego tła. Nigdy cała pamięć.
    function dobierz(tekst,{imie=konto,tryb='tekst',sport=null,pomin=[]}={}){
      sprzataj()
      const t=now(),k=plask(tekst),uzyte=[],wiersze=['Dziś: '+data(t)+', godzina '+godzina(t)+'. Rozmówca: '+imie+'. Tryb: '+(tryb==='glos'?'rozmowa głosem':'pisanie')+'.']
      const dodaj=(w,opis)=>{uzyte.push({id:w.id,rodzaj:w.rodzaj,zrodlo:w.zrodlo,skrot:skrot(w.tresc,70)});w.uzycia++;w.uzyto=t;utrwal(w);return '- ('+opis+') '+w.tresc}
      if(stan.zgody.kontekst){
        const wolne=w=>doApi(w)&&!pomin.includes(w.id)&&!uzyte.some(u=>u.id===w.id)
        // Trzy osobne sekcje: fakty, zainteresowania, wybory. Najpierw to, co pasuje do wypowiedzi, potem tło, razem najwyżej cfg.kart.
        const KARTY=['fakt','zainteresowanie','preferencja']
        const pasujace=znajdz(tekst,{rodzaje:KARTY}).filter(x=>wolne(x.wpis)).slice(0,cfg.wspomnien).map(x=>x.wpis)
        const tlo=aktywne(KARTY).filter(w=>wolne(w)&&!pasujace.includes(w)).sort((a,b)=>b.jawne-a.jawne||b.uzycia-a.uzycia||b.zmiana-a.zmiana).slice(0,Math.max(0,cfg.kart-pasujace.length))
        const oNim=[...pasujace,...tlo]
        for(const [rodzaj,naglowek] of [['fakt','Co wiesz o rozmówcy z jego własnych słów:'],['zainteresowanie','Czym się interesuje (jego słowa):'],['preferencja','Co woli, a czego nie lubi (jego słowa):']]){
          const l=oNim.filter(w=>w.rodzaj===rodzaj)
          if(l.length)wiersze.push(naglowek,...l.map(w=>dodaj(w,(w.poprawiono?'poprawione ':'powiedziane ')+kiedy(w.poprawiono??w.od,t))))
        }
        const poTerminie=aktywne(['watek']).filter(w=>wolne(w)&&w.powrot&&w.powrot<=t&&((w.przypomnienia??0)<2||w.sesjaPrzypomnienia===sesja.id))
        const wWatku=znajdz(tekst,{rodzaje:['watek']}).map(x=>x.wpis).filter(w=>wolne(w)&&!poTerminie.includes(w))
        // Reszta miejsca: najświeższe otwarte sprawy, także te przed terminem. Znajomy wie, że w sobotę jest koncert, zanim ktoś o to zapyta.
        const wTle=aktywne(['watek']).filter(w=>wolne(w)&&!poTerminie.includes(w)&&!wWatku.includes(w)).sort((a,b)=>b.zmiana-a.zmiana)
        const sprawy=[...poTerminie,...wWatku,...wTle].slice(0,cfg.watkow)
        if(sprawy.length)wiersze.push('Otwarte sprawy rozmówcy:',...sprawy.map(w=>{
          if(poTerminie.includes(w)&&w.sesjaPrzypomnienia!==sesja.id){w.przypomnienia=(w.przypomnienia??0)+1;w.sesjaPrzypomnienia=sesja.id}
          return dodaj(w,'powiedziane '+kiedy(w.od,t)+(w.powrot?w.powrot<=t?', termin już minął, możesz raz zapytać, jak poszło':', jeszcze przed terminem':''))
        }))
        if(cfg.zartow){
          let zarty=znajdz(tekst,{rodzaje:['zart']}).map(x=>x.wpis).filter(wolne).slice(0,cfg.zartow)
          if(!zarty.length&&licznikTur%4===0)zarty=aktywne(['zart']).filter(wolne).sort((a,b)=>(a.uzyto??0)-(b.uzyto??0)).slice(0,1)
          if(zarty.length)wiersze.push('Wasze żarty i umówione określenia (nie nadużywaj):',...zarty.map(w=>dodaj(w,'od '+kiedy(w.od,t))))
        }
        const zakres=ileDniTemu(k,t)
        let epizody=znajdz(tekst,{rodzaje:['epizod']}).map(x=>x.wpis).filter(doApi).slice(0,cfg.epizodow)
        if(zakres)epizody=[...new Set([...aktywne(['epizod']).filter(doApi).filter(w=>{const d=dniMiedzy(w.od,t);return d>=zakres[0]&&d<=zakres[1]}).sort((a,b)=>b.od-a.od).slice(0,2),...epizody])].slice(0,cfg.epizodow+1)
        // Na początku rozmowy przydaje się ostatnie spotkanie, nawet gdy pierwsze zdanie to samo „cześć”.
        if(!sesja.tury.length){const ostatni=aktywne(['epizod']).filter(doApi).sort((a,b)=>b.od-a.od)[0];if(ostatni&&!epizody.includes(ostatni))epizody.push(ostatni)}
        if(epizody.length)wiersze.push('Z wcześniejszych rozmów (słowa rozmówcy):',...epizody.map(w=>dodaj(w,kiedy(w.od,t))))
      }
      if(sesja.streszczenie)wiersze.push('Wcześniej w tej rozmowie rozmówca mówił: '+sesja.streszczenie)
      if(sport&&stan.zgody.sport)wiersze.push('Dane z One (jedyne źródło liczb sportowych, podawaj je bez zmian):',...sport.map(x=>'- '+x))
      return {tekst:'<kontekst>\n'+wiersze.join('\n')+'\n</kontekst>',uzyte,wspomnien:uzyte.length}
    }
    function wykaz(){
      sprzataj()
      const t=now(),opis=w=>({id:w.id,rodzaj:w.rodzaj,tresc:w.tresc,stan:w.stan,od:w.od,zmiana:w.zmiana,kiedy:kiedy(w.od,t),zrodlo:w.zrodlo,jawne:w.jawne,lokalne:Boolean(w.lokalne),cytat:w.cytat,trwaly:w.trwaly,uzycia:w.uzycia,
        wazne:!w.trwaly?'do końca tej rozmowy':w.wygasa?'do '+data(w.wygasa):'do odwołania',koszDo:w.koszDo??null,poprawiono:w.poprawiono??null})
      return {konto,zgody:{...stan.zgody},rodzaje:RODZAJE,retencja:RETENCJA,
        wpisy:wpisy.filter(w=>w.stan!=='kosz').sort((a,b)=>b.zmiana-a.zmiana).map(opis),kosz:wpisy.filter(w=>w.stan==='kosz').map(opis),
        rozmowa:{wymian:sesja.tury.length/2,od:sesja.od||null,streszczenie:sesja.streszczenie,naDysku:stan.zgody.trwala}}
    }
    // Przerwana odpowiedź nie liczy się jako usłyszana w całości (RC XXI).
    function oznaczPrzerwana(){const o=sesja.tury.at(-1);if(o?.kto==='wieslaw'&&now()-o.czas<120000&&!o.przerwana){o.przerwana=true;o.tekst+=' [rozmówca przerwał tę odpowiedź i mógł nie usłyszeć całości]';utrwalKonto()}}
    const udostepnij=(id,tak)=>{const w=wpisy.find(x=>x.id===id&&x.stan!=='kosz');if(!w)return false;w.lokalne=tak!==true;utrwal(w);return true}
    const api=Object.freeze({konto,oznaczPrzerwana,podmien,udostepnij,wszystkoDoKosza,zgody:()=>({...stan.zgody}),ustawZgode,zapisz,popraw,sprostuj,zapomnij,usun,przywroc,potwierdz,usunWszystko,znajdz,dobierz,wykaz,tura,historia,przerwa,zamknijSesje,
      rodzajPolecenia:t=>rodzajPolecenia(t,now()),zapomnijRozmowe(){sesja={id:randomUUID(),od:0,ostatnio:0,tury:[],streszczenie:''};for(const w of wpisy.filter(x=>!x.trwaly))wyrzuc(w);utrwalKonto()},
      sesja:()=>({id:sesja.id,wymian:sesja.tury.length/2,od:sesja.od,tury:sesja.tury.map(x=>({...x}))}),ile:()=>wpisy.filter(w=>w.stan==='aktywne').length,eksport:()=>JSON.parse(JSON.stringify({konto,zgody:stan.zgody,wpisy:wpisy.map(({s,...d})=>d)}))})
    konta.set(konto,api)
    return api
  }
  return {dla}
}
