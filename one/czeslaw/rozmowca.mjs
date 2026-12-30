// Rozmówca: miejsce, w którym model językowy może pomóc Wiesławowi rozumieć i mówić. Domyślnie go nie ma i Wiesław działa z samych reguł.
// Podział pracy jest stały: One liczy, model rozumie wypowiedź, pilnuje wątku i układa zdanie. Ten plik nie zna dostawcy, sieci ani bramy.
// Są tu czyste funkcje: co wolno wysłać, jaką odpowiedź wolno przyjąć i kiedy trzeba ją odrzucić. Odrzucona odpowiedź znaczy powrót do reguł.
//
//  1. Rozumienie. Model dostaje zdanie i ostatnie wypowiedzi, a oddaje jedną decyzję z zamkniętej listy. Nie dostaje danych sportowych.
//  2. Wypowiedź. Model dostaje gotowe zdania z liczbami One i ma je powiedzieć naturalnie. Nowa liczba, data albo odwrócony kierunek ją unieważnia.
//  3. Model nie zmienia planu, nie zatwierdza i nie wywołuje poleceń. Prośba o zmianę idzie do reguł, a zapisuje ją przycisk „Zatwierdź”.
//  4. Ból, choroba, kryzys, odżywianie i odpowiedzi z danymi o zdrowiu w ogóle do modelu nie trafiają (warunki w silniku, przed wywołaniem).
import {plaski} from './lokalne.mjs'
import {ZNACZENIA} from './domysl.mjs'

export const KONTRAKT=1
// tur i minut: ile rozmowy pamięta wątek. znakow: ile z jednej wypowiedzi. Czas w milisekundach, po nim odpowiadają reguły.
export const GRANICE=Object.freeze({tur:16,minut:20,znakow:300,pytanie:160,wypowiedz:900,czasRozumienia:2500,czasWypowiedzi:3500})
export const DECYZJE=Object.freeze(['znaczenie','przeformuluj','dopytaj','zmiana','cialo','nie-wiem'])
// Same napisy, a brak to pusty napis: najprostszy schemat, który przyjmie każdy dostawca.
export const SCHEMAT_ROZUMIENIA=Object.freeze({type:'object',additionalProperties:false,required:['co','id','zdanie'],
  properties:{co:{type:'string',enum:[...DECYZJE]},id:{type:'string',enum:[...ZNACZENIA.map(z=>z.id),'']},zdanie:{type:'string'}}})
export const LISTA_ZNACZEN=ZNACZENIA.map(z=>z.id+': '+z.n+' (np. „'+z.p[0]+'”)').join('\n')

const zPolem=(o,...p)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>p.includes(k))
const ZMIANA=/\b(?:dodaj|dopisz|wpisz|usun|skasuj|przesun|przenies|skroc|wydluz|zamien|zmien|ustaw|zaplanuj|zatwierdz|odrzuc|zapisz|wyslij)\w*\b/
// Adresu, telefonu i długiego numeru nie wysyłamy, nawet jeśli człowiek sam je napisał.
const PRYWATNE=/@|https?:|\bwww\.|(?:\d[ -]?){9,}/i
export const wolnoWyslac=t=>typeof t==='string'&&t.length<=1000&&!PRYWATNE.test(t)

// Liczby ze zdania: 5:30, 7,32, 2026-12-29, 12. Przecinek i kropka znaczą to samo.
export const liczby=t=>new Set((t.match(/\d+(?:[:.,-]\d+)*/g)??[]).map(x=>x.replace(',','.').replace(/^0+(?=\d)/,'')))
const nowe=(t,...zrodla)=>{const z=new Set(zrodla.flatMap(x=>[...liczby(x)]));return [...liczby(t)].filter(x=>!z.has(x))}

// Decyzja modelu albo null. tury: [{kto,tekst}], ostatnia to bieżące zdanie człowieka.
export function odczytajRozumienie(surowe,tury){
  let o
  try{o=JSON.parse(surowe)}catch{return null}
  if(!zPolem(o,'co','id','zdanie')||!DECYZJE.includes(o.co))return null
  const zdanie=typeof o.zdanie==='string'?o.zdanie.replace(/\s+/g,' ').trim():null,cala=tury.map(x=>x.tekst).join(' '),ost=tury.at(-1)?.tekst??''
  if(o.co==='znaczenie')return ZNACZENIA.some(z=>z.id===o.id)?{co:o.co,id:o.id}:null
  if(o.co==='przeformuluj'){
    // Pełne zdanie zamiast skrótu z rozmowy. Nie wolno mu przynieść liczby, której nikt nie powiedział, ani prośby o zmianę, o którą nikt nie prosił.
    if(!zdanie||zdanie.length>GRANICE.pytanie||!wolnoWyslac(zdanie)||nowe(zdanie,cala).length||ZMIANA.test(plaski(zdanie))&&!ZMIANA.test(plaski(ost)))return null
    return {co:o.co,zdanie}
  }
  if(o.co==='dopytaj')return zdanie&&zdanie.length<=GRANICE.pytanie&&/\?$/.test(zdanie)&&!/[<>{}]/.test(zdanie)&&!nowe(zdanie,cala).length&&!ZMIANA.test(plaski(zdanie))?{co:o.co,zdanie}:null
  return {co:o.co}
}

const PARY=[['szybciej','wolniej'],['szybszy','wolniejszy'],['szybsze','wolniejsze'],['wiecej','mniej'],['rosnie','spada'],['wzrosl','spadl'],['wzrosla','spadla'],['dluzszy','krotszy'],['lepiej','gorzej'],['lepszy','gorszy']]
const DNI=/\b(?:poniedzial\w*|wtor\w*|srod[aeyę]\w*|czwart\w*|piat\w*|sobot\w*|niedziel\w*|stycz\w*|lut(?:y|ego|ym)|mar(?:zec|ca|cu)|kwie\w*|maj\w*|czerw\w*|lip(?:iec|ca|cu)|sierp\w*|wrzes\w*|pazdz\w*|listop\w*|grud\w*|wczoraj|jutro|dzis\w*|pojutrze|przedwczoraj)\b/g
const SLOWNIE=/\b(?:dwa|dwie|trzy|cztery|piec|szesc|siedem|osiem|dziewiec|dziesiec|\w+nascie|dwadziescia|trzydziesci|czterdziesci|piecdziesiat|szescdziesiat|sto|dwukrotnie|trzykrotnie|polowe|procent)\b/g
const NIEPEWNE=/\b(?:nie wiem|nie mam|brak\w*|nie ma|za malo|szac\w*|okolo|moze|mozliwe|nie rozdziel\w*|nie policz\w*|nie podam)\b/
const ZROBIONE=/\b(?:zapisalem|zmienilem|dodalem|przesunalem|usunalem|zatwierdzilem|wyslalem|skrocilem|ustawilem)\b/
const CIALO=/\b(?:kontuzj|bol(?:i|u|esn)|diagnoz|choro|leki|lekarz|zapaleni|przeciazeni)\w*/
// null: wolno powiedzieć. Tekst: powód odrzucenia. fakty: dokładnie to, co One odpowiedziałby bez modelu.
// Ta kontrola łapie zmyślone liczby, dni i odwrócony kierunek. Nie dowodzi, że sens jest zachowany, dlatego jakość mierzy modele/porownanie.mjs.
export function sprawdzWypowiedz(tekst,fakty){
  if(typeof tekst!=='string'||!tekst.trim()||tekst.length>GRANICE.wypowiedz)return 'dlugosc'
  if(/[<>{}*#|]|https?:/.test(tekst))return 'znaki'
  if(nowe(tekst,fakty).length)return 'nowa-liczba'
  const t=plaski(tekst),f=plaski(fakty)
  for(const s of t.match(SLOWNIE)??[])if(!f.includes(s))return 'liczba-slownie'
  for(const d of t.match(DNI)??[])if(!f.includes(d.slice(0,4)))return 'nowy-dzien'
  const jest=(x,s)=>new RegExp('\\b'+s+'\\b').test(x)
  for(const [a,b] of PARY)for(const [x,y] of [[a,b],[b,a]])if(jest(t,x)&&!jest(f,x)&&jest(f,y))return 'odwrocony-kierunek'
  if(NIEPEWNE.test(f)&&!NIEPEWNE.test(t))return 'zgubione-zastrzezenie'
  if(ZROBIONE.test(t))return 'udawane-dzialanie'
  if(CIALO.test(t)&&!CIALO.test(f))return 'zdrowie'
  return null
}

// Odpowiedzi z tych odczytów wolno pokazać modelowi do powiedzenia: plan, dziennik, forma, okresy. Wiadomości, zdrowie, odczucia, zespół i notatki nigdy.
export const DO_POWIEDZENIA=Object.freeze(['plan-tygodnia','plan-dalej','plan-wstecz','ostatnie-treningi','dziennik-dalej','starty','rekordy','rekordy-historia','rekordy-pelne','cel-tygodnia','forma','okres','zakres','odcinki','rok','trendy','sprzet','przerwy','plany-startow'])

// Wątek rozmowy w pamięci procesu. Żyje najwyżej GRANICE.minut od ostatniej wypowiedzi i znika po objawie, trudnej chwili i „zapomnij”.
export function watekModelu(stany,klucz,zegar){
  const wez=()=>{const od=zegar()-GRANICE.minut*60000;return (stany.wez(klucz)?.tury??[]).filter(x=>x.czas>od)}
  return {
    tury:zdanie=>[...wez().slice(1-GRANICE.tur),{kto:'osoba',tekst:zdanie.slice(0,GRANICE.znakow),czas:zegar()}],
    dopisz(zdanie,odpowiedz){
      const l=[...wez(),{kto:'osoba',tekst:zdanie.slice(0,GRANICE.znakow),czas:zegar()},{kto:'wieslaw',tekst:odpowiedz.slice(0,GRANICE.znakow),czas:zegar()}]
      stany.zapisz(klucz,{tury:l.slice(-GRANICE.tur)})
    },
    zapomnij:()=>stany.usun(klucz)
  }
}
