// O co chodzi w zdaniu, zanim zapytamy silnik Cloud II. Ten plik zna ruchy w rozmowie (krócej, pokaż, tamten bieg, miesiąc temu), a nie liczby.
// Pytania o sam bieg rozpoznaje pytania-biegu.mjs. Tu są tylko reguły budowy zdania, bez listy zdań z prób.
import {plaski} from '/wiechu/lokalne.mjs'
import {dzienZTekstu} from '/wiechu/jezyk.mjs'
import {pytanieOOkres} from '/wiechu/okresy.mjs'
import {rozpoznajPytanie} from '/sport-science/pytania-biegu.mjs'
import {wola} from '../obok/wola.mjs'
const MIES=['stycz','lut','mar','kwie','maj','czerw','lip','sierp','wrze','pazdz','listop','grud']
const przesun=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*864e5).toISOString().slice(0,10)
export const DYSTANSE=[[/\bpolmarat\w*|\bpolowk\w*/,21097.5,'półmaraton'],[/\bmaraton\w*/,42195,'maraton'],[/\b(?:dych|dysz)\w*/,10000,'10 km'],[/\bpiatk(?:a|e|i)\b/,5000,'5 km'],[/\btysia(?:k|ka|c)\b/,1000,'1 km']]
export function dystans(t){const d=DYSTANSE.find(([r])=>r.test(t));if(d)return {metry:d[1],nazwa:d[2]};const k=t.match(/\b(\d{1,3}(?:[.,]\d+)?) ?(?:km|kilometr)/);return k?{metry:Math.round(+k[1].replace(',','.')*1000),nazwa:k[1]+' km'}:null}
// Dzień nazwany wprost: „z 12 września”, „z 12.09”, „wczorajszy”, „z wtorku”.
export function dzien(t,dzis){
  const s=t.match(/\b(\d{1,2})[. ]+(?:(\d{1,2})(?:[. ]+(\d{4}))?\b|(\w+)(?: (\d{4}))?)/)
  if(s){const m=s[2]?+s[2]:MIES.findIndex(x=>s[4]?.startsWith(x))+1,r=s[3]??s[5];if(m>=1&&m<=12&&+s[1]<=31){const x=(r??dzis.slice(0,4))+'-'+String(m).padStart(2,'0')+'-'+s[1].padStart(2,'0');return !r&&x>dzis?(+dzis.slice(0,4)-1)+x.slice(4):x}}
  return dzienZTekstu(/\bz(?:e)? (?:poniedz|wtor|srod|czwart|piat|sobot|niedz)/.test(t)?'bieg byl '+t:t,dzis)?.dzien??null
}
// Ile dni temu: „miesiąc temu”, „dwa tygodnie temu”, „rok temu”.
const ILE={dwa:2,dwie:2,trzy:3,cztery:4,piec:5,szesc:6}
export function temu(t){
  const m=t.match(/\b(?:(\d{1,2}|dwa|dwie|trzy|cztery|piec|szesc|kilka|pare) )?(tydzien|tygodni\w*|miesiac\w*|miesiec\w*|rok|lata?)\b(?: \w+)? (?:temu|wczesniej|wstecz)\b/);
  if(m){const n=m[1]?+(ILE[m[1]]??m[1])||3:1,j=m[2][0]==='t'?7:m[2][0]==='m'?30:365;return {dni:n*j,slowo:(m[1]?m[1]+' ':'')+m[2]+' temu'}}
  const sp=t.match(/\bsprzed (tygodnia|miesiaca|roku|pol roku)\b/)?.[1];if(sp)return {dni:{tygodnia:7,miesiaca:30,roku:365,'pol roku':182}[sp],slowo:'sprzed '+sp}
  if(/\bpol roku temu\b/.test(t))return {dni:182,slowo:'pół roku temu'}
  if(/\b(?:w )?(?:zeszl|poprzedni|ubiegl)\w* miesi[ae]c\w*/.test(t)&&!/\b(?:ile|suma|lacznie)\b/.test(t))return {dni:30,slowo:'miesiąc temu'}
  return null
}
const KROCEJ=/\b(?:bez (?:wykladu|wykladow|lania wody|epopei|poematu)|krocej|krotko|krociutko|w skrocie|skroc\w*|streszcz\w*|podsumuj\w*|w (?:dwoch|trzech|kilku) slowach|do rzeczy|konkretnie|same? konkret\w*|zwiezle|(?:w )?jedn(?:ym|o) zdani\w*|za dlug\w*|za duzo (?:gada\w*|tekstu|slow)|konkret|nie rozgaduj sie|tl ?dr)\b/
const PROSCIEJ=/\b(?:po ludzku|prosciej|prostymi slowami|prostszym\w* \w+|po polsku|nie (?:rozumiem|kumam|lapie|czaje|ogarniam)|lopatologicznie|jak (?:dla|do) (?:laika|dziecka|glupka|debila|babci|piatoklasisty)|co to (?:znaczy|oznacza)|czyli co|normalnym jezykiem|normalnie (?:powiedz|mow|napisz)|(?:powiedz|mow|napisz) normalnie|przetlumacz|wytlumacz\w*|wyjasnij\w*|jasniej|prostacko|(?:zebym|zeby|zebys) (?:\w+ )?(?:zakum|zrozum|zalap|skum|pojal|pojel|ogarn)\w*|zwyczajnie|(?:bez )?technikali\w*|jak (?:profesor|naukowiec|ksiazk\w*))\b/
const DOKLADNIEJ=/\b(?:konkretniej|precyzyjniej|rozpisz|z liczbami|liczby dawaj|dawaj liczby|daj liczby|wiecej liczb|dokladniej|dokladnie|szczegolowo|szczegoly|wiecej szczegolow|powiedz wiecej|cos wiecej|rozwin|rozwij|glebiej|cos jeszcze|co jeszcze|pelna analiz\w*|ze szczegolami|wglebi\w*)\b/
const ZAPOMNIJ=/\b(?:zapomnij|zapomni|zapomniec|niewazne|olac to|olej to|wymaz|wykasuj|wyczysc|(?:usun|skasuj|wywal|wyrzuc) z pamieci|(?:usun|skasuj|wymaz|cofnij) (?:to|te|moje|ostatnie) (?:pytani\w*|wiadomos\w*|rozmow\w*|slow\w*))\b/,WSZYSTKO=/\b(?:wszystk\w*|cal\w*|calosc|(?:te|ta|nasza|nasze) rozmow\w*|historie rozmowy|od zera|od nowa)\b/
const ZMIANA=/\b(?:usun|skasuj|zmien|przeloz|przesun|zapisz|zaplanuj|dodaj|popraw|dopisz|wyslij|ustaw|oznacz|odwolaj|przypomnij)\b/
const INNY=/\b(?:drug\w*|inn\w*|tamt\w*|wczorajsz\w*|przedwczorajsz\w*|dzisiejsz\w*|porann\w*|wieczorn\w*|poprzedni\w*|nastepn\w*|wczesniejsz\w*|ostatni\w*|krotsz\w*|dluzsz\w*|ten|tego|tym)\b/,BIEG=/\b(?:bieg\w*|trening\w*|jednostk\w*|wybiegani\w*|przebiezk\w*|aktywnosc\w*)\b/
const RUSZ=/\b(?:teraz|pokaz|przejdz\w*|przeskocz\w*|przelacz\w*|przeskakuj\w*|otworz\w*|zobaczmy|zobacz|pogadajmy|pogadaj|wez|wezmy|dawaj|daj|zmienmy|lecimy|co z|a co z|wracaj\w*|wroc\w*|wracamy|opowiedz|zerknij|rzuc okiem)\b/
const WROC=/\b(?:wroc|wrocmy|wracaj|wracajmy|wracamy|wracam|cofnij|powrot)\b(?: \w+){0,3}? (?:do|na)\b|\b(?:z|s) ?powrotem\b|\b(?:znowu|znow) do (?:t\w+|pierwsz\w*)|\bnazad\b|\bjednak (?:\w+ )?(?:te|ten|tamt\w*) \w+$|^(?:\w+ )?(?:wroc|wrocmy|wracajmy|wracamy|wracaj)(?: \w+)?$/
const POROWNAJ=/\bporown\w*|\bzestaw\w*|\bw porownaniu\b|\b(?:lepiej|gorzej|szybciej|wolniej|inaczej|lepszy|gorszy|szybszy|wolniejszy) (?:niz|od)\b|\brozni\w*\b|\bna tle\b|\bprzy (?:tamt|poprzedn)\w*|\bwzgledem\b|\bvs\b/
const GDYBY=/\b(?:gdyby\w*|jakby\w*|ile by\w*|co by\w*|w ile by\w*|dalbym|dalabym|dalby|pobieglbym|pobieglabym|polecialbym|dociagn\w*|wytrzymal\w*|przeliczy\w*|przeklada\w*|przelicz)\b|\bw (?:tym|takim) tempie\b|\b(?:tym|takim) tempem\b/
const ZMECZENIE=/\b(?:zdech\w*|umar\w*|umier\w*|odciel\w*|odcina\w*|odcie?l\w*|padl\w*|padniet\w*|na zebach|na oparach|z betonu|na pysk|na twarz|padam|(?:zero|bez|brak) mocy|(?:mam|mialem|mialam|juz) (?:\w+ )?dosc|jak (?:kamien|wor|kloc|klod|trup|zwlok)\w*|jezyk do pasa|na czworakach|zajech\w*|wykoncz\w*|wyplul\w*|zgon\w*|trup\w*|zombie|masakr\w*|dramat\w*|mordeg\w*|rzez|rzezn\w*|katorg\w*|sciana|sciane|bomb\w*|ledwo\w*|dojech\w*|ujech\w*|wypompow\w*|flak\w*|bez sil\w*|sil nie (?:bylo|mialem|mialam)|nie (?:mialem|mialam|bylo) (?:juz )?sil\w*|spuchl\w*|ciezk\w*|z olowiu|jak z waty|odpadl\w*|odpadal\w*|meczarni\w*|wyczerp\w*|wyrzyg\w*|dobil\w*|skonal\w*|zmeczo\w*|zmachan\w*|zajezdz\w*|paliwo|pusty bak|baterie?|posypal\w*|rozsypal\w*)\b/
const WITAJ=/^(?:hej\w*|czesc|siema\w*|elo|zyjesz|dzien dobry|dobry wieczor|witaj|witam|yo)(?: (?:wiechu|wieslaw\w*|wiesiu|stary))?$/,DZIEKI=/\b(?:dzieki|dziekuje|dziekowac|spoko|super|git|ekstra|brawo|fajnie|milo|dobre|haha\w*|hehe\w*|hihi\w*|xd|lol|kozak|mistrz|ok|okej|oki|aha|jasne|rozumiem|no tak|uwielbiam|kocham|smieszn\w*|zabawn\w*|rozbawil\w*)\b/,KIM=/\bkim (?:ty )?jestes\b|\bjak masz na imie\b|\bjestes (?:czlowiekiem|botem|robotem|prawdziwy|ai)\b|\bco (?:ty )?(?:potrafisz|umiesz)\b|\bw czym (?:mi )?pomozesz\b/,ZART=/\b(?:(?:dowcip|zart|suchar)\w*|kawal(?:u|y|em|ow)?)\b/
const POZA=/\b(?:but\w*|skarpet\w*|zegark\w* kup\w*|zjesc|jesc|jadlem|obiad|sniadani\w*|kolacj\w*|zel\w*|izotonik\w*|piw\w*|waz\w*|schudn\w*|kalori\w*|dieta|diet\w*|kup\w*|pogoda na|mecz|film|muzyk\w*|playlist\w*|sen|spac|spalem|spalam)\b/
const JUTRO=/\b(?:jutro|pojutrze|nastepny trening|co (?:mam |powinien\w* |powinn\w* )?(?:dalej |teraz |potem )?(?:biegac|robic|pobiec|zrobic)|odpuscic|odpoczywac|lezec|kiedy (?:\w+ )?(?:nastepn|kolejn)\w*|kiedy (?:\w+ )?(?:mog[ea]|wrac\w*) \w+|ile dni (?:luzu|przerwy|odpoczynku)|co proponujesz|nastepny (?:\w+ )?akcent|wroce do biegania|jak (?:mam )?trenowac|co dalej)\b/
// Skróty i pogoda: to samo pytanie w wersji z telefonu.
const SKROTY=[[/\b(w (?:tym|zeszlym|poprzednim|ubieglym)) tyg\b/g,'$1 tygodniu'],[/\btyg\b/g,'tydzien'],[/\bw tamtym (?=tygodn|miesi)/g,'w zeszlym '],[/\bspowrotem\b/g,'z powrotem'],[/\b(w (?:tym|zeszlym|poprzednim|ubieglym)) mies\b/g,'$1 miesiacu'],[/\bmies\b/g,'miesiac'],[/\b(?:pls|plis)\b/g,''],[/\bkm(?=\?)/g,'kilometr'],[/\bsr\b/g,'srednie'],[/\bdlaczegoz?\b/g,'dlaczego']]
const POGODA=/\b(?:pogod\w*|pada(?:lo|ly|ja)?|lalo|wial\w*|wialo|wiatr\w*|deszcz\w*|snieg\w*|upal\w*|goraco|mroz\w*|zimno|slonc\w*|chmur\w*|stopni\w*|duszno|parno|wilgo\w*)\b/
const PORZADKOWE=['pierwsz','drug','trzec','czwart','piat','szost','siodm','osm','dziewiat','dziesiat','jedenast','dwunast','trzynast','czternast','pietnast','szesnast','siedemnast','osiemnast','dziewietnast','dwudziest']
// Sam numer w zdaniu: „a trzeci?”. Jednostkę dopowiada rodzaj biegu.
function samNumer(t){
  if(/\b(?:polow\w*|cwiart\w*|bieg\w*|trening\w*|minut\w*|godzin\w*|tygodn\w*|raz\w*|dni|metr\w*|ostatni\w*|na zawodach|maraton\w*)\b|\d:\d/.test(t))return null
  const x=t.match(/\b(pierwsz|drug|trzec|czwart|piat|szost|siodm|osm|dziewiat|dziesiat|jedenast|dwunast|trzynast|czternast|pietnast|szesnast|siedemnast|osiemnast|dziewietnast|dwudziest)(?:y|a|e|i|ego|ej|ym|im|iej|iego|ia|ie)\b/);if(x)return PORZADKOWE.indexOf(x[1])+1
  const y=t.match(/\b(?:na|po|przy|kolo|od) (\d{1,2})\b(?! ?(?:x|km|m|s|min|%))/)??t.match(/^(?:a |no |i )*(\d{1,2})(?: ?(?:km|kilometr)(?: \w+){0,2})?$/);return y?+y[1]:null
}
const OCENA=/\bocen\w*|\b(?:jak|co) (?:\w+ ){0,3}?(?:poszl\w*|wyszl\w*|wypad\w*|powiesz|myslisz|uwazasz|sadzisz)\b|\b(?:dobrze|niezle|ladnie|slabo|zle|fajnie|spoko) (?:\w+ )?(?:poszl\w*|wyszl\w*|bylo)|\bmoze byc\b|\bdal\w* rade\b|\bbylo cos z tego\b|^(?:(?:no|i|a) )*(?:i )?(?:co|jak)(?: tam| to)?$/
const PYTAJNE=/^(?:(?:no|a|i|to) )*jak\b|\b(?:co|jaki\w*|ile|gdzie|kiedy|czy|ktor\w*|dlaczego|czemu|skad|kto|daj|pokaz|podaj|policz|powiedz|napisz|opowiedz|wypisz|porownaj)\b/
// Temat po rdzeniach słów, gdy zdanie nie pasuje do żadnej znanej budowy. Wygrywa temat z największą liczbą rdzeni, a przy remisie wyższy na liście.
const RDZENIE=[
  ['skąd to wiesz',/\b(?:podstaw|wniosk|wylicz|kapelusz|gdyban|zgad|zrodl|policz)\w*|\bpewne\b/g],['czy dystans jest wiarygodny',/\b(?:satelit|prawdziw|wiarygod|oszuk|oszukiw|zgubil|klam|przeklam|nie gra)\w*/g],
  ['podbiegi',/\b(?:gork|gorek|gore|podjazd|podbieg|wzniesien|przewyzsz|nachyl|wiadukt|pagor|wspin|zbieg|stromo|strom|plask)\w*/g],['ile trwały postoje',/\b(?:stercz|czekal|swiatl|przejazd|postoj|przerw|zatrzyman)\w*/g],
  ['najwolniejszy kilometr',/\b(?:mulil|zamul|wlok|slimacz|odstaw|najgorsz|najslabsz|najwolniejsz|czlap)\w*/g],['najszybszy kilometr',/\b(?:najszybsz|szybszy od|najlepsz|kosmiczn|petard|ponioslo|docisn|przycisn|rekordow)\w*/g],
  ['gdzie zwolniłem',/\b(?:siad|slabl|spadl|opadl|ucieklo|stracil|gasl|zwaln|zwoln|posypal|puscil|zawalil)\w*/g],['jaka końcówka',/\b(?:finisz|koncow|koniec|koncu|meta|mety)\w*/g],['jaki początek',/\b(?:start(?:u|cie|owal)|poczat|zaczal|zaczel|ruszyl)\w*/g],
  ['średnie tętno',/\b(?:puls|tetn|bpm|hr|pasek|paska|pulsometr)\w*/g],['ile trwał bieg',/\b(?:zajel|zajelo|trwal|czasu|czasow|godzin|dlugo)\w*/g],['jaki dystans',/\b(?:przebieg(?:l|lam|lem)|nabieg|przelecial|km|kilometrow|dystans)\w*/g],['tempo',/\b(?:temp|predk|szybko)\w*/g],
  ['co sądzisz o tym biegu',/\b(?:ocen|chwal|pochwal|widzisz|zaliczon|odhaczon|zrobion|wpadl|sadz|mysl|dobrz|niezl|slab)\w*/g]]
const poRdzeniach=t=>{let naj=null;for(const [q,re] of RDZENIE){const n=t.match(re)?.length??0;if(n>(naj?.n??0))naj={q,n}}return naj?.q??null}
const czysc=t=>t.replace(/[,.!?;:]+(?=\s|$)/g,' ').replace(/\s+/g,' ').trim()
const WSTEP=/^(?:(?:no|a|ale|to|i|ok|okej|dobra|dobrze|hm+|ej|hej|sluchaj|wiechu|wiesiu|wieslaw\w*|stary|kurde|prosze|powiedz|powiedz mi|mow|sorry|jeszcze|teraz) )+/
// stan: {bieg:{dzien}, watek, temat (ostatni), cicho, przedOkresem, wybor}. Zwraca {co,...}.
export function zrozum(tekst,{dzis,watek=null,temat=null,cicho=false,przedOkresem=null,wybor=null,seria:zSerii=false,bieg=null,numer=null}={}){
  const surowy=String(tekst).slice(0,400),w=wola(surowy,{cicho});if(w)return {co:'sterowanie',wola:w}
  let t=SKROTY.reduce((a,[x,y])=>a.replace(x,y),czysc(plaski(surowy))).replace(/\s+/g,' ').trim();
  // „22 km w nogach”, „maraton zaliczony”: dystans tego biegu jest nazwą biegu, a nie numerem kilometra ani pytaniem.
  // „Ile by wyszedł maraton w tym tempie?” o maratonie: odpowiedzią jest jego czas.
  if(bieg?.metry&&/\bile (?:by|bym)\b|\bile wyszedl?by\b/.test(t)&&/\btemp/.test(t)&&Math.abs((dystans(t)?.metry??0)/bieg.metry-1)<.02)return {co:'pytanie',pytanie:'ile trwał bieg'}
  const ten=bieg?.metry?dystans(t):null;if(ten&&Math.abs(ten.metry/bieg.metry-1)<.06&&t.split(' ').length>3&&!/\b(?:na|w|od|po|przy) \d{1,2} ?(?:km|kilometr)/.test(t))t=t.replace(/\b\d{1,3}(?:[.,]\d+)? ?(?:km|kilometr\w*)\b|\b(?:polmaraton|polowk|maraton|dych|dysz|piatk)\w*/,'bieg').trim()
  const slow=t.split(' ').length,goly=t.replace(WSTEP,''),zBiegu=rozpoznajPytanie(t,watek)
  if(!t)return {co:'nic'}
  if(ZAPOMNIJ.test(t)&&!/\b(?:nie|zebym nie|zebys nie) zapomn/.test(t))return {co:'zapomnij',wszystko:WSZYSTKO.test(t),bieg:BIEG.test(t)&&!WSZYSTKO.test(t),temat:rozpoznajPytanie(t.replace(ZAPOMNIJ,' ').replace(/\b(?:o|na temat|temat\w*)\b/g,' ').trim(),null)?.temat??null}
  if(ZMIANA.test(t)&&!/\b(?:pokaz|jak)\b/.test(t))return {co:'zmiana'}
  if(wybor){const n=/^(?:\w+ )?(?:ten )?(?:pierwsz|1)\w*(?: \w+)?$/.test(goly)?0:/^(?:\w+ )?(?:ten )?(?:drug|2)\w*(?: \w+)?$/.test(goly)?1:/^(?:\w+ )?(?:ten )?(?:trzec|3)\w*(?: \w+)?$/.test(goly)?2:-1,d=dzien(t,dzis);if(n>=0&&n<wybor.length)return {co:'wybor',nr:n};if(d&&t.split(' ').length<=5&&wybor.filter(x=>x.dzien===d).length===1)return {co:'wybor',nr:wybor.findIndex(x=>x.dzien===d)};if(/\b(?:krotsz|krotk)/.test(t)||/\b(?:dluzsz|dlug)/.test(t)){const s=[...wybor].sort((a,b)=>a.metry-b.metry);return {co:'wybor',nr:wybor.indexOf(/\bkrot/.test(t)?s[0]:s.at(-1))}}}
  // Styl sam albo razem z pytaniem: „krótko, który był najszybszy?”.
  const LISTA=/\b(?:rozpisz\w*|wypisz\w*|po kolei|po kilometrach|kilometr po kilometrze|(?:wszystki\w*|kazd\w*|poszczegoln\w*) (?:\w+ )?(?:kilometr\w*|powtorz\w*|odcin\w*|czas\w*|temp\w*|czterysetk\w*|tysiac\w*)|(?:czasy|tempa|miedzyczasy) (?:wszystk\w*|kazd\w*|poszczeg\w*|powtorz\w*|odcin\w*|kilometr\w*|po)|miedzyczas\w*)\b/
  if(LISTA.test(t))return {co:'lista'}
  const styl=KROCEJ.test(t)?'krotko':PROSCIEJ.test(t)?'prosto':DOKLADNIEJ.test(t)&&!/\bgdzie dokladnie\b/.test(t)?'dokladnie':null
  if(styl){const r=goly.replace(KROCEJ,' ').replace(PROSCIEJ,' ').replace(DOKLADNIEJ,' ').replace(/\s+/g,' ').trim().replace(WSTEP,''),q=r.split(' ').length>=2?rozpoznajPytanie(r,watek)??(samNumer(r)||poRdzeniach(r)&&r.split(' ').length<8?{temat:'rdzen'}:null):null;if(!q||['ogolne','dlaczego-tak','wiarygodnosc'].includes(q.temat)&&temat)return {co:'styl',styl,temat:null};const x=zrozum(r,{dzis,watek,temat,przedOkresem,seria:zSerii,bieg});if(['gadka','nie-wiem','dzieki','nic'].includes(x.co))return {co:'styl',styl,temat:null};return {...x,styl}}
  if(KIM.test(t))return {co:'kim'}
  if(WITAJ.test(goly)||WITAJ.test(t))return {co:'witaj'}
  // „A we wrześniu?”: miesiąc z nazwy, bez dnia i bez pytania o sumę.
  const mies=!/\b(?:ile|suma|lacznie)\b|\d/.test(t)&&t.match(/\b(?:w|we) (stycz|lut|marc|kwie|maj|czerw|lip|sierp|wrze|pazdz|listop|grud)\w*/)?.[1],nrM=mies?MIES.findIndex(x=>mies.startsWith(x))+1:0
  if(nrM){const r=+dzis.slice(0,4)-(nrM>+dzis.slice(5,7)?1:0);return {co:'porownaj',miesiac:r+'-'+String(nrM).padStart(2,'0')}}
  const cofka=temu(t),por=POROWNAJ.test(t),d=dzien(t,dzis)
  // „Gdybym pobiegł półmaraton”: dystans w zdaniu, a nie w dzienniku.
  const dys=dystans(t);if(dys&&(GDYBY.test(t)||/\b(?:stac|dam rade|dalabym|dalbym|zmieszcz\w*|zejd\w*|zlam\w*)\b/.test(t)||/^(?:a )?(?:na )?(?:polmaraton|maraton|polowk\w*|dych\w*|piatk\w*)(?: \w+)?$/.test(goly.replace(/^(?:(?:nie|jednak|moze|raczej|to) )+/,''))&&/^hip/.test(temat??'')||(/^hip/.test(temat??'')||/\bczas na\b|\bile na\b|\bna ile\b|\burwe\b|\b(?:godzin|ponizej)\w*/.test(t)||/\b(?:polmaraton|maraton|polowk)\w*/.test(t)&&surowy.includes('?'))&&!por&&!(bieg?.metry&&Math.abs(dys.metry/bieg.metry-1)<.06))&&!/\b(?:pierwsz|ostatni|drug)\w*/.test(t)&&!/\bzlam\w*|\bzejsc\b/.test(t))return {co:'gdyby',...dys}
  const zdanie=!surowy.includes('?')&&!PYTAJNE.test(t)
  if(zdanie&&/^(?:dzieki|dziekuje)\b/.test(goly))return {co:'dzieki'}
  const okres=zdanie&&ZMECZENIE.test(t)?null:pytanieOOkres(t,dzis,przedOkresem)??(/\bile\b/.test(t)&&!/\bkm\b|\bczas/.test(t)?pytanieOOkres('ile km '+(t.match(/\bw (?:tym|zeszlym|poprzednim|ubieglym) (?:tygodniu|miesiacu|roku)\b/)?.[0]??''),dzis,null):null)
  if(okres&&(/\b(?:ile|kilometraz|suma|lacznie|razem)\b/.test(t)||!cofka&&!por&&(okres.zRozmowy||!zBiegu||/\btygodn|\btydzien|\bmiesiac/.test(t)&&!/\bforma\b|\bpostep/.test(t))))return {co:'okres',okres}
  if(WROC.test(t)&&!/\b(?:wracalem|wracalam|powrocie|biegania|kiedy|tam i z powrotem)\b/.test(t))return {co:'inny',ktory:'tamten',dzien:d}
  if(cofka&&!(/\brok|\blat/.test(cofka.slowo)&&cofka.dni>300))return {co:'porownaj',temu:cofka}
  if(por&&(d||/\b(?:tamt\w*|drug\w*(?! polow)|inn\w*|poprzedni\w*|ostatni\w* (?:bieg|trening|dlug|spokojn|ciagl|interwal)\w*|wczesniejsz\w* (?:bieg|trening)\w*)\b/.test(t))&&!/\b(?:polow\w*|cwiart\w*|kilometr\w*|powtorz\w*|odcin\w*|biegi|biegami|treningami)\b/.test(t))return {co:'porownaj',dzien:d,poprzedni:/\b(?:poprzedni|ostatni|wczesniejsz)\w*/.test(t)}
  if(/\b(?:tamte|poprzednie|wczesniejsze|dawne|poprzednim razem|ostatnim razem|poprzednich|wczesniejszych|ostatnich|podobn\w*|zwykle|zazwyczaj|na co dzien)\b/.test(t)&&!/\b(?:kilometr\w*|powtorz\w*|odcin\w*)\b/.test(t))return {co:'porownaj',podobne:true}
  if(/\b(?:mecz|serial|film)\w*/.test(t))return {co:'poza'}
  // „A ten drugi był szybszy?” to porównanie, a nie przełączenie.
  if(/\b(?:drug\w*|tamt\w*|inn\w*) .*\b(?:szybszy|wolniejszy|lepszy|gorszy)\b/.test(t)&&!/\b(?:polow|kilometr|powtorz)\w*/.test(t))return {co:'porownaj',dzien:null}
  // „I następny?” po kilometrze albo powtórzeniu: sąsiedni numer.
  const sasiad=numer&&goly.match(/^(?:ten |ta |to )?(nastepn|kolejn|poprzedni|wczesniejsz)\w*$/)?.[1];if(sasiad)return {co:'pytanie',pytanie:(zSerii?'powtórzenie ':'')+(numer+(/^n|^k/.test(sasiad)?1:-1))+(zSerii?'':' kilometr')}
  if(/\b(?:przelacz|przejdz|przeskocz|otworz|zmien)\w*/.test(t)&&(/\b(?:krotk|dlug)\w*/.test(t)||/\bdrug\w*/.test(t)&&!/\b(?:kilometr|km|polow|powtorz)\w*/.test(t)))return {co:'inny',ktory:'drugi',dzien:null}
  // Inny bieg: wskazany dniem albo słowem, z ruchem w zdaniu albo samą nazwą biegu. „A drugi?” po kilometrze znaczy drugi kilometr.
  const seria=/^(?:kilometr|powt|powtorzenie|najszybszy|najwolniejszy)/.test(temat??''),pozycja=/\b(?:kilometr\w*|km|powtorz\w*|odcin\w*|polow\w*|seri\w*|przerw\w*|podbieg\w*|interwal\w*)\b/.test(t)
  if(!pozycja&&(d&&(d!==bieg?.dzien||/\b(?:drug|inn|krot|tamt)\w*/.test(t))&&(BIEG.test(t)||RUSZ.test(t)||slow<=4)||/^(?:ten |ta )(?:krotsz|dluzsz)\w*(?: bieg\w*| trening\w*)?$/.test(goly)||INNY.test(t)&&RUSZ.test(t)&&!/\bpokaz\b(?!.*\b(?:drug|inn|tamt|wczoraj|dzisiejsz)\w*)/.test(t)&&(BIEG.test(t)||/\b(?:drug|inn|tamt|wczorajsz|poprzedni)\w*$/.test(t)||/\btamt\w*\b/.test(t)&&slow<=6)||/^(?:ten |tamten |ta )?(?:drug\w*|inn\w*|tamt\w*|poprzedni\w*)(?: (?:bieg|trening)\w*)?$/.test(goly)&&!(seria&&!BIEG.test(goly)&&!/\btamt/.test(goly))||zBiegu?.temat==='inny-bieg'&&!seria))
    return {co:'inny',dzien:d,ktory:/\bpoprzedni\w*|\bwczesniejsz\w*/.test(t)?'poprzedni':/\bnastepn\w*/.test(t)?'nastepny':'drugi',krotszy:/\bkrot\w*/.test(t)}
  if(seria&&/^(?:ten |ta )?(?:pierwsz|drug|trzec|czwart|piat|szost|siodm|osm|dziewiat|dziesiat)\w*$/.test(goly))return {co:'pytanie',pytanie:(/^powt/.test(temat)?'powtorzenie ':'kilometr ')+['pierwsz','drug','trzec','czwart','piat','szost','siodm','osm','dziewiat','dziesiat'].findIndex(x=>goly.replace(/^(?:ten|ta) /,'').startsWith(x)).toString().replace(/\d+/,x=>+x+1)}
  if(/^gdzie to\b(?! (?:widac|masz|wiesz|liczysz))/.test(goly)&&temat)return {co:'pokaz',gdzie:/\btras|\bmap/.test(t)?'mapa':null}
  if(zBiegu?.temat==='pokaz')return {co:'pokaz',gdzie:/\bwykres/.test(t)?'wykres':/\bmap|\btras/.test(t)?'mapa':/\b(?:odtworz|pusc|powtork|replay|odpal)/.test(t)?'powtorka':null}
  if(JUTRO.test(t))return {co:'jutro'}
  if(ZART.test(t))return {co:'zart'}
  if(/\b(?:poczat|starcie|startu)\w*/.test(t)&&/\b(?:kon(?:c|iec)|finisz|met[ay]\b)\w*/.test(t))return {co:'pytanie',pytanie:'jaka końcówka'}
  if(POGODA.test(t))return {co:'pytanie',pytanie:'jaka była pogoda'}
  if(/\bjaki\w* (?:\w+ ){0,3}temp\w*/.test(t)&&!/\b(?:kilometr|powtorz|polow|koncow|poczat|plan|odcin)\w*|\bkm\b(?! )/.test(t)&&!zSerii)return {co:'pytanie',pytanie:'tempo'}
  if(/\b(?:skad (?:taki|ten|te|to|te|ty|masz|wiesz)|zmyslasz|zmyslone|wymysl\w*|policzyles|wylicz\w*|liczone|po czym|wniosek|liczysz|obliczyles|zgadujesz)\b/.test(t))return {co:'pytanie',pytanie:'skąd to wiesz'}
  if(/\bdystans\w*\b.*\b(?:zegar\w*|biezni\w*|gps\w*|pewn\w*|prawdziw\w*)|\bz (?:zegarka|biezni|gps\w*|pliku) czy\b/.test(t))return {co:'pytanie',pytanie:'czy dystans jest wiarygodny'}
  if(/\b(?:od linijki|jedno tempo|jednym tempem|rown\w* temp\w*|jednakow\w*|falowal\w*|rowniutk\w*|rowno|rownym tempem|jak zegarek)\b/.test(t))return {co:'pytanie',pytanie:'czy biegłem równo'}
  if(/\b(?:stawal\w*|przystan\w*|przystaw\w*|zatrzym\w*|stalem|stalam|stanalem|stanelam)\b/.test(t))return {co:'pytanie',pytanie:'ile trwały postoje'}
  if(/\bgdzie\b.*\b(?:uciekl\w*|stracil\w*|posypal\w*|siadl\w*|puscil\w*)\b/.test(t))return {co:'pytanie',pytanie:'gdzie zwolniłem'}
  if(/\b(?:gdyb|jakb)\w*\b.*\bnie\b/.test(t)&&(ZMECZENIE.test(t)||/\b(?:zwoln|siad|slab|spuch|oslab)\w*/.test(t)))return {co:'pytanie',pytanie:'gdybym utrzymał tempo z początku'}
  // „Zwolniłem najbardziej” to jeden odcinek, a nie trwały spadek.
  if(/\bnajgorzej\b|\bgdzie\b.*\bnajsl?abiej\b/.test(t))return {co:'najwolniejszy'}
  if(/\bnajbardziej\b.*\b(?:zwoln|siad|slab|opad)|\b(?:zwoln|siad|slab)\w*\b.*\bnajbardziej\b/.test(t))return {co:'najwolniejszy'}
  if(/\bocen\w*|\bco (?:\w+ )?(?:sadzisz|myslisz|powiesz|widzisz)\b/.test(t)&&!/\b(?:tetn|puls|koncow|poczat|powtorz|plan)\w*/.test(t))return {co:'pytanie',pytanie:'co sądzisz o tym biegu'}
  // Powiedzenie o zmęczeniu bez pytania. Z numerem kilometra sprawdzamy ten kilometr.
  if(ZMECZENIE.test(t)&&!/^tetno/.test(zBiegu?.temat??'')&&!/\b(?:gdzie|kiedy|ktor\w*|dlaczego|czemu|ile|czy|jaki\w*)\b/.test(t)){const nr=rozpoznajPytanie(t+' kilometr',null),n=/\b(?:na|od|po|przy|kolo|okolo|w)\b.*\b(?:\d{1,2}|pierwsz\w*|drug\w*|trzec\w*|czwart\w*|piat\w*|szost\w*|siodm\w*|osm\w*|dziewiat\w*|dziesiat\w*|\w+nast\w*|dwudziest\w*|trzydziest\w*)\b/.test(t)&&!/\bpolow|\bminut|\bseri|\bpowtorz|\bodcin|\binterwal/.test(t)&&nr?.temat==='kilometr'?nr.nr:null;return {co:'zmeczenie',nr:n,gora:/\b(?:podbieg|gork|pod gor)/.test(t)}}
  if(/^(?:dlaczego|czemu|z czego to|a to czemu|jak to|niby czemu|skad to)(?: \w+)?$/.test(goly)&&!/\b(?:wiesz|masz|liczb\w*)\b/.test(goly)&&/^(?:najwol|zwoln|kilometr|koncow|poczatek|rowno|powt|tetno|ogolne|historia)/.test(temat??''))return {co:'przyczyna'}
  // Seria powtórzeń: „najlepsze”, „najsłabsza”, „trzecie” mówią o powtórzeniach, chyba że pada kilometr.
  const km=/\bkm\b|\bkilometr/.test(t),N=samNumer(t)
  if(zSerii&&!km&&/\b(?:najlepsz|najszybsz)\w*/.test(t))return {co:'pytanie',pytanie:'najszybsze powtórzenie'}
  if(zSerii&&!km&&/\b(?:najslabsz|najgorsz|najwolniejsz)\w*/.test(t))return {co:'pytanie',pytanie:'najwolniejsze powtórzenie'}
  if(N&&(!zBiegu||['ogolne','wiarygodnosc'].includes(zBiegu.temat)))return {co:'pytanie',pytanie:(zSerii&&!km?'powtórzenie ':'')+N+(zSerii&&!km?'':' kilometr')}
  if(OCENA.test(t)&&(!zBiegu||['plan','wiarygodnosc','ogolne'].includes(zBiegu.temat)))return {co:'pytanie',pytanie:'co sądzisz o tym biegu'}
  if(!zBiegu&&temat&&/\b(?:dlaczego|czemu)\b/.test(t))return {co:'przyczyna'}
  if(zBiegu&&zBiegu.temat!=='ogolne')return {co:'pytanie',pytanie:t}
  // Ostatnia próba: po rdzeniach. Pytanie albo prośba, a nie luźne zdanie.
  const rdzen=surowy.includes('?')||PYTAJNE.test(t)||/\b(?:ocen|chwal|licz|zobacz|mow)\b/.test(t)?poRdzeniach(t):null
  if(!zBiegu&&/\b(?:map|wykres)\w*/.test(t))return {co:'pokaz',gdzie:/\bwykres/.test(t)?'wykres':'mapa'}
  if(!zBiegu&&rdzen)return !zSerii?{co:'pytanie',pytanie:rdzen}:{co:'pytanie',pytanie:rdzen.replace('kilometr','powtórzenie')}
  if(DZIEKI.test(t)&&slow<=9&&!surowy.includes('?'))return {co:'dzieki'}
  if(zBiegu)return {co:'pytanie',pytanie:t}
  if(POZA.test(t))return {co:'poza'}
  // Zdanie bez pytania to rozmowa, a nie zagadka do rozwiązania.
  if(zdanie&&slow>=3)return {co:'gadka'}
  return {co:'nie-wiem'}
}
export {przesun}
