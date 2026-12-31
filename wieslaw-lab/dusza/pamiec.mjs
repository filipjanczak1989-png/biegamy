// Pamięć Wiesława. Pięć warstw: bieżąca rozmowa, epizody, fakty i upodobania rozmówcy, żarty i otwarte sprawy; pamięć sportowa nie jest
// tu kopiowana, tylko czytana na żywo z One. Każdy wpis ma właściciela, źródło, datę, termin ważności i da się go poprawić albo usunąć.
// Bez zgody na pamięć trwałą nic nie trafia na dysk: wpisy żyją w pamięci procesu do końca rozmowy. Zdrowie nie jest zapisywane nigdy.
// Sprawy wrażliwe nie zapisują się same; polecone wprost czekają na potwierdzenie na ekranie i do tego czasu nie idą do modelu.
import {randomUUID} from 'node:crypto'
import {STYLE} from './style.mjs'
import {temat,konczy,pytaODawne,doSprawdzenia,niepewne,oZmianie,TEMATY,DAWNE_DNI} from './aktualnosc.mjs'
import {plask,slowa,pasuje,maSlowo,podobienstwo,kiedy,data,godzina,dniMiedzy,zaIleDni,ileDniTemu} from './tekst.mjs'

const DOBA=864e5
export const RODZAJE=Object.freeze({fakt:'O Tobie',zainteresowanie:'Czym się interesujesz',preferencja:'Co wolisz',watek:'Otwarte sprawy',zart:'Nasze żarty i określenia',epizod:'Nasze rozmowy'})
// Dni ważności. null: do odwołania. Wpis wywnioskowany z rozmowy (nie polecony wprost) żyje krócej, chyba że go potwierdzisz.
export const RETENCJA=Object.freeze({fakt:null,zainteresowanie:null,preferencja:null,zart:365,watek:60,epizod:180,wywnioskowane:90,rozmowa:7,koszMinut:10,ciszaMinut:30})
export const KONFIGURACJE=Object.freeze({
  krotka:{pary:6,znakowTury:500,wspomnien:3,epizodow:1,watkow:1,zartow:0,kart:4},
  // kart: ile faktów i upodobań naraz. Przy małej pamięci idą wszystkie, bo parafrazę („jednoślad” o rowerze) rozpozna model, nie dopasowanie słów.
  // bezPowtorzen (VI): zdanie, które stoi już wyżej w tym samym żądaniu, nie jedzie drugi raz. Instrukcja, okno rozmowy i limity pamięci są pełne.
  dluga:{pary:12,znakowTury:900,wspomnien:12,epizodow:3,watkow:4,zartow:6,kart:40,bezPowtorzen:true},
  // Te same limity pamięci co „dluga”: nic nie jest krócej przechowywane, gorzej wyszukiwane ani rzadziej podawane. Różnice: zwięzła instrukcja (rdzen),
  // zdania bez powtórzeń w bloku kontekstu (bezPowtorzen), rozmowa skracana porcjami, żeby jej początek był stały dla pamięci podręcznej dostawcy (porcja, cache).
  oszczedna:{pary:12,porcja:6,znakowTury:900,wspomnien:12,epizodow:3,watkow:4,zartow:6,kart:40,rdzen:true,cache:true,bezPowtorzen:true},
  // Jak „oszczedna”, z instrukcją zwięzłą i oknem rozmowy zależnym od tematu (okno): przy zmianie tematu idą dwie ostatnie wymiany, nie dwanaście.
  // Pamięć trwała ma te same limity. Jakości odpowiedzi żywego modelu na zwięzłej instrukcji nie sprawdzono.
  zwiezla:{pary:12,porcja:6,znakowTury:900,wspomnien:12,epizodow:3,watkow:4,zartow:6,kart:40,zwiezle:true,cache:true,bezPowtorzen:true,okno:true}
})
const ZDROWIE=/\bchor|objaw|\bbol[ia]|\bbol\b|zdrow|lekar|goraczk|kontuz|duszn|mdle|klatce|zawal|depres|samoboj|\blek(i|ow|u|iem)?\b|tablet|\bciaz|ciezarn|terapi|diagnoz|operacj|szpital|uraz|alergi|astm|cukrzyc|cisnieni|\bwaz[ey]\b|\bkg\b|kilogram|schud|przytyl|\bdiet|psychiatr|psycholog/
const WRAZLIWE=/zarabiam|zarobk|pensj|wyplat|kredyt|\bdlug|pozyczk|oszczednosc|bankow|\braty?\b|\brat[ey]\b|podatk|komornik|bankrut|\bpremi|podwyzk|glosuj|glosowal|\bparti|polity|wybor(y|ach|ow)\b|prawic|lewic|\brzad|kosciol|kosciel|modl[ei]|religi|ateist|katoli|buddy|islam|muzulm|protestan|prawoslaw|judaizm|zydowsk|swiadk\w+ jehowy|medytuj|\bmsz[ayeę]|wierzac|\bbog[au]?\b|orientacj|\bgej|lesbij|\bseks|rozwod|rozwi[oe]d|rozsta[ln]|\bsad(u|zie)?\b|wyrok|policj|mandat|areszt|alkohol|narkotyk|hazard|\badres|\bulic[ay]|numer telefonu|moj numer to|pesel|\bhasl|\bpin\b|numer konta/
// Trzy słowa, które po zdjęciu ogonków udają chorobę: chór, „zawaliłem” i „bez urazy”. Reszta filtra bez zmian; alarmy mają własne reguły i tu nie zaglądają.
const NIE_CHOROBA=/(?<!\p{L})(?:chó(?:r|rz)\p{L}{0,4}|zawali(?:ł|l|ć|li)\p{L}*|(?:bez|zero|żadnej) urazy)(?!\p{L})/giu
export const oZdrowiu=t=>ZDROWIE.test(plask(String(t).replace(NIE_CHOROBA,' ')))
export const wrazliwe=t=>WRAZLIWE.test(plask(t))

const PYTANIE=/\?|^(czy|co|jak|kiedy|gdzie|dlaczego|czemu|ile|kto|ktor\w+|pamietasz|wiesz|powiedz|opowiedz|przypomnij|zgadnij)\b/
const UPODOBANIE=/\b(nie )?(lubie|uwielbiam|kocham|wole|znosze|cierpie|nienawidze|przepadam|kreci mnie|jara mnie)\b|\bjestem fan(em|ka)\b|\bmo(j|ja|je) ulubion|\bulubion\w+ (to|jest)\b|\bslucham\b|\bzasluchuj|\bczytam\b|\bogladam\b|\bpije\b|\bjadam\b|\bgram (w|na)\b|\bzbieram\b|\bkibicuje\b|\bnajbardziej (lubie|cenie)|\binteresuje sie\b|\bpasjonuj\w+ (sie|mnie)\b|\bbiegam\b|\btrenuje\b|\bjezdze (na|w)\b/
// Upodobanie dzieli się na dwie osobne warstwy (RC XXII): zainteresowanie to temat, który kogoś zajmuje (jazz, kino, szachy),
// preferencja to wybór albo niechęć (woli herbatę, nie znosi poranków). Film nie wypiera jazzu, bo żadna warstwa nie ma jednego miejsca.
const WYBOR=/\bwole\b|\bnie (lubie|znosze|cierpie|przepadam)\b|\bnienawidze\b|\bpije\b|\bjadam\b|\bjem\b|\bnajchetniej\b|\bnajbardziej\b|\bulubion/
const upodobanie=k=>WYBOR.test(k)?'preferencja':'zainteresowanie'
const FAKT=/\bmo(j|ja|im) (nowy |nowym |nowa )?(trener\w*|cel(em)?)\b|\bcel to\b|\bcel(uje) w\b|\bprzenios\w+ sie\b|\btrenuje mnie\b|\bmam (psa|kota|suczke|kotke|syna|corke|brata|siostre|zone|meza|dwoje|troje|dzieci|rower|samochod|dzialke|ogrod)\b|\bmo(j|ja|je|i) (pies|kot|suczka|kotka|syn|corka|zona|maz|brat|siostra|szef|szefowa|kolega|kolezanka|przyjaci\w+|sasiad\w*|tata|mama|dziadek|babcia|chlopak|dziewczyna|narzeczon\w+)\b|\bmo(j|ja|je) \w{3,} to \w|\bpracuje (jako|w|nad|przy|dla)\b|\bucze sie\b|\bstudiuje\b|\bmieszkam\b|\bjestem (z zawodu|programist|nauczyciel|inzynier|grafik|ksiegow|kierowc|kucharz|architekt)|\b(nazywa sie|ma na imie|wabi sie)\b|\bpochodze z\b|\burodzil\w+ sie w\b|\bprzeprowadzil\w+ sie\b|\bkupil\w+ (sobie )?\b|\bdostal\w+ (nowa|nowy|nowe)\b|\bzaczal\w+ (sie uczyc|grac|chodzic)\b/
const ZAPOWIEDZ=/\b(ide|jade|lece|wybieram sie|bede|mam|planuje|zamierzam|czeka mnie|startuje|zaczynam|gram|wystepuje|jedziemy|idziemy|lecimy|wyjezdzam|wracam|spotykam sie|umowil\w+ sie|zapisal\w+ sie|kupil\w+ bilet)\b/
const SPRAWA=/\b(zastanawiam sie|nie wiem,? czy|waham sie|musze (jeszcze|w koncu)|nie moge sie zdecydowac|wrocimy do tego|pogadamy o tym|dam znac|opowiem ci)\b/
const ZART=/\b(nazywajmy|nazwijmy|nazywam to|mowmy na|od dzis(iaj)? (to|na|mowimy|nazywam|bedzie)|umowmy sie,? ze|niech to bedzie nasz|nasz\w* (zart|haslo|okreslenie|kryptonim|kod)|ochrzcil\w+|przezwisk|ksywk)\b/
const SPROSTOWANIE=/\b(jednak|pomylil\w* sie|pomylka|sprostowanie|poprawka|nieaktualne|zmieni(?:l\w*|am) zdanie|odwoluje|cofam to|juz nie\b|nie tak|zle powiedzial\w*|przejezyczyl\w*)\b/

// Ogólniejsze znaki, że ktoś mówi o sobie: zwyczaj, własna przeszłość, coś swojego. Takie zdania zapisują się jako słabsze wpisy na 90 dni.
const ZWYCZAJ=/\b(po pracy|przed praca|codziennie|co (tydzien|rano|wieczor|niedziele|sobote|weekend)|zwykle|zazwyczaj|zawsze|czesto|w wolnym czasie|od lat|od dawna|od dziecka|od niedawna|ostatnio|kiedys|na co dzien|w weekendy|wieczorami|rankami)\b/
const O_SOBIE=/\b(moj|moja|moje|moi|mojego|mojej|moim|moich|mam|mamy|u mnie|u nas)\b|\b(?!mowil|powiedzial|pytal|myslal|chcial|slyszal|widzial|zapomnial|pomylil|mial)\w{3,}(lem|lam)\b/
// Czasownik w pierwszej osobie („piekę”, „jadę”): słowo na -ę, które nie jest dniem tygodnia ani rzeczownikiem po przyimku.
const robieCos=z=>{const w=z.toLowerCase().split(/[^a-ząćęłńóśźż]+/);return w.some((x,i)=>/ę$/.test(x)&&x!=='się'&&x.length>3&&!/^(sobotę|niedzielę|środę|godzinę|chwilę|minutę|kawę|herbatę|pracę|szkołę)$/.test(x)&&!/^(w|we|na|o|za|przez|po|pod|nad|tę|moją|swoją|jedną|całą)$/.test(w[i-1]??''))}
// Nazwy własne w zdaniu: wyrazy wielką literą poza pierwszym słowem.
const RAMA_NAZWY=/\b(wabi sie|nazywa sie|ma na imie)\b/
const rama=t=>{const n=nazwy(t);return n.length&&RAMA_NAZWY.test(plask(t))?plask(String(t).replace(n.join(' '),' ')).replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim():null}
const nazwy=t=>(String(t).replace(/^[^\p{L}]*\p{L}+/u,'').match(/\p{Lu}[\p{L}\d-]+(?: \p{Lu}[\p{L}\d-]+)*/gu)??[]).slice(-1)
const zdania=t=>String(t).split(/(?<=[.!?…])\s+|\n+/).map(s=>s.trim()).filter(Boolean)
const skrot=(t,n=90)=>t.length>n?t.slice(0,n-1).trimEnd()+'…':t

// Co z wypowiedzi warto zapamiętać bez polecenia. Reguły są celowo ostrożne: wolą nie zapisać, niż zapisać coś, czego nie powiedziano.
export function wyciagnij(tekst,teraz){
  const w=[]
  for(const z of zdania(tekst)){
    const k=plask(z)
    if(z.length<12||z.length>300||PYTANIE.test(k)||slowa(z).length<2||niepewne(z)&&(temat(z)||oZmianie(z)))continue
    const dni=zaIleDni(k,teraz)
    if(ZART.test(k))w.push({rodzaj:'zart',tresc:z})
    else if(dni!==null&&(ZAPOWIEDZ.test(k)||robieCos(z)||/\b(?!program|kilogram|telegram|instagram)\w{3,}am\b|\b\w{2,}uje\b/.test(k)))w.push({rodzaj:'watek',tresc:z,powrot:teraz+(dni+1)*DOBA})
    else if(UPODOBANIE.test(k))w.push({rodzaj:upodobanie(k),tresc:z})
    else if(FAKT.test(k)||temat(z))w.push({rodzaj:'fakt',tresc:z})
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

// Zdanie wstawiane do historii w miejsce odpowiedzi, której przy aktualnych zgodach nie wolno pokazać modelowi.
export const ZASLONA='(Tę odpowiedź podałem lokalnie i nie ma jej w tym zapisie.)'

export function pamiecDuszy({db,now=Date.now,konfiguracja='dluga'}){
  db.exec('PRAGMA secure_delete=ON;CREATE TABLE IF NOT EXISTS dusza_wpisy(id TEXT PRIMARY KEY,konto TEXT NOT NULL,d TEXT NOT NULL);CREATE TABLE IF NOT EXISTS dusza_konta(konto TEXT PRIMARY KEY,d TEXT NOT NULL)')
  const konta=new Map()
  function dla(konto){
    if(typeof konto!=='string'||!konto)throw Error('Brak konta')
    if(konta.has(konto))return konta.get(konto)
    const cfg=KONFIGURACJE[konfiguracja]??KONFIGURACJE.dluga
    // Wczytanie dotyczy wyłącznie wierszy tego konta. Żadna metoda poniżej nie przyjmuje cudzego konta.
    const stan=JSON.parse(db.prepare('SELECT d FROM dusza_konta WHERE konto=?').get(konto)?.d??'null')??{zgody:{trwala:false,kontekst:false,sport:false},sesja:null}
    const wpisy=db.prepare('SELECT d FROM dusza_wpisy WHERE konto=?').all(konto).map(r=>JSON.parse(r.d))
    for(const w of wpisy)w.s=slowa(w.tresc)
    let stylSesji=null
    let sesja=stan.sesja??{id:randomUUID(),od:0,ostatnio:0,tury:[],streszczenie:''},licznikTur=0
    // Wymiana czekająca na potwierdzenie odbioru jest tylko w pamięci procesu. Na dysk trafia dopiero odebrana, więc po awarii nieodebrana nie wraca do modelu.
    let czekaNaOdbior=false
    const doZapisu=()=>sesja.tury.at(-1)?.nieodebrana?{...sesja,tury:sesja.tury.slice(0,-2)}:sesja
    const utrwalKonto=()=>db.prepare('INSERT OR REPLACE INTO dusza_konta VALUES(?,?)').run(konto,JSON.stringify({zgody:stan.zgody,...(stan.zgody.trwala&&stan.styl?{styl:stan.styl}:{}),odwolane:stan.odwolane??[],sesja:stan.zgody.trwala?doZapisu():null}))
    // Dziennik jednej tury: stan wpisów sprzed jej zapisów. Tura, która przepadła (STOP, cofnięta zgoda, usunięcie, brak odbiorcy), cofa tylko własne zmiany.
    let dziennik=null,pokolenie=0
    const zanotuj=w=>{if(dziennik&&!dziennik.przed.has(w.id))dziennik.przed.set(w.id,dziennik.start.get(w.id)??null)}
    const utrwal=w=>{zanotuj(w);if(w.trwaly){const {s,...d}=w;db.prepare('INSERT OR REPLACE INTO dusza_wpisy VALUES(?,?,?)').run(w.id,konto,JSON.stringify(d))}}
    const wyrzuc=w=>{zanotuj(w);const i=wpisy.indexOf(w);if(i>=0)wpisy.splice(i,1);db.prepare('DELETE FROM dusza_wpisy WHERE id=? AND konto=?').run(w.id,konto)}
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
      const w={id:randomUUID(),rodzaj,tresc,zrodlo,cytat:cytat?skrot(cytat,200):null,od:t,zmiana:t,wygasa:Number.isFinite(dni)&&dni!==null?t+dni*DOBA:null,stan:st,powrot,uzycia:0,uzyto:null,jawne:Boolean(jawne),lokalne:Boolean(lokalne),trwaly:stan.zgody.trwala,s:slowa(tresc),zgoda:{zapis:stan.zgody.trwala?'trwala':'ta-rozmowa',model:!lokalne,kiedy:t}}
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
      // Bliźniak z ramy: „Mój pies wabi się Karmel” i „Mój pies wabi się Korek” to ta sama rzecz z inną nazwą. Jedna rzecz ma jedną nazwę,
      // więc nowsze zdanie zastępuje starsze także bez słowa „poprawka”. Dotyczy tylko zdań o nazwie (wabi się, nazywa się, ma na imię).
      const s=slowa(tresc),mojaRama=rodzaj==='fakt'?rama(tresc):null
      const zRamy=mojaRama?wpisy.find(w=>w.rodzaj==='fakt'&&w.stan!=='kosz'&&rama(w.tresc)===mojaRama&&plask(w.tresc)!==plask(tresc)):null
      const blizniak=wpisy.find(w=>w.rodzaj===rodzaj&&w.stan!=='kosz'&&podobienstwo(w.s,s)>=.6)??zRamy
      const tematNowego=['fakt','watek','preferencja','zainteresowanie'].includes(rodzaj)?temat(tresc):null
      if(blizniak){
        // Zmiana, nie pomyłka: ta sama sprawa z inną treścią zostawia poprzednią wersję w dawnych.
        if(tematNowego&&plask(blizniak.tresc)!==plask(tresc)&&temat(blizniak.tresc)===tematNowego){const {id,s:_,...reszta}=blizniak;const d={...reszta,id:randomUUID(),s:slowa(blizniak.tresc)};wpisy.push(d);doDawnych([d],tematNowego)}
        const stare=blizniak===zRamy?rzadkie(blizniak.s,s):[]
        if(stare.length)blizniak.poprawiono=now()
        // To samo po raz drugi odświeża wpis. Zmiana treści (choćby samo „nie”) zastępuje starszą wersję.
        // Nowa treść niesie zgodę tury, w której padła. Powtórzenie tej samej treści za zgodą odblokowuje wpis; bez zgody niczego nie zmienia.
        if(plask(blizniak.tresc)!==plask(tresc)){blizniak.tresc=tresc;blizniak.s=s;blizniak.cytat=cytat?skrot(cytat,200):blizniak.cytat;blizniak.lokalne=Boolean(lokalne)}
        else{if(!lokalne)blizniak.lokalne=false;blizniak.potwierdzono=now()}
        blizniak.zgoda={zapis:blizniak.trwaly?'trwala':'ta-rozmowa',model:!blizniak.lokalne,kiedy:now()}
        // Rzecz powiedziana po raz kolejny jest aktualna od nowa, więc termin wpisu wywnioskowanego liczy się od dziś.
        if(blizniak.wygasa&&!blizniak.jawne)blizniak.wygasa=now()+Math.min(RETENCJA[rodzaj]??Infinity,RETENCJA.wywnioskowane)*DOBA
        blizniak.zmiana=now();blizniak.jawne||=jawne
        if(jawne&&blizniak.wygasa&&RETENCJA[rodzaj]===null)blizniak.wygasa=null
        utrwal(blizniak)
        if(stare.length)zatrzyjSlady(stare)
        return {ok:true,wpis:blizniak,odswiezony:true}
      }
      const wpis=nowy({rodzaj,tresc,zrodlo,cytat,powrot,jawne,lokalne,stan:czuly?'czeka':'aktywne'})
      const zastapione=tematNowego&&!czuly?doDawnych(wpisy.filter(w=>w!==wpis&&w.stan==='aktywne'&&w.rodzaj!=='epizod'&&temat(w.tresc)===tematNowego),tematNowego,wpis.id):[]
      // Nowa wersja rzeczy, którą rozmówca kiedyś kazał zapamiętać, trwa tak samo długo jak tamta.
      if(tematNowego&&!czuly&&wpisy.some(w=>w.stan==='dawne'&&w.temat===tematNowego&&w.jawne)&&RETENCJA[rodzaj]===null){wpis.jawne=true;wpis.wygasa=null;utrwal(wpis)}
      return {ok:true,wpis,czeka:czuly,...(zastapione.length?{zastapione:zastapione.map(w=>w.tresc)}:{})}
    }
    // Rzecz przestała być aktualna. Zostaje u właściciela z datą końca, nie idzie do modelu jako fakt i wygasa po dwóch latach.
    function doDawnych(lista,t,przez=null){
      for(const w of lista){w.stan='dawne';w.temat=t;w.do=now();w.zastapionyPrzez=przez;w.wygasa=now()+DAWNE_DNI*DOBA;utrwal(w)}
      if(lista.length){const nowa=wpisy.find(w=>w.id===przez);zatrzyjSlady(rzadkie([...new Set(lista.flatMap(w=>w.s))],nowa?nowa.s:[]))}
      return lista
    }
    // „Zmieniłem pracę”, „nie mam już trenera”: stare wpisy z tego tematu tracą aktualność także wtedy, gdy nowej wartości jeszcze nie ma.
    function zakonczTemat(tekst){
      const w=[];for(const t of konczy(tekst))w.push(...doDawnych(wpisy.filter(x=>x.stan==='aktywne'&&x.rodzaj!=='epizod'&&temat(x.tresc)===t&&!(temat(tekst)===t&&plask(x.tresc)===plask(tekst))),t))
      return w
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
      // Razem z wypowiedzią znika odpowiedź, która ją powtarza, i dopowiedzenia tuż po niej („a jednak Rex”): same nie niosą tematu, ale zdradzają, o co chodziło.
      const dopowiedzenie=z=>slowa(z).length<=3&&/^(a|no|nie|jednak|to|znaczy|czyli|tak|on|ona|ono|poprawka)\b/.test(plask(z))
      for(let i=0;i<sesja.tury.length;i+=2){
        if(!trafia(sesja.tury[i].tekst)&&!trafia(sesja.tury[i+1]?.tekst??''))continue
        let n=2;while(i+n<sesja.tury.length&&dopowiedzenie(sesja.tury[i+n].tekst))n+=2
        sesja.tury.splice(i,n);i-=2
      }
      if(trafia(sesja.streszczenie))sesja.streszczenie=''
      if(sesja.archiwum?.length){const bylo=sesja.archiwum.length;sesja.archiwum=sesja.archiwum.filter(a=>!trafia(a.ty)&&!trafia(a.on));if(sesja.archiwum.length!==bylo)sesja.streszczenie=zArchiwum()}
      utrwalKonto()
    }
    // Rozmowa dłuższa niż okno: starsze wymiany zostają na tym komputerze do końca tej rozmowy. Do modelu idzie krótki skrót (początek i koniec)
    // oraz to, do czego rozmówca właśnie wraca. Bez archiwum początek długiej rozmowy przepadał po siedmiuset znakach.
    const ARCHIWUM=150
    function zArchiwum(){
      const l=(sesja.archiwum??[]).filter(a=>!a.lokalne).map(a=>skrot(a.ty,110)),razem=l.join(' ')
      if(razem.length<=700)return razem
      let poczatek='',koniec='';for(const z of l){if(poczatek.length+z.length>220)break;poczatek+=(poczatek?' ':'')+z}
      for(const z of [...l].reverse()){if(koniec.length+z.length>460)break;koniec=z+(koniec?' ':'')+koniec}
      return poczatek+' […] '+koniec
    }
    // Zapomnienie dotyczy wątku, nie słowa: „Umówiłam się z Markiem. To kolega ze studiów. Kiedyś się w nim podkochiwałam.” znika razem.
    // Wątek trwa od zdania z tym słowem do jawnej zmiany tematu, najwyżej sześć wymian.
    const NOWY_TEMAT=/\b(zmienmy temat|zmieniam temat|zmiana tematu|zmieniajac temat|(porozmawiajmy|pogadajmy) o|a propos|z innej beczki|teraz cos innego|co innego|wracajac|wracam do|druga sprawa)\b|^(drugie|trzecie|czwarte|piate|po drugie|po trzecie|(a )?poza tym)\b/
    const ZAIMEK=/\b(on|ona|ono|jego|jej|jemu|mu|go|nim|nia|niego|niej|nich|nimi|to|tamt\w+)\b/
    // „Dziś ugotowałem zupę” po zdaniu o kocie: nowa rzecz, którą rozmówca zrobił sam, bez „nim”, „go”, „to”. Wątek kończy się przed nią.
    const nowaRzecz=z=>{const k=plask(z);return NOWY_TEMAT.test(k)||/\b\w{2,}(lem|lam|lismy|lysmy)\b/.test(k)&&!ZAIMEK.test(k)}
    let zdjeteZRozmowy=0
    function watekDoKosza(q){
      const trafia=z=>{const s=slowa(z);return q.some(x=>maSlowo(s,x))},usuniete=[]
      const pary=[...(sesja.archiwum??[]).map((a,i)=>({z:'a',i,ty:a.ty,on:a.on})),...Array.from({length:sesja.tury.length/2},(_,i)=>({z:'t',i,ty:sesja.tury[2*i].tekst,on:sesja.tury[2*i+1].tekst}))]
      const precz=new Set(),blisko=new Set()
      pary.forEach((p,i)=>{if(!trafia(p.ty)&&!trafia(p.on))return;precz.add(i);blisko.add(i);for(let j=i+1;j<pary.length&&j<=i+6&&!nowaRzecz(pary[j].ty);j++){precz.add(j);if(j<=i+2)blisko.add(j)}})
      zdjeteZRozmowy=precz.size
      if(!precz.size)return []
      for(const i of precz)usuniete.push(pary[i].ty)
      const zostaje=z=>new Set(pary.filter((p,i)=>p.z===z&&!precz.has(i)).map(p=>p.i)),a=zostaje('a'),t=zostaje('t')
      if(sesja.archiwum){sesja.archiwum=sesja.archiwum.filter((_,i)=>a.has(i))}
      sesja.tury=sesja.tury.filter((_,i)=>t.has(Math.floor(i/2)))
      sesja.streszczenie=zArchiwum()
      // Za wątkiem idą też wspomnienia z jego zdań: z dwóch najbliższych wymian zawsze („Lektorka nazywa się Chiara” po kursie włoskiego), z dalszych tylko wtedy,
      // gdy bez wątku nie wiadomo, o kim mowa. Polecone wprost zostaje. Wszystko leży dziesięć minut w koszu, więc nadmiar da się cofnąć.
      const klucz=t=>plask(skrot(t,200)),pl=new Set(usuniete.map(klucz)),bl=new Set([...blisko].map(i=>klucz(pary[i].ty)))
      return wpisy.filter(w=>w.stan==='aktywne'&&!w.jawne&&w.rodzaj!=='epizod'&&w.cytat&&pl.has(plask(w.cytat))&&(bl.has(plask(w.cytat))||ZAIMEK.test(plask(w.tresc))))
    }
    const rzadkie=(lista,poza=[])=>{const waga=wagi(),prog=Math.log(1+(wpisy.length+1)/4);return lista.filter(s=>!maSlowo(poza,s)&&waga(s)>=prog)}
    // lokalne: nowa treść padła bez zgody na model. Wpis przestaje wtedy iść do API, także gdy wcześniej był udostępniony.
    // Poprawka nigdy sama nie odblokowuje wpisu lokalnego: robi to tylko powtórzenie za zgodą albo przełącznik na ekranie.
    function popraw(id,tresc,{lokalne=false}={}){
      const w=wpisy.find(x=>x.id===id&&x.stan!=='kosz')
      tresc=String(tresc??'').trim().replace(/\s+/g,' ').slice(0,300)
      if(!w||tresc.length<3)return {powod:'brak'}
      if(oZdrowiu(tresc))return {powod:'zdrowie'}
      const bylo=w.tresc,stare=rzadkie(w.s,slowa(tresc))
      w.tresc=tresc;w.s=slowa(tresc);w.zmiana=now();w.poprawiono=now();w.jawne=true;w.cytat=null;w.stan=wrazliwe(tresc)?'czeka':w.stan==='dawne'?'dawne':'aktywne'
      if(lokalne)w.lokalne=true
      if(RETENCJA[w.rodzaj]===null)w.wygasa=null
      utrwal(w);zatrzyjSlady(stare)
      return {ok:true,wpis:w,bylo}
    }
    // Sprostowanie zdaniem: szuka wpisu, którego dotyczy, i zastępuje go. Zwraca {ok, wpis, bylo} albo null, gdy nie ma czego poprawiać.
    function sprostuj(tekst,{lokalne=false}={}){
      let t=String(tekst).trim()
      for(let i=0;i<3;i++)t=t.replace(/^(a |no |ej,? |wiesz co,? |sluchaj,? |słuchaj,? )?(jednak|sprostowanie|poprawka|popraw|pomyli[łl]\w* si[ęe]|zmieni(?:[łl]\w*|am) zdanie|[źz]le powiedzia[łl]\w*|przej[ęe]zyczy[łl]\w* si[ęe])[,:.! ]*/i,'')
      // „Rex przez iks”: wskazówka o pisowni nie jest częścią nazwy.
      t=t.replace(/^(\p{Lu}[\p{L}\d-]+)[, ]+(?:pisze się |pisany |pisane |pisana )?przez (?:samo |jedno |dwa |podwójne |zwykłe )?(?:iks|igrek|fau|wu|ku|ka|ce|ha|zet|jot|\p{L}{1,2})[.! ]*$/iu,(c,n)=>/^\p{Lu}/u.test(n)?n:c)
      // „Chodziło mi o Poznań”, „miało być Poznań”, „jednak Wrocław”: zdanie niesie samą nową wartość. Nie szukam wpisu po niej (wpis, który już ją ma,
      // nie jest tym do poprawy) i nigdy nie robię z takiego zdania treści wspomnienia.
      const WSTEP=/^(?:nie,? )?(?:chodzi(?:ło|lo)? mi o|mia(?:łem|lem|łam|lam) na my(?:ś|s)li|mia(?:ł|l)[oa]? by(?:ć|c)|powinno by(?:ć|c)|to mia(?:ł|l)\w* by(?:ć|c))\s+/i
      const zeWstepem=WSTEP.test(t),reszta=t.replace(WSTEP,'').replace(/[.!, ]+$/,''),samaNazwa=/^\p{Lu}[\p{L}\d-]+(?: \p{Lu}[\p{L}\d-]+){0,2}$/u.test(reszta)
      const tylkoWartosc=zeWstepem||samaNazwa&&reszta.length<t.length+1&&slowa(t).length<=3
      const kandydaci=tylkoWartosc?[]:znajdz(t,{rodzaje:['fakt','zainteresowanie','preferencja','watek','zart']}).filter(x=>x.trafione.length>=1)
      // „nie do Lizbony”, „a nie w Gdyni”, „nieaktualne z tym espresso”: wartość wprost odwołana. To najmocniejsza wskazówka, którego wpisu dotyczy poprawka.
      const odwolane=[...plask(t).matchAll(/(?:\b(?:a |ale |i |juz )?nie (?:do |w |we |na |z |ze |o |od )?|\bzamiast |\bnieaktualne z (?:tym |ta |tymi |tej )?)([a-z0-9 ]{3,40})/g)].flatMap(x=>slowa(x[1]).slice(0,2)).filter(x=>wpisy.some(w=>w.stan!=='kosz'&&w.rodzaj!=='epizod'&&maSlowo(w.s,x)))
      // Przy równym wyniku wygrywa wpis, który zaczyna się tym samym słowem co poprawka („Pracuję teraz w…” poprawia „Pracuję w…”, a nie „Biegam po pracy”).
      // Dotyczy tylko słów niosących treść (sześć liter i więcej: „pracuję”, „mieszkam”, „zbieram”); „mam”, „mój”, „lubię” niczego nie wskazują.
      const pierwsze=slowa(t)[0],odTegoSamego=x=>pierwsze&&pierwsze.length>=6&&slowa(x.wpis.tresc)[0]?.slice(0,5)===pierwsze.slice(0,5)?1:0
      kandydaci.sort((a,b)=>b.wynik-a.wynik||odTegoSamego(b)-odTegoSamego(a)||b.wpis.zmiana-a.wpis.zmiana)
      const cel=odwolane.length?kandydaci.find(x=>odwolane.some(o=>maSlowo(x.wpis.s,o)))??kandydaci[0]:kandydaci[0]
      if(!cel||cel.pokrycie<.2&&cel.trafione.length<2&&!odTegoSamego(cel)&&!odwolane.some(o=>maSlowo(cel.wpis.s,o))){
        // Poprawka, która podaje tylko nową wartość („chodziło mi o Poznań”). Jeśli w tej rozmowie padła jedna rzecz z nazwą własną, podmieniam w niej nazwę.
        // Jeśli kilka, nie zgaduję: zwracam kandydatów i umysł dopytuje (RC XXII: korekta jednego faktu nie rusza pozostałych).
        const wartosc=samaNazwa?[reszta]:nazwy(tylkoWartosc?'x '+reszta:t)
        if(!wartosc.length)return null
        // Zdanie z własnym podmiotem („Mój rower to jednak Romet”), o którym nic nie wiem, nie jest poprawką innej rzeczy: bez tego nazwa roweru
        // trafiała do wpisu o miejscu zamieszkania. Takie zdanie idzie dalej jako nowe.
        const wlasne=slowa(t).filter(x=>x.length>=4&&!slowa(nazwy('x '+t).join(' ')+' '+(t.match(/\p{Lu}[\p{L}\d-]+/gu)??[]).slice(/^\p{Lu}/u.test(t)&&!samaNazwa?1:0).join(' ')).some(y=>maSlowo([y],x))&&!/^(jednak|zamiast|nieakt|pomyl|chodzi|mysl|powin|planow|zmian)/.test(x))
        if(!tylkoWartosc&&wlasne.length)return null
        // Wpis, który już niesie nową wartość, nie jest do poprawy. Zostają wpisy z tej rozmowy, które mówią co innego.
        const maJuz=w=>slowa(wartosc.join(' ')).every(x=>maSlowo(w.s,x))
        const swieze=wpisy.filter(w=>w.stan==='aktywne'&&w.rodzaj!=='epizod'&&w.zmiana>=(sesja.od||now())-60000&&nazwy(w.tresc).length&&!maJuz(w))
        if(!swieze.length)return null
        // Kolejna poprawka tej samej rzeczy („Poznań… a jednak Wrocław”): dotyczy wpisu poprawionego przed chwilą, o ile jest taki jeden.
        const przedChwila=swieze.filter(w=>w.poprawiono&&now()-w.poprawiono<600000)
        const cel1=swieze.length===1?swieze[0]:przedChwila.length===1?przedChwila[0]:null
        if(!cel1)return {niejasne:true,wartosc:wartosc.join(' '),kandydaci:swieze.map(w=>({id:w.id,tresc:w.tresc,lokalne:Boolean(w.lokalne)}))}
        return podmien(cel1.id,wartosc.join(' '),{lokalne})
      }
      const stare=rzadkie(cel.wpis.s,[])
      // Z nowej treści wypada fragment „nie X” ze starą wartością, żeby pamięć nie nosiła obu naraz.
      const czysty=t.split(/(?<=[,;])\s*|\s+(?=a nie\b|ale nie\b|tylko\b|lecz\b)/).filter(cz=>!(/^(a |ale )?nie\b/i.test(plask(cz).trim())&&slowa(cz).some(x=>maSlowo(stare,x)))&&!/nieaktualne|zmiana planow/.test(plask(cz))).join(' ').replace(/^((aha|no|ej|sluchaj|słuchaj|wiesz co|to|już|juz)[, ]+)+/i,'').replace(/^(tylko|lecz|ale)\s+/i,'').replace(/\bjednak\s+/i,'').replace(/\s+,/g,',').trim()
      const nowa=(czysty.length>=3?czysty:t).replace(/[,;: ]+$/,'')
      const wynik=popraw(cel.wpis.id,nowa.charAt(0).toUpperCase()+nowa.slice(1),{lokalne})
      if(wynik.ok&&odwolane.length){
        // Odwołana wartość jest pamiętana przez 30 dni tylko po to, żeby nie wróciła z następnym zdaniem („Gdynię odwołali”) ani ze streszczeniem.
        stan.odwolane=[...(stan.odwolane??[]).filter(o=>o.do>now()),...odwolane.filter(x=>!maSlowo(wynik.wpis.s,x)).map(s=>({s,do:now()+30*DOBA}))].slice(-40)
        doKosza(wpisy.filter(w=>w!==cel.wpis&&w.rodzaj!=='epizod'&&w.stan!=='kosz'&&odwolane.some(x=>maSlowo(w.s,x))))
        zatrzyjSlady(odwolane.filter(x=>!maSlowo(cel.wpis.s,x)))
      }
      return wynik
    }
    // Podmiana samej nazwy własnej w jednym wpisie. Reszta zdania i pozostałe wpisy zostają.
    function podmien(id,wartosc,o={}){
      const w=wpisy.find(x=>x.id===id&&x.stan==='aktywne'),stara=w&&nazwy(w.tresc)
      if(!w||!stara.length)return {powod:'brak'}
      const r=popraw(id,w.tresc.replace(stara.join(' '),wartosc),o)
      // Po podmianie dwa wpisy mogą mówić to samo. Zostaje poprawiony, starszy bliźniak idzie do kosza. Wpis lokalny nie staje się przez to udostępniony.
      if(r.ok){const blizniaki=wpisy.filter(x=>x!==r.wpis&&x.stan==='aktywne'&&x.rodzaj!=='epizod'&&plask(x.tresc)===plask(r.wpis.tresc));if(blizniaki.length)doKosza(blizniaki)}
      return r
    }
    function doKosza(lista){
      const t=now()
      for(const w of lista){w.stanPrzed=w.stan==='kosz'?w.stanPrzed:w.stan;w.stan='kosz';w.koszDo=t+RETENCJA.koszMinut*60000;utrwal(w)}
      zatrzyjSlady(rzadkie([...new Set(lista.flatMap(w=>w.s))]))
    }
    // Zapomnienie zdaniem: wszystko, co wyraźnie dotyczy podanego tematu. Trafia do kosza na kilka minut, żeby pomyłkę dyktowania dało się cofnąć.
    function zapomnij(tekst){
      pokolenie++
      const q=slowa(tekst),trafione=znajdz(tekst,{stany:['aktywne','czeka','dawne']}).filter(x=>x.wpis.rodzaj!=='epizod'&&(x.pokrycie>=.5||x.trafione.some(s=>rzadkie([s]).length)))
      const lista=trafione.map(x=>x.wpis);lista.push(...watekDoKosza(q).filter(w=>!lista.includes(w)))
      doKosza(lista)
      zatrzyjSlady(q)
      return lista
    }
    const obraz=w=>{const {s,uzycia,uzyto,przypomnienia,sesjaPrzypomnienia,...d}=w;return JSON.stringify(d)}
    // wykonaj() robi zapisy jednej tury synchronicznie. Zwraca funkcję cofnięcia. Usunięcie zrobione później przez rozmówcę zawsze wygrywa.
    function zapisyTury(wykonaj){
      const d=dziennik={start:new Map(wpisy.map(w=>[w.id,JSON.stringify(w)])),przed:new Map()},odwolane=JSON.stringify(stan.odwolane??[]),gen=pokolenie
      try{wykonaj()}finally{dziennik=null}
      const po=new Map([...d.przed.keys()].map(id=>{const w=wpisy.find(x=>x.id===id);return [id,w?obraz(w):null]}))
      return ()=>{
        for(const [id,przed] of d.przed){
          const w=wpisy.find(x=>x.id===id)
          if(przed===null){if(w)wyrzuc(w);continue}
          if(gen!==pokolenie||(w?obraz(w):null)!==po.get(id))continue
          const stary=JSON.parse(przed);stary.trwaly=stan.zgody.trwala&&stary.trwaly
          if(w)Object.assign(w,{poprawiono:undefined},stary);else wpisy.push(stary)
          utrwal(w??stary)
        }
        if(gen===pokolenie)stan.odwolane=JSON.parse(odwolane)
        utrwalKonto()
      }
    }
    function usun(id){pokolenie++;const w=wpisy.find(x=>x.id===id);if(!w)return false;if(w.stan==='kosz'){wyrzuc(w);return true}doKosza([w]);return true}
    function przywroc(id){const w=wpisy.find(x=>x.id===id&&x.stan==='kosz');if(!w)return false;w.stan=w.stanPrzed??'aktywne';delete w.koszDo;delete w.stanPrzed;utrwal(w);return true}
    function potwierdz(id){const w=wpisy.find(x=>x.id===id&&x.stan!=='kosz');if(!w)return false;const t=temat(w.tresc);if(w.stan==='dawne'){delete w.do;delete w.zastapionyPrzez;if(t)doDawnych(wpisy.filter(x=>x!==w&&x.stan==='aktywne'&&x.rodzaj!=='epizod'&&temat(x.tresc)===t),t,w.id)}w.stan='aktywne';w.potwierdzono=now();w.jawne=true;if(RETENCJA[w.rodzaj]===null)w.wygasa=null;utrwal(w);return true}
    // Wszystko do kosza: odwracalne przez dziesięć minut, więc wolno to zrobić także słowem. Trwałe usunięcie od razu zostaje pod przyciskiem.
    function wszystkoDoKosza(){pokolenie++;const l=wpisy.filter(w=>w.stan!=='kosz');doKosza(l);sesja={id:randomUUID(),od:0,ostatnio:0,tury:[],streszczenie:''};utrwalKonto();return l.length}
    function usunWszystko(){pokolenie++;stan.styl=null;stylSesji=null;for(const w of [...wpisy])wyrzuc(w);sesja={id:randomUUID(),od:0,ostatnio:0,tury:[],streszczenie:''};utrwalKonto()}
    function ustawZgode(nazwa,wartosc){
      if(!Object.hasOwn(stan.zgody,nazwa))return false
      if(wartosc!==true)pokolenie++
      stan.zgody[nazwa]=wartosc===true
      if(nazwa==='trwala'){
        // Włączenie: to, co polecono zapamiętać w tej rozmowie, staje się trwałe. Wyłączenie: nic nie zostaje na dysku, wpisy idą do kosza.
        if(stan.zgody.trwala){stan.styl??=stylSesji;for(const w of wpisy){w.trwaly=true;utrwal(w)}}
        else{stylSesji=stan.styl??stylSesji;stan.styl=null;doKosza(wpisy.filter(w=>w.stan!=='kosz'));for(const w of wpisy){w.trwaly=false;db.prepare('DELETE FROM dusza_wpisy WHERE id=? AND konto=?').run(w.id,konto)}}
      }
      utrwalKonto()
      return true
    }
    // Styl rozmowy: ustawienie konta. Bez zgody na pamięć trwałą obowiązuje do końca tej rozmowy i nie trafia na dysk.
    const styl=()=>(stan.zgody.trwala?stan.styl:stylSesji)??'zwykly'
    function ustawStyl(n){if(!Object.hasOwn(STYLE,n))return false;if(stan.zgody.trwala)stan.styl=n;else stylSesji=n;utrwalKonto();return true}
    // Koniec rozmowy: z wypowiedzi rozmówcy powstaje krótki epizod. Bez zgody na pamięć trwałą rozmowa po prostu znika.
    function zamknijSesje(epizod=null){
      const tury=sesja.tury,moje=tury.filter(t=>t.kto==='ty')
      if(stan.zgody.trwala&&moje.length>=1){
        // Epizod do udostępnienia powstaje wyłącznie ze zdań powiedzianych za zgodą na model. Jeśli takich nie ma, epizod jest lokalny.
        const zaZgoda=moje.filter(x=>!x.lokalne),bezZgody=!zaZgoda.length
        const waga=wagi(),kandydaci=(bezZgody?moje:zaZgoda).flatMap(t=>zdania(t.tekst)).filter(z=>z.length>=15&&z.length<=220&&!PYTANIE.test(plask(z))&&!oZdrowiu(z)&&!wrazliwe(z)&&!polecenie(z)&&!SPROSTOWANIE.test(plask(z))&&!cofniete(z))
        const wybrane=kandydaci.map((z,i)=>({z,i,w:slowa(z).reduce((a,s)=>a+waga(s),0)})).sort((a,b)=>b.w-a.w).slice(0,4).sort((a,b)=>a.i-b.i).map(x=>skrot(x.z,160))
        const tresc=epizod&&!oZdrowiu(epizod)&&!wrazliwe(epizod)?epizod:wybrane.join(' | ')
        if(tresc){const w=nowy({rodzaj:'epizod',tresc:tresc.slice(0,500),zrodlo:epizod?'model':'podsumowanie',jawne:true,lokalne:bezZgody});w.od=w.zmiana=sesja.od||now();w.wygasa=w.od+RETENCJA.epizod*DOBA;utrwal(w)}
      }
      for(const w of wpisy.filter(x=>!x.trwaly))wyrzuc(w)
      sesja={id:randomUUID(),od:0,ostatnio:0,tury:[],streszczenie:''};licznikTur=0;stylSesji=null
      utrwalKonto()
    }
    const przerwa=()=>sesja.tury.length>0&&now()-sesja.ostatnio>RETENCJA.ciszaMinut*60000
    // zakres: skąd pochodzi treść odpowiedzi. 'sport' = dane z One, 'pamiec' = treść wspomnień. Decyduje o tym, czy odpowiedź wolno później
    // pokazać modelowi przy aktualnych zgodach. lokalne: wypowiedź padła bez zgody na model i nie idzie do API nigdy.
    function tura(ty,wieslaw,{lokalne=false,zakres=[]}={}){
      const t=now()
      if(!sesja.tury.length)sesja.od=t
      sesja.ostatnio=t
      sesja.tury.push({kto:'ty',tekst:String(ty).slice(0,900),czas:t,lokalne},{kto:'wieslaw',tekst:String(wieslaw).slice(0,900),czas:t,lokalne,zakres:[...zakres],...(czekaNaOdbior?{nieodebrana:true}:{})})
      // Starsze wymiany tej rozmowy skracają się do streszczenia z własnych słów rozmówcy.
      const max=cfg.pary*2
      if(sesja.tury.length>max){
        const stare=sesja.tury.splice(0,sesja.tury.length-max+(cfg.porcja??0)*2)
        sesja.archiwum??=[]
        for(let i=0;i+1<stare.length;i+=2)sesja.archiwum.push({ty:skrot(stare[i].tekst,300),on:skrot(stare[i+1].tekst,200),lokalne:Boolean(stare[i].lokalne),zakres:stare[i+1].zakres??['sport','pamiec']})
        if(sesja.archiwum.length>ARCHIWUM)sesja.archiwum.splice(0,sesja.archiwum.length-ARCHIWUM)
        sesja.streszczenie=zArchiwum()
      }
      licznikTur++
      utrwalKonto()
    }
    // Historia dla modelu jest składana przy każdym żądaniu z aktualnych zgód. Odpowiedź z danymi One bez zgody sportowej i odpowiedź z treścią
    // wspomnień bez zgody na wspomnienia zostają zastąpione stałym zdaniem. Stare zapisy bez znacznika pochodzenia traktuję jak oba zakresy.
    const wolnoPokazac=(t,{bezSportu=false}={})=>{const z=t.zakres??['sport','pamiec'];return !(z.includes('sport')&&(bezSportu||!stan.zgody.sport))&&!(z.includes('pamiec')&&!stan.zgody.kontekst)}
    const historia=(o={})=>sesja.tury.filter(t=>!t.lokalne).map(t=>t.kto==='ty'?{role:'user',content:t.tekst.slice(0,cfg.znakowTury)}:{role:'assistant',content:wolnoPokazac(t,o)?t.tekst.slice(0,cfg.znakowTury):ZASLONA})
    // Powrót do wcześniejszego wątku tej rozmowy. Szuka tylko w wymianach, których model i tak nie dostanie: poza oknem albo poza jego skróconą częścią.
    const WRACA=/\?|\b(wrac\w*|wroc\w*|co do|a propos|tamt\w*|ten|ta|tej|tego|pamietasz|przypomn\w*|znowu|jednak|zmieni\w* zdanie|na poczatku|wczesniej)\b|^(jak|co|kto|kogo|komu|czego|czym|gdzie|kiedy|ile|jaki\w*|ktor\w+|dokad|z kim|z czego|o czym|w czym|po co)\b/
    function przypomnij(tekst,{okno=null}={}){
      const k=plask(tekst),q=[...new Set(slowa(tekst))].filter(s=>!/^(imie|nazyw\w*|poczatk\w*)$/.test(s))
      if(!WRACA.test(k)||!q.length)return []
      const ukryte=okno===null?[]:sesja.tury.slice(0,Math.max(0,sesja.tury.length-okno*2)),pula=[...(sesja.archiwum??[])]
      for(let i=0;i+1<ukryte.length;i+=2)pula.push({ty:ukryte[i].tekst,on:ukryte[i+1].tekst,lokalne:ukryte[i].lokalne,zakres:ukryte[i+1].zakres??['sport','pamiec']})
      const s=pula.map(a=>slowa(a.ty)),waga=x=>Math.log(1+(pula.length+1)/(1+s.filter(y=>maSlowo(y,x)).length))
      const trafne=pula.map((a,i)=>({i,w:a.lokalne?0:q.filter(x=>maSlowo(s[i],x)).reduce((r,x)=>r+waga(x),0)})).filter(x=>x.w>0).sort((a,b)=>b.w-a.w||b.i-a.i).slice(0,3)
      // Sąsiednie zdanie często niesie szczegół („Szef przyprowadza kota.” „Ma na imię Paragraf.”).
      const wybrane=[...new Set(trafne.flatMap(x=>[x.i,x.i+1,x.i+2]))].filter(i=>pula[i]&&!pula[i].lokalne).sort((a,b)=>a-b)
      const linie=[];let n=0;for(const i of wybrane){const l=skrot(pula[i].ty,160);if(n+l.length>700)break;n+=l.length;linie.push(l)}
      return linie
    }
    // Czy o tym, o co pyta rozmówca, w ogóle coś wiadomo: w pamięci, w tej rozmowie albo w epizodach. Do uczciwego „tego nie pamiętam”.
    function znane(tekst){
      const q=slowa(tekst).filter(s=>s.length>=4);if(!q.length)return null
      const zdania=[...sesja.tury.filter(t=>t.kto==='ty').map(t=>t.tekst),...(sesja.archiwum??[]).map(a=>a.ty),...wpisy.filter(w=>w.stan!=='kosz').map(w=>w.tresc)].map(slowa)
      return q.some(x=>zdania.some(s=>maSlowo(s,x)))
    }
    // Dobór wspomnień do jednej wypowiedzi. Do modelu idzie tylko to, co pasuje do tematu, plus odrobina stałego tła. Nigdy cała pamięć.
    function dobierz(tekst,{imie=konto,tryb='tekst',sport=null,pomin=[],okno=null}={}){
      sprzataj()
      const t=now(),k=plask(tekst),uzyte=[],wiersze=['Dziś: '+data(t)+', godzina '+godzina(t)+'.'+(imie?' Rozmówca: '+imie+'.':'')+' Tryb: '+(tryb==='glos'?'rozmowa głosem':'pisanie')+'.']
      const dodaj=(w,opis)=>{uzyte.push({id:w.id,rodzaj:w.rodzaj,zrodlo:w.zrodlo,skrot:skrot(w.tresc,70)});w.uzycia++;w.uzyto=t;utrwal(w);return '- ('+opis+') '+w.tresc}
      if(stan.zgody.kontekst){
        const wolne=w=>doApi(w)&&!pomin.includes(w.id)&&!uzyte.some(u=>u.id===w.id)
        // Trzy osobne sekcje: fakty, zainteresowania, wybory. Najpierw to, co pasuje do wypowiedzi, potem tło, razem najwyżej cfg.kart.
        const KARTY=['fakt','zainteresowanie','preferencja']
        const pasujace=znajdz(tekst,{rodzaje:KARTY}).filter(x=>wolne(x.wpis)).slice(0,cfg.wspomnien).map(x=>x.wpis)
        const tlo=aktywne(KARTY).filter(w=>wolne(w)&&!pasujace.includes(w)).sort((a,b)=>b.jawne-a.jawne||b.uzycia-a.uzycia||b.zmiana-a.zmiana).slice(0,Math.max(0,cfg.kart-pasujace.length))
        const oNim=[...pasujace,...tlo]
        for(const [rodzaj,naglowek] of (cfg.zwiezle?[['fakt','O rozmówcy (wszystko niżej to jego słowa):'],['zainteresowanie','Interesuje się:'],['preferencja','Woli, nie lubi:']]:[['fakt','Co wiesz o rozmówcy z jego własnych słów:'],['zainteresowanie','Czym się interesuje (jego słowa):'],['preferencja','Co woli, a czego nie lubi (jego słowa):']])){
          const l=oNim.filter(w=>w.rodzaj===rodzaj)
          if(l.length)wiersze.push(naglowek,...l.map(w=>dodaj(w,(w.poprawiono?'poprawione ':w.potwierdzono?'potwierdzone ':cfg.zwiezle?'':'powiedziane ')+kiedy(Math.max(w.poprawiono??0,w.potwierdzono??0)||w.od,t)+(doSprawdzenia(w,t)?', dawno: mogło się zmienić':''))))
        }
        const dawneTematy=pytaODawne(tekst),dawne=dawneTematy.length?wpisy.filter(w=>w.stan==='dawne'&&dawneTematy.includes(w.temat)&&wolne(w)).sort((a,b)=>b.do-a.do).slice(0,3):[]
        if(dawne.length)wiersze.push('Dawniej, już nieaktualne:',...dawne.map(w=>dodaj(w,'od '+kiedy(w.od,t)+' do '+kiedy(w.do,t))))
        const poTerminie=aktywne(['watek']).filter(w=>wolne(w)&&w.powrot&&w.powrot<=t&&((w.przypomnienia??0)<2||w.sesjaPrzypomnienia===sesja.id))
        const wWatku=znajdz(tekst,{rodzaje:['watek']}).map(x=>x.wpis).filter(w=>wolne(w)&&!poTerminie.includes(w))
        // Reszta miejsca: najświeższe otwarte sprawy, także te przed terminem. Znajomy wie, że w sobotę jest koncert, zanim ktoś o to zapyta.
        const wTle=aktywne(['watek']).filter(w=>wolne(w)&&!poTerminie.includes(w)&&!wWatku.includes(w)).sort((a,b)=>b.zmiana-a.zmiana)
        // Limit dotyczy tła. Sprawa, o którą rozmówca właśnie pyta, wchodzi zawsze (najwyżej trzy), także w krótkiej pamięci:
        // inaczej poprawiony fakt znikał, gdy inna sprawa pasowała do pytania jednym słowem (RC XXIII, maraton krótkiej pamięci).
        const sprawy=[...new Set([...poTerminie.slice(0,cfg.watkow),...wWatku.slice(0,3),...wTle])].slice(0,Math.max(cfg.watkow,Math.min(3,wWatku.length)+Math.min(1,poTerminie.length)))
        if(sprawy.length)wiersze.push(cfg.zwiezle?'Otwarte sprawy:':'Otwarte sprawy rozmówcy:',...sprawy.map(w=>{
          if(poTerminie.includes(w)&&w.sesjaPrzypomnienia!==sesja.id){w.przypomnienia=(w.przypomnienia??0)+1;w.sesjaPrzypomnienia=sesja.id}
          // Zaproszenie do pytania „jak poszło” idzie najwyżej w dwóch rozmowach. Potem sprawa zostaje w tle bez zachęty: Wiesław ją zna, ale sam do niej nie wraca.
          return dodaj(w,(cfg.zwiezle?'':'powiedziane ')+kiedy(w.od,t)+(w.powrot?w.powrot>t?', jeszcze przed terminem':poTerminie.includes(w)?', termin już minął, możesz raz zapytać, jak poszło':', termin minął, już o to pytałeś, nie wracaj do tego sam':''))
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
        if(cfg.bezPowtorzen){
          // To samo zdanie nie jedzie do modelu dwa razy: epizod traci zdania, które stoją już wyżej jako wpis, w innym epizodzie albo w tej rozmowie.
          // Nic nie znika z pamięci; krótszy jest tylko ten jeden blok.
          const bylo=new Set([...wiersze.map(x=>plask(x.replace(/^- \([^)]*\) /,''))),...sesja.tury.filter(x=>x.kto==='ty').map(x=>plask(x.tekst)),...(sesja.streszczenie?sesja.streszczenie.split(/(?<=[.!?…])\s+/).map(plask):[])])
          const linie=[]
          for(const w of epizody){
            const nowe=w.tresc.split(' | ').filter(z=>{const p=plask(z),jest=bylo.has(p)||[...bylo].some(b=>b.length>12&&(b.includes(p)||p.includes(b)));bylo.add(p);return !jest})
            if(nowe.length){const l=dodaj(w,kiedy(w.od,t));linie.push(l.slice(0,l.length-w.tresc.length)+nowe.join(' | '))}
          }
          if(linie.length)wiersze.push(cfg.zwiezle?'Z wcześniejszych rozmów:':'Z wcześniejszych rozmów (słowa rozmówcy):',...linie)
        }else if(epizody.length)wiersze.push('Z wcześniejszych rozmów (słowa rozmówcy):',...epizody.map(w=>dodaj(w,kiedy(w.od,t))))
      }
      const powrot=przypomnij(tekst,{okno}).filter(l=>!sesja.streszczenie.includes(skrot(l,110)))
      if(sesja.streszczenie)wiersze.push('Wcześniej w tej rozmowie rozmówca mówił: '+sesja.streszczenie)
      if(powrot.length)wiersze.push('Wątek, do którego może teraz wracać (jego słowa z tej rozmowy): '+powrot.join(' '))
      if(sport&&stan.zgody.sport)wiersze.push('Dane z One (jedyne źródło liczb sportowych, podawaj je bez zmian):',...sport.map(x=>'- '+x))
      return {tekst:'<kontekst>\n'+wiersze.join('\n')+'\n</kontekst>',uzyte,wspomnien:uzyte.length,powrot:powrot.length}
    }
    function wykaz(){
      sprzataj()
      const t=now(),opis=w=>({id:w.id,rodzaj:w.rodzaj,tresc:w.tresc,stan:w.stan,od:w.od,zmiana:w.zmiana,kiedy:kiedy(w.od,t),zrodlo:w.zrodlo,jawne:w.jawne,lokalne:Boolean(w.lokalne),cytat:w.cytat,trwaly:w.trwaly,uzycia:w.uzycia,
        wazne:!w.trwaly?'do końca tej rozmowy':w.wygasa?'do '+data(w.wygasa):'do odwołania',koszDo:w.koszDo??null,poprawiono:w.poprawiono??null,potwierdzono:w.potwierdzono??null,temat:w.temat??temat(w.tresc),
        aktualnosc:w.stan==='dawne'?'nieaktualne':w.stan!=='aktywne'?w.stan:w.rodzaj==='epizod'?'wspomnienie rozmowy':doSprawdzenia(w,t)?'do sprawdzenia':'aktualne',nieaktualneOd:w.do??null,
        zgoda:w.zgoda?{...w.zgoda,model:!w.lokalne}:{zapis:w.trwaly?'trwala':'ta-rozmowa',model:!w.lokalne,kiedy:null}})
      return {konto,zgody:{...stan.zgody},styl:styl(),style:STYLE,rodzaje:RODZAJE,retencja:RETENCJA,
        wpisy:wpisy.filter(w=>w.stan!=='kosz').sort((a,b)=>b.zmiana-a.zmiana).map(opis),kosz:wpisy.filter(w=>w.stan==='kosz').map(opis),
        rozmowa:{wymian:sesja.tury.length/2,od:sesja.od||null,streszczenie:sesja.streszczenie,naDysku:stan.zgody.trwala}}
    }
    // Przerwana odpowiedź nie liczy się jako usłyszana w całości (RC XXI).
    function oznaczPrzerwana(){const o=sesja.tury.at(-1);if(o?.kto==='wieslaw'&&now()-o.czas<120000&&!o.przerwana){o.przerwana=true;o.tekst+=' [rozmówca przerwał tę odpowiedź i mógł nie usłyszeć całości]';utrwalKonto()}}
    // Wymiana, której rozmówca nie zobaczył ani nie usłyszał (brak potwierdzenia doręczenia), znika z rozmowy. Skróty starszych tur zostają.
    function cofnijTure(){const o=sesja.tury.at(-1),ty=sesja.tury.at(-2);if(o?.kto!=='wieslaw'||ty?.kto!=='ty')return false;sesja.tury.length-=2;licznikTur=Math.max(0,licznikTur-1);utrwalKonto();return true}
    const odbior=tak=>{czekaNaOdbior=tak===true}
    const odebrano=()=>{const o=sesja.tury.at(-1);if(o?.nieodebrana){delete o.nieodebrana;utrwalKonto()}}
    const udostepnij=(id,tak)=>{const w=wpisy.find(x=>x.id===id&&x.stan!=='kosz');if(!w)return false;w.lokalne=tak!==true;utrwal(w);return true}
    // Czy poprzednia odpowiedź (najwyżej sprzed 10 minut) niosła dane One: wtedy „dlaczego akurat to?” dotyczy treningu.
    const ostatniaZOne=()=>{const t=sesja.tury.at(-1);return t&&t.kto==='wieslaw'&&t.zakres?.includes('sport')&&now()-t.czas<600000?t.tekst:null}
    const api=Object.freeze({konto,zdjeteZRozmowy:()=>zdjeteZRozmowy,zakonczTemat,styl,ustawStyl,ostatniaZOne,oznaczPrzerwana,cofnijTure,odbior,odebrano,podmien,udostepnij,wszystkoDoKosza,zapisyTury,zgody:()=>({...stan.zgody}),ustawZgode,zapisz,popraw,sprostuj,zapomnij,usun,przywroc,potwierdz,usunWszystko,znajdz,znane,dobierz,wykaz,tura,historia,przerwa,zamknijSesje,
      rodzajPolecenia:t=>rodzajPolecenia(t,now()),zapomnijRozmowe(){sesja={id:randomUUID(),od:0,ostatnio:0,tury:[],streszczenie:''};for(const w of wpisy.filter(x=>!x.trwaly))wyrzuc(w);utrwalKonto()},
      sesja:()=>({id:sesja.id,wymian:sesja.tury.length/2,od:sesja.od,tury:sesja.tury.map(x=>({...x}))}),ile:()=>wpisy.filter(w=>w.stan==='aktywne').length,eksport:()=>JSON.parse(JSON.stringify({konto,zgody:stan.zgody,styl:styl(),wpisy:wpisy.map(({s,...d})=>d)}))})
    konta.set(konto,api)
    return api
  }
  function usunKonto(konto){konta.delete(konto);for(const t of ['dusza_wpisy','dusza_konta'])db.prepare('DELETE FROM '+t+' WHERE konto=?').run(konto)}
  return {dla,usunKonto}
}
